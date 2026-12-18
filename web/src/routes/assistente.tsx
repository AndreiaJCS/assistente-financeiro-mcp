import { createFileRoute } from "@tanstack/react-router";
import { Bot, RotateCcw, SendHorizontal } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";

import { CabecalhoPagina } from "@/components/blocos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMoeda } from "@/hooks/use-moeda";
import { boasVindas, responder, SUGESTOES, type Resposta } from "@/lib/assistant";
import { metadados } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/assistente")({
  head: () =>
    metadados(
      "Assistente financeiro",
      "Converse em português sobre saldos, dívidas, gastos recorrentes e padrões de consumo dos dados da demonstração.",
    ),
  component: Assistente,
});

// Guarda só as perguntas: as respostas são recalculadas na moeda selecionada.
const CHAVE_HISTORICO = "financas-inteligentes:perguntas";

function BalaoAssistente({ resposta }: { resposta: Resposta }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Bot className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 max-w-[min(100%,40rem)] rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-sm shadow-card">
        <p className="leading-relaxed text-foreground">{resposta.texto}</p>
        {resposta.itens && resposta.itens.length > 0 && (
          <dl className="mt-3 divide-y divide-border rounded-lg border border-border">
            {resposta.itens.map((item) => (
              <div
                key={`${item.rotulo}${item.valor}`}
                className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <dt className="shrink-0 text-muted-foreground">{item.rotulo}</dt>
                <dd className="valor min-w-0 font-semibold text-foreground sm:text-right">{item.valor}</dd>
              </div>
            ))}
          </dl>
        )}
        {resposta.observacao && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{resposta.observacao}</p>
        )}
      </div>
    </div>
  );
}

function Assistente() {
  const { moeda } = useMoeda();
  const [perguntas, setPerguntas] = useState<string[]>([]);
  const [texto, setTexto] = useState("");
  const [carregado, setCarregado] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  // O histórico fica apenas no navegador, durante a sessão.
  useEffect(() => {
    try {
      const salvo = sessionStorage.getItem(CHAVE_HISTORICO);
      if (salvo) {
        const lista: unknown = JSON.parse(salvo);
        if (Array.isArray(lista) && lista.every((p) => typeof p === "string")) setPerguntas(lista);
      }
    } catch {
      // Histórico ilegível: mantém a conversa inicial.
    }
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      sessionStorage.setItem(CHAVE_HISTORICO, JSON.stringify(perguntas));
    } catch {
      // Armazenamento indisponível: a conversa segue apenas em memória.
    }
    if (perguntas.length > 0) fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [perguntas, carregado]);

  function enviar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa) return;
    setPerguntas((atuais) => [...atuais, limpa]);
    setTexto("");
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    enviar(texto);
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Assistente financeiro"
        descricao="Faça perguntas em português. As respostas vêm de consultas e cálculos sobre os dados da demonstração."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPerguntas([])}
          disabled={perguntas.length === 0}
        >
          <RotateCcw className="size-4" aria-hidden />
          Limpar conversa
        </Button>
      </CabecalhoPagina>

      <div className="flex flex-col rounded-xl border border-border bg-muted/50 shadow-card">
        <div
          role="log"
          aria-label="Histórico da conversa"
          aria-live="polite"
          className="h-[min(56vh,34rem)] space-y-4 overflow-y-auto p-4 sm:p-5"
        >
          <BalaoAssistente resposta={boasVindas(moeda)} />
          {perguntas.map((pergunta, i) => (
            <Fragment key={i}>
              <div className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                  {pergunta}
                </p>
              </div>
              <BalaoAssistente resposta={responder(pergunta, moeda)} />
            </Fragment>
          ))}
          <div ref={fim} />
        </div>

        <div className="border-t border-border bg-card p-4 sm:p-5">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Sugestões de perguntas
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => enviar(s)}
                className={cn(
                  "rounded-full border border-border bg-background px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors",
                  "hover:border-success hover:bg-success-soft hover:text-accent-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={aoEnviar} className="flex gap-2">
            <Input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Digite sua pergunta…"
              aria-label="Sua pergunta"
              autoComplete="off"
              className="h-11 bg-background"
            />
            <Button type="submit" className="h-11 shrink-0 px-4" disabled={!texto.trim()}>
              <SendHorizontal className="size-4" aria-hidden />
              <span className="hidden sm:inline">Enviar</span>
              <span className="sr-only sm:hidden">Enviar</span>
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
