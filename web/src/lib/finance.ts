// Camada de dados: única fonte é o JSON estático local (Plaid Sandbox, dados fictícios).
// Os indicadores são calculados sobre contas e transações; nada é inventado ou convertido.
import bruto from "@/data/dados_financeiros.json";

export interface Conta {
  nome: string;
  tipo: string;
  subtipo: string;
  saldo_atual: number;
  saldo_disponivel: number | null;
  limite_credito: number | null;
  moeda: string;
}

export interface Transacao {
  data: string;
  descricao: string;
  estabelecimento: string | null;
  categoria: string;
  tipo: string;
  valor: number;
  moeda: string;
  pendente: boolean;
}

export interface DespesaCategoria {
  categoria: string;
  percentual: number;
  quantidade: number;
  total: number;
}

export interface GastoEstabelecimento {
  estabelecimento: string;
  ticket_medio: number;
  frequencia: string;
  quantidade: number;
  total: number;
}

export interface PossivelRecorrencia {
  estabelecimento: string;
  valor_individual: number;
  datas: string[];
  intervalo_dias: number;
  confirmada: boolean | null;
  quantidade: number;
  total: number;
}

export interface MesEvolucao {
  mes: string;
  cobertura: string;
  ticket_medio: number;
  variacao_percentual_mes_completo_anterior: number | null;
  quantidade: number;
  total: number;
}

export interface Padrao {
  descricao: string;
  total: number;
  percentual?: number;
  categorias?: string[];
  estabelecimentos?: string[];
  compras?: number;
  valor_individual?: number;
  meses?: string[];
  primeira_quinzena?: { total: number; percentual: number };
  segunda_quinzena?: { total: number; percentual: number };
}

export interface DadosFinanceiros {
  metadados: {
    fonte: string;
    ambiente: string;
    dados_ficticios: boolean;
    moeda: string;
    periodo_analisado: { inicio: string; fim: string };
    data_consulta_saldos: string | null;
    convencao_valores: string;
    criterio_despesas: string;
  };
  contas: Conta[];
  resumo_financeiro: {
    conta_corrente_e_poupanca: { saldo_atual: number; saldo_disponivel: number };
    dividas: { cartoes: number; emprestimos: number; total: number };
    limites_credito: { cartoes: number; linha_com_garantia_imobiliaria: number };
    transacoes_validas: number;
    efetivadas: number;
    pendentes: number;
    despesas_brutas: number;
    por_tipo: { tipo: string; quantidade: number; total: number | null }[];
  };
  transacoes: Transacao[];
  despesas_por_categoria: DespesaCategoria[];
  gastos_por_estabelecimento: GastoEstabelecimento[];
  possiveis_despesas_recorrentes: PossivelRecorrencia[];
  evolucao_mensal: MesEvolucao[];
  padroes_de_gastos: Padrao[];
  recomendacoes_financeiras: string[];
  limitacoes: string[];
}

export const dados = bruto as unknown as DadosFinanceiros;

const arredondar = (v: number) => Math.round(v * 100) / 100;
const somar = (valores: number[]) => arredondar(valores.reduce((a, b) => a + b, 0));

/** Soma ignorando ausentes; devolve null quando nenhum valor foi informado. */
function somarInformados(valores: (number | null)[]): number | null {
  const informados = valores.filter((v): v is number => v !== null);
  return informados.length === 0 ? null : somar(informados);
}

// ---------- Contas ----------

export type GrupoConta = "bancarias" | "cartoes" | "emprestimos" | "financiamentos" | "investimentos";

export const GRUPOS_CONTA: { id: GrupoConta; titulo: string; descricao: string }[] = [
  {
    id: "bancarias",
    titulo: "Contas bancárias",
    descricao: "Contas de depósito. Os saldos são recursos próprios.",
  },
  {
    id: "investimentos",
    titulo: "Investimentos",
    descricao: "Contas de investimento e previdência.",
  },
  {
    id: "cartoes",
    titulo: "Cartões de crédito",
    descricao: "O saldo atual é dívida. Limite e crédito disponível não são recursos próprios.",
  },
  {
    id: "emprestimos",
    titulo: "Empréstimos",
    descricao: "O saldo atual representa o valor devido.",
  },
  {
    id: "financiamentos",
    titulo: "Financiamentos",
    descricao: "Financiamentos imobiliário e veicular. O saldo atual representa o valor devido.",
  },
];

const SUBTIPOS_FINANCIAMENTO = ["imobiliário", "veicular"];

export function grupoDaConta(conta: Conta): GrupoConta {
  if (conta.tipo === "depósito") return "bancarias";
  if (conta.tipo === "cartão de crédito") return "cartoes";
  if (conta.tipo === "investimento") return "investimentos";
  return SUBTIPOS_FINANCIAMENTO.includes(conta.subtipo) ? "financiamentos" : "emprestimos";
}

/** Cartões, empréstimos e financiamentos: o saldo atual é dívida. */
export function ehDivida(conta: Conta): boolean {
  const grupo = grupoDaConta(conta);
  return grupo === "cartoes" || grupo === "emprestimos" || grupo === "financiamentos";
}

export function contasDoGrupo(grupo: GrupoConta): Conta[] {
  return dados.contas.filter((c) => grupoDaConta(c) === grupo);
}

// ---------- Transações ----------

export type Movimentacao = "despesa" | "receita" | "transferencia" | "cartao" | "divida" | "credito";

export const MOVIMENTACOES: { id: Movimentacao; rotulo: string }[] = [
  { id: "despesa", rotulo: "Despesas" },
  { id: "receita", rotulo: "Receitas" },
  { id: "transferencia", rotulo: "Transferências" },
  { id: "cartao", rotulo: "Pagamentos de cartão" },
  { id: "divida", rotulo: "Outros pagamentos de dívida" },
  { id: "credito", rotulo: "Créditos de viagens" },
];

export const TIPO_DESPESA = "Despesa de consumo";

export function movimentacaoDe(t: Transacao): Movimentacao {
  switch (t.tipo) {
    case TIPO_DESPESA:
      return "despesa";
    case "Receita":
      return "receita";
    case "Pagamento de cartão":
      return "cartao";
    case "Outro pagamento de dívida":
      return "divida";
    case "Crédito associado a viagens":
      return "credito";
    default:
      return "transferencia";
  }
}

/**
 * Apenas compras efetivadas contam como despesa. Transferências, pagamentos de
 * dívida/cartão e créditos de viagens ficam fora, o que evita dupla contabilização.
 */
export const despesas = dados.transacoes.filter((t) => t.tipo === TIPO_DESPESA && !t.pendente);

export const categorias = [...new Set(dados.transacoes.map((t) => t.categoria))].sort((a, b) =>
  a.localeCompare(b, "pt-BR"),
);

// ---------- Indicadores do painel ----------

const correnteEPoupanca = dados.contas.filter(
  (c) => c.subtipo === "conta corrente" || c.subtipo === "poupança",
);
const contasDeDivida = dados.contas.filter(ehDivida);

export const indicadores = {
  saldoAtual: somar(correnteEPoupanca.map((c) => c.saldo_atual)),
  saldoDisponivel: somarInformados(correnteEPoupanca.map((c) => c.saldo_disponivel)),
  totalDespesas: somar(despesas.map((t) => t.valor)),
  quantidadeDespesas: despesas.length,
  totalDividas: somar(contasDeDivida.map((c) => c.saldo_atual)),
  dividasCartoes: somar(contasDoGrupo("cartoes").map((c) => c.saldo_atual)),
  dividasEmprestimos: somar(
    [...contasDoGrupo("emprestimos"), ...contasDoGrupo("financiamentos")].map((c) => c.saldo_atual),
  ),
  contasBancarias: contasDoGrupo("bancarias").length,
  totalContas: dados.contas.length,
  transacoes: dados.transacoes.length,
};

// ---------- Evolução mensal ----------

export const mesCompleto = (m: MesEvolucao) => m.cobertura.startsWith("completa");
export const mesesCompletos = dados.evolucao_mensal.filter(mesCompleto);
export const mesesParciais = dados.evolucao_mensal.filter((m) => !mesCompleto(m));
export const ultimoMesCompleto = mesesCompletos[mesesCompletos.length - 1] ?? null;

// ---------- Textos explicativos ----------

/** Diferença entre a convenção de sinais dos dados originais e a apresentação na interface. */
export const CONVENCAO_SINAIS =
  "Nos dados originais da Plaid, valores positivos representam saídas e valores negativos representam entradas. Na interface da aplicação, as saídas são apresentadas com sinal negativo e as entradas com sinal positivo, facilitando a interpretação financeira.";

/** Orientações do JSON sobre dívidas e limites de crédito (tudo após a frase sobre os sinais). */
export const ORIENTACAO_DIVIDAS = dados.metadados.convencao_valores.split(". ").slice(1).join(". ");

// ---------- Alertas de possíveis recorrências ----------

export const LIMITE_ALERTA_PADRAO = 100;

/** Recomendação do JSON aplicável ao estabelecimento; na falta de menção direta, a de monitoramento. */
export function recomendacaoPara(estabelecimento: string): string {
  const direta = dados.recomendacoes_financeiras.find((r) => r.includes(estabelecimento));
  const geral = dados.recomendacoes_financeiras.find((r) => r.toLowerCase().includes("recorrentes"));
  return direta ?? geral ?? "";
}

export function frequenciaDe(r: PossivelRecorrencia): string {
  return `A cada ${r.intervalo_dias} dias · ${r.quantidade} ocorrências`;
}

export interface Alerta extends PossivelRecorrencia {
  acimaDoLimite: boolean;
  recomendacao: string;
}

/** Destaca possíveis recorrências com valor individual estritamente acima do limite (USD). */
export function alertasDeRecorrencia(limite: number): Alerta[] {
  return dados.possiveis_despesas_recorrentes
    .map((r) => ({
      ...r,
      acimaDoLimite: r.valor_individual > limite,
      recomendacao: recomendacaoPara(r.estabelecimento),
    }))
    .sort((a, b) => b.valor_individual - a.valor_individual);
}
