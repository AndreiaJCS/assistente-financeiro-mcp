"""Gerencia o token da Plaid Sandbox no Gerenciador de Credenciais do Windows."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from keyring.backends.Windows import WinVaultKeyring

SERVICE = "assistente-financeiro-mcp/plaid/sandbox"
ACCOUNT = "plaid-sandbox-access-token"


class TokenStorageError(RuntimeError):
    """Indica falha no acesso ao cofre ou na operação solicitada."""


@contextmanager
def _vault() -> Iterator["WinVaultKeyring"]:
    """Usa exclusivamente o cofre do Windows e oculta detalhes de erros externos."""
    try:
        # A importação local permite tratar a ausência das dependências do Windows.
        from keyring.backends.Windows import WinVaultKeyring

        # A propriedade priority verifica as dependências do Windows.
        if WinVaultKeyring.priority <= 0:
            raise RuntimeError
        yield WinVaultKeyring()
    except Exception:
        # Mensagens do provedor podem conter dados sensíveis.
        raise TokenStorageError(
            "Falha ao usar o Gerenciador de Credenciais do Windows."
        ) from None


def save_token(token: str) -> None:
    """Salva ou substitui o token. Rejeita entradas inválidas antes de abrir o cofre."""
    # O prefixo evita misturar ambientes, mas não comprova a validade na Plaid.
    prefix = "access-sandbox-"
    if (not isinstance(token, str) or not token.startswith(prefix)
            or len(token) == len(prefix) or any(c.isspace() for c in token)):
        raise ValueError("Informe um token de acesso da Plaid Sandbox.")
    with _vault() as vault:
        vault.set_password(SERVICE, ACCOUNT, token)


def get_token() -> str | None:
    """Retorna o token ou None se ausente. Falhas do cofre geram TokenStorageError."""
    with _vault() as vault:
        return vault.get_password(SERVICE, ACCOUNT)


def delete_token() -> bool:
    """Retorna True se excluiu o registro local ou False se ele já estava ausente."""
    with _vault() as vault:
        # Verificar a ausência evita confundi-la com uma falha de exclusão.
        if vault.get_password(SERVICE, ACCOUNT) is None:
            return False
        vault.delete_password(SERVICE, ACCOUNT)
        return True
