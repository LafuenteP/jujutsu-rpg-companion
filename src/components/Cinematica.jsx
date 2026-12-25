/**
 * Cinematics da mesa (Black Flash e Expansão de Domínio).
 *
 * O mestre grava um evento na tabela `eventos`; todo mundo logado na mesma mesa recebe ao vivo e vê a
 * cena ao mesmo tempo. Black Flash: flashbang com buraco negro → tela branca com o vídeo → cut-in
 * "黒閃 Kokusen!" com a faixa vermelha e os raios negros piscando.
 *
 * @module components/Cinematica
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Dominio from './Dominio'
import { MIDIA } from '../lib/midia'
import { calmo } from '../lib/movimento'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

/**
 * Duração das fases em milissegundos. `cutin` é o tempo do personagem na tela; em `sai` a imagem some
 * rápido, mas a música vai abaixando devagar.
 */
const DUR = { flash: 1100, raios: 3200, cutin: 5500, sai: 2600 }

let tocarLocal = null

/**
 * Toca uma cinematic só na tela de quem chamou (prévia do mestre no editor).
 *
 * @param {object} ev Evento no mesmo formato do que vai para a mesa.
 */
export const previaCinematica = (ev) => tocarLocal?.(ev)

/** Raios negros do cut-in (green screen do mestre, já recortado com transparência). */
const RAIOS_NEGROS = MIDIA + 'cinematicas/raios-negros.webm'

/** Camada global que escuta os eventos da mesa e toca as cinematics. */
export default function Cinematica() {
  const { perfil } = useSessao()
  const [ev, setEv] = useState(null)
  const [fase, setFase] = useState('')
  const [semSom, setSemSom] = useState(false)
  const timers = useRef([])
  const video = useRef(null)
  const tela = useRef(null)
  /** Vídeos por tipo de cena: `{ black_flash: [{ src, preto, dur, zoom }] }` (de `cinematicas.json`). */
  const lista = useRef({})
  const [vid, setVid] = useState(null)

  const parar = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    video.current?.pause()
    setEv(null)
    setFase('')
    setVid(null)
  }, [])

  const tocar = useCallback(
    (novo) => {
      if (novo.tipo === 'dominio') {
        timers.current.forEach(clearTimeout)
        timers.current = []
        setVid(null)
        setFase('dominio')
        setEv(novo)
        return
      }
      timers.current.forEach(clearTimeout)
      timers.current = []
      // escolhe um dos vídeos de Black Flash (o mestre pode mandar um específico em novo.video)
      const opcoes = lista.current.black_flash || []
      const v =
        opcoes.find((o) => o.src === novo.video) || opcoes[Math.floor(Math.random() * opcoes.length)] || null
      setSemSom(false)
      setEv(novo)
      setVid(v)
      const depois = (ms, f) => timers.current.push(setTimeout(f, ms))
      if (calmo()) {
        setFase('cutin')
        depois(DUR.cutin + 1200, parar)
        return
      }
      // sem vídeo: raios desenhados por 3,2 s. Com vídeo: a parte com imagem dura até ele ficar preto
      const raios = v?.preto ? v.preto * 1000 : DUR.raios
      setFase('flash')
      depois(DUR.flash, () => setFase('raios'))
      depois(DUR.flash + raios, () => setFase('cutin')) // o vídeo escurece: a tela volta e o personagem entra (o som continua)
      depois(DUR.flash + raios + DUR.cutin, () => setFase('sai'))
      depois(DUR.flash + raios + DUR.cutin + DUR.sai, parar)
    },
    [parar],
  )

  useEffect(() => {
    tocarLocal = tocar
    return () => {
      tocarLocal = null
    }
  }, [tocar])

  // Duração e o instante em que cada vídeo fica preto vêm do build (scripts/cinematicas.mjs).
  useEffect(() => {
    fetch('/cinematicas/cinematicas.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        lista.current = j || {}
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!perfil?.mesa_id) return
    const canal = supabase
      .channel('eventos-' + perfil.mesa_id)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'eventos', filter: `mesa_id=eq.${perfil.mesa_id}` },
        async ({ new: n }) => {
          // busca a linha inteira (a foto pode ser grande pro aviso ao vivo)
          const { data } = await supabase.from('eventos').select('tipo,dados').eq('id', n.id).maybeSingle()
          if (data?.tipo === 'black_flash') tocar(data.dados || {})
          if (data?.tipo === 'dominio') tocar({ ...(data.dados || {}), tipo: 'dominio' })
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [perfil?.mesa_id, tocar])

  // vídeo com som: o navegador pode bloquear som sem toque; aí toca mudo e mostra o aviso
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (fase === 'raios') {
      v.currentTime = 0
      v.muted = false
      v.volume = 1
      v.play().catch(() => {
        v.muted = true
        setSemSom(true)
        v.play().catch(() => {})
      })
    }
    // no fim, a música abaixa devagar em vez de cortar
    if (fase === 'sai') {
      const t0 = performance.now()
      const baixa = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / DUR.sai))
        v.volume = 1 - k
        if (k < 1 && video.current) requestAnimationFrame(baixa)
      }
      requestAnimationFrame(baixa)
    }
  }, [fase])

  // distorção do flashbang: desenhada 1x por quadro num canvas em meia resolução
  useEffect(() => {
    if (fase !== 'flash') return
    const cv = tela.current,
      raiz = document.getElementById('root')
    if (!cv) return
    const W = Math.ceil(innerWidth / 2),
      H = Math.ceil(innerHeight / 2)
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d')
    const diag = Math.hypot(W, H) / 2 + 40,
      cx = W / 2,
      cy = H / 2
    const fases = Array.from({ length: 5 }, () => Math.random() * 6.28)
    const pontos = Array.from({ length: 70 }, () => [Math.random() * 6.28, Math.random()])
    // a página é puxada pro centro. "De verdade" (filtro que deforma os pixels) só em tela grande com mouse
    const real = ev?.distorcao === 'real' && matchMedia('(pointer: fine)').matches && innerWidth >= 900
    const desfaz = window.jjDistorcer?.(raiz, DUR.flash, { real }) || (() => {})
    // dentro do telão (Painéis de Zona), avisa a página de fora pra ela se distorcer também
    if (window.parent !== window)
      parent.postMessage(
        { tipo: 'jj-cena-fase', fase: 'flash', dur: DUR.flash, real: ev?.distorcao === 'real' },
        location.origin,
      )
    let id,
      t0 = performance.now()
    const borda = (a, t) =>
      1 +
      0.15 * Math.sin(a * 3 + fases[0] + t * 5) +
      0.09 * Math.sin(a * 7 + fases[1] - t * 8) +
      0.045 * Math.sin(a * 13 + fases[2] + t * 11) +
      0.025 * Math.sin(a * 29 + fases[3] - t * 17)
    const quadro = (agora) => {
      const p = Math.min(1, (agora - t0) / DUR.flash),
        t = (agora - t0) / 1000
      const R = diag * Math.pow(1 - p, 1.25) * 1.05
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, W, H)
      if (R > 1) {
        const caminho = new Path2D()
        for (let k = 0; k <= 96; k++) {
          const a = (k / 96) * 6.2832,
            r = R * borda(a, t)
          const x = cx + Math.cos(a) * r,
            y = cy + Math.sin(a) * r
          k ? caminho.lineTo(x, y) : caminho.moveTo(x, y)
        }
        caminho.closePath()
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fill(caminho) // buraco: a página aparece no meio
        ctx.globalCompositeOperation = 'source-over'
        ctx.lineJoin = 'round' // sem pontas compridas nas curvas
        // borda de tinta esfumada (várias passadas finas por cima de grossas, sem blur)
        ;[
          [34, 0.12],
          [22, 0.2],
          [13, 0.35],
          [6, 0.7],
          [2.5, 1],
        ].forEach(([l, a]) => {
          ctx.strokeStyle = `rgba(14,13,16,${a})`
          ctx.lineWidth = l
          ctx.stroke(caminho)
        })
        ctx.fillStyle = '#0e0d10' // respingos perto da borda
        pontos.forEach(([a, d]) => {
          const r = R * borda(a, t) * (1.02 + d * 0.12)
          ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5, 1.5)
        })
      }
      if (p < 1) id = requestAnimationFrame(quadro)
    }
    id = requestAnimationFrame(quadro)
    return () => {
      cancelAnimationFrame(id)
      desfaz()
      if (window.parent !== window) parent.postMessage({ tipo: 'jj-cena-fase', fase: 'fim' }, location.origin)
    }
  }, [fase])

  if (!ev) return null
  if (ev.tipo === 'dominio')
    return createPortal(
      <div className="cine cine-dm" onClick={parar}>
        <Dominio key={ev.t || ev.nome} ev={ev} aoFim={parar} />
      </div>,
      document.body,
    )
  const frase = ev.frase || ''
  return createPortal(
    <div
      className={`cine fase-${fase}`}
      role="dialog"
      aria-label={`Black Flash de ${ev.nome || 'alguém'}`}
      onClick={parar}
    >
      {/* 1. flashbang: a tela é puxada pro centro enquanto o branco come as bordas, com borda de tinta tremida */}
      <canvas ref={tela} className="cine-warp" aria-hidden="true" />

      {/* 2. tela branca: vídeo do mestre (guitarra + raios). Sem vídeo: raios desenhados */}
      {vid ? (
        <video
          ref={video}
          className="cine-video"
          src={vid.src}
          playsInline
          preload="auto"
          style={vid.zoom > 1 ? { transform: `scale(${vid.zoom})` } : undefined}
        />
      ) : (
        <svg
          className="cine-raios"
          viewBox="0 0 400 240"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {[
            ['M200 120 L170 60 L185 70 L150 0', 0],
            ['M200 120 L260 90 L250 105 L330 60', 1],
            ['M200 120 L180 170 L195 165 L160 240', 2],
            ['M200 120 L120 130 L135 120 L40 150', 1],
            ['M200 120 L250 160 L240 150 L300 230', 0],
            ['M200 120 L230 40 L220 55 L250 0', 2],
          ].map(([d, g], i) => (
            <path key={i} d={d} className={`r g${g}`} />
          ))}
        </svg>
      )}
      {semSom && <p className="cine-som">Toque na tela pra ouvir o som na próxima</p>}

      {/* 3. cut-in (pós): raios negros piscando no fundo, faixa vermelha, 黒閃 e o personagem entrando */}
      <video
        className="cine-raiosv"
        src={RAIOS_NEGROS}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="cine-faixa" aria-hidden={fase !== 'cutin'}>
        <div className="cine-txt">
          <b className="jp">黒閃</b>
          <span className="nome">Kokusen!</span>
          {frase && <span className="frase">“{frase}”</span>}
        </div>
      </div>
      {ev.foto && <img className="cine-foto" src={ev.foto} alt="" />}
      <span className="cine-quem">{ev.nome}</span>
    </div>,
    document.body,
  )
}
