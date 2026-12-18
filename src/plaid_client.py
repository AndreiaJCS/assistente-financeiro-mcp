"""Consultas à Plaid Sandbox. O módulo não persiste dados nem registra segredos."""

import json
import os
from contextlib import contextmanager

import plaid
from plaid.api.plaid_api import PlaidApi
from plaid.exceptions import ApiException
from plaid.model.accounts_balance_get_request import AccountsBalanceGetRequest
from plaid.model.accounts_get_request import AccountsGetRequest
from plaid.model.transactions_sync_request import TransactionsSyncRequest
from urllib3.exceptions import HTTPError

from . import token_manager


class PlaidClientError(RuntimeError):
    """Falha de consulta com mensagem sem dados sensíveis."""


@contextmanager
def _safe_operation():
    """Traduz erros externos sem repassar cabeçalhos, respostas ou credenciais."""
    try:
        yield
    except PlaidClientError:
        raise
    except (HTTPError, OSError):
        raise PlaidClientError("Falha de conexão com a Plaid Sandbox.") from None
    except ApiException as exc:
        if exc.status in (401, 403):
            raise PlaidClientError("A Plaid Sandbox recusou a autenticação ou o acesso.") from None
        raise PlaidClientError("A Plaid Sandbox retornou um erro na consulta.") from None
    except Exception:
        # Erros de validação do SDK também podem incluir o conteúdo da requisição.
        raise PlaidClientError("Falha ao preparar ou processar a consulta Plaid.") from None


def create_plaid_client() -> PlaidApi:
    """Configura o cliente da Plaid Sandbox com as credenciais do ambiente."""
    client_id = os.getenv("PLAID_CLIENT_ID", "").strip()
    secret = os.getenv("PLAID_SECRET", "").strip()
    if not client_id or not secret:
        raise PlaidClientError("Defina PLAID_CLIENT_ID e PLAID_SECRET no ambiente.")
    with _safe_operation():
        config = plaid.Configuration(
            host=plaid.Environment.Sandbox,
            api_key={"clientId": client_id, "secret": secret},
        )
        return PlaidApi(plaid.ApiClient(config))


@contextmanager
def _session():
    """Obtém o token somente para a consulta e fecha o cliente ao terminar."""
    with _safe_operation():
        api = create_plaid_client()
        try:
            try:
                token = token_manager.get_token()
            except token_manager.TokenStorageError:
                raise PlaidClientError("O cofre do Windows está indisponível.") from None
            if not token:
                raise PlaidClientError("Token da Plaid Sandbox ausente no cofre.")
            yield api, token
        finally:
            api.api_client.close()


def _accounts(response) -> dict:
    """Seleciona as contas e preserva saldos, moedas e valores indisponíveis."""
    return {"accounts": plaid.ApiClient.sanitize_for_serialization(response.accounts)}


def get_accounts() -> dict:
    """Retorna as contas e os cartões vinculados ao Item."""
    with _session() as (api, token):
        request = AccountsGetRequest(access_token=token)
        return _accounts(api.accounts_get(request, _request_timeout=30))


def get_balances() -> dict:
    """Consulta os saldos atualizados sem somar dívidas ao dinheiro disponível."""
    with _session() as (api, token):
        request = AccountsBalanceGetRequest(access_token=token)
        return _accounts(api.accounts_balance_get(request, _request_timeout=30))


def _pagination_changed(exc: ApiException) -> bool:
    """Reconhece apenas o erro que exige reiniciar a paginação."""
    try:
        body = json.loads(exc.body)
    except (ValueError, TypeError):
        return False
    return isinstance(body, dict) and body.get("error_code") == (
        "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION"
    )


def sync_transactions(cursor: str | None = None) -> dict:
    """Reúne as alterações de todas as páginas a partir do cursor informado.

    Se os dados mudarem durante a paginação, reinicia a consulta a partir
    do cursor original, com limite de três tentativas no total. O consumidor
    deve guardar next_cursor apenas após aplicar o lote completo.
    """
    with _session() as (api, token):
        for attempt in range(3):
            # Uma alteração entre páginas invalida o lote inteiro, inclusive o cursor parcial.
            changes = {"added": [], "modified": [], "removed": []}
            current = cursor
            seen = {cursor}
            try:
                while True:
                    options = {"cursor": current} if current else {}
                    request = TransactionsSyncRequest(access_token=token, **options)
                    page = api.transactions_sync(request, _request_timeout=30)
                    for field, records in changes.items():
                        # O SDK converte datas e enumerações em valores compatíveis com JSON.
                        records.extend(plaid.ApiClient.sanitize_for_serialization(
                            getattr(page, field)
                        ))
                    current = page.next_cursor
                    if not page.has_more:
                        return {**changes, "next_cursor": current}
                    if not current or current in seen:
                        raise PlaidClientError("Paginação interrompida por cursor inválido.")
                    seen.add(current)
            except ApiException as exc:
                if not _pagination_changed(exc):
                    raise
                if attempt == 2:
                    raise PlaidClientError(
                        "Transações alteradas durante a paginação. Repita a sincronização."
                    ) from None
