import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { useState } from "react";

import { CabecalhoPagina, Painel, Selo } from "@/components/blocos";
import { useMoeda } from "@/hooks/use-moeda";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categorias,
  CONVENCAO_SINAIS,
  dados,
  MOVIMENTACOES,
  movimentacaoDe,
  type Movimentacao,
  type Transacao,
  ORIENTACAO_DIVIDAS,
} from "@/lib/finance";
import { formatarData, normalizar } from "@/lib/format";
import { metadados } from "@/lib/seo";
import { cn } from "@/lib/utils";

// Filtros e ordenação ficam na URL, para que a visão possa ser recarregada ou compartilhada.
type Busca = {
  q?: string;
  categoria?: string;
  tipo?: string;
  de?: string;
  ate?: string;
  ordem?: string;
  dir?: string;
};
const CHAVES = ["q", "categoria", "tipo", "de", "ate", "ordem", "dir"] as const;

export const Route = createFileRoute("/transacoes")({
  validateSearch: (bruto: Record<string, unknown>): Busca => {
    const busca: Busca = {};
    for (const chave of CHAVES) {
      const valor = bruto[chave];
      if (typeof valor === "string" && valor) busca[chave] = valor;
      else if (typeof valor === "number") busca[chave] = String(valor);
    }
    return busca;
  },
  head: () =>
    metadados(
      "Transações financeiras",
      "As 48 transações da demonstração com filtros por período, categoria, descrição e tipo de movimentação.",
    ),
  component: Transacoes,
});

type Coluna = "data" | "descricao" | "categoria" | "tipo" | "valor";
const COLUNAS: { id: Coluna; rotulo: string; direita?: boolean }[] = [
  { id: "data", rotulo: "Data" },
  { id: "descricao", rotulo: "Descrição" },
  { id: "categoria", rotulo: "Categoria" },
  { id: "tipo", rotulo: "Movimentação" },
  { id: "valor", rotulo: "Valor", direita: true },
];

const TODOS = "todos";

const TOM_SELO: Record<Movimentacao, "negativo" | "positivo" | "neutro" | "aviso"> = {
  despesa: "negativo",
  receita: "positivo",
  credito: "positivo",
  transferencia: "neutro",
  cartao: "aviso",
  divida: "aviso",
};

/** Saídas são positivas no JSON; a exibição usa sinal e cor para deixar o sentido claro. */
function Valor({ t }: { t: Transacao }) {
  const { fmt } = useMoeda();
  const entrada = t.valor < 0;
  const despesa = movimentacaoDe(t) === "despesa";
  return (
    <span
      className={cn(
        "valor font-semibold",
        entrada ? "text-success" : despesa ? "text-destructive" : "text-foreground",
      )}
    >
      {entrada ? "+ " : "− "}
      {fmt(Math.abs(t.valor))}
    </span>
  );
}

function Transacoes() {
  const { fmt } = useMoeda();
  const busca = Route.useSearch();
  const navigate = Route.useNavigate();
  const [texto, setTexto] = useState(busca.q ?? "");
  const { inicio, fim } = dados.metadados.periodo_analisado;

  function definir(chave: keyof Busca, valor: string) {
    void navigate({
      to: ".",
      replace: true,
      search: (anterior) => {
        const proxima = { ...anterior };
        if (valor) proxima[chave] = valor;
        else delete proxima[chave];
        return proxima;
      },
    });
  }

  function limpar() {
    setTexto("");
    void navigate({ to: ".", replace: true, search: {} });
  }

  const ordem: Coluna = COLUNAS.some((c) => c.id === busca.ordem) ? (busca.ordem as Coluna) : "data";
  const crescente = busca.dir === "asc";

  function ordenarPor(coluna: Coluna) {
    const proximaDirecao = ordem === coluna && !crescente ? "asc" : "desc";
    void navigate({
      to: ".",
      replace: true,
      search: (anterior) => ({ ...anterior, ordem: coluna, dir: proximaDirecao }),
    });
  }

  const termo = normalizar(busca.q ?? "");
  const filtradas = dados.transacoes
    .filter((t) => {
      if (busca.categoria && t.categoria !== busca.categoria) return false;
      if (busca.tipo && movimentacaoDe(t) !== busca.tipo) return false;
      if (busca.de && t.data < busca.de) return false;
      if (busca.ate && t.data > busca.ate) return false;
      if (termo) {
        const alvo = normalizar(`${t.descricao} ${t.estabelecimento ?? ""} ${t.categoria} ${t.tipo}`);
        if (!alvo.includes(termo)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const comparacao =
        ordem === "valor"
          ? a.valor - b.valor
          : String(a[ordem]).localeCompare(String(b[ordem]), "pt-BR");
      return crescente ? comparacao : -comparacao;
    });

  const despesasFiltradas = filtradas.filter((t) => movimentacaoDe(t) === "despesa");
  const totalDespesas =
    Math.round(despesasFiltradas.reduce((soma, t) => soma + t.valor, 0) * 100) / 100;
  const temFiltro = Boolean(busca.q || busca.categoria || busca.tipo || busca.de || busca.ate);

  return (
    <>
      <CabecalhoPagina
        titulo="Transações financeiras"
        descricao={`${dados.transacoes.length} transações entre ${formatarData(inicio)} e ${formatarData(fim)}. Clique nos títulos das colunas para ordenar.`}
      />

      <Painel className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Label htmlFor="pesquisa">Descrição</Label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="pesquisa"
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value);
                  definir("q", e.target.value.trim());
                }}
                placeholder="Pesquisar por descrição ou estabelecimento"
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="categoria">Categoria</Label>
            <Select
              value={busca.categoria ?? TODOS}
              onValueChange={(v) => definir("categoria", v === TODOS ? "" : v)}
            >
              <SelectTrigger id="categoria" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todas as categorias</SelectItem>
                {categorias.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="tipo">Tipo de movimentação</Label>
            <Select
              value={busca.tipo ?? TODOS}
              onValueChange={(v) => definir("tipo", v === TODOS ? "" : v)}
            >
              <SelectTrigger id="tipo" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos os tipos</SelectItem>
                {MOVIMENTACOES.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="de">De</Label>
            <Input
              id="de"
              type="date"
              min={inicio}
              max={fim}
              value={busca.de ?? ""}
              onChange={(e) => definir("de", e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="ate">Até</Label>
            <Input
              id="ate"
              type="date"
              min={inicio}
              max={fim}
              value={busca.ate ?? ""}
              onChange={(e) => definir("ate", e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div className="flex items-end">
            <Button variant="outline" onClick={limpar} disabled={!temFiltro} className="w-full sm:w-auto">
              <X className="size-4" aria-hidden />
              Limpar filtros
            </Button>
          </div>
        </div>
      </Painel>

      <Painel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
          <p className="text-muted-foreground" aria-live="polite">
            <strong className="font-bold text-foreground">{filtradas.length}</strong> de{" "}
            {dados.transacoes.length} transações
          </p>
          <p className="text-muted-foreground">
            Despesas na seleção:{" "}
            <strong className="valor font-bold text-destructive">{fmt(totalDespesas)}</strong>{" "}
            ({despesasFiltradas.length})
          </p>
        </div>

        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/60 text-left">
                {COLUNAS.map((c) => {
                  const ativa = ordem === c.id;
                  const Icone = !ativa ? ArrowUpDown : crescente ? ArrowUp : ArrowDown;
                  return (
                    <th
                      key={c.id}
                      scope="col"
                      aria-sort={ativa ? (crescente ? "ascending" : "descending") : "none"}
                      className={cn("px-5 py-2.5 font-semibold", c.direita && "text-right")}
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor(c.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs tracking-wide uppercase hover:text-foreground",
                          ativa ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {c.rotulo}
                        <Icone className="size-3.5" aria-hidden />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filtradas.map((t, i) => {
                const mov = movimentacaoDe(t);
                return (
                  <tr key={`${t.data}-${t.descricao}-${i}`} className="border-b border-border last:border-0">
                    <td className="valor px-5 py-3 whitespace-nowrap text-muted-foreground">
                      {formatarData(t.data)}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-foreground">{t.descricao}</p>
                      {t.estabelecimento && t.estabelecimento !== t.descricao && (
                        <p className="text-xs text-muted-foreground">{t.estabelecimento}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{t.categoria}</td>
                    <td className="px-5 py-3">
                      <Selo tom={TOM_SELO[mov]}>{t.tipo}</Selo>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Valor t={t} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtradas.length === 0 && (
          <p className="px-2 py-10 text-center text-sm text-muted-foreground">
            {busca.tipo === "receita"
              ? "Nenhuma receita foi identificada nos dados disponíveis."
              : "Nenhuma transação corresponde aos filtros selecionados."}
          </p>
        )}

        <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          {CONVENCAO_SINAIS} {ORIENTACAO_DIVIDAS} Somente “Despesa de consumo” entra no total de
          despesas; transferências e pagamentos de cartão ou dívida são listados à parte para evitar
          dupla contagem.
        </p>
      </Painel>
    </>
  );
}
