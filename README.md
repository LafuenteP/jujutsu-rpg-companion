# 呪術 Jujutsu: Antes do Gojo

RPG de mesa caseiro de Jujutsu Kaisen, ambientado em Tóquio nos anos 80, antes do nascimento do Satoru Gojo.

## Prévia

**Roleta de técnica inata:** escolha a origem e gire. As cartas passam em 3D e a raridade muda as chances.

![Roleta de técnica inata](docs/roleta.gif)

**Expansão de Domínio no tabuleiro:** o mestre dispara pelo menu do token, toca a cinematic pra todos e a zona vira o domínio.

![Expansão de Domínio no tabuleiro](docs/dominio.gif)

<sub>Na demonstração, o fundo da sala de aula é um papel de parede animado de terceiros e um dos tokens usa um personagem do anime, só pra ilustrar.</sub>

**Árvore de estilos de luta:** 9 estilos, cada um com 3 caminhos de 5 níveis. Zoom no estilo, guia "pra quem quer..." e compra direto com Pontos de Treino.

![Árvore de estilos de luta](docs/arvore.gif)

<sub>Na demonstração, as prévias das habilidades usam GIFs do anime, só pra ilustrar. Eles não fazem parte deste repositório.</sub>

## Estrutura

| Pasta | O que é | Vai pro site? |
|---|---|---|
| `public/ferramentas/` | Roleta, Árvore de Estilos e Painéis de Zona (HTML prontos) | ✅ |
| `src/` | Site em React (Vite): página inicial e, no futuro, as fichas | ✅ |
| `public/data/` | Dados para jogadores (ex.: `styles.json`) | ✅ |

> ⚠️ Tudo neste repositório pode ir pro navegador dos jogadores. As regras completas e os segredos do mestre ficam no vault do Obsidian, no Google Drive, **fora do repo**.

## Rodar local

```bash
npm install
npm run dev
```

## Deploy

Vercel, importando este repositório (preset **Vite**). Cada push na `main` atualiza o site.

## ⚖️ Direitos autorais

Projeto de fã, sem fins lucrativos e sem ligação com Gege Akutami, Shueisha ou MAPPA. *Jujutsu Kaisen* e seus personagens pertencem aos seus donos.

**Os GIFs das habilidades e os vídeos do Black Flash foram retirados deste repositório**, inclusive do histórico de commits, porque são recortes de anime e não são nossos. No site da nossa mesa, eles são carregados de um armazenamento à parte (Supabase Storage), só pro nosso grupo. Quem clonar este repositório vai ver as árvores sem esses vídeos, com o kanji do estilo no lugar.

O que é nosso: regras, árvores de habilidades, textos, código e visual. A arte dos personagens e a cinematic da Expansão de Domínio (arte, voz e som) também são próprias.

## GIFs da Árvore

1. O GIF fica fora do repo (no vault do mestre). Ele é convertido em MP4 leve (`npm run gifs` usa o filtro de `scripts/gifs-para-video.mjs`) e o `.previa.mp4` vai pro bucket `midia` do Supabase Storage, na pasta `gifs/`.
2. Em `public/gifs/gifs.json`, escreva o nome do arquivo:
   - no nome de uma habilidade: aparece no quadradinho do painel quando ela é selecionada;
   - em `"estilo"`: aparece quando o estilo está aberto e a habilidade não tem GIF próprio.
3. Campo vazio = sem vídeo (aparece o kanji do estilo).

O `.gitignore` bloqueia `public/gifs/*.gif` e vídeos em `public/cinematicas/`, pra nenhum recorte voltar pro repo por engano.
