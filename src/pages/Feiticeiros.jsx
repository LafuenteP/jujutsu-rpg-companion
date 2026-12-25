/**
 * Mural "Meus feiticeiros": as fichas do jogador, criar uma nova e apagar.
 * O mestre não tem fichas próprias e vai direto para a Mesa.
 */
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { estiloRetrato } from '../lib/retrato'

export default function Feiticeiros() {
  const { sessao, perfil, sair } = useSessao()
  const nav = useNavigate()
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')

  async function carregar() {
    const { data, error } = await supabase
      .from('personagens')
      .select('id,nome,dados,atualizado_em')
      .eq('dono', sessao.user.id)
      .order('atualizado_em', { ascending: false })
    if (error) setErro(error.message)
    else setLista(data)
  }
  useEffect(() => {
    carregar()
  }, [])

  async function novo() {
    if (!perfil) return
    const { data, error } = await supabase
      .from('personagens')
      .insert({ mesa_id: perfil.mesa_id, nome: 'Novo feiticeiro', dados: {} })
      .select('id')
      .single()
    if (error) return setErro(error.message)
    nav(`/ficha/${data.id}`)
  }
  async function apagar(p) {
    if (!confirm(`Apagar "${p.nome}" para sempre? Não dá pra desfazer.`)) return
    const { error } = await supabase.from('personagens').delete().eq('id', p.id)
    if (error) setErro(error.message)
    else carregar()
  }

  if (perfil?.papel === 'mestre') return <Navigate to="/mesa" replace />

  return (
    <main className="wrap">
      <div className="topo">
        <Link className="voltar" to="/">
          ← Início
        </Link>
        {perfil && (
          <span className="etiqueta">
            {perfil.nome} · mesa {perfil.mesas?.codigo}
            {perfil.papel === 'mestre' ? ' · mestre' : ''}
          </span>
        )}
        <button className="btn" onClick={sair}>
          Sair
        </button>
      </div>
      <div className="mural-topo">
        <h1 className="tit desalinhado">Meus feiticeiros</h1>
        <a className="btn tab-bt" href="/ferramentas/zonas.html?ver">
          <b className="kj">域</b> Tabuleiro
        </a>
      </div>
      {erro && <p className="erro">{erro}</p>}
      <section className="mural">
        <button className="polaroid nova" onClick={novo} disabled={!perfil}>
          <span className="miolo">
            <b className="kj">＋</b>
          </span>
          <span className="legenda">Novo feiticeiro</span>
          <small>Nome, técnica, perícias e estilo de luta</small>
        </button>
        {lista === null && <p className="mute">Carregando…</p>}
        {lista?.map((p) => (
          <article key={p.id} className="polaroid">
            <i className="fita" aria-hidden="true" />
            <Link to={`/ficha/${p.id}`} className="cobre" aria-label={`Abrir ${p.nome}`} />
            <span className="miolo">
              {p.dados?.retrato ? (
                <img src={p.dados.retrato} alt="" style={estiloRetrato(p.dados.retratoAjuste)} />
              ) : (
                <b className="kj">{p.dados?.tecnica?.kj || '呪'}</b>
              )}
            </span>
            <span className="legenda">{p.nome}</span>
            <small>
              {[p.dados?.origem, p.dados?.tecnica?.nome].filter(Boolean).join(' · ') ||
                (p.dados?.status === 'completo' ? '' : 'Em criação')}
            </small>
            <button className="apagar" onClick={() => apagar(p)} aria-label={`Apagar ${p.nome}`}>
              Apagar
            </button>
          </article>
        ))}
      </section>
    </main>
  )
}
