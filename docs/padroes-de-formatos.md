# Padrões de exportação por rede

Revisado em 05/12/2026 para a Central de Postagens do Studio Alanne Dias.

O simulador deve mostrar **um único tamanho indicado para cada publicação**, de acordo com a rede e o formato do conteúdo. Quando a plataforma não publica um tamanho obrigatório, a interface identifica o valor como recomendação editorial da Central — nunca como regra oficial.

## Tamanhos indicados

| Rede / formato | Exportação indicada | Regra de validação |
|---|---:|---|
| Instagram Feed e carrossel | 1080 × 1350 px · 4:5 | 4:5 é o padrão de exportação da Central. O app aceita outras proporções de feed; validar o intervalo aceito, sem forçar corte desnecessário. |
| Instagram Reels e Stories | 1080 × 1920 px · 9:16 | Recomendar vertical em tela cheia e conferir área segura. |
| Facebook Feed | 1080 × 1350 px · 4:5 | Canvas orgânico recomendado pela Central; a Meta também publica 1440 × 1800 px para criativos de anúncio. |
| Facebook Reels e Stories | 1080 × 1920 px · 9:16 | Recomendar vertical em tela cheia e conferir área segura. |
| Pinterest Pin de imagem padrão | 1000 × 1500 px · 2:3 | Recomendação oficial do Pinterest; Pins mais altos que 2:3 podem ser cortados no feed. |
| LinkedIn post com imagem | 1080 × 1350 px · 4:5 | Padrão editorial da Central. O LinkedIn aceita proporções de 3:1 a 4:5 e recomenda 1080 px de largura. |
| Threads imagem | 1080 × 1350 px · 4:5 | Padrão editorial da Central, não exigência oficial. Preservar a proporção original quando o enquadramento pedir. |
| TikTok vídeo | 1080 × 1920 px · 9:16 | Recomendação vertical para tela cheia; manter textos na área segura. |
| Dribbble Shot | 1600 × 1200 px · 4:3 | Canvas editorial da Central para uma miniatura equilibrada. A proporção 4:3 não é tratada como obrigação da plataforma. |
| Behance capa | mínimo 808 × 632 px | Usar o recorte da capa separado das imagens internas. |
| Behance imagens internas | 1400 px de largura · proporção livre | JPG/PNG em RGB; até 10 MB recomendado. |
| Galerias de design | variável | Não presumir um padrão universal. Conferir as especificações do portal de destino. |

## Regras da auditoria

1. Não oferecer um seletor genérico com proporções que não correspondem ao destino.
2. Ao abrir uma publicação, mostrar somente o tamanho indicado para aquela rede e aquele formato.
3. Distinguir **recomendação da Central** de **requisito oficial da plataforma**.
4. Conferir dimensões reais do arquivo, proporção, nitidez e risco de corte.
5. Em redes que aceitam várias proporções, preservar o enquadramento original se estiver dentro dos limites.
6. Em Behance e galerias, não forçar 4:3: o conteúdo pode ter proporção livre.
7. Se um arquivo não atingir a resolução recomendada, sinalizar para revisão; nunca ampliar artificialmente um arquivo pequeno e chamar isso de qualidade recuperada.

## Referências

- Pinterest Business — [Especificações de anúncios e Pins](https://help.pinterest.com/pt-br/business/article/pinterest-product-specs): 2:3 e 1000 × 1500 px para imagem padrão.
- Meta — [Facebook Feed Ads Guide](https://business.facebook.com/business/ads-guide/update/image/facebook-video-feeds/outcome-sales): proporção 1,91:1 a 4:5; 1440 × 1800 px em 4:5 para criativos de anúncio.
- Meta — [Facebook Reels Ads Guide](https://business.facebook.com/business/ads-guide/update/image/facebook-facebook-reels/traffic): 9:16 e 1440 × 2560 px para criativo de anúncio; a Central usa 1080 × 1920 px como canvas de exportação orgânica.
- LinkedIn Help — [Compartilhar fotos](https://www.linkedin.com/help/linkedin/answer/a527229/share-photos-or-videos?lang=en): mínimo de 552 × 276 px, largura recomendada de 1080 px e proporções de 3:1 a 4:5.
- TikTok for Business — [Guia de publicidade em vídeo](https://ads.tiktok.com/business/pt-BR/guides/video-advertising-guide): 9:16 e exportação em 1080 × 1920 px ou superior.
- Behance Help — [Cover Images](https://help.behance.net/hc/en-us/articles/360033998134-Guide-Cover-Images): capa exibida em 202 × 158 px; upload mínimo de 808 × 632 px.
- Behance Help — [Formatting Images for Display](https://help.behance.net/hc/en-us/articles/204484614-Guide-Formatting-Images-For-Display-On-Behance): imagens exibidas a 1400 px de largura; recomenda arquivos de até 10 MB.
- Dribbble — [A New & Improved Shot Experience](https://dribbble.com/stories/2020/10/14/new-improved-shot-pages): Shots exibidos em largura de até 1400 px.

**Observação:** formatos e limites podem mudar. A Central deve manter as dimensões recomendadas separadas dos limites técnicos e atualizar esta referência quando as plataformas alterarem suas regras.
