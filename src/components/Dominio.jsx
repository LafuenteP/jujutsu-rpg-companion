import { calmo } from '../lib/movimento'
// Expansão de Domínio (cinematic):
// 1. tela escura, cai uma gota no centro (som de gota)  2. ondas; personagem no centro
// 3. 領域 Ryōiki à esquerda, depois 展開 Tenkai à direita (no ritmo da voz, se houver)
// 4. uma onda gigante abre a tela e revela o vídeo do domínio, com o nome do domínio e do personagem
import { useEffect, useRef, useState } from 'react'

// sem animação: ritmo curto. Com a animação do selo (≈4 s): Ryōiki quando as mãos sobem, Tenkai quando o selo fecha.
// A voz começa junto com as ondas (0,7 s): deixe 1,7 s de silêncio antes de "Ryōiki", "Tenkai" em ~2,55 s e o nome do domínio em ~3,7 s
const TEMPOS = {
  foto: { gota: 700, ryoiki: 1250, tenkai: 2050, abre: 3300, fundo: 6800, sai: 900 },
  anim: { gota: 700, ryoiki: 2400, tenkai: 3250, abre: 4450, fundo: 8000, sai: 900 },
}
const GOTA_PADRAO = '/cinematicas/dominio-gota.m4a'

// som de gota feito na hora (sem arquivo): "plim" que cai de tom + eco curto
function somGota() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const agora = ctx.currentTime
    const eco = ctx.createDelay()
    eco.delayTime.value = 0.23
    const volta = ctx.createGain()
    volta.gain.value = 0.38
    const saida = ctx.createGain()
    saida.gain.value = 0.9
    eco.connect(volta)
    volta.connect(eco)
    eco.connect(saida)
    saida.connect(ctx.destination)
    const plim = (t, f0, f1, vol) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(f0, t)
      o.frequency.exponentialRampToValueAtTime(f1, t + 0.09)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
      o.connect(g)
      g.connect(saida)
      g.connect(eco)
      o.start(t)
      o.stop(t + 0.4)
    }
    plim(agora, 1450, 520, 0.5)
    plim(agora + 0.06, 2100, 900, 0.12)
    setTimeout(() => ctx.close(), 2500)
  } catch {
    /* sem áudio, segue a cena */
  }
}

export default function Dominio({ ev, aoFim }) {
  const [fase, setFase] = useState('gota')
  const voz = useRef(null),
    fundo = useRef(null),
    anim = useRef(null)
  const x = ev.extra || {}
  const T = x.anim ? TEMPOS.anim : TEMPOS.foto
  useEffect(() => {
    const ts = [],
      depois = (ms, f) => ts.push(setTimeout(f, ms))
    if (calmo()) {
      setFase('fundo')
      depois(T.fundo - T.abre + 1500, aoFim)
      return () => ts.forEach(clearTimeout)
    }
    depois(T.gota - 60, () => {
      new Audio(x.gota || GOTA_PADRAO).play().catch(somGota)
    })
    // a gota bate: a tela de trás tremula em anéis (no tabuleiro, a página de fora faz o mesmo)
    let desfaz = () => {}
    depois(T.gota, () => {
      const real = matchMedia('(pointer: fine)').matches && innerWidth >= 900
      desfaz = window.jjOndular?.(document.getElementById('root'), 1900, { real }) || (() => {})
      if (window.parent !== window)
        parent.postMessage({ tipo: 'jj-cena-fase', fase: 'gota', dur: 1900 }, location.origin)
    })
    ts.push({ limpa: () => desfaz() })
    depois(T.gota, () => {
      setFase('ondas')
      voz.current?.play().catch(() => {})
      anim.current?.play().catch(() => {})
    })
    depois(T.ryoiki, () => setFase('ryoiki'))
    depois(T.tenkai, () => setFase('tenkai'))
    depois(T.abre, () => {
      setFase('abre')
      fundo.current?.play().catch(() => {})
    })
    depois(T.fundo, () => setFase('sai'))
    depois(T.fundo + T.sai, aoFim)
    return () => ts.forEach((t) => (t?.limpa ? t.limpa() : clearTimeout(t)))
  }, [])
  const personagem = x.anim ? (
    <video ref={anim} className="dm-pers" src={x.anim} muted playsInline preload="auto" />
  ) : ev.foto ? (
    <img className="dm-pers" src={ev.foto} alt="" />
  ) : null
  return (
    <div className={`dm fase-${fase}`}>
      {x.fundo && (
        <video ref={fundo} className="dm-fundo" src={x.fundo} muted loop playsInline preload="auto" />
      )}
      {x.voz && <audio ref={voz} src={x.voz} preload="auto" />}
      <div className="dm-escuro" />
      <i className="dm-gota" aria-hidden="true" />
      <svg className="dm-ondas" viewBox="-100 -100 200 200" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} r="20" style={{ animationDelay: `${i * 0.22}s` }} />
        ))}
      </svg>
      <div className="dm-centro">
        <b className="dm-kj ryo">
          領域<small>Ryōiki</small>
        </b>
        <div className={x.anim ? 'dm-foto video' : 'dm-foto'}>{personagem}</div>
        <b className="dm-kj ten">
          展開<small>Tenkai</small>
        </b>
      </div>
      <div className="dm-abre" aria-hidden="true" />
      <div className="dm-nome">
        <span className="dom">{x.nomeDominio || 'Expansão de Domínio'}</span>
        <span className="quem">{ev.nome}</span>
        {ev.frase && <span className="frase">“{ev.frase}”</span>}
      </div>
    </div>
  )
}
