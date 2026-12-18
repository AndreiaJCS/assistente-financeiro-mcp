import { createFileRoute } from "@tanstack/react-router";
import { Lightbulb } from "lucide-react";
import type { ReactNode } from "react";

import { CabecalhoPagina, ListaNotas, Painel, Selo } from "@/components/blocos";
import { useMoeda } from "@/hooks/use-moeda";
import {
  GraficoCategoriasBarras,
  GraficoEstabelecimentos,
  GraficoEvolucaoMensal,
} from "@/components/graficos";
import { dados, indicadores, mesCompleto } from "@/lib/finance";
import { formatarPercentual, nomeDoMes } from "@/lib/format";
import { metadados } from "@/lib/seo";

export const Route = createFileRoute("/analise")({
  head: () =>
    metadados(
      "Análise de gastos",
      "Três padrões de gastos identificados: concentração por categoria, compras repetidas e evolução ao longo do tempo.",
    ),
  component: Analise,
});

function Metrica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-lg bg-muted px-4 py-3">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="valor mt-0.5 text-lg font-extrabold text-foreground">{valor}</p>
    </div>
  );
}

function Recomendacao({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 flex gap-3 rounded-lg bg-success-soft px-4 py-3 text-sm text-accent-foreground">
      <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1 leading-relaxed">{children}</div>
    </div>
  );
}

function CabecalhoPadrao({ numero, tema, titulo }: { numero: number; tema: string; titulo: string }) {
  return (
    <div className="mb-4">
      <p className="text-xs font-bold tracking-wide text-success uppercase">
        Padrão {numero} · {tema}
      </p>
      <h2 className="mt-1 text-lg font-bold text-foreground">{titulo}</h2>
    </div>
  );
}

function Analise() {
  const { fmt } = useMoeda();
  const [categoria, frequencia, tempo] = dados.padroes_de_gastos;
  const rec = dados.recomendacoes_financeiras;
  const recomendacao = (trecho: string) => rec.find((r) => r.includes(trecho));

  return (
    <>
      <CabecalhoPagina
        titulo="Análise de gastos"
        descricao={`Três padrões identificados nas ${indicadores.quantidadeDespesas} despesas do período, que somam ${fmt(indicadores.totalDespesas)}.`}
      />

      <div className="space-y-6">
        {categoria && (
          <Painel>
            <CabecalhoPadrao numero={1} tema="Concentração por categoria" titulo={categoria.descricao} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Metrica rotulo="Total nas categorias principais" valor={fmt(categoria.total)} />
              <Metrica rotulo="Participação nas despesas" valor={formatarPercentual(categoria.percentual)} />
              <Metrica rotulo="Categorias com despesas" valor={String(dados.despesas_por_categoria.length)} />
            </div>
            <div className="mt-5">
              <GraficoCategoriasBarras destacadas={categoria.categorias ?? []} />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {(categoria.categorias ?? []).join(", ")} respondem por{" "}
              {formatarPercentual(categoria.percentual)} das despesas. As demais categorias somam{" "}
              {fmt(Math.round((indicadores.totalDespesas - categoria.total) * 100) / 100)}.
            </p>
            {recomendacao("orçamentos") && <Recomendacao>{recomendacao("orçamentos")}</Recomendacao>}
          </Painel>
        )}

        {frequencia && (
          <Painel>
            <CabecalhoPadrao numero={2} tema="Frequência e possíveis recorrências" titulo={frequencia.descricao} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Metrica rotulo="Total nessas compras" valor={fmt(frequencia.total)} />
              <Metrica rotulo="Participação nas despesas" valor={formatarPercentual(frequencia.percentual)} />
              <Metrica
                rotulo="Compras repetidas"
                valor={`${frequencia.compras ?? "—"} × ${fmt(frequencia.valor_individual)}`}
              />
            </div>
            <div className="mt-5">
              <GraficoEstabelecimentos destacados={frequencia.estabelecimentos ?? []} />
            </div>
            <div className="-mx-5 mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-y border-border bg-muted/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
                    <th scope="col" className="px-5 py-2.5 font-semibold">Estabelecimento</th>
                    <th scope="col" className="px-5 py-2.5 font-semibold">Frequência observada</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Compras</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Valor médio</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.gastos_por_estabelecimento.map((e) => (
                    <tr key={e.estabelecimento} className="border-b border-border last:border-0">
                      <td className="px-5 py-2.5 font-medium text-foreground">{e.estabelecimento}</td>
                      <td className="px-5 py-2.5 text-muted-foreground">{e.frequencia}</td>
                      <td className="valor px-5 py-2.5 text-right text-muted-foreground">{e.quantidade}</td>
                      <td className="valor px-5 py-2.5 text-right text-muted-foreground">{fmt(e.ticket_medio)}</td>
                      <td className="valor px-5 py-2.5 text-right font-semibold text-foreground">{fmt(e.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              As compras se repetem em intervalos de cerca de 30 dias, o que indica possíveis
              recorrências. Nenhuma delas está confirmada como assinatura ou compromisso fixo.
            </p>
            <Recomendacao>
              {recomendacao("recorrentes") && <p>{recomendacao("recorrentes")}</p>}
              {recomendacao("United Airlines") && <p>{recomendacao("United Airlines")}</p>}
            </Recomendacao>
          </Painel>
        )}

        {tempo && (
          <Painel>
            <CabecalhoPadrao numero={3} tema="Evolução temporal" titulo={tempo.descricao} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Metrica rotulo="Despesas nos meses completos" valor={fmt(tempo.total)} />
              <Metrica
                rotulo="Primeira quinzena"
                valor={`${fmt(tempo.primeira_quinzena?.total)} · ${formatarPercentual(tempo.primeira_quinzena?.percentual)}`}
              />
              <Metrica
                rotulo="Segunda quinzena"
                valor={`${fmt(tempo.segunda_quinzena?.total)} · ${formatarPercentual(tempo.segunda_quinzena?.percentual)}`}
              />
            </div>

            {tempo.primeira_quinzena && tempo.segunda_quinzena && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold text-foreground">
                  Distribuição por quinzena ({(tempo.meses ?? []).map(nomeDoMes).join(" e ")})
                </p>
                <div
                  className="flex h-4 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`Primeira quinzena ${formatarPercentual(tempo.primeira_quinzena.percentual)}, segunda quinzena ${formatarPercentual(tempo.segunda_quinzena.percentual)}`}
                >
                  <div className="bg-chart-2" style={{ width: `${tempo.primeira_quinzena.percentual}%` }} />
                  <div className="bg-chart-1" style={{ width: `${tempo.segunda_quinzena.percentual}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-chart-2" aria-hidden /> Primeira quinzena
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-chart-1" aria-hidden /> Segunda quinzena
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6">
              <GraficoEvolucaoMensal altura="h-56" />
            </div>

            <div className="-mx-5 mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-y border-border bg-muted/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
                    <th scope="col" className="px-5 py-2.5 font-semibold">Mês</th>
                    <th scope="col" className="px-5 py-2.5 font-semibold">Cobertura</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Compras</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Total</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-semibold">Variação</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.evolucao_mensal.map((m) => (
                    <tr key={m.mes} className="border-b border-border last:border-0">
                      <td className="px-5 py-2.5 font-medium text-foreground first-letter:uppercase">{nomeDoMes(m.mes)}</td>
                      <td className="px-5 py-2.5">
                        {mesCompleto(m) ? <Selo tom="positivo">Completo</Selo> : <Selo tom="aviso">Parcial</Selo>}
                      </td>
                      <td className="valor px-5 py-2.5 text-right text-muted-foreground">{m.quantidade}</td>
                      <td className="valor px-5 py-2.5 text-right font-semibold text-foreground">{fmt(m.total)}</td>
                      <td className="valor px-5 py-2.5 text-right text-muted-foreground">
                        {m.variacao_percentual_mes_completo_anterior === null
                          ? mesCompleto(m)
                            ? "Sem mês completo anterior"
                            : "Não comparável"
                          : formatarPercentual(m.variacao_percentual_mes_completo_anterior)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Nos meses completos, {formatarPercentual(tempo.segunda_quinzena?.percentual)} das
              despesas ocorreram na segunda quinzena. A variação só é calculada entre meses
              completos; meses parciais não são comparados com eles.
            </p>
            {recomendacao("quinzena") && <Recomendacao>{recomendacao("quinzena")}</Recomendacao>}
          </Painel>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Painel titulo="Recomendações" descricao="Sugestões de organização financeira da análise.">
            <ListaNotas itens={rec} numerada />
          </Painel>
          <Painel titulo="Limitações da análise" descricao="Leve em conta ao interpretar os resultados.">
            <ListaNotas itens={dados.limitacoes} />
          </Painel>
        </div>
      </div>
    </>
  );
}
