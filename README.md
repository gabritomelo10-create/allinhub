# ALL IN HUB

Site oficial com passeio 3D pelo prédio. HTML, CSS e JavaScript puros, sem etapa de build.

## Abrir no computador

Os módulos precisam de um servidor local:

    python3 -m http.server 8000

Depois acesse http://localhost:8000

## Onde mudar

- `js/data.js`: WhatsApp, Instagram, endereço e lista de eventos (`photo` e `more` para fotos extras) e filmes (`FILMS`)
- `js/layouts.js`: layouts de mesas e cadeiras do auditório, da plenária e da recepção (alimenta o 3D e o simulador, que fica dentro do 3D). `tags` diz para que tipo de evento serve e `photos` mostra fotos reais do formato
- `js/building.js`: prédio, paredes e móveis fixos
- `js/facade.js`: fachada da entrada, o último quadro do vídeo projetado em 3D
- `js/tour.js`: câmera, caminhada e rotas
- `assets/`: logos, fontes e imagens

Ao mudar CSS ou JS, troque o número `?v=` em `index.html` (todas as ocorrências), para o navegador não misturar arquivos antigos e novos.

A fonte Duplet é comercial. Confirme a licença para web antes de tornar os arquivos públicos.
