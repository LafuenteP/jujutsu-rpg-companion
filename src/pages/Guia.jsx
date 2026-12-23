// Guia do jogador (público): glossário das regras + árvore de estilos só pra consulta
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { md } from '../data/regras'

const GRUPOS = [
  { cat: 'condicao', nome: 'Condições', kj: '状' },
  { cat: 'zona', nome: 'Zonas', kj: '域' },
  { cat: 'regra', nome: 'Regras', kj: '則' },
]

export default function Guia() {
  const [termos, setTermos] = useState(null)
  const [busca, setBusca] = useState('')
  useEffect(() => { fetch('/data/glossario.json').then((r) => r.json()).then((j) => setTermos(j.termos)).catch(() => setTermos([])) }, [])
  const filtrados = useMemo(() => {
    const b = busca.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    return (termos || []).filter((t) => !b || sem(t.nome).includes(b) || sem(t.txt).includes(b))
  }, [termos, busca])

  return (
    <main className="wrap guia">
      <Link className="voltar" to="/">← Início</Link>
      <h1 className="tit">Guia do jogador</h1>
      <p className="mute">Tudo o que aparece colorido nas fichas está explicado aqui.</p>

      <a className="card corte guia-arvore" href="/ferramentas/arvore.html">
        <b className="kanji carimbo">拳</b>
        <div><h2>Árvore de estilos</h2><p>Os 9 estilos de luta e seus caminhos. Só pra consulta: pra comprar habilidades, use a árvore da sua ficha.</p></div>
      </a>

      <label className="guia-busca">Procurar uma regra
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: Afastado, Blitz, Paredes" />
      </label>
      {termos === null && <p className="mute">Carregando…</p>}
      {GRUPOS.map((g) => {
        const lista = filtrados.filter((t) => t.cat === g.cat)
        if (!lista.length) return null
        return (
          <section key={g.cat} className={'guia-grupo ' + g.cat}>
            <h2 className="sec-etq"><span className="etiqueta"><i className="kj">{g.kj}</i> {g.nome}</span></h2>
            <dl>
              {lista.map((t) => (
                <div key={t.nome} className="termo-guia">
                  <dt>{t.kj && <i className="kj">{t.kj}</i>}{t.nome}</dt>
                  <dd dangerouslySetInnerHTML={{ __html: md(t.txt) }} />
                </div>
              ))}
            </dl>
          </section>
        )
      })}
      {termos && !filtrados.length && <p className="mute">Nada com “{busca}”.</p>}
    </main>
  )
}
