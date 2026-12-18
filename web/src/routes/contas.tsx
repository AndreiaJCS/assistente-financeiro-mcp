import { createFileRoute } from "@tanstack/react-router";
import { Building2, CreditCard, HandCoins, Home, TrendingUp, type LucideIcon } from "lucide-react";

import { CabecalhoPagina, Painel, Selo } from "@/components/blocos";
import { useMoeda } from "@/hooks/use-moeda";
import { contasDoGrupo, dados, ehDivida, GRUPOS_CONTA, type Conta, type GrupoConta } from "@/lib/finance";
import { metadados } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/contas")({
  head: () =>
    metadados(
      "Contas e saldos",
      "As 14 contas da demonstração organizadas por tipo, com saldos atuais, disponíveis e limites de crédito.",
    ),
  component: Contas,
});

const ICONES: Record<GrupoConta, LucideIcon> = {
  bancarias: Building2,
  investimentos: TrendingUp,
  cartoes: CreditCard,
  emprestimos: HandCoins,
  financiamentos: Home,
};

function Campo({ rotulo, valor, tom }: { rotulo: string; valor: number | null; tom?: "negativo" }) {
  const { fmt } = useMoeda();
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd
        className={cn(
          "valor mt-0.5 text-sm font-semibold",
          valor === null ? "font-normal text-muted-foreground" : tom === "negativo" ? "text-destructive" : "text-foreground",
        )}
      >
        {fmt(valor)}
      </dd>
    </div>
  );
}

function CartaoConta({ conta }: { conta: Conta }) {
  const { moeda } = useMoeda();
  const divida = ehDivida(conta);
  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{conta.nome}</p>
          <p className="text-xs text-muted-foreground first-letter:uppercase">{conta.subtipo}</p>
        </div>
        <Selo>{moeda}</Selo>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        <Campo
          rotulo={divida ? "Saldo devedor" : "Saldo atual"}
          valor={conta.saldo_atual}
          {...(divida ? { tom: "negativo" as const } : {})}
        />
        <Campo rotulo={divida ? "Crédito disponível" : "Saldo disponível"} valor={conta.saldo_disponivel} />
        <Campo rotulo="Limite de crédito" valor={conta.limite_credito} />
      </dl>
    </li>
  );
}

function Contas() {
  const { fmt } = useMoeda();
  return (
    <>
      <CabecalhoPagina
        titulo="Contas e saldos"
        descricao={`${dados.contas.length} contas organizadas por tipo. Valores ausentes aparecem como “Não informado”.`}
      />

      <div className="mb-6 rounded-xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground shadow-card">
        Limites e crédito disponível de cartões e linhas de crédito{" "}
        <strong className="font-semibold text-foreground">não são recursos próprios</strong> e não
        entram nos saldos. Data de referência dos saldos:{" "}
        {dados.metadados.data_consulta_saldos ?? "não informada"}.
      </div>

      <div className="space-y-6">
        {GRUPOS_CONTA.map((grupo) => {
          const contas = contasDoGrupo(grupo.id);
          const Icone = ICONES[grupo.id];
          const total = Math.round(contas.reduce((a, c) => a + c.saldo_atual, 0) * 100) / 100;
          const divida = contas.some(ehDivida);
          return (
            <Painel key={grupo.id}>
              <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icone className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-foreground">
                    {grupo.titulo}{" "}
                    <span className="font-medium text-muted-foreground">({contas.length})</span>
                  </h2>
                  <p className="text-sm text-muted-foreground">{grupo.descricao}</p>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:text-right">
                  <p className="text-xs text-muted-foreground">
                    {divida ? "Total devido" : "Saldo atual total"}
                  </p>
                  <p className={cn("valor text-lg font-extrabold", divida ? "text-destructive" : "text-foreground")}>
                    {fmt(total)}
                  </p>
                </div>
              </div>
              <ul className="grid gap-3 lg:grid-cols-2">
                {contas.map((c) => (
                  <CartaoConta key={c.nome} conta={c} />
                ))}
              </ul>
            </Painel>
          );
        })}
      </div>
    </>
  );
}
