// Converte os GIFs de public/gifs em MP4 leves para o fundo da Árvore.
// Os efeitos (preto e branco, contraste, vinheta, transparência) já saem prontos no vídeo,
// então o navegador não precisa recalcular nada a cada quadro.
// Roda sozinho antes do build (npm run build) e do dev (npm run dev).
import { readdirSync, statSync, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, parse } from 'node:path'
import ffmpeg from 'ffmpeg-static'

const ORIGEM = 'public/gifs'
const DESTINO = join(ORIGEM, '_video')
const LARGURA = 960 // fundo apagado não precisa de mais que isso
const OPACIDADE = 0.2
const FUNDO = [11, 10, 16] // cor de fundo da página (#0b0a10)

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

mkdirSync(DESTINO, { recursive: true })
const gifs = existsSync(ORIGEM) ? readdirSync(ORIGEM).filter((f) => f.toLowerCase().endsWith('.gif')) : []
let feitos = 0
for (const gif of gifs) {
  const entrada = join(ORIGEM, gif)
  const saida = join(DESTINO, parse(gif).name + '.mp4')
  if (existsSync(saida) && statSync(saida).mtimeMs >= statSync(entrada).mtimeMs) continue
  try {
    if (!ffmpeg) throw new Error('ffmpeg não encontrado')
    execFileSync(ffmpeg, [
      '-y', '-loglevel', 'error', '-i', entrada, '-an',
      '-vf', filtro, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28',
      '-movflags', '+faststart', saida,
    ])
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
