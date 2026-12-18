import { describe, expect, it } from "vitest";
import { responder } from "@/lib/assistant";
import { alertasDeRecorrencia, contasDoGrupo, dados, indicadores, ultimoMesCompleto } from "@/lib/finance";

describe("indicadores calculados a partir do JSON", () => {
  it("soma apenas conta corrente e poupança nos saldos", () => {
    expect(indicadores.saldoAtual).toBe(320);
    expect(indicadores.saldoDisponivel).toBe(300);
  });

  it("conta só compras efetivadas como despesa, sem dupla contabilização", () => {
    expect(indicadores.totalDespesas).toBe(6587.88);
    expect(indicadores.quantidadeDespesas).toBe(30);
  });

  it("soma as dívidas de cartões, empréstimos e financiamentos", () => {
    expect(indicadores.totalDividas).toBe(163705.89);
    expect(indicadores.dividasCartoes).toBe(5430);
  });

  it("mantém as 14 contas e as 48 transações", () => {
    expect(indicadores.totalContas).toBe(14);
    expect(indicadores.transacoes).toBe(48);
    expect(contasDoGrupo("bancarias")).toHaveLength(6);
  });

  it("preserva valores ausentes como null", () => {
    const cd = dados.contas.find((c) => c.nome === "Plaid CD");
    expect(cd?.saldo_disponivel).toBeNull();
  });

  it("usa novembro como último mês completo", () => {
    expect(ultimoMesCompleto?.mes).toBe("2026-11");
  });
});

describe("alertas de possíveis recorrências", () => {
  it("destaca apenas valores acima do limite em USD", () => {
    const acima = alertasDeRecorrencia(100).filter((a) => a.acimaDoLimite);
    expect(acima.map((a) => a.estabelecimento).sort()).toEqual([
      "KFC",
      "Madison Bicycle Shop",
      "Tectra Inc",
      "United Airlines",
    ]);
    expect(alertasDeRecorrencia(500).filter((a) => a.acimaDoLimite)).toHaveLength(0);
    expect(alertasDeRecorrencia(50).filter((a) => a.acimaDoLimite)).toHaveLength(6);
  });

  it("nunca trata recorrência como assinatura confirmada", () => {
    expect(alertasDeRecorrencia(0).every((a) => a.confirmada === null)).toBe(true);
  });
});

describe("assistente local", () => {
  it.each([
    ["Qual é meu saldo disponível?", "saldo"],
    ["Onde estou gastando mais?", "categorias"],
    ["Quais são minhas principais dívidas?", "dividas"],
    ["Quais são meus gastos recorrentes?", "recorrentes"],
    ["Quanto gastei no último mês completo?", "ultimo_mes"],
    ["Como posso economizar?", "economizar"],
    ["Quais são meus três principais padrões de gastos?", "padroes"],
    ["Qual é a minha renda?", "renda"],
    ["Qual a previsão do tempo amanhã?", "desconhecida"],
  ])("%s → %s", (pergunta, intencao) => {
    expect(responder(pergunta).intencao).toBe(intencao);
  });

  it("responde com os valores do JSON", () => {
    expect(responder("Qual é meu saldo disponível?", "USD").texto).toContain("300,00");
    expect(responder("Quanto gastei no último mês completo?", "USD").texto).toContain("2.195,96");
    expect(responder("Quais são minhas principais dívidas?", "USD").texto).toContain("163.705,89");
  });

  it("separa o total dos meses completos das quinzenas no terceiro padrão", () => {
    const terceiro = responder("Quais são meus três principais padrões de gastos?", "USD").itens?.[2]?.valor ?? "";
    const limpo = terceiro.replace(/\u00a0/g, " ");
    expect(limpo).toContain("Total de despesas dos meses completos: US$ 4.391,92");
    expect(limpo).toContain("Primeira quinzena: US$ 379,26 (8,64%)");
    expect(limpo).toContain("Segunda quinzena: US$ 4.012,66 (91,36%)");
  });

  it("informa quando o mês não tem dados", () => {
    expect(responder("Quanto gastei em março?").intencao).toBe("mes_sem_dados");
  });
});
