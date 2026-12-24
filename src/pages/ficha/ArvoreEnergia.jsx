// Árvore de Energia Amaldiçoada: 3 raízes (Revestir, Reforçar, Moldar), cada nó com 2 filhos, altura 3.
// Custo = nível. Compra direta (como os estilos); o mestre pode desfazer.
import { useEffect, useMemo, useState } from 'react'
import { md } from '../../data/regras'

const POS = { 1: [[150, 46]], 2: [[78, 168], [222, 168]], 3: [[40, 296], [116, 296], [184, 296], [260, 296]] }
const pts = (n) => `${n} ${n > 1 ? 'pontos' : 'ponto'}`

function achatar(raiz) {
  const lista = []
  const anda = (no, nivel, pai, idx) => {
    lista.push({ ...no, nivel, pai, raiz: raiz.id, cor: raiz.cor, pos: POS[nivel][idx] })
    ;(no.filhos || []).forEach((f, i) => anda(f, nivel + 1, no.id, idx * 2 + i))
  }
  anda(raiz.no, 1, null, 0)
  return lista
}

export default function ArvoreEnergia({ d, mestre, comprar, esquecer }) {
  const [dados, setDados] = useState(null)
  const [sel, setSel] = useState(null)
  const [aba, setAba] = useState(0)
  useEffect(() => { fetch('/data/energia.json').then((r) => r.json()).then(setDados) }, [])
  const nos = useMemo(() => (dados ? dados.raizes.map(achatar) : []), [dados])
  if (!dados) return <p className="mute">Carregando…</p>
  const tem = d.energia || {}, saldo = d.pontosTreino ?? 0
  const todos = nos.flat(), no = todos.find((n) => n.id === sel)
  const livre = (n) => !n.pai || tem[n.pai]
  const pode = (n) => !tem[n.id] && livre(n) && saldo >= n.nivel && (!n.requer || mestre)
  const estado = (n) => (tem[n.id] ? 'on' : livre(n) ? 'disp' : 'lock')

  return (
    <div className="ae">
      <p className="mute ae-intro">Controle de energia que todo feiticeiro já tem. Aprimore um ramo: cada bolinha exige a de cima, e custa o <b>nível</b> em Pontos de Treino (1, 2 ou 3).</p>
      <div className="ae-abas" role="tablist" aria-label="Ramos">
        {dados.raizes.map((r, i) => <button key={r.id} role="tab" aria-selected={aba === i} style={{ '--k': r.cor }} onClick={() => setAba(i)}><b className="kj">{r.kj}</b>{r.nome}</button>)}
      </div>
      <div className="ae-ramos">
        {dados.raizes.map((r, i) => (
          <section key={r.id} className={'ae-ramo' + (aba === i ? ' ativo' : '')} style={{ '--k': r.cor }} aria-label={r.nome}>
            <h3><b className="kj">{r.kj}</b> {r.nome}<small>{r.tema}</small></h3>
            <svg viewBox="0 0 300 350" role="group" aria-label={`Ramo ${r.nome}`}>
              {nos[i].filter((n) => n.pai).map((n) => { const p = nos[i].find((x) => x.id === n.pai); return <line key={n.id} x1={p.pos[0]} y1={p.pos[1]} x2={n.pos[0]} y2={n.pos[1]} className={tem[n.id] ? 'on' : ''} /> })}
              {nos[i].map((n) => {
                const rr = n.nivel === 1 ? 24 : n.nivel === 2 ? 20 : 17, st = estado(n)
                return (
                  <g key={n.id} className={`ae-no ${st} ${sel === n.id ? 'sel' : ''}`} tabIndex={0} role="button" aria-label={`${n.nome}, nível ${n.nivel}${tem[n.id] ? ', aprendida' : ''}`}
                    onClick={() => setSel(n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id) } }}>
                    {sel === n.id && <circle className="anel" cx={n.pos[0]} cy={n.pos[1]} r={rr + 7} />}
                    <circle cx={n.pos[0]} cy={n.pos[1]} r={rr} />
                    <text className="nv" x={n.pos[0]} y={n.pos[1]}>{n.nivel}</text>
                    {st === 'disp' && <text className="cs" x={n.pos[0]} y={n.pos[1] - rr - 7}>{pts(n.nivel)}</text>}
                    {n.nome.split(' ').reduce((ls, w) => { const u = ls[ls.length - 1]; if (u && (u + ' ' + w).length <= 11) ls[ls.length - 1] = u + ' ' + w; else ls.push(w); return ls }, []).map((l, k) =>
                      <text key={k} className="lb" x={n.pos[0]} y={n.pos[1] + rr + 15 + k * 13}>{l}</text>)}
                  </g>
                )
              })}
            </svg>
          </section>
        ))}
      </div>
      <aside className="ae-painel" aria-live="polite">
        {!no ? (
          <>
            <p className="mute">Toque numa bolinha pra ver o que ela faz.</p>
            <ul className="leg"><li><i className="d" />tracejada: dá pra aprender agora</li><li><i className="c" />cheia: já aprendida</li><li><i className="a" />apagada: precisa da de cima</li></ul>
          </>
        ) : (
          <div style={{ '--k': no.cor }}>
            <small className="ae-ramo-nm">{dados.raizes.find((r) => r.id === no.raiz).nome} · nível {no.nivel}</small>
            <h3>{no.nome}</h3>
            <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(no.fx) }} />
            {no.requer && <p className="ae-req">{no.requer}</p>}
            <div className="ae-acoes">
              {tem[no.id]
                ? <>{<button className="btn" disabled>Aprendida ✓</button>}{mestre && !(no.filhos || []).some((f) => tem[f.id]) && <button className="btn" onClick={() => esquecer(no.id)}>Esquecer</button>}</>
                : !livre(no) ? <button className="btn" disabled>Exige o nível anterior</button>
                  : no.requer && !mestre ? <button className="btn" disabled>O mestre libera</button>
                    : <button className="btn pri" disabled={!pode(no)} onClick={() => comprar(no.id, no.nivel)}>Aprender ({pts(no.nivel)})</button>}
              {!tem[no.id] && livre(no) && saldo < no.nivel && <small className="mute">Faltam pontos: você tem {saldo}.</small>}
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
