// Moeda de exibição escolhida pelo usuário. A preferência fica no navegador e vale
// para todas as páginas; os dados continuam em USD e só a apresentação muda.
import { useCallback, useSyncExternalStore } from "react";

import { formatarEixo, formatarMoeda, MOEDA_PADRAO, type Moeda } from "@/lib/format";

export const CHAVE_MOEDA = "financas-inteligentes:moeda";
const EVENTO = "financas-inteligentes:moeda";

// Usada apenas quando o armazenamento do navegador está indisponível.
let emMemoria: Moeda | null = null;

function ler(): Moeda {
  if (emMemoria) return emMemoria;
  try {
    const salva = localStorage.getItem(CHAVE_MOEDA);
    return salva === "BRL" || salva === "USD" ? salva : MOEDA_PADRAO;
  } catch {
    return MOEDA_PADRAO;
  }
}

function assinar(aoMudar: () => void) {
  window.addEventListener(EVENTO, aoMudar);
  window.addEventListener("storage", aoMudar);
  return () => {
    window.removeEventListener(EVENTO, aoMudar);
    window.removeEventListener("storage", aoMudar);
  };
}

export function definirMoeda(moeda: Moeda) {
  try {
    localStorage.setItem(CHAVE_MOEDA, moeda);
    emMemoria = null;
  } catch {
    emMemoria = moeda;
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function useMoeda() {
  // No servidor vale a moeda padrão; o navegador aplica a preferência salva ao hidratar.
  const moeda = useSyncExternalStore(assinar, ler, () => MOEDA_PADRAO);
  /** Recebe o valor original em USD e devolve o texto na moeda selecionada. */
  const fmt = useCallback(
    (valorUSD: number | null | undefined) => formatarMoeda(valorUSD, moeda),
    [moeda],
  );
  const eixo = useCallback((valorUSD: number) => formatarEixo(valorUSD, moeda), [moeda]);
  return { moeda, definirMoeda, fmt, eixo };
}
