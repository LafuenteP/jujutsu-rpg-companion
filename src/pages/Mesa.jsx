// Mesa do mestre: todas as fichas da turma ao vivo, Pontos de Treino e as ferramentas do mestre
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { estiloRetrato } from '../lib/retrato'

const FERRAMENTAS = [
  { kj: '域', nome: 'Painéis de Zona', href: '/ferramentas/zonas.html' },
  { kj: '術', nome: 'Roleta (teste)', href: '/ferramentas/roleta.html' },
  { kj: '拳', nome: 'Árvore', href: '/ferramentas/arvore.html' },
  { kj: '読', nome: 'Guia', to: '/guia' },
]

export default function Mesa() {
  const { perfil, sair } = useSessao()
  const [lista, setLista] = useState(null)
  const [donos, setDonos] = useState({})
  const [erro, setErro] = useState('')

  useEffect(() => {
    const carregar = () => supabase.from('personagens').select('id,nome,dono,dados,atualizado_em').eq('mesa_id', perfil.mesa_id).order('nome')
      .then(({ data, error }) => { if (error) setErro(error.message); else setLista(data) })
    carregar()
    supabase.from('perfis').select('id,nome').eq('mesa_id', perfil.mesa_id).then(({ data }) => setDonos(Object.fromEntries((Array.isArray(data) ? data : []).map((x) => [x.id, x.nome]))))
    // ao vivo: qualquer mudança numa ficha da mesa aparece aqui
    const canal = supabase.channel('mesa-' + perfil.mesa_id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'personagens', filter: `mesa_id=eq.${perfil.mesa_id}` }, carregar)
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [perfil.mesa_id])

  async function darPonto(p, n) {
    // lê a ficha mais nova antes de mexer, pra não apagar o que o jogador acabou de salvar
    const { data } = await supabase.from('personagens').select('dados').eq('id', p.id).single()
    const d = data?.dados || {}
    const pontos = Math.max(0, (d.pontosTreino || 0) + n)
    const { error } = await supabase.from('personagens').update({ dados: { ...d, pontosTreino: pontos } }).eq('id', p.id)
    if (error) setErro(error.message)
  }

  return (
    <main className="wrap larga mesa">
      <div className="topo">
        <Link className="voltar" to="/">← Início</Link>
        <span className="etiqueta">{perfil.nome} · mestre · mesa {perfil.mesas?.codigo}</span>
        <button className="btn" onClick={sair}>Sair</button>
      </div>
      <h1 className="tit">Mesa</h1>

      <nav className="ferr-mestre" aria-label="Ferramentas do mestre">
        {FERRAMENTAS.map((f) => {
          const conteudo = <><b className="kj carimbo">{f.kj}</b><span>{f.nome}</span></>
          return f.to ? <Link key={f.nome} className="ferr" to={f.to}>{conteudo}</Link> : <a key={f.nome} className="ferr" href={f.href}>{conteudo}</a>
        })}
      </nav>

      <h2 className="sec-etq"><span className="etiqueta">Turma</span></h2>
      {erro && <p className="erro">{erro}</p>}
      {lista === null && <p className="mute">Carregando…</p>}
      {lista?.length === 0 && <p className="mute">Ninguém criou feiticeiro ainda. Passe o código <b>{perfil.mesas?.codigo}</b> pros jogadores.</p>}
      <section className="turma">
        {lista?.map((p) => <Aluno key={p.id} p={p} dono={donos[p.dono]} darPonto={darPonto} />)}
      </section>
    </main>
  )
}

function Aluno({ p, dono, darPonto }) {
  const d = p.dados || {}
  const pronto = d.status === 'completo'
  const pv = d.pvAtual ?? d.pv ?? 0, ea = d.eaAtual ?? d.ea ?? 0
  const conds = Object.entries(d.cond || {}).map(([c, v]) => (c === 'Sangrando' && v !== true ? `${c} ${v}` : c))
  if (pv === 0 && pronto) conds.unshift('Caído'); else if (pronto && pv <= (d.pv || 0) / 2) conds.unshift('Ferido')
  return (
    <article className="aluno">
      <div className="foto-mini">{d.retrato ? <img src={d.retrato} alt="" style={estiloRetrato(d.retratoAjuste)} /> : <b className="kj">{d.tecnica?.kj || '呪'}</b>}</div>
      <div className="info">
        <h3><Link to={`/ficha/${p.id}`}>{p.nome}</Link></h3>
        <small className="mute">{dono ? `${dono} · ` : ''}{pronto ? [d.estilo?.nome, d.tecnica?.nome].filter(Boolean).join(' · ') : 'Em criação'}</small>
        {pronto && (
          <>
            <div className="barras">
              <span className="b pv" style={{ '--p': `${(pv / (d.pv || 1)) * 100}%` }}><i /> PV <b>{pv}</b>/{d.pv}</span>
              <span className="b ea" style={{ '--p': `${(ea / (d.ea || 1)) * 100}%` }}><i /> EA <b>{ea}</b>/{d.ea}</span>
            </div>
            {conds.length > 0 && <div className="conds-mini">{conds.map((c) => <span key={c} data-termo={c.replace(/ \d$/, '')}>{c}</span>)}</div>}
            <div className="pt">
              <span>Pontos de Treino <b>{d.pontosTreino ?? 0}</b></span>
              <button className="btn mini" aria-label={`Tirar 1 Ponto de Treino de ${p.nome}`} onClick={() => darPonto(p, -1)}>−</button>
              <button className="btn mini" aria-label={`Dar 1 Ponto de Treino a ${p.nome}`} onClick={() => darPonto(p, 1)}>+1</button>
            </div>
          </>
        )}
      </div>
    </article>
  )
}
