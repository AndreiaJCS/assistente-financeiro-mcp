# Finanças Inteligentes — aplicação web

[Aplicação publicada](https://financas-inteligentes-andreia.lovable.app) · [Projeto completo](../README.md) · [Análise financeira](../docs/analise_financeira.md)

A interface usa React, TypeScript, TanStack Start, Vite, Tailwind CSS e Recharts. As seis telas consultam a [base fictícia em USD](src/data/dados_financeiros.json) distribuída com a aplicação. Para executar esta cópia, você só precisa do ambiente JavaScript. O servidor Python e as credenciais da Plaid são usados separadamente na integração local.

## Instalação e execução

Ambiente validado em Windows com Node.js 24.14.0 e Bun 1.3.11. Na raiz do projeto, abra o PowerShell e execute:

```powershell
Set-Location web
node --version
bun --version
bun install --frozen-lockfile --ignore-scripts --backend copyfile
bun run dev
```

Abra o endereço exibido pelo Vite. Use `Ctrl+C` para encerrar. O comando de instalação respeita o [arquivo de bloqueio](bun.lock), desativa scripts de instalação e usa cópia direta dos pacotes. Esse modo resolveu uma instalação incompleta observada no Windows.

## Validação e compilação

Execute a partir de `web/`:

```powershell
bun run test
node node_modules/typescript/bin/tsc --noEmit --incremental false
bun run build
```

Os [quatro arquivos de teste](src/test/) reúnem 55 casos aprovados na validação independente. A compilação gera a pasta `.output/`. O empacotador avisou que `inlineDynamicImports` é ignorado quando `codeSplitting` está configurado. O processo terminou com código zero. Para visualizar o resultado localmente, use `bun run preview`.

## Como conferir os alertas

Em **Alertas**, digite o limite na moeda em uso. O campo aceita, por exemplo, `3000` e `3.000,00` em BRL. O roteador registra o equivalente em USD. O navegador guarda a preferência de moeda separadamente.

| BRL | USD | URL relativa | Séries acima do limite |
|---:|---:|---|---:|
| R$ 250,00 | US$ 50,00 | `/alertas?limite=50` | 6 de 10 |
| R$ 500,00 | US$ 100,00 | `/alertas?limite=100` | 4 de 10 |
| R$ 1.250,00 | US$ 250,00 | `/alertas?limite=250` | 4 de 10 |
| R$ 2.500,00 | US$ 500,00 | `/alertas?limite=500` | 0 de 10 |
| R$ 3.000,00 | US$ 600,00 | `/alertas?limite=600` | 0 de 10 |

Alterne a moeda e recarregue a mesma URL. Confira o valor do campo, o parâmetro e a contagem. A comparação é estrita e usa o valor individual de cada compra. A taxa de US$ 1,00 = R$ 5,00 é demonstrativa.

## Onde encontrar a implementação

- [Rotas](src/routes/) e [componentes](src/components/) organizam as telas, o seletor e os gráficos.
- [Indicadores](src/lib/finance.ts) e [assistente](src/lib/assistant.ts) calculam as respostas a partir do JSON.
- [Formatação](src/lib/format.ts) e [preferência de moeda](src/hooks/use-moeda.ts) controlam a apresentação em reais ou dólares.
- [Página de alertas](src/routes/alertas.tsx) e [testes de integração](src/test/alertas.test.tsx) documentam a edição do limite.

## Origem da interface

A aplicação foi desenvolvida com o [Lovable](https://lovable.dev/) no [repositório da interface](https://github.com/AndreiaJCS/financas-inteligentes-andreia). Esta cópia acompanha o [merge do PR #1](https://github.com/AndreiaJCS/financas-inteligentes-andreia/pull/1) e possui documentação própria. Alterar esta pasta não sincroniza automaticamente o repositório conectado ao Lovable.

Ao atualizar a demonstração, confira a igualdade entre o [JSON principal](../data/dados_financeiros.json) e a [cópia web](src/data/dados_financeiros.json). Todo dado incluído na interface pode ser lido pelos visitantes.
