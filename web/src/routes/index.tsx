import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CalendarRange,
  CreditCard,
  ReceiptText,
  ShoppingBag,
  Wallet,
  WalletCards,
} from "lucide-react";

import { CabecalhoPagina, Indicador, ListaNotas, Painel, Selo } from "@/components/blocos";
import { useMoeda } from "@/hooks/use-moeda";
import { GraficoCategorias, GraficoEvolucaoMensal } from "@/components/graficos";
import { CONVENCAO_SINAIS, dados, indicadores, ORIENTACAO_DIVIDAS } from "@/lib/finance";
import { formatarData } from "@/lib/format";
import { metadados } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    metadados(
      "Painel financeiro",
      "Saldos, despesas, dívidas e gráficos de gastos calculados a partir de dados fictícios da Plaid Sandbox.",
    ),
  component: PainelFinanceiro,
});

function PainelFinanceiro() {
  const { fmt, moeda } = useMoeda();
  const { metadados: meta } = dados;

  return (
    <>
      <CabecalhoPagina
        titulo="Painel financeiro"
        descricao="Visão geral das suas contas, despesas e dívidas no período analisado."
      >
        <div className="flex flex-wrap gap-2">
          <Selo>
            <CalendarRange className="size-3.5" aria-hidden />
            {formatarData(meta.periodo_analisado.inicio)} a {formatarData(meta.periodo_analisado.fim)}
          </Selo>
          <Selo tom="positivo">
            {moeda === meta.moeda
              ? `Moeda original: ${meta.moeda}`
              : `Valores em ${moeda} · original: ${meta.moeda}`}
          </Selo>
        </div>
      </CabecalhoPagina>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Indicador
          rotulo="Saldo atual"
          valor={fmt(indicadores.saldoAtual)}
          detalhe="Conta corrente e poupança"
          icone={Wallet}
          tom="positivo"
        />
        <Indicador
          rotulo="Saldo disponível"
          valor={fmt(indicadores.saldoDisponivel)}
          detalhe="Conta corrente e poupança, sem limites de crédito"
          icone={WalletCards}
          tom="positivo"
        />
        <Indicador
          rotulo="Despesas do período"
          valor={fmt(indicadores.totalDespesas)}
          detalhe={`${indicadores.quantidadeDespesas} compras efetivadas`}
          icone={ShoppingBag}
          tom="negativo"
        />
        <Indicador
          rotulo="Total de dívidas"
          valor={fmt(indicadores.totalDividas)}
          detalhe={`Empréstimos ${fmt(indicadores.dividasEmprestimos)} · Cartões ${fmt(indicadores.dividasCartoes)}`}
          icone={CreditCard}
          tom="negativo"
        />
        <Indicador
          rotulo="Contas bancárias"
          valor={String(indicadores.contasBancarias)}
          detalhe={`De ${indicadores.totalContas} contas no total`}
          icone={Building2}
        />
        <Indicador
          rotulo="Transações analisadas"
          valor={String(indicadores.transacoes)}
          detalhe={`${dados.resumo_financeiro.efetivadas} efetivadas · ${dados.resumo_financeiro.pendentes} pendentes`}
          icone={ReceiptText}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Painel
          titulo="Despesas por categoria"
          descricao="Participação de cada categoria no total de despesas."
          acao={<Atalho to="/analise" rotulo="Ver análise" />}
        >
          <GraficoCategorias />
        </Painel>
        <Painel
          titulo="Evolução mensal dos gastos"
          descricao="Setembro e dezembro têm cobertura parcial."
          acao={<Atalho to="/transacoes" rotulo="Ver transações" />}
        >
          <GraficoEvolucaoMensal />
        </Painel>
      </div>

      <Painel
        className="mt-6"
        titulo="Como ler estes números"
        descricao={`Fonte: ${meta.fonte} ${meta.ambiente} · Data de referência dos saldos: ${meta.data_consulta_saldos ?? "não informada"}`}
      >
        <ListaNotas itens={[meta.criterio_despesas, CONVENCAO_SINAIS, ORIENTACAO_DIVIDAS]} />
      </Painel>
    </>
  );
}

function Atalho({ to, rotulo }: { to: "/analise" | "/transacoes"; rotulo: string }) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent-foreground hover:underline"
    >
      {rotulo}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}
