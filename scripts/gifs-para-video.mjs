/**
 * Converte os GIFs de `public/gifs` em MP4 leves (`public/gifs/_video`).
 *
 * Gera duas versões: o fundo apagado (preto e branco, contraste, vinheta e transparência já aplicados
 * no vídeo, para o navegador não recalcular nada a cada quadro) e a prévia colorida pequena
 * (`.previa.mp4`) do painel da árvore.
 *
 * Os GIFs são recortes do anime e não ficam no repositório (o `.gitignore` bloqueia): o mestre roda o
 * script localmente e sobe as prévias para o bucket `midia/gifs/` pela Mesa. Sem GIFs na pasta, o script
 * não faz nada. Roda sozinho antes do `npm run build` e do `npm run dev`.
 */
import { readdirSync, statSync, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, parse } from 'node:path'
import ffmpeg from 'ffmpeg-static'

const ORIGEM = 'public/gifs'
const DESTINO = join(ORIGEM, '_video')
const LARGURA = 960 // fundo apagado não precisa de mais que isso
const OPACIDADE = 0.2
const FUNDO = [14, 13, 16] // cor de fundo da página (tinta, #0e0d10)

// mistura cada pixel com a cor de fundo: fundo*(1-a) + pixel*a
const lut = (c) => `${(c * (1 - OPACIDADE)).toFixed(1)}+val*${OPACIDADE}`
const filtro = [
  `scale='trunc(min(${LARGURA},iw)/2)*2':-2:flags=lanczos`,
  'format=gray',
  'eq=contrast=1.3',
  'format=rgb24',
  'vignette=PI/4',
  `lutrgb=r='${lut(FUNDO[0])}':g='${lut(FUNDO[1])}':b='${lut(FUNDO[2])}'`,
  'format=yuv420p',
].join(',')

// versão colorida e pequena, para o quadradinho do painel
const filtroPrevia = "scale='trunc(min(480,iw)/2)*2':-2:flags=lanczos,format=yuv420p"

const converter = (entrada, saida, vf) =>
  execFileSync(ffmpeg, [
    '-y',
    '-loglevel',
    'error',
    '-i',
    entrada,
    '-an',
    '-vf',
    vf,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '28',
    '-movflags',
    '+faststart',
    saida,
  ])

mkdirSync(DESTINO, { recursive: true })
const gifs = existsSync(ORIGEM) ? readdirSync(ORIGEM).filter((f) => f.toLowerCase().endsWith('.gif')) : []
let feitos = 0
for (const gif of gifs) {
  const entrada = join(ORIGEM, gif)
  const saida = join(DESTINO, parse(gif).name + '.mp4')
  const previa = join(DESTINO, parse(gif).name + '.previa.mp4')
  const pronto = (f) => existsSync(f) && statSync(f).mtimeMs >= statSync(entrada).mtimeMs
  if (pronto(saida) && pronto(previa)) continue
  try {
    if (!ffmpeg) throw new Error('ffmpeg não encontrado')
    converter(entrada, saida, filtro)
    converter(entrada, previa, filtroPrevia)
  } catch (e) {
    // não quebra o build: a página usa o GIF original como reserva
    console.warn(`  ⚠️ ${gif}: não converteu (${e.message.split('\n')[0]}). O site usa o GIF.`)
    continue
  }
  feitos++
  const kb = (b) => Math.round(b / 1024) + ' KB'
  console.log(`  ${gif} (${kb(statSync(entrada).size)}) → ${parse(saida).base} (${kb(statSync(saida).size)})`)
}
console.log(`GIFs → vídeo: ${feitos} convertido(s), ${gifs.length - feitos} já prontos.`)
