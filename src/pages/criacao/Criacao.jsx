import { useEffect, useMemo, useRef, useState } from 'react'
import { ATRIBUTOS, DADOS, PERICIAS, PASSOS_PERICIA, BONUS_SEM_LINHAGEM, MAX_PERICIA_CRIACAO, ARMAS_POR_ESTILO, md } from '../../data/regras'

const PASSOS = [
  { id: 'nome', titulo: 'Nome', kj: '名' },
  { id: 'tecnica', titulo: 'Técnica e atributos', kj: '術' },
  { id: 'pericias', titulo: 'Perícias', kj: '技' },
  { id: 'estilo', titulo: 'Estilo de luta', kj: '拳' },
  { id: 'equip', titulo: 'Equipamento', kj: '具' },
  { id: 'revisao', titulo: 'Revisão', kj: '確' },
]
const CUSTO = [0, 1, 2] // d4, d6, d8

export default function Criacao({ p, salvar, finalizar, estado }) {
  const d = p.dados || {}
  const c = d.criacao || {}
  const passo = Math.min(c.passo || 0, PASSOS.length - 1)
  const [estilos, setEstilos] = useState(null)
  useEffect(() => { fetch('/data/styles.json').then((r) => r.json()).then(setEstilos) }, [])

  const semLinhagem = d.roleta?.resumo?.origem?.id === 'sem'
  const totalPassos = PASSOS_PERICIA + (semLinhagem ? BONUS_SEM_LINHAGEM : 0)
  const per = d.pericias || {}
  const gastos = Object.values(per).reduce((s, n) => s + CUSTO[n], 0)

  // o que falta pra avançar em cada passo (vazio = pode avançar)
  const falta = useMemo(() => {
    const r = d.roleta?.resumo
    return [
      !p.nome?.trim() || p.nome.trim() === 'Novo feiticeiro' ? 'Escolha um nome pro seu feiticeiro.' : '',
      !r?.tecnica ? 'Gire a roleta pra descobrir sua técnica.' : !r.travada ? 'Clique em "Ficar com esta" pra fixar a técnica.' : r.restantes > 0 ? `Faltam ${r.restantes} ${r.restantes > 1 ? 'pontos' : 'ponto'} de atributo pra gastar.` : '',
      totalPassos - gastos > 0 ? `Faltam ${totalPassos - gastos} ${totalPassos - gastos > 1 ? 'passos' : 'passo'} de perícia.` : '',
      !d.estilo?.nome ? 'Escolha um estilo de luta.' : d.estilo.caminho == null ? 'Escolha a habilidade de nível 1.' : '',
      !d.equip?.arma ? 'Escolha a sua arma.' : '',
      '',
    ]
  }, [p.nome, d, gastos, totalPassos])

  const podeIr = (i) => falta.slice(0, i).every((f) => !f)
  const ir = (i) => { if (podeIr(i)) { salvar({ criacao: { ...c, passo: i } }); window.scrollTo({ top: 0, behavior: 'smooth' }) } }
  const atual = PASSOS[passo]

  return (
    <div className="criacao">
      <nav className="passos" aria-label="Passos da criação">
        <div className="barra"><i style={{ width: `${((passo + 1) / PASSOS.length) * 100}%` }} /></div>
        <ol>
          {PASSOS.map((s, i) => (
            <li key={s.id}>
              <button type="button" className={i === passo ? 'atual' : i < passo || podeIr(i) ? 'feito' : ''} onClick={() => ir(i)} disabled={!podeIr(i)} aria-current={i === passo ? 'step' : undefined}>
                <b className="kj">{s.kj}</b><span>{s.titulo}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mute pequeno">Passo {passo + 1} de {PASSOS.length} · <span aria-live="polite">{estado}</span></p>
      </nav>

      <section className="passo" aria-labelledby="tit-passo">
        <h1 id="tit-passo" className="tit"><b className="kj">{atual.kj}</b> {atual.titulo}</h1>
        {atual.id === 'nome' && <PassoNome p={p} salvar={salvar} d={d} />}
        {atual.id === 'tecnica' && <PassoTecnica d={d} salvar={salvar} />}
        {atual.id === 'pericias' && <PassoPericias d={d} salvar={salvar} per={per} restam={totalPassos - gastos} total={totalPassos} semLinhagem={semLinhagem} />}
        {atual.id === 'estilo' && <PassoEstilo d={d} salvar={salvar} estilos={estilos} />}
        {atual.id === 'equip' && <PassoEquip d={d} salvar={salvar} />}
        {atual.id === 'revisao' && <PassoRevisao p={p} d={d} estilos={estilos} />}
      </section>

      <div className="acoes-fixas">
        <button className="btn" onClick={() => ir(passo - 1)} disabled={passo === 0}>← Voltar</button>
        <p className="falta" aria-live="polite">{falta[passo]}</p>
        {passo < PASSOS.length - 1
          ? <button className="btn pri" onClick={() => ir(passo + 1)} disabled={!!falta[passo]}>Próximo →</button>
          : <button className="btn pri" onClick={finalizar} disabled={!podeIr(PASSOS.length - 1)}>Criar feiticeiro</button>}
      </div>
    </div>
  )
}

function PassoNome({ p, salvar, d }) {
  return (
    <div className="campos">
      <label>Nome do feiticeiro
        <input autoFocus value={p.nome === 'Novo feiticeiro' ? '' : p.nome || ''} onChange={(e) => salvar({}, { nome: e.target.value })} placeholder="Ex.: Kenji Morita" />
      </label>
      <label>Conceito em uma frase <span className="mute">(opcional)</span>
        <input value={d.conceito || ''} onChange={(e) => salvar({ conceito: e.target.value })} placeholder="Ex.: Filho de pescador que vê maldições desde criança" />
      </label>
    </div>
  )
}

function PassoTecnica({ d, salvar }) {
  const ref = useRef(null)
  const [h, setH] = useState(900)
  const inicial = useRef(d.roleta?.estado || null)
  useEffect(() => {
    const ouvir = (e) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return
      const m = e.data
      if (m?.tipo === 'jj-roleta-pronta') ref.current.contentWindow.postMessage({ tipo: 'jj-roleta-iniciar', estado: inicial.current }, location.origin)
      if (m?.tipo === 'jj-altura') setH(Math.max(600, m.h))
      if (m?.tipo === 'jj-roleta') {
        const r = m.resumo
        salvar({ roleta: { estado: m.estado, resumo: r }, origem: r.origem?.nome, tecnica: r.tecnica, atributos: r.atributos, pv: r.pv, ea: r.ea, vazao: r.vazao })
      }
    }
    addEventListener('message', ouvir)
    return () => removeEventListener('message', ouvir)
  }, [])
  return (
    <>
      <p className="mute">Escolha a origem, gire a roleta (1 giro + 3 re-rolls, fica a última) e gaste todos os pontos de atributo. Os giros ficam salvos na ficha.</p>
      <iframe ref={ref} className="roleta-emb" title="Roleta de técnica" src="/ferramentas/roleta.html?criacao" style={{ height: h }} />
    </>
  )
}

function PassoPericias({ d, salvar, per, restam, total, semLinhagem }) {
  const muda = (nome, delta) => {
    const atual = per[nome] || 0, novo = atual + delta
    if (novo < 0 || novo > MAX_PERICIA_CRIACAO) return
    if (delta > 0 && CUSTO[novo] - CUSTO[atual] > restam) return
    const n = { ...per, [nome]: novo }; if (!novo) delete n[nome]
    salvar({ pericias: n })
  }
  return (
    <>
      <div className="contador" aria-live="polite"><b>{restam}</b> de {total} passos{semLinhagem ? ' (Sem linhagem: +2)' : ''}</div>
      <p className="mute">Sem treino, toda perícia é <b>d4</b>. Cada passo sobe um dado: d6 custa 1, d8 custa 2 no total. Máximo d8 agora.</p>
      <div className="grupos">
        {ATRIBUTOS.map((a) => (
          <fieldset key={a.id} className="grupo">
            <legend><b className="kj">{a.kj}</b> {a.nome} <span className="mute">{DADOS[d.atributos?.[ATRIBUTOS.indexOf(a)] ?? 0]}</span></legend>
            {PERICIAS.filter((x) => x.at === a.id).map((x) => {
              const n = per[x.nome] || 0
              return (
                <div key={x.nome} className="linha">
                  <span>{x.nome}</span>
                  <span className="step">
                    <button type="button" onClick={() => muda(x.nome, -1)} disabled={!n} aria-label={`Diminuir ${x.nome}`}>−</button>
                    <output className={n ? 'on' : ''}>{DADOS[n]}</output>
                    <button type="button" onClick={() => muda(x.nome, 1)} disabled={n >= MAX_PERICIA_CRIACAO || CUSTO[n + 1] - CUSTO[n] > restam} aria-label={`Aumentar ${x.nome}`}>+</button>
                  </span>
                </div>
              )
            })}
          </fieldset>
        ))}
      </div>
    </>
  )
}

function PassoEstilo({ d, salvar, estilos }) {
  if (!estilos) return <p className="mute">Carregando estilos…</p>
  const st = estilos.find((s) => s.name === d.estilo?.nome)
  return (
    <>
      <p className="mute">Escolha 1 estilo e a habilidade de <b>nível 1</b> de um dos três caminhos. Os outros caminhos podem ser aprendidos depois com Pontos de Treino.</p>
      <div className="estilos" role="radiogroup" aria-label="Estilo de luta">
        {estilos.map((s) => (
          <button key={s.name} type="button" role="radio" aria-checked={s.name === d.estilo?.nome} className={'estilo' + (s.name === d.estilo?.nome ? ' on' : '')}
            onClick={() => salvar({ estilo: { nome: s.name, kj: s.kj, caminho: null } })}>
            <b className="kj">{s.kj}</b><span>{s.name}</span>
          </button>
        ))}
      </div>
      {st && <>
        <h2 className="sub">{st.concept}</h2>
        <div className="caminhos" role="radiogroup" aria-label="Habilidade de nível 1">
          {st.paths.map((c, i) => {
            const n = c.nodes.find((x) => x.lv === 1)
            return (
              <button key={c.name} type="button" role="radio" aria-checked={d.estilo.caminho === i} className={'caminho c' + i + (d.estilo.caminho === i ? ' on' : '')}
                onClick={() => salvar({ estilo: { ...d.estilo, caminho: i, habilidade: n?.name, caminhoNome: c.name } })}>
                <span className="cn">{c.name}</span>
                <strong>{n?.name}</strong>
                <span className="fx" data-glossario dangerouslySetInnerHTML={{ __html: md(n?.fx) }} />
              </button>
            )
          })}
        </div>
      </>}
    </>
  )
}

function PassoEquip({ d, salvar }) {
  const op = ARMAS_POR_ESTILO[d.estilo?.nome] || ['Desarmado']
  const e = d.equip || {}
  const muda = (k, v) => salvar({ equip: { ...e, [k]: v } })
  return (
    <div className="campos">
      <p className="mute">Todo mundo começa com o <b>uniforme do Colégio</b>, uma <b>arma</b> ligada ao estilo e um <b>item pessoal</b>.</p>
      <fieldset className="grupo">
        <legend>Arma ({d.estilo?.nome})</legend>
        <div className="chips" role="radiogroup">
          {op.map((a) => <button key={a} type="button" role="radio" aria-checked={e.arma === a} className={'chip' + (e.arma === a ? ' on' : '')} onClick={() => muda('arma', a)}>{a}</button>)}
        </div>
      </fieldset>
      <label>Item pessoal <span className="mute">(opcional)</span>
        <input value={e.item || ''} onChange={(x) => muda('item', x.target.value)} placeholder="Ex.: walkman da irmã, amuleto de templo" />
      </label>
    </div>
  )
}

function PassoRevisao({ p, d, estilos }) {
  const r = d.roleta?.resumo
  const per = Object.entries(d.pericias || {}).map(([n, v]) => `${n} ${DADOS[v]}`)
  return (
    <div className="revisao">
      <div className="rv"><span>Nome</span><b>{p.nome}</b>{d.conceito && <small>{d.conceito}</small>}</div>
      <div className="rv"><span>Origem</span><b>{r?.origem?.kj} {r?.origem?.nome}</b></div>
      <div className="rv"><span>Técnica inata</span><b>{r?.tecnica?.kj} {r?.tecnica?.nome}</b><small>{r?.tecnica?.raridade} · {r?.tecnica?.desc}</small></div>
      <div className="rv"><span>Atributos</span><b className="ats">{ATRIBUTOS.map((a, i) => <span key={a.id}><i className="kj">{a.kj}</i>{r?.rc && i === 5 ? '—' : DADOS[d.atributos?.[i] ?? 0]}</span>)}</b></div>
      <div className="rv"><span>PV · EA · Vazão</span><b>{r?.pv} · {r?.ea} · {r?.vazao}</b></div>
      <div className="rv"><span>Perícias treinadas</span><b>{per.join(', ') || '—'}</b></div>
      <div className="rv"><span>Estilo de luta</span><b>{d.estilo?.kj} {d.estilo?.nome}</b><small>{d.estilo?.caminhoNome} · {d.estilo?.habilidade}</small></div>
      <div className="rv"><span>Equipamento</span><b>Uniforme · {d.equip?.arma}{d.equip?.item ? ` · ${d.equip.item}` : ''}</b></div>
    </div>
  )
}
