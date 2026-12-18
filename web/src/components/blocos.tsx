// Blocos visuais reutilizáveis entre as páginas.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function CabecalhoPagina({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
          {titulo}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{descricao}</p>
      </div>
      {children}
    </div>
  );
}

export function Painel({
  titulo,
  descricao,
  acao,
  className,
  children,
}: {
  titulo?: string;
  descricao?: string;
  acao?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card p-5 shadow-card", className)}>
      {(titulo || acao) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {titulo && <h2 className="text-base font-bold text-foreground">{titulo}</h2>}
            {descricao && <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>}
          </div>
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

type Tom = "neutro" | "positivo" | "negativo";

const TONS: Record<Tom, { icone: string; valor: string }> = {
  neutro: { icone: "bg-secondary text-primary", valor: "text-foreground" },
  positivo: { icone: "bg-success-soft text-success", valor: "text-foreground" },
  negativo: { icone: "bg-destructive-soft text-destructive", valor: "text-destructive" },
};

export function Indicador({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  tom = "neutro",
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  icone: LucideIcon;
  tom?: Tom;
}) {
  const estilo = TONS[tom];
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-muted-foreground">{rotulo}</p>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", estilo.icone)}>
          <Icone className="size-[18px]" aria-hidden />
        </span>
      </div>
      <p className={cn("valor mt-2 text-2xl font-extrabold", estilo.valor)}>{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

export function Selo({
  tom = "neutro",
  children,
}: {
  tom?: Tom | "aviso";
  children: ReactNode;
}) {
  const classes = {
    neutro: "bg-secondary text-secondary-foreground",
    positivo: "bg-success-soft text-accent-foreground",
    negativo: "bg-destructive-soft text-destructive",
    aviso: "bg-warning-soft text-warning",
  }[tom];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        classes,
      )}
    >
      {children}
    </span>
  );
}

/** Lista de observações (limitações, recomendações) com marcador discreto. */
export function ListaNotas({ itens, numerada = false }: { itens: string[]; numerada?: boolean }) {
  return (
    <ul className="space-y-2.5 text-sm text-foreground">
      {itens.map((item, i) => (
        <li key={item} className="flex gap-3">
          {numerada ? (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success-soft text-xs font-bold text-accent-foreground">
              {i + 1}
            </span>
          ) : (
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" aria-hidden />
          )}
          <span className="min-w-0 leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}
