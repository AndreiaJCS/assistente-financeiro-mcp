import { createFileRoute } from "@tanstack/react-router";
import { BellRing, CircleHelp } from "lucide-react";
import { useEffect, useState } from "react";

import { CabecalhoPagina, Painel, Selo } from "@/components/blocos";
import { useMoeda } from "@/hooks/use-moeda";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { alertasDeRecorrencia, frequenciaDe, LIMITE_ALERTA_PADRAO, type Alerta } from "@/lib/finance";
import { formatarData, limiteDigitadoParaUSD, limiteParaCampo, SIMBOLOS } from "@/lib/format";
import { metadados } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Busca = { limite?: number };

export const Route = createFileRoute("/alertas")({
  validateSearch: (bruto: Record<string, unknown>): Busca => {
    const valor = Number(bruto["limite"]);
    return bruto["limite"] !== undefined && Number.isFinite(valor) && valor >= 0
      ? { limite: valor }
      : {};
  },
  head: () =>
    metadados(
      "Alertas financeiros",
      "Destaque possíveis despesas recorrentes de alto valor a partir de um limite definido por você.",
    ),
  component: Alertas,
});

const ATALHOS = [50, 100, 250];

function CartaoAlerta({ alerta }: { alerta: Alerta }) {
  const { fmt } = useMoeda();
  return (
    <li
      className={cn(
        "rounded-xl border bg-card p-5 shadow-card",
        alerta.acimaDoLimite ? "border-destructive/40" : "border-border",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-foreground">{alerta.estabelecimento}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {alerta.acimaDoLimite && (
              <Selo tom="negativo">
                <BellRing className="size-3" aria-hidden />
                Acima do limite
              </Selo>
            )}
            <Selo tom="aviso">
              <CircleHelp className="size-3" aria-hidden />
              Possível recorrência, não confirmada
            </Selo>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Valor por compra</p>
          <p className={cn("valor text-xl font-extrabold", alerta.acimaDoLimite ? "text-destructive" : "text-foreground")}>
            {fmt(alerta.valor_individual)}
          </p>
        </div>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Frequência</dt>
          <dd className="mt-0.5 font-medium text-foreground">{frequenciaDe(alerta)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Datas observadas</dt>
          <dd className="valor mt-0.5 font-medium text-foreground">
            {alerta.datas.map(formatarData).join(" · ")}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Total no período</dt>
          <dd className="valor mt-0.5 font-medium text-foreground">{fmt(alerta.total)}</dd>
        </div>
      </dl>
      {alerta.recomendacao && (
        <p className="mt-4 rounded-lg bg-muted px-3 py-2.5 text-sm leading-relaxed text-foreground">
          <span className="font-semibold">Recomendação: </span>
          {alerta.recomendacao}
        </p>
      )}
    </li>
  );
}

function Alertas() {
  const { moeda, fmt } = useMoeda();
  const busca = Route.useSearch();
  const navigate = Route.useNavigate();
  const limite = busca.limite ?? LIMITE_ALERTA_PADRAO;
  // A URL pode refletir a tecla anterior. Durante a edição, preserve o texto local.
  const [digitado, setDigitado] = useState<string | null>(null);
  const campo = digitado ?? limiteParaCampo(limite, moeda);

  // A moeda também pode mudar em outra aba, sem perda de foco.
  useEffect(() => setDigitado(null), [moeda]);

  function aplicar(valor: number) {
    void navigate({ to: ".", replace: true, search: { limite: valor } });
  }

  function aoDigitar(texto: string) {
    setDigitado(texto);
    const emUSD = limiteDigitadoParaUSD(texto, moeda);
    if (emUSD !== null) aplicar(emUSD);
  }

  const alertas = alertasDeRecorrencia(limite);
  const acima = alertas.filter((a) => a.acimaDoLimite);
  const demais = alertas.filter((a) => !a.acimaDoLimite);
  const totalAcima = Math.round(acima.reduce((soma, a) => soma + a.total, 0) * 100) / 100;

  return (
    <>
      <CabecalhoPagina
        titulo="Alertas financeiros"
        descricao="Possíveis despesas recorrentes de alto valor. Defina um limite para destacar as que merecem atenção."
      />

      <Painel className="mb-6">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <Label htmlFor="limite">Limite por compra ({moeda})</Label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <div className="relative w-40">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                  {SIMBOLOS[moeda]}
                </span>
                <Input
                  id="limite"
                  inputMode="decimal"
                  value={campo}
                  onBlur={() => setDigitado(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onChange={(e) => aoDigitar(e.target.value)}
                  className="valor pl-11"
                />
              </div>
              {ATALHOS.map((valor) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => {
                    setDigitado(null);
                    aplicar(valor);
                  }}
                  aria-pressed={limite === valor}
                  className={cn(
                    "valor rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    limite === valor
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-secondary",
                  )}
                >
                  {fmt(valor)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              São destacadas as possíveis recorrências com valor por compra acima do limite.
            </p>
          </div>
          <div className="rounded-lg bg-muted px-4 py-3 md:text-right" aria-live="polite">
            <p className="text-xs text-muted-foreground">Acima de {fmt(limite)}</p>
            <p className="valor text-lg font-extrabold text-foreground">
              {acima.length} de {alertas.length} possíveis recorrências
            </p>
            <p className="valor text-xs text-muted-foreground">Total no período: {fmt(totalAcima)}</p>
          </div>
        </div>
      </Painel>

      <section aria-labelledby="titulo-acima">
        <h2 id="titulo-acima" className="mb-3 text-base font-bold text-foreground">
          Acima do limite ({acima.length})
        </h2>
        {acima.length > 0 ? (
          <ul className="grid gap-4 xl:grid-cols-2">
            {acima.map((a) => (
              <CartaoAlerta key={`${a.estabelecimento}-${a.valor_individual}`} alerta={a} />
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center text-sm text-muted-foreground">
            Nenhuma possível recorrência acima de {fmt(limite)}. Reduza o limite para ver
            mais alertas.
          </p>
        )}
      </section>

      {demais.length > 0 && (
        <section aria-labelledby="titulo-demais" className="mt-8">
          <h2 id="titulo-demais" className="mb-3 text-base font-bold text-foreground">
            Dentro do limite ({demais.length})
          </h2>
          <ul className="grid gap-4 xl:grid-cols-2">
            {demais.map((a) => (
              <CartaoAlerta key={`${a.estabelecimento}-${a.valor_individual}`} alerta={a} />
            ))}
          </ul>
        </section>
      )}

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        As recorrências são inferidas pela repetição de compras nos dados fictícios e não comprovam
        assinaturas nem compromissos fixos.
      </p>
    </>
  );
}
