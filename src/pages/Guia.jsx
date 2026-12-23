// Guia do jogador (público): glossário das regras + árvore de estilos só pra consulta
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { md } from '../data/regras'

const GRUPOS = [
  { cat: 'condicao', nome: 'Condições', kj: '状' },
  { cat: 'zona', nome: 'Zonas', kj: '域' },
  { cat: 'regra', nome: 'Regras', kj: '則' },
]

// texto fixo sobre o tabuleiro (os termos ficam coloridos pelo glossário)
const ZONAS_TXT = `
<div class="zb"><h3><i>域</i> O que é uma zona</h3>
<p>O campo de batalha não tem quadradinhos. Ele é dividido em <b>zonas</b>: áreas com nome, como “o telhado”, “o beco” ou “dentro do vagão”. Barreiras e domínios também são zonas. Cada zona pode ter <b>características</b> que viram regra (lista no fim desta página).</p></div>
<div class="zb"><h3><i>歩</i> Andar</h3>
<ul><li><b>Andar</b> gasta 1 ação e leva pra uma <b>zona vizinha</b>, que encosta na sua.</li>
<li>Nem toda zona encosta nas outras: o mestre mostra no mapa quem é vizinha de quem. Pra chegar numa zona que não é vizinha, você passa pelas do meio.</li>
<li>No máximo <b>2 Andar por turno</b> (a não ser que uma habilidade diga outra coisa).</li>
<li>Quem está <b>Lento</b> gasta 2 ações por Andar. Entrar numa zona de <b>Difícil acesso</b> também custa 2 ações.</li></ul></div>
<div class="zb"><h3><i>距</i> Alcance</h3>
<ul><li><b>Corpo a corpo:</b> só contra quem está na <b>mesma zona</b>.</li>
<li><b>À distância:</b> a zona vizinha sem penalidade; uma zona mais longe com <b>−2</b>.</li>
<li><b>Técnicas:</b> cada uma diz o próprio alcance (toque, mesma zona, vizinha ou longe).</li></ul></div>
<div class="zb"><h3><i>離</i> Perto e longe dentro da zona</h3>
<ul><li>Dentro da mesma zona, alguém pode ficar <b>Afastado</b> de você: aí, pra bater corpo a corpo nele, você gasta 1 ação pra <b>Encurtar</b> antes.</li>
<li>Afastado não atrapalha ataques à distância nem técnicas. Armas de duas mãos (lança, naginata, bō) ignoram o Afastado.</li>
<li>Sair da zona acaba com o Afastado.</li></ul></div>
<div class="zb"><h3><i>押</i> Empurrão</h3>
<ul><li>Quem empurra escolhe: <b>mover</b> o alvo pra uma zona vizinha, <b>prensar</b> na parede (se a zona tiver Paredes) ou <b>jogar pela borda</b> (se tiver Borda alta).</li>
<li>Ninguém é empurrado pra uma zona de <b>Difícil acesso</b> nem pra uma <b>Estreita</b> que já está cheia.</li></ul></div>`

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

      <section className="guia-zonas">
        <h2 className="sec-etq"><span className="etiqueta"><i className="kj">域</i> Como funciona o tabuleiro</span></h2>
        <div className="zonas-txt" data-glossario="" dangerouslySetInnerHTML={{ __html: ZONAS_TXT }} />
      </section>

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
