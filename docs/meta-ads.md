# Meta Ads na Central de Marketing

Abra **Meta Ads** na página inicial da central e importe um relatório JSON privado. O painel conserva o relatório em memória até fechar ou recarregar a página. Um relatório inválido não substitui o que já está aberto. A fila e as aprovações continuam no simulador, na mesma origem do navegador.

## Atualizar o relatório

Use o conector Windsor.ai autorizado para exportar o relatório ou execute o exportador local em Node.js 20 ou superior. Defina `WINDSOR_API_KEY` no ambiente local e `WINDSOR_META_ACCOUNTS` com os dois IDs separados por vírgula, na ordem **Alanne Dias**, **Alanne Dias - Monogramas**. Use um caminho de saída novo e privado, fora do repositório.

```sh
node scripts/exportar-meta-ads.mjs 2026-11-28 2026-12-04 /caminho/privado/meta-ads.json
```

O exportador consulta as duas contas separadamente usando apenas leitura na [API do Windsor.ai](https://windsor.ai/api-documentation/). Importar um arquivo novo atualiza a visão. O horário exibido é o de geração do relatório. O Windsor.ai pode servir dados em cache. Dados de anúncios e credenciais ficam fora dos arquivos publicados pela central.

## Como os números são exibidos

- CTR usa todos os cliques divididos pelas impressões. CPC divide o gasto pelos mesmos cliques. O custo por conversa usa as conversas iniciadas em 7 dias informadas pelo Windsor.ai.
- As taxas são calculadas a partir dos totais e as moedas são mantidas separadas. Uma métrica ausente ou um divisor zero aparece como travessão.
- Compras, receita e ROAS atribuídos vêm do Meta. Para calcular o ROAS real é preciso vincular a receita confirmada dos anúncios às vendas pagas, usando o mesmo período e moeda.
- Campanhas, anúncios, países e horários são consultados separadamente. Uma divisão indisponível não substitui o total da visão geral. O horário segue o fuso da conta.
