import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BellRing,
  ChartPie,
  Info,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageSquareText,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMoeda } from "@/hooks/use-moeda";
import { dados } from "@/lib/finance";
import { avisoDaMoeda, MOEDAS, SIMBOLOS } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAVEGACAO = [
  { to: "/", rotulo: "Painel", icone: LayoutDashboard },
  { to: "/assistente", rotulo: "Assistente", icone: MessageSquareText },
  { to: "/contas", rotulo: "Contas e saldos", icone: Landmark },
  { to: "/transacoes", rotulo: "Transações", icone: ArrowLeftRight },
  { to: "/analise", rotulo: "Análise de gastos", icone: ChartPie },
  { to: "/alertas", rotulo: "Alertas", icone: BellRing },
] as const;

function Marca() {
  return (
    <div className="flex items-center gap-3">
      <img src="/favicon.svg" alt="" className="size-9 shrink-0 rounded-lg ring-1 ring-sidebar-border" />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[15px] font-bold text-sidebar-accent-foreground">
          Finanças Inteligentes
        </p>
        <p className="truncate text-xs text-sidebar-foreground/70">Assistente Financeiro Digital</p>
      </div>
    </div>
  );
}

/** Menu lateral reutilizado na barra fixa (desktop) e na gaveta (celular e tablet). */
function Menu_({ aoNavegar }: { aoNavegar?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 py-6">
        <Marca />
      </div>
      <nav aria-label="Navegação principal" className="flex-1 space-y-1 px-3">
        {NAVEGACAO.map(({ to, rotulo, icone: Icone }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/", includeSearch: false }}
            {...(aoNavegar ? { onClick: aoNavegar } : {})}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{
              className:
                "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-sidebar-primary",
            }}
          >
            <Icone className="size-[18px] shrink-0" aria-hidden />
            <span className="truncate">{rotulo}</span>
          </Link>
        ))}
      </nav>
      <div className="m-3 rounded-lg border border-sidebar-border p-3 text-xs leading-relaxed text-sidebar-foreground/80">
        <p className="font-semibold text-sidebar-accent-foreground">Ambiente demonstrativo</p>
        <p className="mt-1">
          Dados fictícios da {dados.metadados.fonte} {dados.metadados.ambiente}. Nenhuma conta real
          está conectada.
        </p>
      </div>
    </div>
  );
}

/** Seletor de moeda de exibição; `escuro` é a versão da barra superior do celular. */
function SeletorMoeda({ escuro = false, className }: { escuro?: boolean; className?: string }) {
  const { moeda, definirMoeda } = useMoeda();
  return (
    <div
      role="group"
      aria-label="Moeda de exibição"
      className={cn(
        "inline-flex shrink-0 rounded-lg border p-0.5",
        escuro ? "border-sidebar-border" : "border-border bg-background",
        className,
      )}
    >
      {MOEDAS.map((opcao) => {
        const ativa = opcao === moeda;
        return (
          <button
            key={opcao}
            type="button"
            aria-pressed={ativa}
            aria-label={`${SIMBOLOS[opcao]} ${opcao}`}
            onClick={() => definirMoeda(opcao)}
            className={cn(
              "valor rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors",
              escuro
                ? ativa
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/75 hover:text-sidebar-accent-foreground"
                : ativa
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {SIMBOLOS[opcao]}
            <span className={escuro ? "hidden sm:inline" : undefined}> {opcao}</span>
          </button>
        );
      })}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const { moeda } = useMoeda();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Menu_ />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3 lg:hidden">
          <Sheet open={aberto} onOpenChange={setAberto}>
            <SheetTrigger
              aria-label="Abrir menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-sidebar-accent-foreground hover:bg-sidebar-accent"
            >
              <Menu className="size-5" aria-hidden />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border p-0">
              <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
              <Menu_ aoNavegar={() => setAberto(false)} />
            </SheetContent>
          </Sheet>
          <div className="min-w-0 flex-1">
            <Marca />
          </div>
          <SeletorMoeda escuro />
        </header>

        <div className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
            <p className="flex min-w-0 flex-1 items-start gap-2 text-xs text-muted-foreground">
              <Info className="mt-px size-3.5 shrink-0 text-success" aria-hidden />
              <span>
                {avisoDaMoeda(moeda, `${dados.metadados.fonte} ${dados.metadados.ambiente}`)}
              </span>
            </p>
            <SeletorMoeda className="hidden lg:inline-flex" />
          </div>
        </div>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
