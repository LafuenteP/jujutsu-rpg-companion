# 呪術 Jujutsu: Antes do Gojo

🇧🇷 Português · [🇺🇸 English](README.en.md)

RPG de mesa caseiro de Jujutsu Kaisen, ambientado em Tóquio nos anos 80, antes do nascimento do Satoru Gojo,
e o site que a mesa usa para jogar: guia de regras, criação de personagem, ficha digital, árvores de
habilidades, tabuleiro de zonas e cinematics ao vivo.

**Site:** https://jujutsu-sigma.vercel.app

## Prévia

**Roleta de técnica inata:** escolha a origem e gire. As cartas passam em 3D e a raridade muda as chances.

![Roleta de técnica inata](docs/roleta.gif)

**Expansão de Domínio no tabuleiro:** o mestre dispara pelo menu do token, toca a cinematic pra todos e a zona vira o domínio.

![Expansão de Domínio no tabuleiro](docs/dominio.gif)

<sub>Na demonstração, o fundo da sala de aula é um papel de parede animado de terceiros e um dos tokens usa um personagem do anime, só pra ilustrar.</sub>

**Árvore de estilos de luta:** 9 estilos, cada um com 3 caminhos de 5 níveis. Zoom no estilo, guia "pra quem quer..." e compra direto com Pontos de Treino.

![Árvore de estilos de luta](docs/arvore.gif)

<sub>Na demonstração, as prévias das habilidades usam GIFs do anime, só pra ilustrar. Eles não fazem parte deste repositório.</sub>

## Funcionalidades

- **Guia do jogador:** como jogar em 2 minutos, ações do turno, técnica inata e glossário pesquisável.
- **Criação de personagem** em passos, com a **roleta de técnica inata** (cilindro 3D, raridades e chances por origem).
- **Ficha digital** feita primeiro para o celular: PV/EA, condições, perícias, inventário, retrato e o **construtor de golpes** da técnica (peças de quebra-cabeça limitadas pela Maestria).
- **Minha árvore:** estilos de luta (9 estilos × 3 caminhos × 5 níveis), energia amaldiçoada e Maestria da técnica, com compra direta por Pontos de Treino.
- **Mesa do mestre:** fichas da turma ao vivo, Pontos de Treino, NPCs e editor de cinematics.
- **Painéis de Zona (tabuleiro):** zonas em estilo de página de mangá, tokens, condições, vizinhança e Expansão de Domínio. Com "Ao vivo" ligado, os jogadores veem o tabuleiro e movem o próprio token.
- **Cinematics** que tocam ao mesmo tempo para toda a mesa (Black Flash e Expansão de Domínio).
- **PWA:** funciona sem internet com a última versão vista.

## Decisões de design

<p align="center">
  <img src="docs/celular-ficha.jpg" alt="Ficha no celular, com termos de regra coloridos" width="240">
  <img src="docs/celular-golpe.jpg" alt="Construtor de golpes no celular, com a tábua em pé" width="240">
  <img src="docs/celular-arvore.jpg" alt="Árvore de estilos no celular" width="240">
</p>

- **Celular primeiro, onde importa.** Na mesa presencial, eu mostro as zonas numa tela e os jogadores só usam a ficha no celular. Por isso a ficha é a primeira tela que eu testo em 390px; as telas do mestre são pensadas pro computador.
- **Estética de mangá.** Jujutsu Kaisen levou muita gente a ler mangá, e o Gege Akutami escreve muito bem. Pra puxar esse clima de leitura, usei recortes com lados desiguais, colagens, papel, fita e kanjis espalhados pelos cantos, em vez de cards arredondados.
- **Regra explicada onde ela aparece.** Todo termo de regra (condições, traços de zona) fica colorido e se explica no mouse ou no toque. Tudo vem de um arquivo só, então uma regra nova vira um termo novo em todas as telas.
- **Deixar claro o que fazer.** Na roleta, os jogadores ficaram em dúvida se era pra rolar de novo ou escolher entre as técnicas sorteadas, então a regra fica escrita na tela.
- **Um limite que dá pra ver.** No construtor de golpes, cada peça encaixada custa energia e o número de encaixes depende da Maestria. No começo isso travou um pouco o pessoal, mas logo pegaram o princípio. No celular a tábua fica em pé, pra que as peças sempre encaixem uma na outra, e dá pra arrastar com o dedo.
- **Animação com chave própria.** Num computador com as animações do Windows desligadas, as animações, os GIFs e o arraste da árvore paravam de funcionar. Em vez de depender dessa configuração do sistema, o site tem a própria chave de "modo calmo".

### O que evoluiu

Meu projeto anterior, o [Sacramento](https://github.com/LafuenteP/sacramento-rpg-companion), eu fiz todo no braço, sem framework e sem componentes: qualquer mudança visual era uma dor de cabeça, página por página. No Jujutsu eu comecei já aprendendo muita coisa nova. Com React e componentes, se algo está errado eu conserto em um lugar só. Além do visual, melhorei a autenticação de verdade das contas, o fluxo entre as páginas e as animações.

## Tecnologias

React 18 · Vite 5 · React Router · Supabase (Auth, Postgres com RLS, Realtime, Storage) · vite-plugin-pwa · Vercel.
As ferramentas mais pesadas (árvores, roleta e tabuleiro) são páginas HTML independentes em `public/ferramentas/`, com JavaScript puro e SVG.

## Como rodar

**Pré-requisitos:** Node.js 18 ou mais novo e npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

O app já aponta para o Supabase da mesa. Para usar outro projeto, crie um `.env.local`:

```bash
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_KEY=<chave publicável>
```

e rode o `supabase/schema.sql` no seu banco.

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção em `dist/` (antes, converte GIFs e mede as cinematics) |
| `npm run preview` | Serve o build localmente |
| `npm run format` | Formata o código com Prettier |
| `npm run format:check` | Confere a formatação sem mudar nada |

## Estrutura

```
src/
  App.jsx, main.jsx         rotas e ponto de entrada
  components/               camadas globais: Cinematica, Dominio, Fundo
  lib/                      Supabase, sessão, mídia, animações, retrato, tabuleiro
  data/regras.js            regras públicas usadas pela ficha e pela criação
  pages/                    Home, Entrar, Feiticeiros, Guia, Mesa, Cena, Ficha
    criacao/                assistente de criação de personagem
    ficha/                  ficha completa, construtor de golpes, Minha árvore, token
  styles/tokens.css         cores, fontes e espaçamentos (identidade visual)
public/
  ferramentas/              árvores, roleta e tabuleiro (HTML) + scripts compartilhados
  data/                     styles.json, energia.json, glossario.json (só a parte dos jogadores)
scripts/                    conversão de GIFs e medição das cinematics (rodam no build)
supabase/schema.sql         tabelas e regras de acesso
docs/                       GIFs deste README
```

## Arquitetura

- **App React** para as telas com login (ficha, Mesa, criação) e páginas públicas (início, guia).
- **Ferramentas em HTML** independentes, embutidas no app por `<iframe>` quando precisam de dados da ficha. A comunicação é por `postMessage` (ex.: `jj-arvore-iniciar` / `jj-arvore`).
- **Ponte `/cena`:** página invisível dentro do tabuleiro que fala com o Supabase em nome dele (lista de fichas, publicação ao vivo, movimentos dos jogadores e cinematics).
- **Supabase:** login por convite secreto da mesa + nome + PIN (vira um e-mail interno; o convite é conferido por uma função no banco e ninguém lista as mesas), fichas em `personagens.dados` (JSON), eventos de cinematic e tabuleiro ao vivo pelo Realtime. Quem protege os dados são as regras de RLS: fichas de NPC e configurações de token só o mestre vê.
- **Segredos do mestre** (regras completas, enredo) ficam no vault do Obsidian, fora do repositório. Tudo aqui pode chegar ao navegador dos jogadores.

## Convenções de código

- Formatação com **Prettier** (`.prettierrc.json`) e **EditorConfig**. Rode `npm run format` antes de subir.
- **JSDoc** no topo de cada módulo e em cada componente ou função exportada. Comentários dentro do código só para explicar **por que** algo é feito de um jeito que não é óbvio.
- Textos, nomes e documentação em **português do Brasil**.
- **Glossário:** termo de regra novo entra em `public/data/glossario.json`, e o texto que o usa fica num container com `data-glossario`.
- **Animações:** leves (calculadas uma vez por quadro, sem filtros pesados em mídia que se mexe). O site não segue o "reduzir movimento" do sistema; a pessoa escolhe na chave da página inicial (`jjCalmo()` / `calmo()`).
- **Celular:** toda tela é feita para o computador e testada em ~390 px antes de subir. A prioridade no celular é a ficha.

## Deploy

Vercel, importando este repositório (preset **Vite**). Cada push na `main` publica o site.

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
