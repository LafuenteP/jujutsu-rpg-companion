/**
 * Gera `public/cinematicas/cinematicas.json` com a duração de cada vídeo de cinematic e o instante em
 * que ele fica preto (dali pra frente é só som, e é quando o cut-in do personagem entra):
 *
 *     { "black_flash": [{ "src": "...", "preto": 2.17, "dur": 11.1, "zoom": 1.2 }] }
 *
 * O tipo vem do nome do arquivo: `blackflash*.mp4` → `black_flash`, `dominio*.mp4` → `dominio`.
 * Vídeos que já estão no Storage (com `src` em http) são mantidos. Roda antes do build e do dev; se o
 * ffmpeg falhar, o json existente é preservado.
 */
import { readdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import ffmpeg from 'ffmpeg-static'

const PASTA = 'public/cinematicas'
const SAIDA = join(PASTA, 'cinematicas.json')
const TIPOS = [
  [/^blackflash/i, 'black_flash'],
  [/^dominio/i, 'dominio'],
]
const antigo = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, 'utf8')) : {}
const antes = Object.fromEntries(
  Object.values(antigo)
    .flat()
    .map((v) => [v.src, v]),
)

const medir = (arq) => {
  const r = spawnSync(
    ffmpeg,
    ['-hide_banner', '-i', arq, '-vf', 'blackdetect=d=0.4:pix_th=0.10', '-an', '-f', 'null', '-'],
    { encoding: 'utf8' },
  )
  const txt = r.stderr || ''
  const dur = +(txt.match(/Duration: (\d+):(\d+):([\d.]+)/) || [])
    .slice(1)
    .reduce((t, v, i) => t + v * [3600, 60, 1][i], 0)
  const preto = [...txt.matchAll(/black_start:([\d.]+)/g)].map((m) => +m[1]).find((t) => t > 0.5)
  // faixas pretas em cima e embaixo (letterbox) na parte com imagem: o site dá zoom pra esconder
  const c =
    spawnSync(
      ffmpeg,
      [
        '-hide_banner',
        '-t',
        String(Math.max(0.5, preto || 2)),
        '-i',
        arq,
        '-vf',
        'cropdetect=limit=24:round=2:reset=0',
        '-f',
        'null',
        '-',
      ],
      { encoding: 'utf8' },
    ).stderr || ''
  const alt = +(txt.match(/, (\d+)x(\d+)[, ]/) || [])[2] || 0
  const cortes = [...c.matchAll(/crop=\d+:(\d+):/g)].map((m) => +m[1])
  const util = cortes.length ? cortes.sort((x, y) => x - y)[Math.floor(cortes.length / 2)] : alt
  const zoom = alt && util && util < alt ? +(alt / util).toFixed(3) : 1
  return { dur: +dur.toFixed(2), preto: preto != null ? +preto.toFixed(2) : null, zoom }
}

const lista = {}
for (const nome of existsSync(PASTA)
  ? readdirSync(PASTA)
      .filter((n) => n.endsWith('.mp4'))
      .sort()
  : []) {
  const tipo = TIPOS.find(([re]) => re.test(nome))?.[1]
  if (!tipo) continue
  const src = `/cinematicas/${nome}`
  let info
  try {
    info = medir(join(PASTA, nome))
  } catch {
    info = antes[src] || { dur: 0, preto: null }
  }
  ;(lista[tipo] ||= []).push({ src, ...info })
  console.log(`cinematica: ${nome} → ${tipo}, fica preto em ${info.preto ?? '—'}s de ${info.dur}s`)
}
// vídeos que já estão no Storage (src com http) continuam na lista
for (const [tipo, itens] of Object.entries(antigo || {}))
  for (const it of itens)
    if (/^https?:/.test(it.src) && !(lista[tipo] || []).some((x) => x.src === it.src))
      (lista[tipo] ||= []).push(it)
writeFileSync(SAIDA, JSON.stringify(lista, null, 2) + '\n')
