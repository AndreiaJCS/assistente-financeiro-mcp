import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { CHAVE_MOEDA, definirMoeda, useMoeda } from "@/hooks/use-moeda";
import { responder } from "@/lib/assistant";
import {
  alertasDeRecorrencia,
  CONVENCAO_SINAIS,
  dados,
  indicadores,
  LIMITE_ALERTA_PADRAO,
  ORIENTACAO_DIVIDAS,
} from "@/lib/finance";
import {
  avisoDaMoeda,
  converter,
  formatarEixo,
  formatarMoeda,
  formatarPercentual,
  interpretarValor,
  limiteDigitadoParaUSD,
  limiteParaCampo,
  MOEDA_PADRAO,
  NAO_INFORMADO,
  paraUSD,
  TAXA_USD_BRL,
} from "@/lib/format";

const limpo = (texto: string) => texto.replace(/\u00a0/g, " ");

describe("conversão monetária demonstrativa", () => {
  it("usa a taxa fixa de US$ 1,00 = R$ 5,00 e BRL como padrão", () => {
    expect(TAXA_USD_BRL).toBe(5);
    expect(MOEDA_PADRAO).toBe("BRL");
    expect(converter(1, "BRL")).toBe(5);
    expect(converter(1, "USD")).toBe(1);
  });

  it("converte os indicadores do painel para BRL", () => {
    expect(limpo(formatarMoeda(indicadores.saldoAtual, "BRL"))).toBe("R$ 1.600,00");
    expect(limpo(formatarMoeda(indicadores.saldoDisponivel, "BRL"))).toBe("R$ 1.500,00");
    expect(limpo(formatarMoeda(indicadores.totalDespesas, "BRL"))).toBe("R$ 32.939,40");
    expect(limpo(formatarMoeda(indicadores.totalDividas, "BRL"))).toBe("R$ 818.529,45");
  });

  it("mantém os valores originais em USD", () => {
    expect(limpo(formatarMoeda(indicadores.saldoAtual, "USD"))).toBe("US$ 320,00");
    expect(limpo(formatarMoeda(indicadores.totalDespesas, "USD"))).toBe("US$ 6.587,88");
    expect(limpo(formatarMoeda(indicadores.totalDividas, "USD"))).toBe("US$ 163.705,89");
    // A base não é alterada pela conversão.
    expect(indicadores.saldoAtual).toBe(320);
    expect(dados.metadados.moeda).toBe("USD");
  });

  it("não transforma valores ausentes em zero nem converte percentuais", () => {
    expect(formatarMoeda(null, "BRL")).toBe(NAO_INFORMADO);
    expect(formatarMoeda(null, "USD")).toBe(NAO_INFORMADO);
    expect(formatarPercentual(91.36)).toBe("91,36%");
  });

  it("formata os eixos dos gráficos na moeda selecionada", () => {
    expect(limpo(formatarEixo(2000, "BRL"))).toBe("R$ 10.000");
    expect(limpo(formatarEixo(2000, "USD"))).toBe("US$ 2.000");
  });

  it("informa a origem dos valores em cada moeda", () => {
    expect(avisoDaMoeda("BRL", "Plaid Sandbox")).toBe(
      "Dados fictícios da Plaid Sandbox. Conversão demonstrativa: US$ 1,00 = R$ 5,00. Não representa uma cotação de mercado.",
    );
    expect(avisoDaMoeda("USD", "Plaid Sandbox")).toContain("moeda original (USD)");
  });
});

describe("limites dos alertas entre moedas", () => {
  it("preserva o valor econômico do limite ao alternar", () => {
    expect(converter(LIMITE_ALERTA_PADRAO, "BRL")).toBe(500);
    expect(paraUSD(500, "BRL")).toBe(LIMITE_ALERTA_PADRAO);
    expect(paraUSD(100, "USD")).toBe(100);
    expect(converter(paraUSD(333, "BRL"), "BRL")).toBe(333);
  });

  it("destaca os mesmos alertas com o limite digitado em BRL ou em USD", () => {
    const nomes = (limiteUSD: number) =>
      alertasDeRecorrencia(limiteUSD)
        .filter((a) => a.acimaDoLimite)
        .map((a) => a.estabelecimento);
    expect(nomes(paraUSD(500, "BRL"))).toEqual(nomes(100));
    expect(nomes(paraUSD(250, "BRL"))).toEqual(nomes(50));
    expect(nomes(paraUSD(2500, "BRL"))).toHaveLength(0);
  });
});

describe("limite personalizado dos alertas: conversão bidirecional", () => {
  const destacados = (limiteUSD: number) =>
    alertasDeRecorrencia(limiteUSD).filter((a) => a.acimaDoLimite).length;

  it.each([
    ["3000", 600],
    ["3.000,00", 600],
    ["R$ 3.000,00", 600],
    ["500", 100],
    ["500,00", 100],
  ])("R$ %s digitado em BRL é guardado como US$ %d", (texto, emUSD) => {
    expect(limiteDigitadoParaUSD(texto, "BRL")).toBe(emUSD);
  });

  it.each([
    ["600", 600, "3000"],
    ["600,00", 600, "3000"],
    ["100", 100, "500"],
  ])("US$ %s digitado em USD é guardado sem conversão e aparece como R$ %s em BRL", (texto, emUSD, emBRL) => {
    expect(limiteDigitadoParaUSD(texto, "USD")).toBe(emUSD);
    expect(limiteParaCampo(emUSD, "BRL")).toBe(emBRL);
  });

  it("mostra o limite guardado em USD convertido uma única vez em cada moeda", () => {
    expect(limiteParaCampo(600, "USD")).toBe("600");
    expect(limiteParaCampo(600, "BRL")).toBe("3000");
    expect(limpo(formatarMoeda(600, "BRL"))).toBe("R$ 3.000,00");
    expect(limpo(formatarMoeda(600, "USD"))).toBe("US$ 600,00");
    expect(limpo(formatarMoeda(100, "BRL"))).toBe("R$ 500,00");
  });

  it("não acumula conversões ao alternar várias vezes entre as moedas", () => {
    let limiteUSD = limiteDigitadoParaUSD("3000", "BRL") ?? Number.NaN;
    for (let i = 0; i < 5; i++) {
      expect(limiteParaCampo(limiteUSD, "USD")).toBe("600");
      expect(limiteParaCampo(limiteUSD, "BRL")).toBe("3000");
      // Reaplicar o que o campo mostra não muda o limite guardado.
      limiteUSD = limiteDigitadoParaUSD(limiteParaCampo(limiteUSD, "BRL"), "BRL") ?? Number.NaN;
      expect(limiteUSD).toBe(600);
    }
    expect(limiteDigitadoParaUSD(limiteParaCampo(33.33, "BRL"), "BRL")).toBe(33.33);
    expect(limiteParaCampo(limiteDigitadoParaUSD("333,33", "BRL") ?? 0, "BRL")).toBe("333,33");
  });

  it("mantém a quantidade de alertas destacados em limites equivalentes", () => {
    for (const [brl, usd] of [["3000", "600"], ["500", "100"], ["250", "50"], ["1250", "250"]] as const) {
      const viaBRL = limiteDigitadoParaUSD(brl, "BRL") ?? Number.NaN;
      const viaUSD = limiteDigitadoParaUSD(usd, "USD") ?? Number.NaN;
      expect(viaBRL).toBe(viaUSD);
      expect(destacados(viaBRL)).toBe(destacados(viaUSD));
    }
    expect(destacados(limiteDigitadoParaUSD("500", "BRL") ?? 0)).toBe(4);
    expect(destacados(limiteDigitadoParaUSD("3000", "BRL") ?? 0)).toBe(0);
  });

  it("ignora textos inválidos em vez de tratá-los como zero", () => {
    expect(interpretarValor("")).toBeNull();
    expect(interpretarValor("abc")).toBeNull();
    expect(interpretarValor("-5")).toBeNull();
    expect(interpretarValor("0")).toBe(0);
    expect(interpretarValor("99.90")).toBe(99.9);
    expect(interpretarValor("1.234.567,89")).toBe(1234567.89);
  });
});

describe("textos explicativos sobre transações", () => {
  it("diferencia a convenção da Plaid da apresentação na interface", () => {
    expect(CONVENCAO_SINAIS).toBe(
      "Nos dados originais da Plaid, valores positivos representam saídas e valores negativos representam entradas. Na interface da aplicação, as saídas são apresentadas com sinal negativo e as entradas com sinal positivo, facilitando a interpretação financeira.",
    );
  });

  it("preserva as orientações sobre dívidas e limites de crédito do JSON", () => {
    expect(ORIENTACAO_DIVIDAS).toBe(
      "Saldos de cartões e empréstimos representam dívidas. Os valores disponíveis nessas contas representam crédito.",
    );
    expect(dados.metadados.convencao_valores).toContain(ORIENTACAO_DIVIDAS);
  });
});

describe("assistente na moeda selecionada", () => {
  it("responde em BRL por padrão", () => {
    expect(limpo(responder("Qual é meu saldo disponível?").texto)).toContain("R$ 1.500,00");
    expect(limpo(responder("Quais são minhas principais dívidas?").texto)).toContain("R$ 818.529,45");
    expect(limpo(responder("Quanto gastei no total?", "BRL").texto)).toContain("R$ 32.939,40");
  });

  it("responde em USD quando selecionado", () => {
    const texto = limpo(responder("Qual é meu saldo disponível?", "USD").texto);
    expect(texto).toContain("US$ 300,00");
    expect(texto).not.toContain("R$ 1.500,00");
  });

  it("converte os três padrões de gastos sem alterar percentuais e quantidades", () => {
    const itens = responder("Quais são meus três principais padrões de gastos?", "BRL").itens ?? [];
    expect(itens).toHaveLength(3);
    expect(limpo(itens[0]?.valor ?? "")).toBe("R$ 30.420,90 · 92,35% das despesas");
    expect(limpo(itens[1]?.valor ?? "")).toBe("R$ 30.000,00 · 91,08% das despesas");
    const terceiro = limpo(itens[2]?.valor ?? "");
    expect(terceiro).toContain("Total de despesas dos meses completos: R$ 21.959,60");
    expect(terceiro).toContain("Primeira quinzena: R$ 1.896,30 (8,64%)");
    expect(terceiro).toContain("Segunda quinzena: R$ 20.063,30 (91,36%)");
  });

  it("mantém quantidades iguais nas duas moedas", () => {
    const compras = (moeda: "BRL" | "USD") =>
      responder("Quanto gastei no último mês completo?", moeda).itens?.[1]?.valor;
    expect(compras("BRL")).toBe(compras("USD"));
  });
});

describe("alternância de moeda", () => {
  beforeEach(() => localStorage.clear());

  it("começa em BRL, alterna para USD e guarda a preferência", () => {
    const { result } = renderHook(() => useMoeda());
    expect(result.current.moeda).toBe("BRL");
    expect(limpo(result.current.fmt(320))).toBe("R$ 1.600,00");

    act(() => definirMoeda("USD"));
    expect(result.current.moeda).toBe("USD");
    expect(limpo(result.current.fmt(320))).toBe("US$ 320,00");
    expect(localStorage.getItem(CHAVE_MOEDA)).toBe("USD");

    // Uma nova leitura (como após recarregar) mantém a escolha.
    expect(renderHook(() => useMoeda()).result.current.moeda).toBe("USD");

    act(() => definirMoeda("BRL"));
    expect(result.current.moeda).toBe("BRL");
  });
});
