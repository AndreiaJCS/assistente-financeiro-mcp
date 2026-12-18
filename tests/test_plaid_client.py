"""Testes locais com SDK real, transporte bloqueado e cofre simulado."""

import json
from datetime import date
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from urllib3.exceptions import ReadTimeoutError

from src import plaid_client as pc


@pytest.fixture(autouse=True)
def sandbox(monkeypatch):
    """Isola ambiente, cofre e rede antes de executar qualquer consulta."""
    monkeypatch.setenv("PLAID_CLIENT_ID", "cliente-ficticio")
    monkeypatch.setenv("PLAID_SECRET", "segredo-ficticio")
    monkeypatch.setenv("PLAID_ENV", "production")
    token = Mock(return_value="access-sandbox-ficticio")
    monkeypatch.setattr(pc.token_manager, "get_token", token)
    monkeypatch.setattr(pc.plaid.ApiClient, "request", Mock(side_effect=AssertionError))
    return token


@pytest.fixture
def api(monkeypatch):
    """Simula os três métodos e mantém os modelos de requisição da versão instalada."""
    client = Mock(spec=pc.PlaidApi)
    client.api_client = Mock()
    monkeypatch.setattr(pc, "create_plaid_client", lambda: client)
    return client


def test_destino_sandbox(sandbox):
    client = pc.create_plaid_client()
    try:
        config = client.api_client.configuration
        assert config.host == "https://sandbox.plaid.com"
        assert config.api_key["clientId"] == "cliente-ficticio"
        assert config.api_key["secret"] == "segredo-ficticio"
        sandbox.assert_not_called()
    finally:
        client.api_client.close()


@pytest.mark.parametrize("name", ["PLAID_SECRET", "PLAID_CLIENT_ID"])
def test_credencial_ausente(name, monkeypatch, sandbox):
    monkeypatch.delenv(name)
    with pytest.raises(pc.PlaidClientError, match="Defina"):
        pc.get_accounts()
    sandbox.assert_not_called()


@pytest.mark.parametrize("operation", [pc.get_accounts, pc.get_balances, pc.sync_transactions])
def test_sem_token(operation, api, sandbox):
    sandbox.return_value = None
    with pytest.raises(pc.PlaidClientError, match="ausente"):
        operation()
    api.api_client.close.assert_called_once()
    api.accounts_get.assert_not_called()
    api.accounts_balance_get.assert_not_called()
    api.transactions_sync.assert_not_called()


def test_cofre_indisponivel(api, sandbox):
    sandbox.side_effect = pc.token_manager.TokenStorageError("privado")
    with pytest.raises(pc.PlaidClientError, match="cofre") as error:
        pc.get_accounts()
    assert "privado" not in str(error.value)
    api.accounts_get.assert_not_called()


@pytest.mark.parametrize("operation,method,model", [
    (pc.get_accounts, "accounts_get", pc.AccountsGetRequest),
    (pc.get_balances, "accounts_balance_get", pc.AccountsBalanceGetRequest),
])
def test_contas_e_cartoes(operation, method, model, api, sandbox):
    accounts = [
        {"account_id": "a", "type": "depository", "balances": {
            "current": 100.0, "available": 0.0, "iso_currency_code": "USD"}},
        {"account_id": "b", "type": "credit", "balances": {
            "current": 15.0, "available": None, "iso_currency_code": "USD"}},
    ]
    endpoint = getattr(api, method)
    endpoint.return_value = SimpleNamespace(accounts=accounts, item="privado")
    result = operation()
    assert result == {"accounts": accounts}
    request = endpoint.call_args.args[0]
    assert isinstance(request, model)
    assert request.access_token == sandbox.return_value
    api.api_client.close.assert_called_once()


def page(cursor, more=False, added=(), modified=(), removed=()):
    """Cria uma página fictícia com os três tipos de mudança."""
    return SimpleNamespace(next_cursor=cursor, has_more=more, added=list(added),
                           modified=list(modified), removed=list(removed))


def test_paginas_e_datas(api, sandbox):
    api.transactions_sync.side_effect = [
        page("p1", True, [{"date": date(2026, 1, 2)}], removed=[{"transaction_id": "r"}]),
        page("p2", added=[{"amount": 2}], modified=[{"amount": 3}]),
    ]
    result = pc.sync_transactions()
    assert json.loads(json.dumps(result)) == {
        "added": [{"date": "2026-01-02"}, {"amount": 2}],
        "modified": [{"amount": 3}], "removed": [{"transaction_id": "r"}],
        "next_cursor": "p2",
    }
    first, second = [call.args[0] for call in api.transactions_sync.call_args_list]
    assert isinstance(first, pc.TransactionsSyncRequest)
    assert "cursor" not in first.to_dict()
    assert second.cursor == "p1"
    sandbox.assert_called_once()


def test_sem_atualizacoes(api):
    api.transactions_sync.return_value = page("")
    assert pc.sync_transactions() == {
        "added": [], "modified": [], "removed": [], "next_cursor": ""
    }


def mutation():
    """Simula alteração dos dados durante uma consulta paginada."""
    exc = pc.ApiException(status=400)
    exc.body = json.dumps({"error_code": "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION"})
    return exc


def test_reinicia_sem_duplicar(api):
    api.transactions_sync.side_effect = [
        page("parcial", True, [{"amount": 1}]), mutation(), page("fim", added=[{"amount": 2}])
    ]
    result = pc.sync_transactions("inicio")
    assert result["added"] == [{"amount": 2}]
    assert [c.args[0].cursor for c in api.transactions_sync.call_args_list] == [
        "inicio", "parcial", "inicio"
    ]


def test_limite_de_tentativas(api):
    api.transactions_sync.side_effect = mutation()
    with pytest.raises(pc.PlaidClientError, match="alteradas"):
        pc.sync_transactions()
    assert api.transactions_sync.call_count == 3


@pytest.mark.parametrize("cursor", ["", "inicio"])
def test_cursor_sem_progresso(cursor, api):
    api.transactions_sync.return_value = page(cursor, True)
    with pytest.raises(pc.PlaidClientError, match="cursor"):
        pc.sync_transactions("inicio")


@pytest.mark.parametrize("failure,message", [
    (ReadTimeoutError(None, "privado", "privado"), "conexão"),
    (pc.ApiException(status=401, reason="privado"), "autenticação"),
    (pc.ApiException(status=500, reason="privado"), "retornou um erro"),
    (ValueError("privado"), "processar"),
])
def test_erros_sem_detalhes(api, failure, message):
    api.transactions_sync.side_effect = [page("parcial", True), failure]
    with pytest.raises(pc.PlaidClientError, match=message) as error:
        pc.sync_transactions()
    assert "privado" not in str(error.value)
    assert error.value.__suppress_context__
    api.api_client.close.assert_called_once()
