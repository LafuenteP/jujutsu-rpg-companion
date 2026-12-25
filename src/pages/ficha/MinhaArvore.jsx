/**
 * Árvore do personagem: a constelação (arvore.html?ficha) dentro do app, com os pontos e habilidades da ficha.
 * Comprar é direto; o mestre vê na Mesa e pode desfazer aqui (botão Esquecer só aparece pra ele).
 */
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSessao } from '../../lib/sessao'
import ArvoreTecnica from './ArvoreTecnica'

const ABAS = [
  ['estilos', '拳', 'Estilos'],
  ['energia', '呪', 'Energia'],
  ['tecnica', '術', 'Técnica'],
]

/** Página Minha árvore, com as abas Estilos, Energia e Técnica. */
export default function MinhaArvore() {
  const { id } = useParams()
  const { perfil } = useSessao()
  const [p, setP] = useState(null)
  const [estilos, setEstilos] = useState(null)
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState('')
  const frame = useRef(null)
  const frameEn = useRef(null)
  const [aba, setAba] = useState('estilos')

  useEffect(() => {
    supabase
      .from('personagens')
      .select('id,nome,dados')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) setErro('Ficha não encontrada.')
        else setP(data)
      })
    fetch('/data/styles.json')
      .then((r) => r.json())
      .then(setEstilos)
  }, [id])

  // ficha → chaves da árvore ("estilo|caminho|nível", com o estilo pelo número na lista)
  const montar = () => {
    const d = p.dados || {},
      learn = {},
      fixos = {}
    const ix = (nome) => estilos.findIndex((s) => s.name === nome)
    if (d.estilo?.nome && d.estilo.caminho != null) {
      const k = `${ix(d.estilo.nome)}|${d.estilo.caminho}|1`
      learn[k] = 1
      fixos[k] = 1
    }
    ;(d.habilidades || []).forEach((h) => {
      const i = ix(h.estilo || d.estilo?.nome)
      if (i >= 0) learn[`${i}|${h.caminho}|${h.lv}`] = h.custo || h.lv
    })
    return { learn, fixos, pts: d.pontosTreino ?? 0, zoom: Math.max(0, ix(d.estilo?.nome)) }
  }

  useEffect(() => {
    if (!p || !estilos) return
    const enviar = () =>
      frame.current?.contentWindow?.postMessage(
        { tipo: 'jj-arvore-iniciar', ...montar(), mestre: perfil?.papel === 'mestre' },
        location.origin,
      )
    const ouvir = async (e) => {
      if (e.origin !== location.origin) return
      if (e.data?.tipo === 'jj-arvore-pronta') enviar()
      if (e.data?.tipo === 'jj-arvore') {
        const base = montar()
        const habilidades = Object.entries(e.data.learn)
          .filter(([k]) => !base.fixos[k])
          .map(([k, c]) => {
            const [i, caminho, lv] = k.split('|').map(Number)
            return { estilo: estilos[i]?.name, caminho, lv, custo: +c || lv }
          })
        setEstado('Salvando…')
        // lê a ficha mais nova e muda só habilidades e pontos
        const { data } = await supabase.from('personagens').select('dados').eq('id', id).single()
        const dados = { ...(data?.dados || {}), habilidades, pontosTreino: e.data.pts }
        const { error } = await supabase.from('personagens').update({ dados }).eq('id', id)
        if (error) setEstado('Não salvou. Confira a internet.')
        else {
          setEstado('Salvo ✓')
          setP((x) => ({ ...x, dados }))
        }
      }
    }
    addEventListener('message', ouvir)
    enviar()
    return () => removeEventListener('message', ouvir)
  }, [p?.id, estilos, perfil?.papel])

  // energia e técnica: lê a ficha mais nova e muda só o que precisa
  const salvar = async (muda) => {
    setEstado('Salvando…')
    const { data } = await supabase.from('personagens').select('dados').eq('id', id).single()
    const dados = muda({ ...(data?.dados || {}) })
    const { error } = await supabase.from('personagens').update({ dados }).eq('id', id)
    if (error) setEstado('Não salvou. Confira a internet.')
    else {
      setEstado('Salvo ✓')
      setP((x) => ({ ...x, dados }))
    }
  }
  const mestre = perfil?.papel === 'mestre'
  // voltou pra aba Estilos: manda os pontos atualizados (podem ter mudado na Energia ou na Técnica)
  useEffect(() => {
    if (aba === 'estilos' && p && estilos)
      frame.current?.contentWindow?.postMessage(
        { tipo: 'jj-arvore-iniciar', ...montar(), mestre },
        location.origin,
      )
  }, [aba])
  // energia: a constelação energia.html?ficha (mesmo visual dos estilos) conversa por mensagem
  const enviarEnergia = () =>
    p &&
    frameEn.current?.contentWindow?.postMessage(
      { tipo: 'jj-energia-iniciar', pts: p.dados?.pontosTreino ?? 0, tem: p.dados?.energia || {}, mestre },
      location.origin,
    )
  useEffect(() => {
    const ouvir = (e) => {
      if (e.origin !== location.origin) return
      if (e.data?.tipo === 'jj-energia-pronta') enviarEnergia()
      if (e.data?.tipo === 'jj-energia') {
        const { tem, pts } = e.data
        salvar((d) => ({ ...d, energia: tem, pontosTreino: pts }))
      }
    }
    addEventListener('message', ouvir)
    return () => removeEventListener('message', ouvir)
  })
  useEffect(() => {
    if (aba === 'energia') enviarEnergia()
  }, [aba, p?.id])
  // Técnica: Maestria 1 a 5 (começa no 1). Subir pro nível N custa N pontos. O mestre pode descer (devolve os pontos).
  const tecnica = {
    comprar: (lv) =>
      salvar((d) => {
        const m = Math.max(1, d.maestria || 1)
        return lv !== m + 1 || (d.pontosTreino ?? 0) < lv
          ? d
          : { ...d, maestria: lv, pontosTreino: (d.pontosTreino ?? 0) - lv }
      }),
    esquecer: () =>
      salvar((d) => {
        const m = Math.max(1, d.maestria || 1)
        return m <= 1 ? d : { ...d, maestria: m - 1, pontosTreino: (d.pontosTreino ?? 0) + m }
      }),
  }

  return (
    <div className={'minha-arvore aba-' + aba}>
      <header className="ma-topo">
        <Link className="voltar" to={`/ficha/${id}`}>
          ← Ficha
        </Link>
        <b className="nm">{p?.nome || ''}</b>
        <span className="ma-pts">
          Pontos de Treino <b>{p?.dados?.pontosTreino ?? 0}</b>
        </span>
        <span className="mute pequeno" aria-live="polite">
          {estado}
        </span>
      </header>
      <nav className="ma-abas" role="tablist" aria-label="Árvores">
        {ABAS.map(([k, kj, n]) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>
            <b className="kj">{kj}</b>
            {n}
          </button>
        ))}
      </nav>
      {erro ? (
        <p className="erro">{erro}</p>
      ) : (
        <>
          <iframe
            ref={frame}
            src="/ferramentas/arvore.html?ficha"
            title="Árvore de habilidades do personagem"
            hidden={aba !== 'estilos'}
          />
          <iframe
            ref={frameEn}
            src="/ferramentas/energia.html?ficha"
            title="Árvore de Energia Amaldiçoada do personagem"
            hidden={aba !== 'energia'}
          />
          {aba === 'tecnica' && p && (
            <div className="ma-corpo">
              <ArvoreTecnica d={p.dados || {}} mestre={mestre} {...tecnica} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
