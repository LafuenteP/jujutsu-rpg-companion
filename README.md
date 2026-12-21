# 呪術 Jujutsu: Antes do Gojo

RPG de mesa caseiro de Jujutsu Kaisen, ambientado em Tóquio nos anos 80, antes do nascimento do Satoru Gojo.

## Estrutura

| Pasta | O que é | Vai pro site? |
|---|---|---|
| `public/ferramentas/` | Roleta, Árvore de Estilos e Painéis de Zona (HTML prontos) | ✅ |
| `src/` | Site em React (Vite): página inicial e, no futuro, as fichas | ✅ |
| `src/data/` | Dados para jogadores (ex.: `styles.json`) | ✅ |

> ⚠️ Tudo neste repositório pode ir pro navegador dos jogadores. As regras completas e os segredos do mestre ficam no vault do Obsidian, no Google Drive, **fora do repo**.

## Rodar local

```bash
npm install
npm run dev
```

## Deploy

Vercel, importando este repositório (preset **Vite**). Cada push na `main` atualiza o site.
