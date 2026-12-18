"""Provisiona um Item fictício com Transactions. Execute com python -m src.setup_sandbox."""

import json
import os
import warnings
from contextlib import ExitStack, closing
from getpass import GetPassWarning, getpass

import plaid
from plaid.exceptions import ApiException
from plaid.model.item_public_token_exchange_request import ItemPublicTokenExchangeRequest
from plaid.model.products import Products
from plaid.model.sandbox_public_token_create_request import SandboxPublicTokenCreateRequest

from . import plaid_client, token_manager


# Só exibimos identificadores conhecidos. Até campos de erro podem conter texto livre.
_TIPOS = frozenset("""
    INVALID_REQUEST INVALID_INPUT INVALID_RESULT ITEM_ERROR INSTITUTION_ERROR
    RATE_LIMIT_EXCEEDED API_ERROR SANDBOX_ERROR TRANSACTIONS_ERROR
""".split())
_CODIGOS = frozenset("""
    INVALID_API_KEYS INVALID_CREDENTIALS INVALID_PUBLIC_TOKEN INVALID_ACCESS_TOKEN
    INVALID_REQUEST INVALID_FIELD INVALID_BODY INVALID_HEADERS INVALID_PRODUCT
    INVALID_INSTITUTION INVALID_INSTITUTION_ID INVALID_ENVIRONMENT INVALID_CONFIGURATION
    MISSING_FIELDS UNKNOWN_FIELDS INCOMPATIBLE_API_VERSION UNAUTHORIZED_ENVIRONMENT
    UNAUTHORIZED_PRODUCT UNAUTHORIZED_INSTITUTION PRODUCTS_NOT_SUPPORTED
    INSTITUTION_NOT_SUPPORTED INSTITUTION_DOWN INSTITUTION_NOT_RESPONDING
    INSTITUTION_NOT_AVAILABLE INSTITUTION_NO_LONGER_SUPPORTED INTERNAL_SERVER_ERROR
    PLANNED_MAINTENANCE RATE_LIMIT SANDBOX_PUBLIC_TOKEN_CREATE_LIMIT
    ITEM_PUBLIC_TOKEN_EXCHANGE_LIMIT ITEM_CREATION_LIMIT_EXCEEDED
""".split())


def _erro_plaid(exc: ApiException) -> str:
    """Extrai apenas o tipo e o código permitidos, sem interpolar a exceção."""
    try:
        dados = json.loads(exc.body)
    except (TypeError, ValueError, RecursionError):
        dados = None
    if not isinstance(dados, dict):
        dados = {}

    def seguro(campo, permitidos):
        valor = dados.get(campo)
        return valor if isinstance(valor, str) and valor in permitidos else "DESCONHECIDO"

    tipo = seguro("error_type", _TIPOS)
    codigo = seguro("error_code", _CODIGOS)
    return f"error_type={tipo} error_code={codigo}"


def _cliente():
    """Disponibiliza as entradas ocultas apenas durante a construção do cliente."""
    with ExitStack() as stack, warnings.catch_warnings():
        # Interrompe a operação se o terminal não conseguir ocultar a digitação.
        warnings.simplefilter("error", GetPassWarning)
        for nome in ("PLAID_CLIENT_ID", "PLAID_SECRET"):
            anterior = os.environ.get(nome)
            if anterior and anterior.strip():
                continue
            valor = getpass(f"{nome} (entrada oculta): ").strip()
            if not valor:
                raise ValueError
            if anterior is None:
                stack.callback(os.environ.pop, nome, None)
            else:
                stack.callback(os.environ.__setitem__, nome, anterior)
            os.environ[nome] = valor
        return plaid_client.create_plaid_client()


def main() -> int:
    """Retorna zero em caso de sucesso e evita repetir operações após falhas."""
    erro = "Erro ao consultar o cofre do Windows."
    try:
        if token_manager.get_token() is not None:
            print("Sucesso. Já existe um token no cofre. Nenhum Item foi criado.")
            return 0

        erro = "Erro ao configurar o cliente da Plaid Sandbox."
        api = _cliente()
        with closing(api.api_client):
            if api.api_client.configuration.host != plaid.Environment.Sandbox:
                raise ValueError

            erro = "Erro ao criar o Item fictício na Sandbox."
            pedido = SandboxPublicTokenCreateRequest(
                institution_id="ins_109508",
                initial_products=[Products("transactions")],
            )
            criado = api.sandbox_public_token_create(pedido, _request_timeout=30)

            # A criação pode ter ocorrido mesmo se a troca ou a gravação falhar.
            erro = "Erro na troca do token. Verifique o Item antes de tentar novamente."
            troca = ItemPublicTokenExchangeRequest(public_token=criado.public_token)
            resposta = api.item_public_token_exchange(troca, _request_timeout=30)

            erro = "Erro ao salvar no cofre. Verifique o Item antes de tentar novamente."
            token_manager.save_token(resposta.access_token)
            erro = "Erro ao fechar o cliente. O token já foi salvo."
    except ApiException as exc:
        print(_erro_plaid(exc))
        return 1
    except (Exception, KeyboardInterrupt):
        # Exceções externas podem conter cabeçalhos ou respostas sensíveis.
        print(erro)
        return 1

    print("Sucesso. Item Sandbox criado e token salvo no cofre do Windows.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
