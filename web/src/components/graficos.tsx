// Gráficos interativos (Recharts) alimentados diretamente pelo JSON.
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, Tooltip, XAxis, YAxis } from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { useMoeda } from "@/hooks/use-moeda";
import {
  dados,
  mesCompleto,
  type DespesaCategoria,
  type GastoEstabelecimento,
  type MesEvolucao,
} from "@/lib/finance";
import { formatarPercentual, mesCurto, nomeDoMes } from "@/lib/format";
import { cn } from "@/lib/utils";

const CORES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];
const cor = (i: number) => CORES[i % CORES.length] ?? "var(--chart-1)";

function Dica({ titulo, linhas }: { titulo: string; linhas: string[] }) {
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-card">
      <p className="font-bold text-foreground">{titulo}</p>
      {linhas.map((l) => (
        <p key={l} className="valor mt-0.5 text-muted-foreground">
          {l}
        </p>
      ))}
    </div>
  );
}

/** Rosca de despesas por categoria com legenda sincronizada ao passar o cursor ou tocar. */
export function GraficoCategorias() {
  const { fmt } = useMoeda();
  const itens = dados.despesas_por_categoria;
  const [ativo, setAtivo] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={{}} className="aspect-auto h-52 w-full">
        <PieChart>
          <Tooltip
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as DespesaCategoria | undefined;
              if (!active || !d) return null;
              return (
                <Dica
                  titulo={d.categoria}
                  linhas={[
                    `${fmt(d.total)} · ${formatarPercentual(d.percentual)}`,
                    `${d.quantidade} compras`,
                  ]}
                />
              );
            }}
          />
          <Pie
            data={itens}
            dataKey="total"
            nameKey="categoria"
            innerRadius="58%"
            outerRadius="95%"
            paddingAngle={2}
            strokeWidth={0}
            animationDuration={500}
            onMouseEnter={(_, i) => setAtivo(i)}
            onMouseLeave={() => setAtivo(null)}
          >
            {itens.map((d, i) => (
              <Cell
                key={d.categoria}
                fill={cor(i)}
                opacity={ativo === null || ativo === i ? 1 : 0.35}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>

      <ul className="space-y-1">
        {itens.map((d, i) => (
          <li key={d.categoria}>
            <button
              type="button"
              onMouseEnter={() => setAtivo(i)}
              onMouseLeave={() => setAtivo(null)}
              onFocus={() => setAtivo(i)}
              onBlur={() => setAtivo(null)}
              onClick={() => setAtivo(ativo === i ? null : i)}
              className={cn(
                "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                ativo === i ? "bg-secondary" : "hover:bg-secondary/60",
              )}
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: cor(i) }} aria-hidden />
              <span className="truncate text-foreground">{d.categoria}</span>
              <span className="valor text-right">
                <span className="font-semibold text-foreground">{fmt(d.total)}</span>
                <span className="ml-2 inline-block w-14 text-muted-foreground">
                  {formatarPercentual(d.percentual)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras mensais: meses parciais em tom claro, para não serem lidos como meses completos. */
export function GraficoEvolucaoMensal({ altura = "h-64" }: { altura?: string }) {
  const { fmt, eixo } = useMoeda();
  const itens = dados.evolucao_mensal;
  return (
    <div>
      <ChartContainer config={{}} className={cn("aspect-auto w-full", altura)}>
        <BarChart data={itens} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="mes" tickFormatter={mesCurto} tickLine={false} axisLine={false} />
          <YAxis tickFormatter={eixo} tickLine={false} axisLine={false} width={76} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const m = payload?.[0]?.payload as MesEvolucao | undefined;
              if (!active || !m) return null;
              return (
                <Dica
                  titulo={nomeDoMes(m.mes)}
                  linhas={[
                    `${fmt(m.total)} em ${m.quantidade} compras`,
                    mesCompleto(m) ? "Mês completo" : "Mês parcial: não comparável",
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={56} animationDuration={500}>
            {itens.map((m) => (
              <Cell key={m.mes} fill={mesCompleto(m) ? "var(--chart-1)" : "var(--chart-6)"} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-1" aria-hidden /> Mês completo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-6" aria-hidden /> Mês parcial (não
          comparável)
        </span>
      </div>
    </div>
  );
}

/** Barras horizontais genéricas para rankings de valores. */
function BarrasHorizontais<T extends { total: number }>({
  itens,
  chave,
  destaque,
  dica,
  altura,
}: {
  itens: T[];
  chave: keyof T & string;
  destaque: (item: T) => boolean;
  dica: (item: T) => { titulo: string; linhas: string[] };
  altura: string;
}) {
  const { eixo } = useMoeda();
  return (
    <ChartContainer config={{}} className={cn("aspect-auto w-full", altura)}>
      <BarChart data={itens} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" tickFormatter={eixo} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey={chave}
          tickLine={false}
          axisLine={false}
          width={150}
          tickFormatter={(v: string) => (v.length > 23 ? `${v.slice(0, 22)}…` : v)}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const item = payload?.[0]?.payload as T | undefined;
            if (!active || !item) return null;
            return <Dica {...dica(item)} />;
          }}
        />
        <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={22} animationDuration={500}>
          {itens.map((item, i) => (
            <Cell key={i} fill={destaque(item) ? "var(--chart-1)" : "var(--chart-6)"} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

export function GraficoCategoriasBarras({ destacadas }: { destacadas: string[] }) {
  const { fmt } = useMoeda();
  return (
    <BarrasHorizontais<DespesaCategoria>
      itens={dados.despesas_por_categoria}
      chave="categoria"
      altura="h-60"
      destaque={(c) => destacadas.includes(c.categoria)}
      dica={(c) => ({
        titulo: c.categoria,
        linhas: [`${fmt(c.total)} · ${formatarPercentual(c.percentual)}`, `${c.quantidade} compras`],
      })}
    />
  );
}

export function GraficoEstabelecimentos({ destacados }: { destacados: string[] }) {
  const { fmt } = useMoeda();
  return (
    <BarrasHorizontais<GastoEstabelecimento>
      itens={dados.gastos_por_estabelecimento}
      chave="estabelecimento"
      altura="h-80"
      destaque={(e) => destacados.includes(e.estabelecimento)}
      dica={(e) => ({
        titulo: e.estabelecimento,
        linhas: [
          `${fmt(e.total)} em ${e.quantidade} compras`,
          `Valor médio ${fmt(e.ticket_medio)}`,
          e.frequencia,
        ],
      })}
    />
  );
}
