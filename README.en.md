# 呪術 Jujutsu: Antes do Gojo

[🇧🇷 Português](README.md) · 🇺🇸 English

A homebrew Jujutsu Kaisen tabletop RPG set in 1980s Tokyo, before Satoru Gojo was born, and the web app
our table uses to play it: rules guide, character creation, digital character sheet, skill trees, a zone
battle board and live cinematics.

**Live site:** https://jujutsu-sigma.vercel.app

> The game and the interface are in Brazilian Portuguese. This page explains the project in English.

## Preview

**Innate technique roulette:** pick an origin and spin. Cards roll by in 3D and rarity changes the odds.

![Innate technique roulette](docs/roleta.gif)

**Domain Expansion on the battle board:** the game master triggers it from the token menu, the cinematic plays for everyone and the zone turns into the domain.

![Domain Expansion on the battle board](docs/dominio.gif)

<sub>In this demo, the classroom background is a third-party animated wallpaper and one token uses an anime character, for illustration only.</sub>

**Fighting style tree:** 9 styles, each with 3 paths of 5 levels. Zoom into a style, read the "pick this path if you want..." guide and buy skills with Training Points.

![Fighting style tree](docs/arvore.gif)

<sub>In this demo, the skill previews use anime GIFs for illustration only. They are not part of this repository.</sub>

## Features

- **Player guide:** a 2-minute "how to play", turn actions, innate technique rules and a searchable glossary. Every rules term is highlighted and explains itself on hover or tap.
- **Step-by-step character creation** with the **innate technique roulette** (3D cylinder, rarities and odds per origin).
- **Mobile-first character sheet:** HP/CE, conditions, skills, inventory, portrait and the technique **move builder** (puzzle-piece blocks limited by the character's Mastery).
- **Skill trees:** fighting styles (9 styles × 3 paths × 5 levels), cursed energy and technique Mastery, bought directly with Training Points.
- **Game master table:** the whole party's sheets live, Training Points, NPCs and a cinematic editor.
- **Zone panels (battle board):** zones laid out like a manga page, tokens, conditions, adjacency and Domain Expansion. With "Live" on, players watch the board and move their own token.
- **Cinematics** that play at the same time for the whole table (Black Flash and Domain Expansion).
- **PWA:** works offline with the last version seen.

## Tech stack

React 18 · Vite 5 · React Router · Supabase (Auth, Postgres with RLS, Realtime, Storage) · vite-plugin-pwa · Vercel.
The heaviest tools (skill trees, roulette and battle board) are standalone HTML pages in `public/ferramentas/`, written in plain JavaScript and SVG.

## Getting started

**Requirements:** Node.js 18+ and npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

The app points to our table's Supabase project by default. To use your own, create a `.env.local`:

```bash
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_KEY=<publishable key>
```

and run `supabase/schema.sql` on your database.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build in `dist/` (converts GIFs and measures cinematics first) |
| `npm run preview` | Serves the build locally |
| `npm run format` | Formats the code with Prettier |
| `npm run format:check` | Checks formatting without changing files |

## Project structure

```
src/
  App.jsx, main.jsx         routes and entry point
  components/               global layers: Cinematica, Dominio, Fundo
  lib/                      Supabase client, session, media, animation, portrait, board helpers
  data/regras.js            public rules used by the sheet and character creation
  pages/                    Home, Entrar (login), Feiticeiros (my characters), Guia, Mesa (GM), Cena, Ficha
    criacao/                character creation wizard
    ficha/                  full sheet, move builder, skill trees, board token
  styles/tokens.css         colors, fonts and spacing (visual identity)
public/
  ferramentas/              skill trees, roulette and battle board (HTML) + shared scripts
  data/                     styles.json, energia.json, glossario.json (player-facing data only)
scripts/                    GIF conversion and cinematic measuring (run on build)
supabase/schema.sql         tables and access rules
docs/                       GIFs used in this README
```

## Architecture

- **React app** for the logged-in screens (sheet, GM table, character creation) and the public pages (home, guide).
- **Standalone HTML tools**, embedded in the app through `<iframe>` when they need sheet data. They talk to the app with `postMessage` (e.g. `jj-arvore-iniciar` / `jj-arvore`).
- **`/cena` bridge:** an invisible page inside the battle board that talks to Supabase on its behalf (character list, live publishing, player moves and cinematics).
- **Supabase:** login with the table's secret invite code + name + a 6-digit PIN (turned into an internal e-mail; the invite is checked by a database function and nobody can list tables), sheets stored as JSON in `personagens.dados`, cinematic events and the live board over Realtime. Data is protected by RLS policies: NPC sheets and token settings are visible to the game master only.
- **Game master secrets** (full rules, plot) live in an Obsidian vault outside this repository. Everything here may reach the players' browsers.

## Code conventions

- Formatting with **Prettier** (`.prettierrc.json`) and **EditorConfig**. Run `npm run format` before pushing.
- **JSDoc** at the top of every module and on every exported component or function. Inline comments only explain **why** something is done in a non-obvious way.
- UI text, names and docs are in **Brazilian Portuguese**.
- **Glossary:** new rules terms go into `public/data/glossario.json`; text that uses them lives inside a `data-glossario` container.
- **Animations:** lightweight (computed once per frame, no heavy filters on moving media). The site ignores the OS "reduce motion" setting; users choose with the toggle on the home page (`jjCalmo()` / `calmo()`).
- **Mobile:** every screen is built for desktop first and tested at ~390 px before shipping. On mobile, the character sheet comes first.

## Deployment

Vercel, importing this repository (**Vite** preset). Every push to `main` publishes the site.

## ⚖️ Copyright

Non-profit fan project, not affiliated with Gege Akutami, Shueisha or MAPPA. *Jujutsu Kaisen* and its characters belong to their owners.

**The skill GIFs and the Black Flash videos were removed from this repository**, including its commit history, because they are anime clips we don't own. On our table's site they load from separate storage (Supabase Storage), for our group only. If you clone this repository, the trees show the style's kanji instead of those videos.

What is ours: rules, skill trees, texts, code and visual design. The character art and the Domain Expansion cinematic (art, voice and sound) are original too.
