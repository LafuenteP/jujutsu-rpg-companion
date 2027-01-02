/**
 * Handouts da mesa: o mestre mostra uma imagem (carta, mapa, foto, documento) e ela abre em tela cheia
 * pra todo mundo, como uma folha que inclina com o mouse ou o dedo, com um brilho de luz correndo
 * pela superfície. Não é 3D de verdade: é CSS 3D (rotateX/Y) e um gradiente, calculados 1x por quadro.
 *
 * O mestre grava na tabela `handouts` e manda um evento `handout` pela tabela `eventos`; o jogador só
 * enxerga (RLS) os handouts que já foram mostrados, e pode reabrir pela ficha.
 *
 * @module components/Handout
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { calmo } from '../lib/movimento'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

/** Inclinação máxima, em graus. */
const INCLINA = 14

let abrirLocal = null

/**
 * Abre um handout só na tela de quem chamou (prévia do mestre, ou o jogador reabrindo).
 *
 * @param {{titulo?: string, url: string}} h
 */
export const abrirHandout = (h) => abrirLocal?.(h)

/** Camada global: escuta os handouts mostrados pelo mestre e abre o visualizador. */
export default function Handout() {
  const { perfil } = useSessao()
  const [h, setH] = useState(null)

  useEffect(() => {
    abrirLocal = setH
    return () => {
      abrirLocal = null
    }
  }, [])

  useEffect(() => {
    if (!perfil?.mesa_id) return
    const canal = supabase
      .channel('handouts-' + perfil.mesa_id)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'eventos', filter: `mesa_id=eq.${perfil.mesa_id}` },
        ({ new: n }) => {
          if (n.tipo === 'handout' && n.dados?.url) setH(n.dados)
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [perfil?.mesa_id])

  if (!h) return null
  return createPortal(<Visualizador h={h} fechar={() => setH(null)} />, document.body)
}

/**
 * Diz se a imagem tem partes transparentes (PNG recortado). Aí a folha fica sem o papel por trás e a
 * luz só aparece onde tem desenho.
 *
 * @param {HTMLImageElement} img Imagem já carregada.
 * @returns {boolean}
 */
function temTransparencia(img) {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 48
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0, 48, 48)
    const px = g.getImageData(0, 0, 48, 48).data
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true
  } catch {
    // imagem de outro site sem permissão de leitura: trata como opaca
  }
  return false
}

/**
 * Folha em tela cheia que inclina e pega luz.
 *
 * @param {{h: {titulo?: string, url: string}, fechar: Function}} props
 */
function Visualizador({ h, fechar }) {
  const folha = useRef(null)
  const [zoom, setZoom] = useState(false)
  const [vazado, setVazado] = useState(false)
  const [semCors, setSemCors] = useState(false)
  const alvo = useRef({ x: 0, y: 0 }) // posição do ponteiro de −1 a 1
  const atual = useRef({ x: 0, y: 0 })
  const tocando = useRef(false)

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && fechar()
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [fechar])

  // um cálculo por quadro: a folha persegue o ponteiro com atraso, pra parecer papel de verdade
  useEffect(() => {
    if (calmo()) return
    let raf,
      t0 = performance.now()
    const quadro = (t) => {
      const a = atual.current,
        m = alvo.current
      // parado (sem mouse nem dedo), a folha balança de leve sozinha
      const parado = !tocando.current && m.x === 0 && m.y === 0
      const bx = parado ? Math.sin((t - t0) / 1900) * 0.25 : m.x
      const by = parado ? Math.cos((t - t0) / 2300) * 0.2 : m.y
      a.x += (bx - a.x) * 0.12
      a.y += (by - a.y) * 0.12
      const el = folha.current
      if (el) {
        el.style.setProperty('--rx', (-a.y * INCLINA).toFixed(2) + 'deg')
        el.style.setProperty('--ry', (a.x * INCLINA).toFixed(2) + 'deg')
        el.style.setProperty('--lx', (50 + a.x * 45).toFixed(1) + '%')
        el.style.setProperty('--ly', (50 + a.y * 45).toFixed(1) + '%')
        el.style.setProperty('--sx', (-a.x * 22).toFixed(1) + 'px')
        el.style.setProperty('--sy', (a.y * 22 + 24).toFixed(1) + 'px')
        el.style.setProperty('--zx', (-a.x * 30).toFixed(1) + '%')
        el.style.setProperty('--zy', (-a.y * 30).toFixed(1) + '%')
      }
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [])

  const mover = (e) => {
    const x = (e.clientX / innerWidth) * 2 - 1,
      y = (e.clientY / innerHeight) * 2 - 1
    alvo.current = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) }
  }
  const soltar = (e) => {
    tocando.current = false
    // no dedo, ao soltar a folha volta ao centro; no mouse ela fica onde o ponteiro está
    if (e.pointerType !== 'mouse') alvo.current = { x: 0, y: 0 }
  }

  return (
    <div
      className={`handout ${zoom ? 'zoom' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={h.titulo || 'Handout'}
      onPointerMove={mover}
      onPointerDown={(e) => {
        tocando.current = true
        mover(e)
      }}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onPointerLeave={(e) => e.pointerType === 'mouse' && (alvo.current = { x: 0, y: 0 })}
      onClick={(e) => e.target === e.currentTarget && fechar()}
    >
      <button className="ho-fecha" onClick={fechar} aria-label="Fechar">
        ×
      </button>
      <div
        className={`ho-folha ${vazado ? 'vazado' : ''}`}
        ref={folha}
        style={vazado ? { '--recorte': `url("${h.url}")` } : undefined}
      >
        {/* imagem e luz juntas: o zoom aumenta as duas, e a luz continua no lugar do desenho */}
        <div className="ho-img">
          <img
            src={h.url}
            // pra ler a transparência precisa de CORS; se o servidor recusar, carrega sem (fica como opaca)
            crossOrigin={semCors ? undefined : 'anonymous'}
            onError={() => !semCors && setSemCors(true)}
            onLoad={(e) => setVazado(temTransparencia(e.currentTarget))}
            alt={h.titulo || 'Handout'}
            draggable="false"
            onClick={() => setZoom((z) => !z)}
          />
          <i className="ho-luz" aria-hidden="true" />
        </div>
        {h.titulo && <span className="ho-titulo">{h.titulo}</span>}
      </div>
      <p className="ho-dica">
        {zoom ? 'Mexa pra ver os cantos. Toque de novo pra voltar.' : 'Toque na folha pra ampliar.'}
      </p>
    </div>
  )
}

/**
 * Handouts que o mestre já mostrou, pro jogador reabrir pela ficha. Não aparece se não houver nenhum.
 */
export function HandoutsRecebidos() {
  const { perfil } = useSessao()
  const [lista, setLista] = useState([])
  useEffect(() => {
    if (!perfil?.mesa_id) return
    let vivo = true
    const buscar = () =>
      supabase
        .from('handouts')
        .select('id,titulo,url,mostrado_em')
        .eq('mesa_id', perfil.mesa_id)
        .not('mostrado_em', 'is', null)
        .order('mostrado_em', { ascending: false })
        .then(({ data }) => vivo && setLista(Array.isArray(data) ? data : []))
    buscar()
    // um handout novo chega como evento: atualiza a lista junto
    const canal = supabase
      .channel('handouts-lista-' + perfil.mesa_id)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'eventos', filter: `mesa_id=eq.${perfil.mesa_id}` },
        ({ new: n }) => n.tipo === 'handout' && buscar(),
      )
      .subscribe()
    return () => {
      vivo = false
      supabase.removeChannel(canal)
    }
  }, [perfil?.mesa_id])
  if (!lista.length) return null
  return (
    <section className="ho-recebidos">
      <h2 className="etiqueta">Handouts</h2>
      <div className="ho-grade">
        {lista.map((x) => (
          <button key={x.id} onClick={() => abrirHandout(x)} aria-label={`Abrir ${x.titulo || 'handout'}`}>
            <img src={x.url} alt="" loading="lazy" />
            <span>{x.titulo || 'Sem título'}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
