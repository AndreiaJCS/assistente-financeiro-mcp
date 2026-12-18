"""Testes isolados com um cofre simulado, sem acesso a credenciais reais."""

from unittest.mock import patch

import pytest

from src import token_manager as tm

FAKE = "access-sandbox-" + "ficticio"
KEY = ("assistente-financeiro-mcp/plaid/sandbox", "plaid-sandbox-access-token")


@pytest.fixture(autouse=True)
def backend():
    """Substitui a classe antes de qualquer chamada ao gerenciador."""
    with patch("keyring.backends.Windows.WinVaultKeyring") as mock:
        mock.priority = 5
        yield mock


def test_salvar(backend):
    tm.save_token(FAKE)
    backend.return_value.set_password.assert_called_once_with(*KEY, FAKE)


@pytest.mark.parametrize("value", [None, "", " ", "outro", "access-sandbox-", FAKE + " "])
def test_entrada_invalida(backend, value):
    with pytest.raises(ValueError):
        tm.save_token(value)
    backend.assert_not_called()


@pytest.mark.parametrize("value", [FAKE, None])
def test_recuperar(backend, value):
    vault = backend.return_value
    vault.get_password.return_value = value
    assert tm.get_token() == value
    vault.get_password.assert_called_once_with(*KEY)


@pytest.mark.parametrize("present", [True, False])
def test_excluir(backend, present):
    vault = backend.return_value
    vault.get_password.return_value = FAKE if present else None
    assert tm.delete_token() is present
    vault.get_password.assert_called_once_with(*KEY)
    if present:
        vault.delete_password.assert_called_once_with(*KEY)
    else:
        vault.delete_password.assert_not_called()


@pytest.mark.parametrize("operation", [lambda: tm.save_token(FAKE), tm.get_token, tm.delete_token])
def test_cofre_indisponivel(backend, operation):
    backend.priority = 0
    with pytest.raises(tm.TokenStorageError):
        operation()
    backend.assert_not_called()


@pytest.mark.parametrize("method,operation", [
    ("set_password", lambda: tm.save_token(FAKE)),
    ("get_password", tm.get_token),
    ("get_password", tm.delete_token),
    ("delete_password", tm.delete_token),
])
def test_falha_sem_expor_detalhes(backend, method, operation):
    vault = backend.return_value
    vault.get_password.return_value = FAKE
    getattr(vault, method).side_effect = OSError(FAKE)
    with pytest.raises(tm.TokenStorageError) as error:
        operation()
    assert FAKE not in str(error.value)
    assert error.value.__suppress_context__
