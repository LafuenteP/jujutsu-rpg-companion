// Mesa do mestre: todas as fichas da turma ao vivo, Pontos de Treino e as ferramentas do mestre
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { estiloRetrato } from '../lib/retrato'
import { reduzirImagem } from '../lib/imagem'
import { previaCinematica } from '../components/Cinematica'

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
  const [cine, setCine] = useState(null) // personagem com o editor de cinematic aberto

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
        {lista?.map((p) => <Aluno key={p.id} p={p} dono={donos[p.dono]} darPonto={darPonto} abrirCine={() => setCine(p)} />)}
      </section>
      {cine && <EditorCine p={cine} mesa={perfil.mesa_id} fechar={() => setCine(null)} />}
    </main>
  )
}

function Aluno({ p, dono, darPonto, abrirCine }) {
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
            <button className="btn mini cine-bt" onClick={abrirCine}><b className="kj">黒閃</b> Black Flash</button>
          </>
        )}
      </div>
    </article>
  )
}

// Editor da cinematic: foto e frase ficam só com o mestre; "Tocar pra todos" manda pra mesa inteira
function EditorCine({ p, mesa, fechar }) {
  const [c, setC] = useState({ foto: '', frase: '' })
  const [estado, setEstado] = useState('Carregando…')
  const [distorcao, setDistorcao] = useState(() => { try { return localStorage.getItem('jj-distorcao') || 'leve' } catch { return 'leve' } })
  const inp = useRef(null)
  useEffect(() => {
    supabase.from('cinematicas').select('foto,frase').eq('personagem_id', p.id).eq('tipo', 'black_flash').maybeSingle()
      .then(({ data }) => { if (data) setC({ foto: data.foto || '', frase: data.frase || '' }); setEstado('') })
    const esc = (e) => { if (e.key === 'Escape') fechar() }
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [p.id])
  const guardar = async (n) => {
    setC(n); setEstado('Salvando…')
    const { error } = await supabase.from('cinematicas').upsert({ mesa_id: mesa, personagem_id: p.id, tipo: 'black_flash', foto: n.foto, frase: n.frase, atualizado_em: new Date().toISOString() }, { onConflict: 'personagem_id,tipo' })
    setEstado(error ? 'Não salvou: ' + error.message : 'Salvo ✓')
  }
  const escolher = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) guardar({ ...c, foto: await reduzirImagem(f, 800, 1000) }) }
  const evento = { nome: p.nome, foto: c.foto, frase: c.frase, distorcao }
  const mudaDist = (v) => { setDistorcao(v); try { localStorage.setItem('jj-distorcao', v) } catch {} }
  const tocar = async () => {
    setEstado('Tocando pra todos…')
    const { error } = await supabase.from('eventos').insert({ mesa_id: mesa, tipo: 'black_flash', dados: evento })
    setEstado(error ? 'Não tocou: ' + error.message : 'Tocou ✓')
  }
  return (
    <div className="modal-fundo" onClick={fechar}>
      <section className="modal corte" role="dialog" aria-label={`Black Flash de ${p.nome}`} onClick={(e) => e.stopPropagation()}>
        <h2 className="tit"><b className="kj carimbo">黒閃</b> {p.nome}</h2>
        <p className="mute pequeno">A foto e a frase ficam só com você. O jogador só vê quando a cena toca.</p>
        <div className="cine-ed">
          <button className="cine-ed-foto" onClick={() => inp.current.click()} aria-label="Escolher a foto do personagem">
            {c.foto ? <img src={c.foto} alt="" /> : <span>PNG sem fundo<br />do personagem</span>}
          </button>
          <div className="cine-ed-campos">
            <label>Frase
              <textarea rows={3} maxLength={90} value={c.frase} onChange={(e) => setC({ ...c, frase: e.target.value })} onBlur={() => guardar(c)} placeholder="Ex.: Agora eu entendi." />
            </label>
            <fieldset className="dist">
              <legend>Distorção do começo</legend>
              <label><input type="radio" name="dist" checked={distorcao === 'leve'} onChange={() => mudaDist('leve')} /> Leve <small>(roda em tudo)</small></label>
              <label><input type="radio" name="dist" checked={distorcao === 'real'} onChange={() => mudaDist('real')} /> De verdade <small>(PC e telão; celular continua leve)</small></label>
            </fieldset>
            <div className="bts">
              <button className="btn" onClick={() => previaCinematica(evento)}>Prévia (só pra mim)</button>
              <button className="btn pri" onClick={tocar}>Tocar pra todos</button>
            </div>
            <span className="mute pequeno" aria-live="polite">{estado}</span>
          </div>
        </div>
        <input ref={inp} type="file" accept="image/*" hidden onChange={escolher} />
        <button className="btn mini fechar-modal" onClick={fechar} aria-label="Fechar">×</button>
      </section>
    </div>
  )
}
