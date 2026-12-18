# Finanças Inteligentes — Assistente Financeiro Digital com MCP

[**Abrir a demonstração**](https://financas-inteligentes-andreia.lovable.app) · [Análise financeira](docs/analise_financeira.md) · [Base fictícia](data/dados_financeiros.json) · [Guia da interface](web/README.md)

## Apresentação do projeto

Quanto saiu das contas e quanto virou despesa de consumo? Neste projeto do desafio DIO, usei o Model Context Protocol (MCP) para consultar dados fictícios da Plaid Sandbox e desenvolvi uma interface para investigar gastos, dívidas e possíveis recorrências.

**A integração financeira foi executada localmente.** A aplicação publicada no Lovable usa uma cópia estática dos dados em JSON. Você pode explorar todas as telas sem fornecer credenciais ou conectar uma conta bancária. Novas consultas ao servidor local não atualizam a demonstração.

| Indicador | Resultado verificado |
|---|---|
| Base da Plaid Sandbox | 14 contas financeiras fictícias e 48 transações analisadas |
| Consumo | 30 compras efetivadas, total de US$ 6.587,88 |
| Análise | 10 possíveis séries recorrentes e três padrões financeiros identificados |
| Aplicação | Seis funcionalidades com visualização em BRL e USD |
| Validação | **126 testes automatizados aprovados** — 71 em Python e 55 na aplicação web |

## Contextualização do problema

Somar todas as saídas de uma conta pode contar a mesma despesa duas vezes. Uma compra entra na fatura do cartão e o pagamento da fatura aparece depois como outra saída. Transferências entre contas também movimentam dinheiro sem representar consumo. Na amostra, só as seis transferências de saída somam US$ 20.550,00, mais que o triplo das compras.

## Objetivos

- Disponibilizar consultas de contas, saldos e transações por meio de ferramentas MCP.
- Separar consumo, transferências, dívidas e créditos para explicar como cada total foi calculado.
- Identificar onde e quando os gastos se concentram e permitir que o usuário investigue as compras correspondentes.
- Destacar possíveis recorrências com um limite por compra que mantenha seu valor ao trocar de moeda.

## Demonstração da aplicação

[https://financas-inteligentes-andreia.lovable.app](https://financas-inteligentes-andreia.lovable.app)

[![Painel em reais com saldos, despesas, dívidas e gráficos da base fictícia](screenshots/21_painel_publicado_brl.png)](https://financas-inteligentes-andreia.lovable.app)

### Roteiro para conferir os resultados

1. Em **Transações**, pesquise por `KFC`. As três compras somam US$ 1.500,00 ou R$ 7.500,00.
2. Em **Assistente**, pergunte “Quais são meus três principais padrões de gastos?”. Confira os resultados em **Análise de gastos**.
3. Em **Alertas**, selecione BRL e digite `3000`. Ao trocar para USD, o limite passa a US$ 600,00 e nenhuma das dez séries fica acima dele.
4. Altere o limite para US$ 100,00. Quatro séries ficam em destaque. Volte para BRL e confira o limite de R$ 500,00 e a mesma seleção.

A taxa fixa de **US$ 1,00 = R$ 5,00** serve apenas à demonstração. Os dados originais permanecem em USD.

## Principais funcionalidades

| Tela | O que permite verificar |
|---|---|
| [Painel financeiro](web/src/routes/index.tsx) | Saldos, dívidas, despesas e distribuição por categoria e mês. |
| [Assistente financeiro](web/src/routes/assistente.tsx) | Perguntas em português respondidas por [regras e cálculos locais](web/src/lib/assistant.ts) sobre o JSON. |
| [Contas e saldos](web/src/routes/contas.tsx) | Diferenças entre saldo próprio, crédito disponível e dívida nas 14 contas. |
| [Transações](web/src/routes/transacoes.tsx) | Busca, filtros por data, categoria e tipo, ordenação e despesas da seleção. |
| [Análise de gastos](web/src/routes/analise.tsx) | Categorias, frequência, evolução temporal e limitações da amostra. |
| [Alertas financeiros](web/src/routes/alertas.tsx) | Comparação do valor individual de cada possível recorrência com um limite configurável. |

## Arquitetura da solução

As setas contínuas mostram consultas ou leitura de dados. As linhas tracejadas representam a preparação separada da base demonstrativa.

```mermaid
flowchart TB
    subgraph pesquisa["Referência técnica"]
        DOC["Cliente MCP"] -->|Consulta documental| PLUG["Documentação da Pluggy via MCP"]
    end
    subgraph coleta["Integração executada localmente"]
        CLI["Cliente MCP"] <-->|STDIO| MCP["Servidor MCP Financeiro em Python"]
        MCP <--> SDK["Cliente Python da Plaid"]
        ENV["Variáveis do processo"] --> SDK
        COFRE["Cofre do Windows"] --> SDK
        SDK <-->|HTTPS| SB["Plaid Sandbox"]
        CLI --> RES["Resultados das consultas"]
    end
    subgraph preparo["Preparação dos dados fictícios"]
        RES -.-> PREP["Classificação, agregação e conferência"]
        PREP -.-> BASE["data/dados_financeiros.json em USD"]
        BASE --> REL["Análise financeira em Markdown"]
        BASE -.-> COPIA["web/src/data/dados_financeiros.json"]
    end
    subgraph demo["Aplicação web local ou publicada no Lovable"]
        COPIA --> CALC["Cálculos e respostas locais"]
        CALC --> UI["Seis telas em BRL ou USD"]
    end
```

O [servidor MCP](src/mcp_financeiro.py) reserva a saída padrão para o protocolo e envia os registros de diagnóstico para a saída de erro. As consultas síncronas do SDK são executadas com `asyncio.to_thread`. A interface carrega o JSON durante a compilação e funciona sem um processo Python em execução.

## Tecnologias utilizadas

| Camada | Tecnologias e versões verificadas |
|---|---|
| Servidor local | Python 3.13.5, SDK MCP 2.3.0 e transporte STDIO |
| Integração financeira | Plaid Python 29.0.0, urllib3 2.8.1 e Plaid Sandbox |
| Armazenamento local | keyring 25.7.0 e Gerenciador de Credenciais do Windows |
| Interface | React 19.2.8, TypeScript 5.9.3, TanStack Start e Router, Tailwind CSS e Recharts |
| Ambiente web | Node.js 24.14.0, Bun 1.3.11 e Vite 8.1.7 |
| Validação | pytest 9.2.0, unittest.mock, Vitest 4.1.12, Testing Library e jsdom |
| Desenvolvimento e publicação da interface | Lovable e GitHub |

## Integração com MCP, Pluggy e Plaid Sandbox

A consulta à documentação da Pluggy via MCP apoiou a pesquisa técnica. O [registro dos servidores disponíveis](screenshots/02_servidores_mcp_conectados.png) identifica Pluggy, Plaid e o servidor local `mcp_financeiro`. A captura registra a disponibilidade das ferramentas naquele momento. A coleta implementada neste repositório usa diretamente o [SDK da Plaid](src/plaid_client.py), sem depender dos dois servidores MCP externos.

| Ferramenta local | Operação na Sandbox | Retorno |
|---|---|---|
| `get_accounts` | `/accounts/get` | Contas e cartões vinculados ao Item fictício |
| `get_balances` | `/accounts/balance/get` | Saldos atuais e disponíveis |
| `sync_transactions` | `/transactions/sync` | Lançamentos adicionados, modificados e removidos, além do próximo cursor |

Na primeira sincronização, omita `cursor`. O cliente reúne as páginas e admite até três tentativas se os dados mudarem durante a paginação. Quem consome a ferramenta deve aplicar o lote completo antes de guardar `next_cursor` para a próxima consulta.

## Coleta e tratamento dos dados financeiros

A [base demonstrativa](data/dados_financeiros.json) cobre **20/09/2026 a 10/12/2026**. A sincronização analisada retornou 48 transações adicionadas, sem modificações, remoções, duplicidades ou pendências. A preparação preservou datas em formato ISO, valores numéricos em USD e campos indisponíveis como `null`.

| Classificação | Quantidade | Tratamento no total de consumo |
|---|---:|---|
| Compras efetivadas | 30 | Incluídas |
| Transferências de saída e de entrada | 6 + 3 | Excluídas |
| Pagamentos de cartão e outras dívidas | 3 + 3 | Excluídos para evitar dupla contagem |
| Créditos associados a viagens | 3 | Mantidos à parte, sem presumir estorno ou renda |

A Plaid registra saídas com valores positivos e entradas com negativos. A tela **Transações** apresenta saídas com sinal negativo e entradas com positivo. O total de consumo soma a magnitude das compras classificadas como despesa. O [relatório de análise](docs/analise_financeira.md) detalha a classificação e os valores de cada grupo.

## Análise dos três padrões de gastos identificados

| Padrão | Resultado | Como interpretar |
|---|---|---|
| Concentração por categoria | Alimentação e bebidas, transporte, moradia e serviços essenciais e viagens somaram **US$ 6.084,18 (92,35%)**. | Quatro categorias explicam quase todo o consumo do período. |
| Compras repetidas de alto valor | KFC, Madison Bicycle Shop, Tectra Inc e United Airlines tiveram três compras de US$ 500,00 cada. As 12 compras somaram **US$ 6.000,00 (91,08%)**. | A repetição sugere itens para revisão. O histórico não comprova contratos de assinatura. |
| Concentração na segunda quinzena | Em outubro e novembro, US$ 4.012,66 dos US$ 4.391,92 foram gastos do dia 16 em diante (**91,36%**). | Setembro e dezembro têm cobertura parcial e ficaram fora dessa comparação. |

Os dois primeiros percentuais usam as 30 compras do período. O terceiro usa somente os dois meses completos. Os padrões descrevem as mesmas compras sob perspectivas distintas, portanto seus percentuais não devem ser somados.

## Recomendações financeiras

Para o cenário fictício analisado, a primeira medida é revisar as 12 compras de maior impacto. Convém conferir a origem de cada cobrança e conciliar os créditos da United Airlines antes de estimar gastos líquidos com viagens. Para planejar o caixa, vale separar as despesas previstas para a segunda quinzena dos pagamentos de dívida. A amostra não identifica renda suficiente para calcular uma taxa de poupança.

## Melhorias implementadas

- **Leitura dos valores.** A interface explica a convenção de sinais e distingue dívidas e limites de crédito dos recursos próprios.
- **Moeda de exibição.** O seletor inicia em BRL e guarda a preferência no navegador. A conversão preserva quantidades, percentuais e valores ausentes.
- **Alertas.** O limite é mantido em USD na URL. O campo preserva o texto durante a edição e volta a apresentar o equivalente monetário ao perder o foco ou confirmar com Enter. Apenas compras *estritamente acima* do limite geram destaque.
- **Correção de regressão.** O [Pull Request #1 (acesso restrito)](https://github.com/AndreiaJCS/financas-inteligentes-andreia/pull/1) corrigiu a interferência de um valor anterior da URL durante a digitação e acrescentou [sete testes de integração](web/src/test/alertas.test.tsx).

A [especificação do Lovable](docs/especificacao_lovable.md) conserva o pedido original e registra a evolução da aplicação.

## Estrutura das pastas

```text
assistente-financeiro-mcp/
├── data/                 Base financeira fictícia em USD
├── docs/                 Análise e especificação da aplicação
├── screenshots/          Evidências selecionadas do desenvolvimento
├── src/                  Servidor MCP, cliente Plaid, provisionamento e cofre
├── tests/                Testes Python com integrações simuladas
├── web/
│   ├── public/           Recursos públicos
│   ├── src/
│   │   ├── components/   Interface e gráficos
│   │   ├── data/         Cópia do JSON usada na aplicação
│   │   ├── hooks/        Preferência de moeda e adaptação a telas menores
│   │   ├── lib/          Cálculos, formatação e assistente
│   │   ├── routes/       Páginas e navegação
│   │   └── test/         Testes Vitest
│   ├── package.json      Scripts e dependências web
│   └── bun.lock          Versões resolvidas pelo Bun
├── .env.example          Modelo de configuração sem segredos
├── .gitignore            Exclusões e evidências permitidas
├── requirements.txt      Dependências diretas do Python
└── README.md
```

## Pré-requisitos

Escolha o ambiente de acordo com o que deseja avaliar. A demonstração pública requer apenas um navegador.

| Objetivo | Ambiente validado |
|---|---|
| Executar a interface e os 55 testes web | Node.js 24.14.0 e Bun 1.3.11 no PATH |
| Executar os 71 testes Python | Windows, PowerShell e Python 3.13.5 |
| Consultar a Sandbox pelo MCP | Ambiente Python, cliente MCP com STDIO, credenciais próprias da Plaid Sandbox e cofre do Windows |

## Instalação e configuração

Os exemplos usam PowerShell. Abra um terminal na raiz do projeto para cada ambiente. Se quiser explorar apenas a interface, siga para [Execução da aplicação web](#execução-da-aplicação-web).

### Ambiente Python

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

O [requirements.txt](requirements.txt) fixa as dependências diretas. O pip resolve as transitivas durante a instalação. Os testes simulados dispensam credenciais e provisionamento.

### Provisionamento opcional da Plaid Sandbox

Para consultar a Sandbox, disponibilize `PLAID_CLIENT_ID` e `PLAID_SECRET` no ambiente do processo do servidor. O [.env.example](.env.example) documenta os campos. O cliente lê o ambiente do processo e não carrega arquivos `.env` automaticamente.

Se precisar criar o vínculo fictício com a instituição de teste, execute:

```powershell
.\.venv\Scripts\python.exe -m src.setup_sandbox
```

O [provisionamento](src/setup_sandbox.py) verifica o cofre antes de criar um Item, solicita entradas ausentes de forma oculta e troca o token público por um token de acesso. A operação consulta a Sandbox. Se houver falha depois do envio, verifique a situação do Item antes de repetir. Credenciais digitadas durante essa execução não ficam disponíveis automaticamente para o processo do servidor.

## Execução do servidor MCP

```powershell
.\.venv\Scripts\python.exe -m src.mcp_financeiro
```

Ao iniciar diretamente no terminal, o processo aguarda mensagens STDIO. Para usar as ferramentas, configure o cliente MCP para iniciar o processo com os parâmetros abaixo.

| Campo | Valor |
|---|---|
| Nome sugerido | `mcp_financeiro` |
| Transporte | `stdio` |
| Comando | Caminho absoluto do executável `.venv\Scripts\python.exe` |
| Argumentos separados | `-m` e `src.mcp_financeiro` |
| Diretório de trabalho | Caminho absoluto da raiz do projeto |
| Conta e ambiente | Mesmo usuário do Windows que provisionou o Item, com as variáveis da Sandbox no processo |

Para conferir apenas a inicialização e a descoberta das ferramentas em um processo separado, execute o teste de STDIO.

```powershell
.\.venv\Scripts\python.exe -m pytest tests/test_mcp_financeiro.py::test_stdio
```

## Execução da aplicação web

Em outro terminal, a partir da raiz:

```powershell
Set-Location web
bun install --frozen-lockfile --ignore-scripts --backend copyfile
bun run dev
```

Abra o endereço indicado pelo Vite, normalmente `http://localhost:5173`. Use `Ctrl+C` para encerrar. O [guia web](web/README.md) detalha a instalação validada, o build e a conferência dos alertas.

## Testes automatizados

Na validação independente em Windows, **71 testes Python e 55 testes web foram aprovados**, totalizando **126 aprovações**, sem falhas ou testes ignorados. A verificação de tipos e a compilação de produção também foram concluídas.

| Suíte | Casos | Escopo |
|---|---:|---|
| [Python](tests/) | 71 | Ferramentas MCP, STDIO, paginação, tratamento de erros, provisionamento e cofre simulados |
| [Indicadores e assistente](web/src/test/finance.test.ts) | 20 | Cálculos sobre o JSON, recorrências e respostas |
| [Roteamento](web/src/test/app-routing.test.tsx) | 1 | Correspondência da rota inicial |
| [Moedas](web/src/test/moeda.test.ts) | 27 | Conversão, sinais, formatação, limites e preferência de moeda |
| [Integração dos alertas](web/src/test/alertas.test.tsx) | 7 | Digitação, foco, URL, troca imediata, recarga simulada e atalhos |

Para repetir as verificações após instalar os dois ambientes, inicie na raiz:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
Set-Location web
bun run test
node node_modules/typescript/bin/tsc --noEmit --incremental false
bun run build
```

As suítes usam simulações para as operações financeiras. A [validação local da integração](screenshots/07_consulta_transacoes_financeiras.png) e a conferência manual em navegador foram etapas separadas. A contagem de aprovações não mede a cobertura de código.

## Segurança e privacidade

- A integração usa o destino Sandbox fixado no cliente. O [gerenciador de tokens](src/token_manager.py) armazena o token no cofre do Windows. As ferramentas MCP não solicitam esse token como argumento.
- Mantenha credenciais fora do repositório, da aplicação web, dos logs e das capturas. Revise cada evidência antes de incluí-la nas exceções do [gitignore](.gitignore).
- O JSON da interface é público. Use apenas dados fictícios. A moeda fica no armazenamento local do navegador e o limite aparece na URL em USD, inclusive em links compartilhados.

## Evidências visuais

As capturas documentam etapas distintas. As telas históricas exibem valores em USD e podem conter textos anteriores à correção dos sinais e à inclusão do seletor.

| Etapa | Evidências |
|---|---|
| Ambiente local | [Cofre simulado](screenshots/01_testes_token_manager.png) · [Servidores MCP](screenshots/02_servidores_mcp_conectados.png) · [71 testes Python](screenshots/03_testes_integracao_financeira.png) |
| Consultas | [Contas](screenshots/05_consulta_contas_bancarias.png) · [Saldos](screenshots/06_consulta_saldos_bancarios.png) · [Transações](screenshots/07_consulta_transacoes_financeiras.png) |
| Dados | [Resumo dos padrões](screenshots/08_analise_padroes_gastos.png) · [Validação da base](screenshots/09_validacao_base_financeira.png) |
| Assistente | [Dívidas](screenshots/10_teste_assistente_financeiro.png) · [Padrões](screenshots/11_teste_padroes_de_gastos.png) |
| Alertas | [US$ 100](screenshots/12_melhoria_alertas_financeiros.png) · [US$ 600](screenshots/13_teste_limite_personalizado.png) |
| Transações | [Listagem](screenshots/14_transacoes_financeiras.png) · [Filtro por KFC](screenshots/15_teste_filtro_transacoes.png) |
| Análise | [Categorias](screenshots/16_analise_concentracao_despesas.png) · [Recomendações](screenshots/17_recomendacoes_e_limitacoes.png) · [Recorrências](screenshots/18_analise_frequencia_recorrencias.png) · [Evolução](screenshots/19_analise_evolucao_temporal.png) |
| Painel publicado | [Versão inicial em USD](screenshots/20_painel_publicado_usd.png) · [Versão com seletor em BRL](screenshots/21_painel_publicado_brl.png) |

## Limitações da solução

- A amostra contém dois meses completos. Ela permite comparar quinzenas, mas não sustenta uma conclusão sobre sazonalidade anual.
- A data de consulta dos saldos não foi informada. Os saldos não representam necessariamente o fechamento do período.
- O assistente responde a intenções previstas na lógica local. A demonstração não consulta bancos, serviços de câmbio ou o servidor MCP durante o uso.
- O consumidor da sincronização administra o cursor. A criação do JSON e a atualização da cópia web são etapas separadas.
- O cofre foi validado no Windows. Outros sistemas operacionais exigem avaliação específica.

## Possíveis melhorias futuras

- Automatizar a preparação do JSON e conferir contagens, totais, privacidade e igualdade entre as duas cópias antes de cada publicação.
- Executar as suítes em integração contínua e adicionar testes de navegador para a troca de moeda durante a edição de alertas.
- Avaliar alternativas de armazenamento seguro para outros sistemas operacionais e um bloqueio completo de dependências transitivas Python.

## Conclusão

Das 48 transações, 30 representam consumo. Doze compras explicam 91,08% desse total. A interface permite chegar dos indicadores às transações e conferir como o limite por compra altera os alertas. O servidor MCP oferece uma forma independente de reproduzir as consultas com dados fictícios da Sandbox.

## Autoria e referências

Projeto de [AndreiaJCS](https://github.com/AndreiaJCS) para o desafio da [DIO](https://www.dio.me/). A interface foi desenvolvida e publicada com o [Lovable](https://lovable.dev/). O [repositório original conectado ao Lovable](https://github.com/AndreiaJCS/financas-inteligentes-andreia), o Pull Request #1 e o [commit de integração 3669a80](https://github.com/AndreiaJCS/financas-inteligentes-andreia/commit/3669a804184aa7baa123a5311f4cdb474c556444) têm acesso restrito. A [demonstração pública](https://financas-inteligentes-andreia.lovable.app) e o [código da interface](web/) podem ser consultados sem acesso a esses registros. Este projeto reúne a implementação local, os dados demonstrativos, a análise e uma cópia da aplicação.

- [Model Context Protocol](https://modelcontextprotocol.io/) e [SDK Python do MCP](https://github.com/modelcontextprotocol/python-sdk)
- [Documentação da Pluggy](https://docs.pluggy.ai/) e [Plaid Sandbox](https://plaid.com/docs/sandbox/)
- [SDK Python da Plaid](https://github.com/plaid/plaid-python) e [keyring](https://github.com/jaraco/keyring)
- [React](https://react.dev/), [TanStack Start](https://tanstack.com/start), [Bun](https://bun.sh/), [Vitest](https://vitest.dev/) e [pytest](https://docs.pytest.org/)
