// Cinematics da mesa (Black Flash, Expansão de Domínio...).
// O mestre insere um "evento" e todo mundo logado na mesa recebe ao vivo e vê a cena.
// Sequência do Black Flash: flashbang com buraco negro → tela branca com o vídeo (guitarra + raios) → cut-in "黒閃 Kokusen!".
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

export const VIDEO_BLACK_FLASH = '/cinematicas/black-flash.mp4' // o mestre coloca o vídeo aqui (sem ele, raios desenhados)
const DUR = { flash: 1100, raios: 3200, cutin: 3400 }
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Pra prévia do mestre (só na tela dele)
let tocarLocal = null
export const previaCinematica = (ev) => tocarLocal?.(ev)

export default function Cinematica() {
  const { perfil } = useSessao()
  const [ev, setEv] = useState(null)
  const [fase, setFase] = useState('')
  const [semSom, setSemSom] = useState(false)
  const timers = useRef([])
  const video = useRef(null)
  const temVideo = useRef(null)

  const parar = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; video.current?.pause(); setEv(null); setFase('') }, [])

  const tocar = useCallback((novo) => {
    timers.current.forEach(clearTimeout); timers.current = []
    setSemSom(false); setEv(novo)
    const depois = (ms, f) => timers.current.push(setTimeout(f, ms))
    if (calmo()) { setFase('cutin'); depois(DUR.cutin + 1200, parar); return }
    setFase('flash')
    depois(DUR.flash, () => setFase('raios'))
    depois(DUR.flash + DUR.raios, () => setFase('cutin'))
    depois(DUR.flash + DUR.raios + DUR.cutin, () => setFase('sai'))
    depois(DUR.flash + DUR.raios + DUR.cutin + 600, parar)
  }, [parar])

  useEffect(() => { tocarLocal = tocar; return () => { tocarLocal = null } }, [tocar])

  // existe vídeo? (pergunta 1 vez)
  useEffect(() => { fetch(VIDEO_BLACK_FLASH, { method: 'HEAD' }).then((r) => { temVideo.current = r.ok && (r.headers.get('content-type') || '').includes('video') }).catch(() => { temVideo.current = false }) }, [])

  // ao vivo: eventos novos da mesa
  useEffect(() => {
    if (!perfil?.mesa_id) return
    const canal = supabase.channel('eventos-' + perfil.mesa_id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'eventos', filter: `mesa_id=eq.${perfil.mesa_id}` }, async ({ new: n }) => {
        // busca a linha inteira (a foto pode ser grande pro aviso ao vivo)
        const { data } = await supabase.from('eventos').select('tipo,dados').eq('id', n.id).maybeSingle()
        if (data?.tipo === 'black_flash') tocar(data.dados || {})
      })
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [perfil?.mesa_id, tocar])

  // vídeo com som: o navegador pode bloquear som sem toque; aí toca mudo e mostra o aviso
  useEffect(() => {
    const v = video.current
    if (fase !== 'raios' || !v) return
    v.currentTime = 0; v.muted = false
    v.play().catch(() => { v.muted = true; setSemSom(true); v.play().catch(() => {}) })
  }, [fase])

  if (!ev) return null
  const frase = ev.frase || ''
  return (
    <div className={`cine fase-${fase}`} role="dialog" aria-label={`Black Flash de ${ev.nome || 'alguém'}`} onClick={parar}>
      {/* 1. flashbang: tudo fica branco enquanto um buraco negro suga as linhas pro centro */}
      <div className="cine-branco" />
      <svg className="cine-suga" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2, r1 = 150, r2 = 18 + (i % 3) * 6
          return <line key={i} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} style={{ '--d': `${(i % 7) * 40}ms` }} />
        })}
      </svg>
      <div className="cine-buraco" aria-hidden="true" />

      {/* 2. tela branca: vídeo do mestre (guitarra + raios). Sem vídeo: raios desenhados */}
      {temVideo.current
        ? <video ref={video} className="cine-video" src={VIDEO_BLACK_FLASH} playsInline preload="auto" />
        : (
          <svg className="cine-raios" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            {[['M200 120 L170 60 L185 70 L150 0', 0], ['M200 120 L260 90 L250 105 L330 60', 1], ['M200 120 L180 170 L195 165 L160 240', 2], ['M200 120 L120 130 L135 120 L40 150', 1], ['M200 120 L250 160 L240 150 L300 230', 0], ['M200 120 L230 40 L220 55 L250 0', 2]].map(([d, g], i) => (
              <path key={i} d={d} className={`r g${g}`} />
            ))}
          </svg>
        )}
      {semSom && <p className="cine-som">Toque na tela pra ouvir o som na próxima</p>}

      {/* 3. cut-in: faixa vermelha, 黒閃 e o personagem entrando */}
      <div className="cine-faixa" aria-hidden={fase !== 'cutin'}>
        <div className="cine-txt">
          <b className="jp">黒閃</b>
          <span className="nome">Kokusen!</span>
          {frase && <span className="frase">“{frase}”</span>}
        </div>
      </div>
      {ev.foto && <img className="cine-foto" src={ev.foto} alt="" />}
      <span className="cine-quem">{ev.nome}</span>
    </div>
  )
}
