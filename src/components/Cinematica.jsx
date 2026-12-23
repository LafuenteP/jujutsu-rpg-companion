// Cinematics da mesa (Black Flash, Expansão de Domínio...).
// O mestre insere um "evento" e todo mundo logado na mesa recebe ao vivo e vê a cena.
// Sequência do Black Flash: flashbang com buraco negro → tela branca com o vídeo (guitarra + raios) → cut-in "黒閃 Kokusen!".
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

// vídeos do mestre: public/cinematicas/blackflash*.mp4; o build anota quando cada um fica preto (cinematicas.json)
const DUR = { flash: 1100, raios: 3200, cutin: 4200, sai: 700 }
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
  const lista = useRef({}) // tipo → [{ src, preto, dur }]
  const [vid, setVid] = useState(null) // vídeo escolhido pra cena atual

  const parar = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; video.current?.pause(); setEv(null); setFase(''); setVid(null) }, [])

  const tocar = useCallback((novo) => {
    timers.current.forEach(clearTimeout); timers.current = []
    // escolhe um dos vídeos de Black Flash (o mestre pode mandar um específico em novo.video)
    const opcoes = lista.current.black_flash || []
    const v = opcoes.find((o) => o.src === novo.video) || opcoes[Math.floor(Math.random() * opcoes.length)] || null
    setSemSom(false); setEv(novo); setVid(v)
    const depois = (ms, f) => timers.current.push(setTimeout(f, ms))
    if (calmo()) { setFase('cutin'); depois(DUR.cutin + 1200, parar); return }
    // sem vídeo: raios desenhados por 3,2 s. Com vídeo: a parte com imagem dura até ele ficar preto
    const raios = v?.preto ? v.preto * 1000 : DUR.raios
    setFase('flash')
    depois(DUR.flash, () => setFase('raios'))
    depois(DUR.flash + raios, () => setFase('cutin'))      // o vídeo escurece: a tela volta e o personagem entra (o som continua)
    depois(DUR.flash + raios + DUR.cutin, () => setFase('sai'))
    depois(DUR.flash + raios + DUR.cutin + DUR.sai, parar)
  }, [parar])

  useEffect(() => { tocarLocal = tocar; return () => { tocarLocal = null } }, [tocar])

  // lista de vídeos (gerada no build)
  useEffect(() => { fetch('/cinematicas/cinematicas.json', { cache: 'no-store' }).then((r) => r.json()).then((j) => { lista.current = j || {} }).catch(() => {}) }, [])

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
    if (!v) return
    if (fase === 'raios') {
      v.currentTime = 0; v.muted = false; v.volume = 1
      v.play().catch(() => { v.muted = true; setSemSom(true); v.play().catch(() => {}) })
    }
    // no fim, a música abaixa devagar em vez de cortar
    if (fase === 'sai') {
      const t0 = performance.now()
      const baixa = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / DUR.sai)); v.volume = 1 - k; if (k < 1 && video.current) requestAnimationFrame(baixa) }
      requestAnimationFrame(baixa)
    }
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
      {vid
        ? <video ref={video} className="cine-video" src={vid.src} playsInline preload="auto" style={vid.zoom > 1 ? { transform: `scale(${vid.zoom})` } : undefined} />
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
