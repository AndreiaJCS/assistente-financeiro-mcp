"""Testes de provisionamento com rede, terminal e cofre simulados."""

from unittest.mock import Mock

import pytest

from src import setup_sandbox as setup


@pytest.fixture
def fluxo(monkeypatch):
    """Substitui todas as operações externas antes de iniciar o fluxo."""
    monkeypatch.setenv("PLAID_CLIENT_ID", "cliente-falso")
    monkeypatch.setenv("PLAID_SECRET", "segredo-falso")
    monkeypatch.setattr(setup.plaid.ApiClient, "request", Mock(side_effect=AssertionError))
    monkeypatch.setattr(setup, "getpass", Mock(return_value="entrada-falsa"))
    monkeypatch.setattr(setup.token_manager, "get_token", Mock(return_value=None))
    monkeypatch.setattr(setup.token_manager, "save_token", Mock())
    api = Mock(spec=setup.plaid_client.PlaidApi)
    api.api_client = Mock()
    api.api_client.configuration.host = setup.plaid.Environment.Sandbox
    api.sandbox_public_token_create.return_value.public_token = "public-sandbox-falso"
    api.item_public_token_exchange.return_value.access_token = "access-sandbox-falso"
    monkeypatch.setattr(setup.plaid_client, "create_plaid_client", Mock(return_value=api))
    return api


def test_provisionamento(fluxo, capsys):
    assert setup.main() == 0
    setup.getpass.assert_not_called()
    criar = fluxo.sandbox_public_token_create
    criar.assert_called_once()
    pedido = criar.call_args.args[0]
    assert pedido.institution_id == "ins_109508"
    assert pedido.initial_products == [setup.Products("transactions")]
    trocar = fluxo.item_public_token_exchange
    trocar.assert_called_once()
    assert trocar.call_args.args[0].public_token == "public-sandbox-falso"
    setup.token_manager.save_token.assert_called_once_with("access-sandbox-falso")
    fluxo.api_client.close.assert_called_once()
    saida = capsys.readouterr()
    assert "falso" not in saida.out + saida.err


def test_existente(fluxo):
    setup.token_manager.get_token.return_value = "access-sandbox-existente"
    assert setup.main() == 0
    setup.plaid_client.create_plaid_client.assert_not_called()
    setup.token_manager.save_token.assert_not_called()


@pytest.mark.parametrize("ambos", [True, False])
def test_entrada_oculta(fluxo, monkeypatch, ambos):
    ambiente = setup.os.environ
    monkeypatch.delenv("PLAID_SECRET")
    if ambos:
        monkeypatch.setenv("PLAID_CLIENT_ID", " ")

    def construir():
        assert ambiente["PLAID_SECRET"] == "entrada-falsa"
        assert ambiente["PLAID_CLIENT_ID"] == ("entrada-falsa" if ambos else "cliente-falso")
        return fluxo

    setup.plaid_client.create_plaid_client.side_effect = construir
    assert setup.main() == 0
    assert setup.getpass.call_count == (2 if ambos else 1)
    assert "PLAID_SECRET" not in ambiente
    assert ambiente["PLAID_CLIENT_ID"] == (" " if ambos else "cliente-falso")


@pytest.mark.parametrize("etapa", ["leitura", "entrada", "host", "criacao", "troca", "cofre"])
def test_falhas(fluxo, etapa, monkeypatch, capsys):
    criar = fluxo.sandbox_public_token_create
    trocar = fluxo.item_public_token_exchange
    salvar = setup.token_manager.save_token
    if etapa == "host":
        fluxo.api_client.configuration.host = "https://example.invalid"
    elif etapa == "entrada":
        monkeypatch.delenv("PLAID_SECRET")
        setup.getpass.return_value = " "
    else:
        operacoes = {"leitura": setup.token_manager.get_token, "criacao": criar,
                     "troca": trocar, "cofre": salvar}
        operacoes[etapa].side_effect = RuntimeError("segredo-falso")

    assert setup.main() == 1
    assert criar.call_count == int(etapa in ("criacao", "troca", "cofre"))
    assert trocar.call_count == int(etapa in ("troca", "cofre"))
    assert salvar.call_count == int(etapa == "cofre")
    if etapa not in ("leitura", "entrada"):
        fluxo.api_client.close.assert_called_once()
    saida = capsys.readouterr()
    assert saida.out.startswith("Erro")
    assert "falso" not in saida.out + saida.err


@pytest.mark.parametrize("nome", ["PLAID_CLIENT_ID", "PLAID_SECRET"])
@pytest.mark.parametrize("entrada", ["", "   "])
def test_rejeita_entrada_vazia(fluxo, monkeypatch, nome, entrada):
    monkeypatch.delenv(nome)
    setup.getpass.return_value = entrada
    assert setup.main() == 1
    setup.plaid_client.create_plaid_client.assert_not_called()
    fluxo.sandbox_public_token_create.assert_not_called()


@pytest.mark.parametrize("troca", [False, True])
def test_erro_plaid_sem_dados_externos(fluxo, capsys, troca):
    exc = setup.ApiException(status=400, reason="privado")
    exc.headers = {"privado": "privado"}
    exc.body = (b'{"error_type":"INVALID_INPUT","error_code":"INVALID_API_KEYS",'
                b'"error_message":"privado","request_id":"privado"}')
    metodo = fluxo.item_public_token_exchange if troca else fluxo.sandbox_public_token_create
    metodo.side_effect = exc
    assert setup.main() == 1
    setup.token_manager.save_token.assert_not_called()
    fluxo.api_client.close.assert_called_once()
    saida = capsys.readouterr()
    assert saida.out == "error_type=INVALID_INPUT error_code=INVALID_API_KEYS\n"
    assert not saida.err


@pytest.mark.parametrize("corpo", [
    None, b"privado", "[]", '{"error_type":[],"error_code":{}}',
    '{"error_type":"SEGREDO","error_code":"access-sandbox-privado"}',
])
def test_resposta_insegura(fluxo, corpo, capsys):
    exc = setup.ApiException(status=500)
    exc.body = corpo
    fluxo.sandbox_public_token_create.side_effect = exc
    assert setup.main() == 1
    assert capsys.readouterr().out == "error_type=DESCONHECIDO error_code=DESCONHECIDO\n"


def test_pedido_sdk_sem_rede(monkeypatch, capsys):
    """Usa a fábrica real e intercepta o pedido serializado antes do transporte."""
    monkeypatch.delenv("PLAID_CLIENT_ID", raising=False)
    monkeypatch.delenv("PLAID_SECRET", raising=False)
    monkeypatch.setenv("PLAID_ENV", "production")
    monkeypatch.setattr(setup, "getpass", Mock(side_effect=[" id-teste ", " chave-teste "]))
    monkeypatch.setattr(setup.token_manager, "get_token", Mock(return_value=None))
    salvar = Mock()
    monkeypatch.setattr(setup.token_manager, "save_token", salvar)
    envio = Mock(side_effect=setup.ApiException(status=400))
    monkeypatch.setattr(setup.plaid.ApiClient, "request", envio)
    assert setup.main() == 1
    envio.assert_called_once()
    assert envio.call_args.args == ("POST", "https://sandbox.plaid.com/sandbox/public_token/create")
    pedido = envio.call_args.kwargs
    cabecalhos = {k.lower(): v for k, v in pedido["headers"].items()}
    assert cabecalhos["plaid-client-id"] == "id-teste"
    assert cabecalhos["plaid-secret"] == "chave-teste"
    assert pedido["body"] == {"institution_id": "ins_109508", "initial_products": ["transactions"]}
    salvar.assert_not_called()
    assert "teste" not in capsys.readouterr().out
