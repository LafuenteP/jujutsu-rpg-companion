// Árvore do personagem: a constelação (arvore.html?ficha) dentro do app, com os pontos e habilidades da ficha.
// Comprar é direto; o mestre vê na Mesa e pode desfazer aqui (botão Esquecer só aparece pra ele).
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSessao } from '../../lib/sessao'

export default function MinhaArvore() {
  const { id } = useParams()
  const { perfil } = useSessao()
  const [p, setP] = useState(null)
  const [estilos, setEstilos] = useState(null)
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState('')
  const frame = useRef(null)

  useEffect(() => {
    supabase.from('personagens').select('id,nome,dados').eq('id', id).maybeSingle().then(({ data, error }) => { if (error || !data) setErro('Ficha não encontrada.'); else setP(data) })
    fetch('/data/styles.json').then((r) => r.json()).then(setEstilos)
  }, [id])

  // ficha → chaves da árvore ("estilo|caminho|nível", com o estilo pelo número na lista)
  const montar = () => {
    const d = p.dados || {}, learn = {}, fixos = {}
    const ix = (nome) => estilos.findIndex((s) => s.name === nome)
    if (d.estilo?.nome && d.estilo.caminho != null) { const k = `${ix(d.estilo.nome)}|${d.estilo.caminho}|1`; learn[k] = 1; fixos[k] = 1 }
    ;(d.habilidades || []).forEach((h) => { const i = ix(h.estilo || d.estilo?.nome); if (i >= 0) learn[`${i}|${h.caminho}|${h.lv}`] = h.custo || h.lv })
    return { learn, fixos, pts: d.pontosTreino ?? 0, zoom: Math.max(0, ix(d.estilo?.nome)) }
  }

  useEffect(() => {
    if (!p || !estilos) return
    const enviar = () => frame.current?.contentWindow?.postMessage({ tipo: 'jj-arvore-iniciar', ...montar(), mestre: perfil?.papel === 'mestre' }, location.origin)
    const ouvir = async (e) => {
      if (e.origin !== location.origin) return
      if (e.data?.tipo === 'jj-arvore-pronta') enviar()
      if (e.data?.tipo === 'jj-arvore') {
        const base = montar()
        const habilidades = Object.entries(e.data.learn).filter(([k]) => !base.fixos[k]).map(([k, c]) => {
          const [i, caminho, lv] = k.split('|').map(Number); return { estilo: estilos[i]?.name, caminho, lv, custo: +c || lv }
        })
        setEstado('Salvando…')
        // lê a ficha mais nova e muda só habilidades e pontos
        const { data } = await supabase.from('personagens').select('dados').eq('id', id).single()
        const dados = { ...(data?.dados || {}), habilidades, pontosTreino: e.data.pts }
        const { error } = await supabase.from('personagens').update({ dados }).eq('id', id)
        if (error) setEstado('Não salvou. Confira a internet.'); else { setEstado('Salvo ✓'); setP((x) => ({ ...x, dados })) }
      }
    }
    addEventListener('message', ouvir)
    enviar()
    return () => removeEventListener('message', ouvir)
  }, [p?.id, estilos, perfil?.papel])

  return (
    <div className="minha-arvore">
      <header className="ma-topo">
        <Link className="voltar" to={`/ficha/${id}`}>← Ficha</Link>
        <b className="nm">{p?.nome || ''}</b>
        <span className="ma-pts">Pontos de Treino <b>{p?.dados?.pontosTreino ?? 0}</b></span>
        <span className="mute pequeno" aria-live="polite">{estado}</span>
      </header>
      {erro ? <p className="erro">{erro}</p> : <iframe ref={frame} src="/ferramentas/arvore.html?ficha" title="Árvore de habilidades do personagem" />}
    </div>
  )
}
