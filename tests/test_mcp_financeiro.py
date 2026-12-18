"""Testes do servidor MCP sem acesso à Plaid nem ao cofre do Windows."""

import asyncio
import sys
from pathlib import Path
from unittest.mock import Mock

import pytest
from mcp import ClientSession, StdioServerParameters, stdio_client
from mcp.server.mcpserver.exceptions import ToolError

from src import mcp_financeiro as server

TOOLS = {"get_accounts", "get_balances", "sync_transactions"}
NAME = "MCP Financeiro - Plaid Sandbox"


@pytest.fixture(autouse=True)
def client(monkeypatch):
    """Substitui todas as consultas financeiras antes de executar ferramentas."""
    mocks = {}
    for name in TOOLS:
        mocks[name] = Mock()
        monkeypatch.setattr(server.plaid_client, name, mocks[name])
    return mocks


def test_registro():
    tools = asyncio.run(server.mcp.list_tools())
    assert server.mcp.name == NAME
    assert {tool.name for tool in tools} == TOOLS
    for tool in tools:
        assert tool.description
        expected = {"cursor"} if tool.name == "sync_transactions" else set()
        assert set(tool.input_schema["properties"]) == expected


@pytest.mark.parametrize("name,args,result", [
    ("get_accounts", {}, {"accounts": [{"type": "credit"}]}),
    ("get_balances", {}, {"accounts": [{"balances": {"current": 12, "available": None}}]}),
    ("sync_transactions", {}, {"added": [], "modified": [], "removed": [], "next_cursor": "a"}),
    ("sync_transactions", {"cursor": "a"}, {
        "added": [{"amount": 1}], "modified": [], "removed": [], "next_cursor": "b"
    }),
])
def test_execucao(client, name, args, result, capsys):
    client[name].return_value = result
    response = asyncio.run(server.mcp.call_tool(name, args))
    assert response.structured_content == result
    if name == "sync_transactions":
        client[name].assert_called_once_with(cursor=args.get("cursor"))
    else:
        client[name].assert_called_once_with()
    assert not capsys.readouterr().out


@pytest.mark.parametrize("name", sorted(TOOLS))
@pytest.mark.parametrize("failure,message", [
    (server.plaid_client.PlaidClientError, "Falha ao consultar"),
    (RuntimeError, "Erro interno"),
])
def test_erros(client, name, failure, message, capsys, caplog):
    client[name].side_effect = failure("detalhe-confidencial-ficticio")
    with pytest.raises(ToolError, match=message) as error:
        asyncio.run(server.mcp.call_tool(name, {}))
    output = capsys.readouterr()
    assert not output.out
    assert "detalhe-confidencial-ficticio" not in str(error.value) + output.err + caplog.text


def test_stdio():
    """Valida o protocolo em outro processo, apenas inicializando e listando ferramentas."""
    async def verificar():
        params = StdioServerParameters(
            command=sys.executable, args=["-B", "-m", "src.mcp_financeiro"],
            cwd=str(Path(__file__).resolve().parents[1]),
        )
        async with stdio_client(params) as (read, write):
            async with ClientSession(read, write) as session:
                info = await session.initialize()
                assert info.server_info.name == NAME
                tools = await session.list_tools()
                assert {tool.name for tool in tools.tools} == TOOLS

    asyncio.run(asyncio.wait_for(verificar(), timeout=30))
