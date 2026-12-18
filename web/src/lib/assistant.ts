// Assistente local: interpreta perguntas por intenções e palavras-chave e responde
// somente com consultas e cálculos sobre o JSON. Não usa serviços externos.
import {
  contasDoGrupo,
  dados,
  ehDivida,
  GRUPOS_CONTA,
  indicadores,
  mesCompleto,
  mesesParciais,
  ultimoMesCompleto,
} from "./finance";
import {
  formatarData,
  avisoDaMoeda,
  formatarMoeda,
  formatarPercentual,
  MOEDA_ORIGINAL,
  MOEDA_PADRAO,
  nomeDoMes,
  normalizar,
  type Moeda,
} from "./format";

// Moeda da resposta em montagem. responder() é síncrona e a define antes de qualquer cálculo.
let moedaAtual: Moeda = MOEDA_PADRAO;
const fmt = (valorUSD: number | null | undefined) => formatarMoeda(valorUSD, moedaAtual);

export interface Resposta {
  /** Identificador da intenção reconhecida (útil para testes). */
  intencao: string;
  texto: string;
  itens?: { rotulo: string; valor: string }[];
  observacao?: string;
}

export const SUGESTOES = [
  "Qual é meu saldo disponível?",
  "Onde estou gastando mais?",
  "Quais são minhas principais dívidas?",
  "Quais são meus gastos recorrentes?",
  "Quanto gastei no último mês completo?",
  "Como posso economizar?",
  "Quais são meus três principais padrões de gastos?",
];

const { metadados, resumo_financeiro: resumo } = dados;
const periodo = `${formatarData(metadados.periodo_analisado.inicio)} a ${formatarData(metadados.periodo_analisado.fim)}`;

const limitacao = (trecho: string) =>
  dados.limitacoes.find((l) => normalizar(l).includes(normalizar(trecho)));

const NOMES_MESES: Record<string, string> = {
  janeiro: "01",
  fevereiro: "02",
  marco: "03",
  abril: "04",
  maio: "05",
  junho: "06",
  julho: "07",
  agosto: "08",
  setembro: "09",
  outubro: "10",
  novembro: "11",
  dezembro: "12",
};

/** Termos que apontam para cada categoria de despesa do JSON. */
const TERMOS_CATEGORIA: Record<string, string[]> = {
  "Alimentação e bebidas": ["alimentacao", "comida", "restaurante", "bebida", "lanche", "cafe"],
  Transporte: ["transporte", "locomocao", "corrida"],
  "Moradia e serviços essenciais": ["moradia", "casa", "aluguel", "servicos essenciais"],
  Viagens: ["viagem", "viagens", "passagem", "passagens"],
  "Mercadorias em geral": ["mercadoria", "mercadorias"],
  "Cuidados pessoais": ["cuidados pessoais", "cuidado pessoal", "academia"],
};

function respostaSaldo(somenteDisponivel: boolean): Resposta {
  const itens = [
    { rotulo: "Saldo disponível", valor: fmt(indicadores.saldoDisponivel) },
    { rotulo: "Saldo atual", valor: fmt(indicadores.saldoAtual) },
  ];
  const obs = limitacao("data de referência");
  return {
    intencao: "saldo",
    texto: somenteDisponivel
      ? `Seu saldo disponível em conta corrente e poupança é de ${fmt(indicadores.saldoDisponivel)}.`
      : `Em conta corrente e poupança, seu saldo atual é de ${fmt(indicadores.saldoAtual)} e o disponível é de ${fmt(indicadores.saldoDisponivel)}.`,
    itens: somenteDisponivel ? itens : itens.reverse(),
    observacao: `Limites de crédito não entram nesse valor, pois não são recursos próprios.${obs ? ` ${obs}` : ""}`,
  };
}

function respostaCategorias(): Resposta {
  const lista = dados.despesas_por_categoria;
  const [primeira, segunda] = lista;
  return {
    intencao: "categorias",
    texto:
      primeira && segunda
        ? `Sua maior categoria de despesa é ${primeira.categoria}, com ${fmt(primeira.total)} (${formatarPercentual(primeira.percentual)} do total), seguida de ${segunda.categoria}, com ${fmt(segunda.total)}. O total de despesas no período é de ${fmt(indicadores.totalDespesas)}.`
        : "Não há despesas por categoria nos dados disponíveis.",
    itens: lista.map((c) => ({
      rotulo: c.categoria,
      valor: `${fmt(c.total)} · ${formatarPercentual(c.percentual)}`,
    })),
    observacao: `Período analisado: ${periodo}. ${metadados.criterio_despesas}`,
  };
}

function respostaDividas(): Resposta {
  const contas = dados.contas.filter(ehDivida).sort((a, b) => b.saldo_atual - a.saldo_atual);
  const maior = contas[0];
  return {
    intencao: "dividas",
    texto: `Suas dívidas somam ${fmt(indicadores.totalDividas)}: ${fmt(indicadores.dividasEmprestimos)} em empréstimos e financiamentos e ${fmt(indicadores.dividasCartoes)} em cartões de crédito.${maior ? ` A maior é ${maior.nome} (${maior.subtipo}), com ${fmt(maior.saldo_atual)}.` : ""}`,
    itens: contas.map((c) => ({
      rotulo: `${c.nome} · ${c.subtipo}`,
      valor: fmt(c.saldo_atual),
    })),
    observacao: "Limites e crédito disponível dessas contas não são recursos próprios.",
  };
}

function respostaLimites(): Resposta {
  const contas = dados.contas.filter((c) => c.limite_credito !== null);
  return {
    intencao: "limites",
    texto: `Os dados trazem ${contas.length} contas com limite de crédito: ${fmt(resumo.limites_credito.cartoes)} em cartões e ${fmt(resumo.limites_credito.linha_com_garantia_imobiliaria)} na linha de crédito com garantia imobiliária.`,
    itens: contas.map((c) => ({
      rotulo: c.nome,
      valor: `Limite ${fmt(c.limite_credito)} · Usado ${fmt(c.saldo_atual)} · Crédito disponível ${fmt(c.saldo_disponivel)}`,
    })),
    observacao: "Limite de crédito é dívida potencial, não recurso próprio.",
  };
}

function respostaRecorrentes(): Resposta {
  const lista = [...dados.possiveis_despesas_recorrentes].sort(
    (a, b) => b.valor_individual - a.valor_individual,
  );
  const altos = lista.filter((r) => r.valor_individual >= 500);
  return {
    intencao: "recorrentes",
    texto: `Identifiquei ${lista.length} possíveis despesas recorrentes, todas com intervalo aproximado de 30 dias. As de maior valor são ${altos.map((r) => r.estabelecimento).join(", ")}, com ${fmt(altos[0]?.valor_individual)} por compra.`,
    itens: lista.map((r) => ({
      rotulo: `${r.estabelecimento} · ${r.quantidade} ocorrências`,
      valor: `${fmt(r.valor_individual)} por compra · total ${fmt(r.total)}`,
    })),
    observacao:
      limitacao("recorrências") ??
      "São possíveis recorrências; nenhuma está confirmada como assinatura.",
  };
}

function respostaUltimoMes(): Resposta {
  const m = ultimoMesCompleto;
  if (!m) {
    return {
      intencao: "ultimo_mes",
      texto: "Não há um mês completo no período analisado para responder a essa pergunta.",
    };
  }
  const variacao = m.variacao_percentual_mes_completo_anterior;
  return {
    intencao: "ultimo_mes",
    texto: `No último mês completo, ${nomeDoMes(m.mes)}, você gastou ${fmt(m.total)} em ${m.quantidade} compras, com valor médio de ${fmt(m.ticket_medio)}.${variacao !== null ? ` A variação em relação ao mês completo anterior foi de ${formatarPercentual(variacao)}.` : ""}`,
    itens: [
      { rotulo: "Total de despesas", valor: fmt(m.total) },
      { rotulo: "Compras", valor: String(m.quantidade) },
      { rotulo: "Valor médio por compra", valor: fmt(m.ticket_medio) },
    ],
    observacao: `${mesesParciais.map((p) => nomeDoMes(p.mes)).join(" e ")} têm cobertura parcial e não são comparados diretamente com meses completos.`,
  };
}

function respostaMes(numero: string): Resposta {
  const m = dados.evolucao_mensal.find((e) => e.mes.endsWith(`-${numero}`));
  if (!m) {
    return {
      intencao: "mes_sem_dados",
      texto: `Não há dados para esse mês. O período analisado vai de ${periodo}.`,
    };
  }
  const completo = mesCompleto(m);
  return {
    intencao: "mes",
    texto: `Em ${nomeDoMes(m.mes)}, as despesas somaram ${fmt(m.total)} em ${m.quantidade} compras.`,
    itens: [
      { rotulo: "Total de despesas", valor: fmt(m.total) },
      { rotulo: "Compras", valor: String(m.quantidade) },
      { rotulo: "Valor médio por compra", valor: fmt(m.ticket_medio) },
      { rotulo: "Cobertura", valor: completo ? "Mês completo" : "Mês parcial" },
    ],
    ...(completo
      ? {}
      : {
          observacao:
            "Este mês tem cobertura parcial: o total não representa o mês inteiro e não deve ser comparado com meses completos.",
        }),
  };
}

function respostaEconomizar(): Resposta {
  const semRenda = limitacao("renda");
  return {
    intencao: "economizar",
    texto: "Com base na análise dos dados disponíveis, estas são as recomendações de organização financeira:",
    itens: dados.recomendacoes_financeiras.map((r, i) => ({ rotulo: `${i + 1}.`, valor: r })),
    ...(semRenda ? { observacao: `${semRenda} Por isso, não é possível indicar uma meta de economia em valor.` } : {}),
  };
}

function respostaPadroes(): Resposta {
  return {
    intencao: "padroes",
    texto: `A análise identificou ${dados.padroes_de_gastos.length} padrões principais de gastos:`,
    itens: dados.padroes_de_gastos.map((p, i) => {
      // Com quinzenas, o total é o dos meses completos, e não o da segunda quinzena.
      const quinzenas: [string, { total: number; percentual: number } | undefined][] = [
        ["Primeira quinzena", p.primeira_quinzena],
        ["Segunda quinzena", p.segunda_quinzena],
      ];
      const temQuinzenas = quinzenas.some(([, q]) => q !== undefined);
      const partes = [
        temQuinzenas
          ? `Total de despesas dos meses completos: ${fmt(p.total)}`
          : `${fmt(p.total)}`,
      ];
      if (p.percentual !== undefined) partes.push(`${formatarPercentual(p.percentual)} das despesas`);
      for (const [nome, q] of quinzenas) {
        if (q) partes.push(`${nome}: ${fmt(q.total)} (${formatarPercentual(q.percentual)})`);
      }
      return { rotulo: `${i + 1}. ${p.descricao}`, valor: partes.join(" · ") };
    }),
    observacao: limitacao("sazonalidade") ?? "",
  };
}

function respostaRenda(): Resposta {
  const entradas = resumo.por_tipo.filter((t) => t.total !== null && t.total < 0);
  return {
    intencao: "renda",
    texto: `Não há informações suficientes para responder sobre renda: nenhuma receita foi identificada nas ${indicadores.transacoes} transações do período. Por isso, também não é possível calcular taxa de poupança.`,
    itens: entradas.map((t) => ({
      rotulo: `${t.tipo} · ${t.quantidade} lançamentos`,
      valor: fmt(t.total === null ? null : Math.abs(t.total)),
    })),
    observacao:
      "As entradas listadas são transferências e créditos, não classificados como receita. Não há confirmação de estorno para os créditos de viagens.",
  };
}

function respostaInvestimentos(): Resposta {
  const contas = contasDoGrupo("investimentos");
  const total = contas.reduce((a, c) => a + c.saldo_atual, 0);
  return {
    intencao: "investimentos",
    texto: `Você tem ${contas.length} contas de investimento, com saldo atual somado de ${fmt(Math.round(total * 100) / 100)}.`,
    itens: contas.map((c) => ({ rotulo: `${c.nome} · ${c.subtipo}`, valor: fmt(c.saldo_atual) })),
    observacao: "O saldo disponível dessas contas não foi informado nos dados.",
  };
}

function respostaContas(): Resposta {
  return {
    intencao: "contas",
    texto: `Os dados trazem ${indicadores.totalContas} contas, das quais ${indicadores.contasBancarias} são contas bancárias de depósito.`,
    itens: GRUPOS_CONTA.map((g) => ({
      rotulo: g.titulo,
      valor: `${contasDoGrupo(g.id).length} ${contasDoGrupo(g.id).length === 1 ? "conta" : "contas"}`,
    })),
  };
}

function respostaTransacoes(): Resposta {
  return {
    intencao: "transacoes",
    texto: `Foram analisadas ${indicadores.transacoes} transações entre ${periodo}: ${resumo.efetivadas} efetivadas e ${resumo.pendentes} pendentes.`,
    itens: resumo.por_tipo.map((t) => ({
      rotulo: `${t.tipo} · ${t.quantidade}`,
      valor: fmt(t.total),
    })),
    observacao: metadados.convencao_valores,
  };
}

function respostaTotalDespesas(): Resposta {
  return {
    intencao: "total_despesas",
    texto: `No período de ${periodo}, suas despesas somaram ${fmt(indicadores.totalDespesas)} em ${indicadores.quantidadeDespesas} compras.`,
    itens: dados.evolucao_mensal.map((m) => ({
      rotulo: `${nomeDoMes(m.mes)}${mesCompleto(m) ? "" : " (parcial)"}`,
      valor: fmt(m.total),
    })),
    observacao: metadados.criterio_despesas,
  };
}

function respostaPeriodo(): Resposta {
  return {
    intencao: "periodo",
    texto:
      moedaAtual === MOEDA_ORIGINAL
        ? `Os dados cobrem o período de ${periodo} e estão em ${metadados.moeda}, a moeda original. Os valores são exibidos sem conversão.`
        : `Os dados cobrem o período de ${periodo} e estão originalmente em ${metadados.moeda}. Os valores são exibidos em ${moedaAtual}. ${avisoDaMoeda(moedaAtual, `${metadados.fonte} ${metadados.ambiente}`)}`,
    itens: [
      { rotulo: "Fonte", valor: `${metadados.fonte} ${metadados.ambiente}` },
      { rotulo: "Moeda original", valor: metadados.moeda },
      { rotulo: "Moeda de exibição", valor: moedaAtual },
      { rotulo: "Data de referência dos saldos", valor: metadados.data_consulta_saldos ?? "Não informada" },
    ],
  };
}

function respostaLimitacoes(): Resposta {
  return {
    intencao: "limitacoes",
    texto: "Estes são os limites dos dados utilizados nesta demonstração:",
    itens: dados.limitacoes.map((l, i) => ({ rotulo: `${i + 1}.`, valor: l })),
  };
}

function respostaAjuda(): Resposta {
  return {
    intencao: "ajuda",
    texto:
      "Olá! Posso responder sobre saldos, contas, dívidas, limites de crédito, despesas por categoria, mês ou estabelecimento, possíveis gastos recorrentes, padrões de gastos e recomendações de organização financeira.",
    observacao: "Respondo apenas com base nos dados fictícios desta demonstração.",
  };
}

/** Mensagem inicial do chat, com a moeda em que os valores serão exibidos. */
export function boasVindas(moeda: Moeda = MOEDA_PADRAO): Resposta {
  return {
    intencao: "boas_vindas",
    texto:
      "Olá! Sou o assistente do Finanças Inteligentes. Pergunte sobre saldos, contas, dívidas, despesas, possíveis gastos recorrentes ou padrões de gastos.",
    observacao: `Respondo apenas com base nos dados fictícios desta demonstração. ${avisoDaMoeda(moeda, `${metadados.fonte} ${metadados.ambiente}`).replace(/^Dados fictícios[^.]*\. /, "")}`,
  };
}

/** Interpreta a pergunta e devolve a resposta correspondente à primeira intenção reconhecida. */
export function responder(pergunta: string, moeda: Moeda = MOEDA_PADRAO): Resposta {
  moedaAtual = moeda;
  const p = normalizar(pergunta);
  const palavras = new Set(p.split(/[^a-z0-9]+/).filter(Boolean));
  const tem = (...termos: string[]) => termos.some((t) => p.includes(t));
  const temPalavra = (...termos: string[]) => termos.some((t) => palavras.has(t));

  if (!p) {
    return { intencao: "vazio", texto: "Digite uma pergunta sobre suas finanças para começar." };
  }

  if (tem("padrao", "padroes")) return respostaPadroes();
  if (tem("recorren", "assinatura", "todo mes", "repet") || temPalavra("fixo", "fixos", "fixa", "fixas")) {
    return respostaRecorrentes();
  }
  if (tem("limite")) return respostaLimites();
  if (tem("divida", "devo", "devendo", "emprestimo", "financiamento", "hipoteca", "cartao", "cartoes")) {
    return respostaDividas();
  }
  if (tem("economiz", "poupar", "reduzir", "cortar", "recomenda", "dica", "organizar", "melhorar")) {
    return respostaEconomizar();
  }
  if (tem("renda", "salario", "receita", "ganho", "ganhei", "recebi", "taxa de poupanca")) {
    return respostaRenda();
  }

  // Meses: "último mês completo" ou um mês citado pelo nome.
  if (tem("ultimo mes", "mes completo", "mes passado", "mes anterior")) return respostaUltimoMes();
  for (const [nome, numero] of Object.entries(NOMES_MESES)) {
    if (palavras.has(nome)) return respostaMes(numero);
  }

  // Estabelecimento citado pelo nome.
  const estabelecimento = dados.gastos_por_estabelecimento.find((e) => {
    const nome = normalizar(e.estabelecimento);
    const primeiro = nome.split(" ")[0] ?? nome;
    return p.includes(nome) || (primeiro.length > 2 && palavras.has(primeiro));
  });
  if (estabelecimento) {
    return {
      intencao: "estabelecimento",
      texto: `Em ${estabelecimento.estabelecimento}, foram ${estabelecimento.quantidade} compras no período, somando ${fmt(estabelecimento.total)}.`,
      itens: [
        { rotulo: "Total", valor: fmt(estabelecimento.total) },
        { rotulo: "Valor médio por compra", valor: fmt(estabelecimento.ticket_medio) },
        { rotulo: "Frequência observada", valor: estabelecimento.frequencia },
      ],
      observacao: "A frequência observada indica uma possível recorrência, não uma assinatura confirmada.",
    };
  }

  // Categoria citada.
  for (const [categoria, termos] of Object.entries(TERMOS_CATEGORIA)) {
    if (tem(...termos)) {
      const c = dados.despesas_por_categoria.find((d) => d.categoria === categoria);
      if (c) {
        return {
          intencao: "categoria",
          texto: `Em ${c.categoria}, você gastou ${fmt(c.total)} em ${c.quantidade} compras, o que representa ${formatarPercentual(c.percentual)} das despesas do período.`,
          observacao: `Período analisado: ${periodo}.`,
        };
      }
    }
  }

  if (
    tem("gastando mais", "gasto mais", "gastei mais", "mais gast", "maior gasto", "maiores gastos", "maior despesa", "maiores despesas", "categoria", "onde gast", "onde estou gast", "principais gastos", "principais despesas")
  ) {
    return respostaCategorias();
  }
  if (tem("investimento", "investido", "aposentadoria", "previdencia", "401") || temPalavra("ira")) {
    return respostaInvestimentos();
  }
  if (tem("saldo", "quanto tenho", "dinheiro", "disponivel")) {
    return respostaSaldo(tem("disponivel"));
  }
  if (tem("conta")) return respostaContas();
  if (tem("transac", "movimentac", "lancamento")) return respostaTransacoes();
  if (tem("gastei", "gasto", "despesa", "gastos", "compras")) return respostaTotalDespesas();
  if (tem("periodo", "moeda", "dolar", "brl", "usd", "cotacao") || temPalavra("real", "reais")) {
    return respostaPeriodo();
  }
  if (tem("limitac", "confiavel", "ficticio", "fonte", "dados")) return respostaLimitacoes();
  if (tem("ajuda", "bom dia", "boa tarde", "boa noite", "o que voce") || temPalavra("oi", "ola")) {
    return respostaAjuda();
  }

  return {
    intencao: "desconhecida",
    texto:
      "Não encontrei informações suficientes nos dados disponíveis para responder a essa pergunta. Consigo falar sobre saldos, contas, dívidas, despesas, possíveis gastos recorrentes, padrões de gastos e recomendações.",
    observacao: "Tente reformular ou use uma das sugestões de perguntas.",
  };
}
