import { Fragment } from "react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { CHAVE_MOEDA } from "@/hooks/use-moeda";
import type { Moeda } from "@/lib/format";
import { routeTree } from "@/routeTree.gen";

// Mantém o layout e o seletor reais, sem carregar o documento e suas folhas de estilo.
Object.assign(routeTree.options, { shellComponent: Fragment });

afterEach(() => {
  cleanup();
  localStorage.removeItem(CHAVE_MOEDA);
});

async function abrir(url = "/alertas") {
  const history = createMemoryHistory({ initialEntries: [url] });
  const router = createRouter({ routeTree, history, context: { queryClient: new QueryClient() } });
  const tela = render(<RouterProvider router={router} />);
  const campo = await screen.findByRole<HTMLInputElement>("textbox", { name: /Limite por compra/ });
  return { ...tela, history, campo };
}

function digitar(campo: HTMLInputElement, texto: string) {
  campo.focus();
  fireEvent.change(campo, { target: { value: "" } });
  for (const tecla of texto) {
    fireEvent.change(campo, { target: { value: campo.value + tecla } });
  }
  expect(campo.value).toBe(texto);
}

function selecionar(moeda: Moeda) {
  const botao = screen.getAllByRole("button", { name: new RegExp(moeda + "$") })[0];
  if (!botao) throw new Error(`Seletor de ${moeda} ausente`);
  act(() => botao.focus());
  fireEvent.click(botao);
}

type Tela = Awaited<ReturnType<typeof abrir>>;

async function conferir({ campo, history }: Tela, moeda: Moeda, usd: number, quantidade: number) {
  await waitFor(() => {
    expect(history.location.search).toBe(`?limite=${usd}`);
    expect(campo).toHaveAccessibleName(`Limite por compra (${moeda})`);
    expect(campo.value).toBe(String(moeda === "BRL" ? usd * 5 : usd));
    expect(screen.getByText(`${quantidade} de 10 possíveis recorrências`)).toBeInTheDocument();
    expect(localStorage.getItem(CHAVE_MOEDA)).toBe(moeda);
  });
}

it.each([
  ["BRL", "3000", "USD", 600, 0],
  ["BRL", "3.000,00", "USD", 600, 0],
  ["USD", "600,00", "BRL", 600, 0],
  ["BRL", "500,00", "USD", 100, 4],
  ["USD", "100", "BRL", 100, 4],
] as const)("digita %s %s e troca imediatamente para %s", async (origem, texto, destino, usd, total) => {
  localStorage.setItem(CHAVE_MOEDA, origem);
  const tela = await abrir("/alertas?limite=300");
  digitar(tela.campo, texto);
  selecionar(destino);
  await conferir(tela, destino, usd, total);
  selecionar(origem);
  await conferir(tela, origem, usd, total);
});

it("mantém o limite após Enter, alternâncias repetidas e recarga da URL", async () => {
  const tela = await abrir();
  digitar(tela.campo, "3.000");
  fireEvent.keyDown(tela.campo, { key: "Enter" });
  expect(tela.campo).not.toHaveFocus();
  for (const moeda of ["USD", "BRL", "USD"] as const) {
    selecionar(moeda);
    await conferir(tela, moeda, 600, 0);
  }
  const url = tela.history.location.href;
  tela.unmount();
  await conferir(await abrir(url), "USD", 600, 0);
});

it("descarta texto inválido ao sair e mantém os atalhos em USD", async () => {
  const tela = await abrir("/alertas?limite=600");
  digitar(tela.campo, "abc");
  act(() => tela.campo.blur());
  await waitFor(() => expect(tela.campo.value).toBe("3000"));
  for (const [usd, total] of [[50, 6], [100, 4], [250, 4]] as const) {
    selecionar("BRL");
    const label = (usd * 5).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    fireEvent.click(screen.getByRole("button", { name: label }));
    await conferir(tela, "BRL", usd, total);
    selecionar("USD");
    await conferir(tela, "USD", usd, total);
  }
});
