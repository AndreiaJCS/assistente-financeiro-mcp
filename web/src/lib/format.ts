// Formatação em pt-BR. Os dados ficam em USD; a conversão para BRL acontece só aqui,
// na apresentação, com uma taxa fixa e demonstrativa (sem APIs de câmbio).

export type Moeda = "BRL" | "USD";

export const MOEDAS: Moeda[] = ["BRL", "USD"];
export const MOEDA_PADRAO: Moeda = "BRL";
export const MOEDA_ORIGINAL: Moeda = "USD";

/** Taxa demonstrativa: US$ 1,00 = R$ 5,00. Não representa uma cotação de mercado. */
export const TAXA_USD_BRL = 5;

export const SIMBOLOS: Record<Moeda, string> = { BRL: "R$", USD: "US$" };

const formatadores: Record<Moeda, Intl.NumberFormat> = {
  BRL: new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }),
  USD: new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" }),
};

const taxaDe = (moeda: Moeda) => (moeda === "BRL" ? TAXA_USD_BRL : 1);

/** Valor original em USD → valor na moeda de exibição, arredondado em centavos. */
export function converter(valorUSD: number, moeda: Moeda): number {
  return Math.round(valorUSD * taxaDe(moeda) * 100) / 100;
}

/** Valor digitado na moeda de exibição → equivalente em USD (usado nos limites dos alertas). */
export function paraUSD(valor: number, moeda: Moeda): number {
  // Seis casas evitam ruído de ponto flutuante sem perder o centavo da moeda de exibição.
  return Math.round((valor / taxaDe(moeda)) * 1e6) / 1e6;
}

/**
 * Lê um valor digitado no padrão brasileiro: "3000", "3.000", "3.000,00", "R$ 3.000,50" ou "99.90".
 * Devolve null quando o texto não é um valor válido (vazio, negativo ou não numérico).
 */
export function interpretarValor(texto: string): number | null {
  const limpo = texto.replace(/[\s\u00a0]/g, "").replace(/^(R\$|US\$|\$)/i, "");
  if (limpo === "") return null;
  let normal: string;
  if (limpo.includes(",")) normal = limpo.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) normal = limpo.replace(/\./g, "");
  else normal = limpo;
  if (!/^\d*\.?\d+$|^\d+\.$/.test(normal)) return null;
  const valor = Number(normal);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}

/** Limite guardado em USD → texto do campo na moeda de exibição (uma única conversão). */
export function limiteParaCampo(limiteUSD: number, moeda: Moeda): string {
  return String(converter(limiteUSD, moeda)).replace(".", ",");
}

/** Texto digitado na moeda de exibição → limite em USD, ou null se o texto for inválido. */
export function limiteDigitadoParaUSD(texto: string, moeda: Moeda): number | null {
  const valor = interpretarValor(texto);
  return valor === null ? null : paraUSD(valor, moeda);
}

const EXEMPLO_TAXA = `${formatadores.USD.format(1)} = ${formatadores.BRL.format(TAXA_USD_BRL)}`.replace(
  /\u00a0/g,
  " ",
);

/** Aviso de transparência exibido conforme a moeda selecionada. */
export function avisoDaMoeda(moeda: Moeda, fonte: string): string {
  return moeda === MOEDA_ORIGINAL
    ? `Dados fictícios da ${fonte}. Valores na moeda original (${MOEDA_ORIGINAL}), sem conversão.`
    : `Dados fictícios da ${fonte}. Conversão demonstrativa: ${EXEMPLO_TAXA}. Não representa uma cotação de mercado.`;
}

/** Rótulo curto para eixos de gráficos, sem centavos. */
export function formatarEixo(valorUSD: number, moeda: Moeda): string {
  return `${SIMBOLOS[moeda]}\u00a0${converter(valorUSD, moeda).toLocaleString("pt-BR")}`;
}
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export const NAO_INFORMADO = "Não informado";

/** Valores ausentes (null) são preservados e nunca exibidos como zero. */
export function formatarMoeda(valorUSD: number | null | undefined, moeda: Moeda): string {
  if (valorUSD === null || valorUSD === undefined) return NAO_INFORMADO;
  return formatadores[moeda].format(converter(valorUSD, moeda));
}

export function formatarPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return NAO_INFORMADO;
  return `${numero.format(valor)}%`;
}

/** "2026-09-20" → "20/09/2026" (sem Date, para evitar deslocamento de fuso). */
export function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia ?? ""}/${mes ?? ""}/${ano ?? ""}`;
}

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** "2026-09" → "setembro de 2026" */
export function nomeDoMes(mes: string): string {
  const [ano, m] = mes.split("-");
  const nome = MESES[Number(m) - 1] ?? mes;
  return `${nome} de ${ano ?? ""}`;
}

/** "2026-09" → "set/26" */
export function mesCurto(mes: string): string {
  const [ano, m] = mes.split("-");
  const nome = MESES[Number(m) - 1] ?? mes;
  return `${nome.slice(0, 3)}/${(ano ?? "").slice(2)}`;
}

/** Remove acentos e caixa para comparação de textos. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}
