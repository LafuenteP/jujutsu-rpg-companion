import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

export default function Feiticeiros() {
  const { sessao, perfil, sair } = useSessao()
  const nav = useNavigate()
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')

  async function carregar() {
    const { data, error } = await supabase.from('personagens').select('id,nome,dados,atualizado_em').eq('dono', sessao.user.id).order('atualizado_em', { ascending: false })
    if (error) setErro(error.message); else setLista(data)
  }
  useEffect(() => { carregar() }, [])

  async function novo() {
    if (!perfil) return
    const { data, error } = await supabase.from('personagens').insert({ mesa_id: perfil.mesa_id, nome: 'Novo feiticeiro', dados: {} }).select('id').single()
    if (error) return setErro(error.message)
    nav(`/ficha/${data.id}`)
  }
  async function apagar(p) {
    if (!confirm(`Apagar "${p.nome}" para sempre? Não dá pra desfazer.`)) return
    const { error } = await supabase.from('personagens').delete().eq('id', p.id)
    if (error) setErro(error.message); else carregar()
  }

  return (
    <main className="wrap">
      <div className="topo">
        <Link className="voltar" to="/">← Início</Link>
        <span className="mute">{perfil ? `${perfil.nome} · mesa ${perfil.mesas?.codigo}${perfil.papel === 'mestre' ? ' · mestre' : ''}` : ''}</span>
        <button className="btn" onClick={sair}>Sair</button>
      </div>
      <h1 className="tit">Meus feiticeiros</h1>
      {erro && <p className="erro">{erro}</p>}
      <section className="grid">
        <button className="card novo" onClick={novo} disabled={!perfil}>
          <b className="kanji">＋</b><h2>Novo feiticeiro</h2><p>Origem, roleta, atributos e estilo de luta.</p>
        </button>
        {lista === null && <p className="mute">Carregando…</p>}
        {lista?.map((p) => (
          <article key={p.id} className="card ficha-card">
            <Link to={`/ficha/${p.id}`} className="cobre" aria-label={`Abrir ${p.nome}`} />
            <b className="kanji">{p.dados?.tecnica?.kj || '呪'}</b>
            <h2>{p.nome}</h2>
            <p>{[p.dados?.origem, p.dados?.tecnica?.nome, p.dados?.grau].filter(Boolean).join(' · ') || 'Ficha em branco'}</p>
            <button className="btn mini perigo" onClick={() => apagar(p)}>Apagar</button>
          </article>
        ))}
      </section>
    </main>
  )
}
