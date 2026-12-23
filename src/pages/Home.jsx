import { Link } from 'react-router-dom'
import { useSessao } from '../lib/sessao'

const ferramentas = [
  { kanji: '術', nome: 'Roleta de Técnica', desc: 'Escolha a origem, gire a roleta e monte os atributos.', href: '/ferramentas/roleta.html' },
  { kanji: '拳', nome: 'Árvore de Estilos', desc: 'Os 9 estilos de luta numa constelação. Dê zoom num estilo e aprenda as habilidades.', href: '/ferramentas/arvore.html' },
  { kanji: '域', nome: 'Painéis de Zona', desc: 'Monte o campo de batalha em zonas (uso do mestre).', href: '/ferramentas/zonas.html' },
]

export default function Home() {
  const { sessao } = useSessao()
  return (
    <main className="wrap home">
      <header className="capa">
        {/* faixa vertical, como lombada de mangá */}
        <div className="lombada" aria-hidden="true"><span>東京 · 一九八九 · 呪術</span></div>
        <h1 className="desalinhado"><b className="jp">呪術</b></h1>
        <p className="etiqueta grande">Antes do Gojo</p>
        <p className="recorte">
          <span>Tóquio,</span> <span>anos 80.</span> <span>Guia digital</span> <span>dos jogadores.</span>
        </p>
        <Link className="btn pri grande" to={sessao ? '/feiticeiros' : '/entrar'}>{sessao ? 'Meus feiticeiros' : 'Entrar'}</Link>
      </header>
      <h2 className="sec-etq"><span className="etiqueta">Ferramentas</span></h2>
      <section className="grid">
        {ferramentas.map((f) => (
          <a key={f.href} className="card corte" href={f.href}>
            <b className="kanji carimbo">{f.kanji}</b>
            <h2>{f.nome}</h2>
            <p>{f.desc}</p>
          </a>
        ))}
      </section>
    </main>
  )
}
