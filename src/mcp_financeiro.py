"""Servidor MCP para consultas financeiras na Plaid Sandbox via STDIO."""

import asyncio
import logging
import sys
from collections.abc import Callable
from typing import Any, TypedDict

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

from . import plaid_client

mcp = MCPServer("MCP Financeiro - Plaid Sandbox", log_level="WARNING")


class Contas(TypedDict):
    """Contas com os dados de saldo e moeda fornecidos pela Plaid."""

    accounts: list[dict[str, Any]]


class Transacoes(TypedDict):
    """Alterações de todas as páginas e cursor da próxima sincronização."""

    added: list[dict[str, Any]]
    modified: list[dict[str, Any]]
    removed: list[dict[str, Any]]
    next_cursor: str


async def _consultar(operacao: Callable[[], dict], alvo: str) -> dict:
    """Executa a consulta fora do laço de eventos e limita os detalhes dos erros."""
    try:
        # O cliente obtém o token no cofre. As ferramentas não o recebem como argumento.
        return await asyncio.to_thread(operacao)
    except plaid_client.PlaidClientError:
        raise ToolError(
            f"Falha ao consultar {alvo}. Verifique a configuração da Plaid Sandbox, "
            "o acesso ao cofre do Windows e a conexão."
        ) from None
    except Exception:
        # O texto original da exceção pode conter dados de uma requisição.
        raise ToolError(f"Erro interno ao consultar {alvo}. Tente novamente.") from None


@mcp.tool()
async def get_accounts() -> Contas:
    """Consulta as contas bancárias e os cartões vinculados ao Item da Plaid Sandbox."""
    return await _consultar(plaid_client.get_accounts, "contas e cartões")


@mcp.tool()
async def get_balances() -> Contas:
    """Consulta saldos atuais e disponíveis por conta. Em cartões, o saldo atual indica dívida."""
    return await _consultar(plaid_client.get_balances, "saldos")


@mcp.tool()
async def sync_transactions(cursor: str | None = None) -> Transacoes:
    """Retorna transações adicionadas, modificadas e removidas de todas as páginas.

    Omita cursor na primeira consulta. Após processar o lote, use next_cursor
    como cursor na próxima sincronização. O servidor não persiste o cursor.
    """
    return await _consultar(
        lambda: plaid_client.sync_transactions(cursor=cursor), "transações"
    )


def main() -> None:
    """Reserva stdout para o protocolo MCP e envia os logs para stderr."""
    logging.basicConfig(level=logging.WARNING, stream=sys.stderr, force=True)
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
