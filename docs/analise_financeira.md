# Análise exploratória de gastos na Plaid Sandbox

## 1. Objetivo da análise

Identificar quais categorias e estabelecimentos concentram as despesas de consumo, quais compras se repetem e como os gastos se distribuem ao longo do mês. A análise orienta a revisão do orçamento e o planejamento de caixa no cenário simulado.

## 2. Fonte dos dados e ambiente Plaid Sandbox

A base reúne as movimentações fictícias retornadas pela Plaid Sandbox na sincronização anterior, realizada pelo servidor MCP Financeiro com a ferramenta `sync_transactions`. Este relatório utiliza exclusivamente os resultados daquela consulta. Todos os valores estão em dólares dos Estados Unidos (USD), sem conversão cambial.

> **Moeda e reprodução.** Os cálculos abaixo usam a [base original em USD](../data/dados_financeiros.json). Na [aplicação publicada](https://financas-inteligentes-andreia.lovable.app), selecione USD para conferir os mesmos valores ou BRL para visualizá-los à taxa demonstrativa fixa de US$ 1,00 = R$ 5,00. A conversão preserva quantidades e percentuais. A interface usa uma cópia estática do JSON, sem conexão bancária em tempo real.

## 3. Período e quantidade de transações analisadas

| Indicador | Resultado |
|---|---:|
| Período das movimentações | 20/09/2026 a 10/12/2026 |
| Transações adicionadas | 48 |
| Transações modificadas | 0 |
| Transações removidas | 0 |
| Duplicidades identificadas | 0 |
| Total de transações válidas | 48 |
| Transações efetivadas | 48 |
| Transações pendentes | 0 |
| Despesas de consumo efetivadas | 30 |
| **Despesas brutas de consumo** | **USD 6.587,88** |

## 4. Metodologia de classificação das movimentações

A sincronização abrangeu todas as páginas disponíveis. Após a consolidação dos registros, cada movimentação efetivada foi classificada pela categoria financeira da Plaid e pelo sentido do fluxo. Na convenção da Plaid, valores positivos indicam saídas e negativos indicam entradas.

| Natureza da movimentação | Quantidade | Valor (USD) |
|---|---:|---:|
| Despesas de consumo | 30 | +6.587,88 |
| Transferências de saída | 6 | +20.550,00 |
| Transferências de entrada | 3 | −12,66 |
| Pagamentos de cartões de crédito | 3 | +75,00 |
| Outros pagamentos de dívida | 3 | +6.235,50 |
| Créditos associados a viagens | 3 | −1.500,00 |
| Receitas classificadas como renda | 0 | — |
| **Total de movimentações** | **48** | — |

Somente as 30 saídas de consumo compõem a base de despesas brutas. Transferências e pagamentos de dívida ficaram separados para evitar, em particular, contar uma compra e o posterior pagamento da fatura como duas despesas. O travessão indica que não há valor a apresentar.

A United Airlines registrou três compras de USD 500,00 e três créditos de igual valor individual. Sem confirmação de vínculo entre os lançamentos, os créditos foram mantidos em separado, sem dedução das despesas de viagem ou classificação como renda.

As participações foram calculadas sobre os totais antes do arredondamento. O ticket médio corresponde ao valor das compras dividido pela quantidade de compras do grupo. Médias e percentuais são apresentados com duas casas decimais.

## 5. Concentração de despesas por categoria

Quatro categorias somaram **USD 6.084,18**, equivalentes a **92,35%** das despesas brutas.

| Categoria | Transações | Total (USD) | Participação |
|---|---:|---:|---:|
| Alimentação e bebidas | 9 | 1.548,99 | 23,51% |
| Transporte | 9 | 1.535,19 | 23,30% |
| Moradia e serviços essenciais | 3 | 1.500,00 | 22,77% |
| Viagens | 3 | 1.500,00 | 22,77% |
| Mercadorias em geral | 3 | 268,20 | 4,07% |
| Cuidados pessoais | 3 | 235,50 | 3,57% |
| **Total** | **30** | **6.587,88** | **100,00%** |

As participações individuais somam 99,99% por arredondamento.

Alimentação e transporte responderam por USD 3.084,18 (46,82%). Apenas KFC e Madison Bicycle Shop somaram USD 3.000,00 (45,54% de toda a despesa bruta). A revisão dessas seis compras permite avaliar a maior parte dos gastos das duas categorias.

## 6. Identificação de possíveis gastos recorrentes

A comparação considerou o estabelecimento ou a descrição da compra, o valor e o intervalo entre lançamentos. A Uber apresentou a maior frequência, com seis compras que somaram USD 35,19. Já os quatro estabelecimentos com compras de USD 500,00 concentraram **USD 6.000,00 (91,08%)**.

| Estabelecimento | Compras | Total (USD) | Ticket médio (USD) | Frequência observada |
|---|---:|---:|---:|---|
| Uber | 6 | 35,19 | 5,87 | Duas por ciclo de 30 dias |
| KFC | 3 | 1.500,00 | 500,00 | Mensal |
| Madison Bicycle Shop | 3 | 1.500,00 | 500,00 | Mensal |
| Tectra Inc | 3 | 1.500,00 | 500,00 | Mensal |
| United Airlines | 3 | 1.500,00 | 500,00 | Mensal |
| SparkFun | 3 | 268,20 | 89,40 | Mensal |
| Touchstone Climbing | 3 | 235,50 | 78,50 | Mensal |
| McDonald's | 3 | 36,00 | 12,00 | Mensal |
| Starbucks | 3 | 12,99 | 4,33 | Mensal |
| **Total** | **30** | **6.587,88** | **219,60** | — |

### Compras de valor constante em intervalos de 30 dias

Todas as datas abaixo referem-se a 2026.

| Estabelecimento | Primeira compra | Segunda compra | Terceira compra | Valor individual (USD) |
|---|---|---|---|---:|
| KFC | 20/09 | 20/10 | 19/11 | 500,00 |
| Madison Bicycle Shop | 20/09 | 20/10 | 19/11 | 500,00 |
| Tectra Inc | 21/09 | 21/10 | 20/11 | 500,00 |
| United Airlines | 26/09 | 26/10 | 25/11 | 500,00 |
| SparkFun | 07/10 | 06/11 | 06/12 | 89,40 |
| Touchstone Climbing | 09/10 | 08/11 | 08/12 | 78,50 |
| McDonald's | 08/10 | 07/11 | 07/12 | 12,00 |
| Starbucks | 08/10 | 07/11 | 07/12 | 4,33 |

A regularidade sugere possíveis recorrências. A confirmação de uma assinatura ou obrigação contratual exige evidências adicionais.

## 7. Evolução mensal e concentração temporal das despesas

| Período | Despesas | Total bruto (USD) | Ticket médio (USD) | Cobertura |
|---|---:|---:|---:|---|
| Setembro/2026 | 5 | 2.006,33 | 401,27 | Parcial, a partir de 20/09 |
| Outubro/2026 | 10 | 2.195,96 | 219,60 | Mês completo no intervalo |
| Novembro/2026 | 10 | 2.195,96 | 219,60 | Mês completo no intervalo |
| Dezembro/2026 | 5 | 189,63 | 37,93 | Parcial, até 10/12 |
| **Total** | **30** | **6.587,88** | **219,60** | — |

### Comparação entre os meses completos

| Indicador | Outubro | Novembro | Variação |
|---|---:|---:|---:|
| Despesas brutas (USD) | 2.195,96 | 2.195,96 | 0,00% |
| Quantidade de compras | 10 | 10 | 0,00% |
| Ticket médio (USD) | 219,60 | 219,60 | 0,00% |

Os gastos permaneceram estáveis entre outubro e novembro. O valor menor de dezembro abrange apenas os dez primeiros dias, o que impede concluir que houve redução mensal.

### Distribuição por quinzena

A participação conjunta usa como base os USD 4.391,92 gastos em outubro e novembro.

| Período | Outubro (USD) | Novembro (USD) | Participação conjunta |
|---|---:|---:|---:|
| Primeira quinzena (dias 1 a 15) | 189,63 | 189,63 | 8,64% |
| Segunda quinzena (dia 16 ao fim do mês) | 2.006,33 | 2.006,33 | 91,36% |
| **Total** | **2.195,96** | **2.195,96** | **100,00%** |

Em cada mês completo, as quatro compras de USD 500,00 ocorreram na segunda quinzena. Essa concentração explica a maior necessidade de recursos para consumo na segunda metade do mês.

## 8. Recomendações financeiras

| Padrão identificado | Principal evidência | Ação recomendada | Prioridade |
|---|---|---|---|
| Concentração por categoria | 92,35% em quatro categorias | Definir orçamentos por categoria | Alta |
| Recorrência de compras | 91,08% dos gastos em quatro estabelecimentos | Monitorar cobranças recorrentes de alto valor | Alta |
| Concentração temporal | 91,36% na segunda quinzena dos meses completos | Planejar o fluxo de caixa quinzenal | Alta |

1. **Revisar as maiores compras.** Conferir as categorias de KFC e Madison Bicycle Shop e conciliar os créditos da United Airlines antes de definir limites de consumo.
2. **Acompanhar recorrências.** Configurar alertas para compras repetidas de USD 500,00 e confirmar quais representam compromissos fixos.
3. **Planejar a disponibilidade de caixa.** Usar o calendário das compras confirmadas para reservar recursos antes da segunda quinzena. Acompanhar pagamentos de dívidas separadamente no planejamento de caixa.

## 9. Limitações da análise

- A base é fictícia. A repetição exata de valores e intervalos pode decorrer da geração sintética das transações.
- Apenas outubro e novembro estão integralmente contidos no período. A amostra é insuficiente para estimar sazonalidade ou tendências de longo prazo.
- A ausência de lançamentos classificados como renda impede calcular uma taxa de poupança confiável.
- A natureza dos créditos da United Airlines permanece incerta. O total bruto de viagens pode diferir do custo líquido.
- As categorias refletem a classificação da Plaid e podem exigir revisão individual.

## 10. Conclusão

As 30 despesas de consumo somaram **USD 6.587,88**. Doze compras de USD 500,00 responderam por **91,08%** desse total. Em outubro e novembro, todas essas compras de alto valor ocorreram na segunda quinzena. A prioridade no cenário analisado é confirmar a natureza dessas cobranças, conciliar os créditos de viagens e ajustar o calendário de caixa às recorrências verificadas.
