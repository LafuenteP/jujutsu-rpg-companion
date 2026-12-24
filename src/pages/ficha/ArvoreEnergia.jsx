// Árvore de Energia Amaldiçoada em constelação: o centro (呪) e 3 ramos saindo dele
// (Revestir, Reforçar, Moldar). Cada nó tem 2 filhos, altura 3. Custo = nível. Compra direta; o mestre pode desfazer.
import { useEffect, useMemo, useState } from 'react'
import { md } from '../../data/regras'

const C = [0, 0] // centro
const R = [0, 30, 26, 23]
const rad = (g) => (g * Math.PI) / 180
const pts = (n) => `${n} ${n > 1 ? 'pontos' : 'ponto'}`
// cada ramo cresce numa direção (u) e abre pros lados (v), como uma árvore deitada
const DIST = [0, 125, 245, 365], LADO = [0, 0, 100, 50]

function achatar(raiz) {
  const u = [Math.cos(rad(raiz.ang)), Math.sin(rad(raiz.ang))], v = [-u[1], u[0]]
  const em = (d, o) => [C[0] + u[0] * d + v[0] * o, C[1] + u[1] * d + v[1] * o]
  const lista = []
  const anda = (no, nivel, pai, o) => {
    lista.push({ ...no, nivel, pai, raiz: raiz.id, cor: raiz.cor, pos: em(DIST[nivel], o) })
    ;(no.filhos || []).forEach((f, i) => anda(f, nivel + 1, no.id, o + (i ? 1 : -1) * LADO[nivel + 1]))
  }
  anda(raiz.no, 1, null, 0)
  // nome do ramo: em cima se o ramo sobe; de lado (girado, como na referência) se vai pros lados
  const xs = lista.map((n) => n.pos[0]), ys = lista.map((n) => n.pos[1])
  if (Math.abs(u[0]) < 0.5) return { lista, rotulo: [C[0], Math.min(...ys) - 70], giro: 0 }
  const esq = u[0] < 0, meio = (Math.min(...ys) + Math.max(...ys)) / 2
  return { lista, rotulo: [esq ? Math.min(...xs) - 75 : Math.max(...xs) + 75, meio], giro: esq ? -90 : 90 }
}
// nome comprido quebra em 2 linhas
const linhas = (t) => { if (t.length < 13 || !t.includes(' ')) return [t]; const m = t.length / 2; let k = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (k < 0 || Math.abs(i - m) < Math.abs(k - m))) k = i; return [t.slice(0, k), t.slice(k + 1)] }

// cadeado desenhado (nó bloqueado)
const Cadeado = ({ x, y }) => (
  <g className="cad" transform={`translate(${x - 8} ${y - 9})`}>
    <path d="M4 8V5.5a4 4 0 0 1 8 0V8" fill="none" strokeWidth="2.2" />
    <rect x="1.5" y="8" width="13" height="10" rx="2" />
  </g>
)

export default function ArvoreEnergia({ d, mestre, comprar, esquecer }) {
  const [dados, setDados] = useState(null)
  const [sel, setSel] = useState(null)
  useEffect(() => { fetch('/data/energia.json').then((r) => r.json()).then(setDados) }, [])
  const ramos = useMemo(() => (dados ? dados.raizes.map(achatar) : []), [dados])
  const caixa = useMemo(() => { if (!ramos.length) return '0 0 1 1'; const ps = ramos.flatMap((r) => [...r.lista.map((n) => n.pos), r.rotulo]); const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); const x0 = Math.min(...xs) - 30, y0 = Math.min(...ys) - 30, x1 = Math.max(...xs) + 30, y1 = Math.max(...ys) + 45; return `${x0} ${y0} ${x1 - x0} ${y1 - y0}` }, [ramos])
  if (!dados) return <p className="mute">Carregando…</p>
  const tem = d.energia || {}, saldo = d.pontosTreino ?? 0
  const todos = ramos.flatMap((r) => r.lista), no = todos.find((n) => n.id === sel)
  const livre = (n) => !n.pai || tem[n.pai]
  const pode = (n) => !tem[n.id] && livre(n) && saldo >= n.nivel && (!n.requer || mestre)
  const estado = (n) => (tem[n.id] ? 'on' : livre(n) ? 'disp' : 'lock')
  const pai = (n) => todos.find((x) => x.id === n.pai)

  return (
    <div className="ae2">
      <div className="ae2-ceu" ref={(el) => { if (el && !el.dataset.c) { el.dataset.c = 1; el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2 } }}>
        <svg viewBox={caixa} role="group" aria-label="Árvore de Energia Amaldiçoada">
          <defs>
            {dados.raizes.map((r) => (
              <radialGradient key={r.id} id={`brilho-${r.id}`}>
                <stop offset="0" stopColor={r.cor} stopOpacity=".55" /><stop offset="1" stopColor={r.cor} stopOpacity="0" />
              </radialGradient>
            ))}
            <radialGradient id="brilho-c"><stop offset="0" stopColor="#e5262f" stopOpacity=".6" /><stop offset="1" stopColor="#e5262f" stopOpacity="0" /></radialGradient>
          </defs>
          {/* nomes dos ramos, na ponta de cada um */}
          {dados.raizes.map((r, i) => { const [x, y] = ramos[i].rotulo; return (
            <text key={r.id} className="ae2-ramo" x={x} y={y} transform={`rotate(${ramos[i].giro} ${x} ${y})`} style={{ '--k': r.cor }}>{r.nome.toUpperCase()}</text>
          ) })}
          {/* linhas */}
          {todos.map((n) => { const [x1, y1] = n.pai ? pai(n).pos : C; return (
            <line key={'l' + n.id} x1={x1} y1={y1} x2={n.pos[0]} y2={n.pos[1]} className={tem[n.id] ? 'on' : ''} style={{ '--k': n.cor }} />
          ) })}
          {/* centro */}
          <g className="ae2-centro">
            <circle cx={C[0]} cy={C[1]} r="62" fill="url(#brilho-c)" />
            <circle cx={C[0]} cy={C[1]} r="38" className="b" />
            <text x={C[0]} y={C[1]}>呪</text>
          </g>
          {/* nós */}
          {todos.map((n) => {
            const [x, y] = n.pos, r = R[n.nivel], st = estado(n)
            return (
              <g key={n.id} className={`ae2-no ${st} ${sel === n.id ? 'sel' : ''}`} style={{ '--k': n.cor }} tabIndex={0} role="button"
                aria-label={`${n.nome}, nível ${n.nivel}${tem[n.id] ? ', aprendida' : st === 'lock' ? ', bloqueada' : ''}`}
                onClick={() => setSel(n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id) } }}>
                {st !== 'lock' && <circle cx={x} cy={y} r={r + 18} fill={`url(#brilho-${n.raiz})`} className="halo" />}
                <circle cx={x} cy={y} r={r + 12} fill="transparent" />
                <circle cx={x} cy={y} r={r} className="o" />
                {sel === n.id && <circle cx={x} cy={y} r={r + 7} className="anel" />}
                {st === 'lock' ? <Cadeado x={x} y={y} /> : <text className="kj" x={x} y={y}>{n.kj}</text>}
                {st === 'disp' && <text className="cs" x={x} y={y - r - 9}>{pts(n.nivel)}</text>}
                <text className="lb" x={x} y={y + r + 16}>{linhas(n.nome).map((l, i) => <tspan key={i} x={x} dy={i ? 14 : 0}>{l}</tspan>)}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <aside className="ae2-painel" aria-live="polite">
        {!no ? (
          <>
            <h3>Energia amaldiçoada</h3>
            <p className="mute">O controle de energia que todo feiticeiro já tem. Cada bolinha exige a anterior do mesmo ramo e custa o <b>nível</b> em Pontos de Treino (1, 2 ou 3).</p>
            <ul className="leg"><li><i className="c" />cheia: aprendida</li><li><i className="d" />brilhando: dá pra aprender</li><li><i className="a" />cadeado: precisa da anterior</li></ul>
            <p className="mute pequeno">Toque numa bolinha pra ver o que ela faz.<span className="so-cel"> Arraste o céu pros lados pra ver os ramos inteiros.</span></p>
          </>
        ) : (
          <div style={{ '--k': no.cor }}>
            <small className="ae-ramo-nm">{dados.raizes.find((r) => r.id === no.raiz).nome} · nível {no.nivel}</small>
            <h3><b className="kj">{no.kj}</b> {no.nome}</h3>
            <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(no.fx) }} />
            {no.requer && <p className="ae-req">{no.requer}</p>}
            <div className="ae-acoes">
              {tem[no.id]
                ? <><button className="btn" disabled>Aprendida ✓</button>{mestre && !(no.filhos || []).some((f) => tem[f.id]) && <button className="btn" onClick={() => esquecer(no.id)}>Esquecer</button>}</>
                : !livre(no) ? <button className="btn" disabled>Exige o nível anterior</button>
                  : no.requer && !mestre ? <button className="btn" disabled>O mestre libera</button>
                    : <button className="btn pri" disabled={!pode(no)} onClick={() => comprar(no.id, no.nivel)}>Aprender ({pts(no.nivel)})</button>}
              {!tem[no.id] && livre(no) && saldo < no.nivel && <small className="mute">Faltam pontos: você tem {saldo}.</small>}
            </div>
            <button className="btn mini ae2-fechar" onClick={() => setSel(null)}>Ver legenda</button>
          </div>
        )}
      </aside>
    </div>
  )
}
