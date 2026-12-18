# Especificação e Desenvolvimento da Aplicação Web

## 1. Contexto

A aplicação **Finanças Inteligentes — Assistente Financeiro Digital** foi desenvolvida no Lovable a partir dos requisitos funcionais definidos para o projeto. A integração MCP em Python permitiu consultar contas, saldos e transações fictícias na Plaid Sandbox. Os resultados foram organizados em uma base demonstrativa para que o usuário pudesse explorar os gastos, conferir as dívidas e identificar possíveis recorrências.

## 2. Especificação original enviada ao Lovable

A especificação original foi recuperada e documentada integralmente a seguir, com os 11 tópicos enviados ao Lovable.

Crie uma aplicação web responsiva chamada "Finanças Inteligentes — Assistente Financeiro Digital", inteiramente em português do Brasil, destinada à análise e organização financeira pessoal.

### 1. Objetivo

Desenvolver um assistente financeiro interativo que permita consultar contas, saldos, transações, padrões de consumo e recomendações de organização financeira.

### 2. Fonte de dados

Utilize exclusivamente o arquivo dados_financeiros.json anexado, contendo dados fictícios coletados da Plaid Sandbox por meio de uma integração MCP desenvolvida em Python.

Utilize o JSON como fonte central de dados da aplicação. Não invente informações, não substitua os dados existentes por exemplos genéricos e não converta valores de USD para BRL.

Identifique a aplicação como um ambiente demonstrativo com dados fictícios.

### 3. Identidade visual

Design moderno, elegante e profissional, inspirado em bancos digitais.

Paleta de cores: azul-marinho, branco, cinza-claro e verde.

Utilize vermelho discretamente para despesas e dívidas.

Tipografia moderna e de fácil leitura.

Ícones intuitivos.

Menu lateral de navegação.

Layout responsivo para computadores, tablets e celulares.

Evite excesso de elementos decorativos e gradientes.

### 4. Dashboard financeiro

Crie uma página inicial com indicadores calculados a partir do JSON:

- Saldo atual em conta corrente e poupança.
- Saldo disponível nessas contas.
- Total de despesas do período.
- Total de dívidas.
- Quantidade de contas bancárias.
- Quantidade de transações analisadas.

Inclua gráficos interativos de despesas por categoria e evolução mensal dos gastos.

Apresente o período analisado e a moeda original dos dados.

### 5. Assistente financeiro

Crie uma interface de chat funcional, com campo de digitação, botão de envio, histórico de mensagens e sugestões de perguntas.

O assistente deverá interpretar perguntas relacionadas aos dados financeiros disponíveis e apresentar respostas em português, utilizando consultas e cálculos sobre o JSON.

Implemente inicialmente um mecanismo local de interpretação de perguntas por intenções e palavras-chave, sem depender de serviços externos.

Sugestões de perguntas:

- Qual é meu saldo disponível?
- Onde estou gastando mais?
- Quais são minhas principais dívidas?
- Quais são meus gastos recorrentes?
- Quanto gastei no último mês completo?
- Como posso economizar?
- Quais são meus três principais padrões de gastos?

Quando não houver informações suficientes para responder, informe essa limitação de maneira clara.

Não apresente respostas inventadas.

### 6. Contas e saldos

Crie uma página com as 14 contas disponíveis no JSON, organizadas por tipo.

Diferencie contas bancárias, cartões de crédito, empréstimos, financiamentos e investimentos.

Apresente saldos atuais, disponíveis e limites de crédito, quando existentes.

Não considere limites de crédito como recursos próprios.

### 7. Transações financeiras

Crie uma tabela com as 48 transações disponíveis no arquivo JSON.

Inclua filtros funcionais por período, categoria, descrição e tipo de movimentação.

Diferencie receitas, despesas, transferências e pagamentos de cartões.

Permita pesquisar e ordenar as movimentações.

### 8. Análise de gastos

Apresente os três padrões identificados na análise financeira:

- Concentração de despesas por categoria.
- Frequência de compras e possíveis gastos recorrentes.
- Evolução temporal e concentração das despesas.

Utilize gráficos, indicadores, interpretações e recomendações presentes no JSON.

Identifique períodos mensais incompletos e não os compare diretamente com meses completos.

### 9. Melhoria adicional — Alertas financeiros

Implemente uma seção de alertas para possíveis despesas recorrentes de alto valor.

Permita que o usuário configure um limite monetário em USD para destacar possíveis recorrências acima desse valor.

Apresente estabelecimento, frequência, valor e recomendação.

Não classifique possíveis recorrências como assinaturas confirmadas.

### 10. Segurança e arquitetura

Utilize a base JSON estática local.

Não solicite credenciais bancárias.

Não utilize tokens ou chaves de API.

Não implemente conexão bancária em tempo real nesta versão.

Não utilize banco de dados externo, Supabase ou serviços pagos nesta etapa.

Não implemente autenticação desnecessária.

Preserve valores ausentes sem transformá-los em zero.

Evite dupla contabilização de despesas.

### 11. Qualidade e documentação

Utilize React, TypeScript e componentes reutilizáveis, com código organizado e comentários técnicos objetivos.

Garanta que todos os menus, botões, filtros, gráficos e funcionalidades do chat estejam operacionais.

Utilize linguagem natural, profissional e clara.

Não inclua assinaturas automáticas de autoria ou coautoria, preservando atribuições e licenças obrigatórias.

Desenvolva uma aplicação funcional, e não apenas um protótipo visual.

## 3. Arquivo de dados utilizado

A aplicação utiliza uma [cópia local](../web/src/data/dados_financeiros.json) da [base principal](../data/dados_financeiros.json), com **14 contas e 48 transações fictícias** de 20/09/2026 a 10/12/2026. A base mantém USD como moeda original. A seção 10 descreve a conversão de exibição na versão publicada.

As 48 movimentações foram efetivadas. A [análise financeira](analise_financeira.md) classifica 30 delas como despesas de consumo, que somam US$ 6.587,88. Transferências, pagamentos de cartões, outros pagamentos de dívidas e créditos de viagens ficam fora desse total.

## 4. Funcionalidades implementadas

| Área | Funcionalidade |
| --- | --- |
| Painel financeiro | Exibe saldos, dívidas, quantidade de contas e transações, despesas por categoria e evolução mensal. |
| Assistente financeiro | Responde em português a perguntas sobre a base, com detalhamento das dívidas e dos padrões de gastos. |
| Contas e saldos | Organiza a consulta de saldos e distingue recursos próprios, dívidas e crédito disponível. |
| Transações financeiras | Permite ordenar lançamentos, filtrar por descrição, categoria, tipo e período e conferir o total de despesas da seleção. |
| Análise de gastos | Apresenta concentração por categoria, frequência por estabelecimento, distribuição temporal, recomendações e limitações. |
| Alertas financeiros | Destaca possíveis recorrências cujo valor individual supera o limite definido pelo usuário. |

## 5. Ajustes realizados durante o desenvolvimento

### Correção da resposta sobre o terceiro padrão de gastos

A [resposta corrigida do assistente](../screenshots/11_teste_padroes_de_gastos.png) distingue o total dos dois meses completos da parcela gasta em cada quinzena. A comparação abrange outubro e novembro de 2026. Setembro e dezembro têm cobertura parcial.

| Período em outubro e novembro | Despesas | Participação |
| --- | ---: | ---: |
| Primeira quinzena de cada mês, do dia 1 ao dia 15 | US$ 379,26 | 8,64% |
| Segunda quinzena de cada mês, do dia 16 até o fim do mês | US$ 4.012,66 | 91,36% |
| **Total dos meses completos** | **US$ 4.391,92** | **100,00%** |

O percentual de 91,36% corresponde à participação da segunda quinzena no total dos dois meses. A [tela de evolução temporal](../screenshots/19_analise_evolucao_temporal.png) apresenta a mesma distribuição e mostra que outubro e novembro tiveram despesas idênticas de US$ 2.195,96 cada.

## 6. Melhoria adicional

A tela de alertas permite digitar um limite por compra ou selecionar um dos valores sugeridos. A comparação usa o valor individual de cada ocorrência. O total acumulado no período serve para avaliar o impacto das séries destacadas.

| Limite testado | Séries acima do limite | Total destacado no período | Evidência |
| --- | ---: | ---: | --- |
| US$ 100,00 | 4 de 10 | US$ 6.000,00 | [Alertas com limite de US$ 100](../screenshots/12_melhoria_alertas_financeiros.png) |
| US$ 600,00 | 0 de 10 | US$ 0,00 | [Teste com limite personalizado](../screenshots/13_teste_limite_personalizado.png) |

Por exemplo, a série de Madison Bicycle Shop reúne três compras de US$ 500,00. Embora somem US$ 1.500,00, cada compra fica abaixo do limite de US$ 600,00. A interface identifica essas repetições como possíveis recorrências, sem presumir que sejam assinaturas.

## 7. Validação das funcionalidades

As capturas registram os resultados observados na interface. A tabela distingue as verificações diretas dos indicadores disponíveis em outras telas.

| Evidência | Resultado observado |
| --- | --- |
| [Painel publicado](../screenshots/20_painel_publicado_usd.png) | Exibe 14 contas no total, 6 contas bancárias, 48 transações efetivadas e nenhuma pendente. |
| [Consulta de dívidas](../screenshots/10_teste_assistente_financeiro.png) | O assistente discrimina US$ 158.275,89 em empréstimos e financiamentos e US$ 5.430,00 em cartões, totalizando US$ 163.705,89. |
| [Saldos da consulta local](../screenshots/06_consulta_saldos_bancarios.png) | Os US$ 320,00 de saldo atual e US$ 300,00 disponíveis em conta corrente e poupança coincidem com o painel. A navegação mostra a área de contas e saldos, mas não há captura dedicada à tela interna. |
| [Listagem](../screenshots/14_transacoes_financeiras.png) e [filtro por KFC](../screenshots/15_teste_filtro_transacoes.png) | A busca seleciona 3 das 48 transações, com despesas de US$ 1.500,00. |
| [Concentração de despesas](../screenshots/16_analise_concentracao_despesas.png) | Quatro categorias concentram US$ 6.084,18, equivalentes a 92,35% do consumo. |
| [Frequência das compras](../screenshots/18_analise_frequencia_recorrencias.png) | Doze compras de US$ 500,00 em quatro estabelecimentos representam 91,08% das despesas. |
| [Recomendações e limitações](../screenshots/17_recomendacoes_e_limitacoes.png) | A interface apresenta orientações de revisão das compras e informa as restrições da base fictícia. |

As seções 5 e 6 detalham as verificações da resposta sobre as quinzenas e dos dois limites de alerta.

## 8. Publicação da aplicação

[https://financas-inteligentes-andreia.lovable.app](https://financas-inteligentes-andreia.lovable.app)

## 9. Limitações da versão atual

A aplicação publicada utiliza dados estáticos em JSON, sem conexão bancária em tempo real. A integração MCP com a Plaid Sandbox foi validada separadamente no ambiente local, conforme as evidências de [consulta de contas](../screenshots/05_consulta_contas_bancarias.png) e [sincronização de transações](../screenshots/07_consulta_transacoes_financeiras.png). Novas consultas locais não atualizam automaticamente a demonstração publicada.

## 10. Evolução dos requisitos e versão publicada

A seção 2 preserva o pedido inicial, que previa apenas USD. As capturas de 10 a 20 registram essa fase. A [versão publicada com seletor de moeda](../screenshots/21_painel_publicado_brl.png) mantém os valores da fonte em USD e inicia em BRL quando não existe preferência salva. A taxa fixa de US$ 1,00 = R$ 5,00 serve à demonstração. Não há consulta a uma cotação externa.

A tela de transações explica a diferença entre os sinais do JSON e a apresentação financeira. Nos dados da Plaid, saídas são positivas e entradas são negativas. Na tela, saídas têm sinal negativo e entradas têm sinal positivo.

### Correção do limite personalizado

Durante a validação manual, a atualização assíncrona da URL podia substituir o texto em edição pelo limite anterior. Os testes das funções de conversão isoladas não simulavam a interação com o roteador. O [PR #1](https://github.com/AndreiaJCS/financas-inteligentes-andreia/pull/1) separou o texto em edição do valor em USD e incluiu [sete testes de integração](../web/src/test/alertas.test.tsx).

| Entrada em BRL | Equivalente em USD | Parâmetro preservado | Alertas |
|---:|---:|---|---:|
| R$ 500,00 | US$ 100,00 | `?limite=100` | 4 de 10 |
| R$ 3.000,00 | US$ 600,00 | `?limite=600` | 0 de 10 |

Na conferência manual, a troca de R$ 3.000,00 para US$ 600,00 e o retorno a BRL preservaram o limite. Ao recarregar a mesma URL, a moeda e a contagem permaneceram corretas. A suíte web passou de 48 para 55 casos. A validação independente também confirmou a tipagem e a compilação de produção.

O [guia de execução local](../web/README.md) descreve os pré-requisitos e o roteiro de conferência. A versão de referência está no [commit 3669a80](https://github.com/AndreiaJCS/financas-inteligentes-andreia/commit/3669a804184aa7baa123a5311f4cdb474c556444).
