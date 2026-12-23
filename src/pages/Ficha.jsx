import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Criacao from './criacao/Criacao'
import { ATRIBUTOS, DADOS } from '../data/regras'

export default function Ficha() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState('Salvo ✓')
  const pend = useRef({ dados: null, campos: {} })
  const timer = useRef(null)
  const atual = useRef(null)

  useEffect(() => {
    supabase.from('personagens').select('*').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error || !data) setErro('Ficha não encontrada.'); else { setP(data); atual.current = data }
    })
  }, [id])

  // salva junto o que mudou nos últimos instantes (não manda uma requisição por tecla)
  const gravar = useCallback(async () => {
    const { dados, campos } = pend.current
    pend.current = { dados: null, campos: {} }
    const up = { ...campos }; if (dados) up.dados = dados
    if (!Object.keys(up).length) return
    setEstado('Salvando…')
    const { error } = await supabase.from('personagens').update(up).eq('id', id)
    setEstado(error ? 'Não salvou. Confira a internet.' : 'Salvo ✓')
  }, [id])

  const salvar = useCallback((patchDados = {}, patchCampos = {}) => {
    const base = atual.current
    const novo = { ...base, ...patchCampos, dados: { ...(base.dados || {}), ...patchDados } }
    atual.current = novo; setP(novo)
    pend.current = { dados: Object.keys(patchDados).length ? novo.dados : pend.current.dados, campos: { ...pend.current.campos, ...patchCampos } }
    setEstado('Salvando…')
    clearTimeout(timer.current); timer.current = setTimeout(gravar, 500)
  }, [gravar])

  useEffect(() => () => { clearTimeout(timer.current); gravar() }, [gravar])

  const finalizar = () => {
    const d = atual.current.dados
    salvar({ status: 'completo', pvAtual: d.pv, eaAtual: d.ea, faiscas: 0, pontosTreino: 0 })
    window.scrollTo({ top: 0 })
  }

  return (
    <main className="wrap">
      <Link className="voltar" to="/feiticeiros">← Meus feiticeiros</Link>
      {erro && <p className="erro">{erro}</p>}
      {p && (p.dados?.status === 'completo'
        ? <FichaResumo p={p} />
        : <Criacao p={p} salvar={salvar} finalizar={finalizar} estado={estado} />)}
    </main>
  )
}

// Versão provisória da ficha principal (a completa é o próximo passo)
function FichaResumo({ p }) {
  const d = p.dados
  return (
    <div className="revisao">
      <h1 className="tit">{p.nome}</h1>
      <div className="rv"><span>Técnica inata</span><b>{d.tecnica?.kj} {d.tecnica?.nome}</b><small>{d.tecnica?.desc}</small></div>
      <div className="rv"><span>Atributos</span><b className="ats">{ATRIBUTOS.map((a, i) => <span key={a.id}><i className="kj">{a.kj}</i>{d.roleta?.resumo?.rc && i === 5 ? '—' : DADOS[d.atributos?.[i] ?? 0]}</span>)}</b></div>
      <div className="rv"><span>PV · EA</span><b>{d.pvAtual}/{d.pv} · {d.eaAtual}/{d.ea}</b></div>
      <div className="rv"><span>Estilo</span><b>{d.estilo?.kj} {d.estilo?.nome}</b><small>{d.estilo?.habilidade}</small></div>
      <p className="mute">Feiticeiro criado! A ficha completa (PV e EA editáveis, perícias, habilidades) é o próximo passo.</p>
    </div>
  )
}
