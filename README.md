# 呪術 Jujutsu: Antes do Gojo

RPG de mesa caseiro de Jujutsu Kaisen, ambientado em Tóquio nos anos 80, antes do nascimento do Satoru Gojo.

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

## GIFs da Árvore

1. Coloque o GIF em `public/gifs/` (ex.: `dempsey.gif`).
2. Em `public/gifs/gifs.json`, escreva o nome do arquivo:
   - no nome de uma habilidade: aparece no quadradinho do painel quando ela é selecionada;
   - em `"estilo"`: aparece quando o estilo está aberto e a habilidade não tem GIF próprio.
3. Commit + push. Campo vazio = sem vídeo (aparece o kanji do estilo).

O build converte cada GIF em MP4 leve (`public/gifs/_video/`, gerado sozinho, fora do git): uma versão colorida pequena pro painel. Um GIF de 25 MB vira ~200 KB. Pra converter na sua máquina: `npm run gifs`.
