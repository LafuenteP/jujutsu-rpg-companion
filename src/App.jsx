const ferramentas = [
  { kanji: '術', nome: 'Roleta de Técnica', desc: 'Escolha a origem, gire a roleta e monte os atributos.', href: '/ferramentas/roleta.html' },
  { kanji: '拳', nome: 'Árvore de Estilos', desc: 'Os 9 estilos de luta numa constelação. Dê zoom num estilo e aprenda as habilidades.', href: '/ferramentas/arvore.html' },
  { kanji: '域', nome: 'Painéis de Zona', desc: 'Monte o campo de batalha em zonas (uso do mestre).', href: '/ferramentas/zonas.html' },
]

export default function App() {
  return (
    <main className="wrap">
      <header>
        <h1><b className="jp">呪術</b> <span>Antes do Gojo</span></h1>
        <p>Tóquio, anos 80. Guia digital dos jogadores.</p>
      </header>
      <section className="grid">
        {ferramentas.map((f) => (
          <a key={f.href} className="card" href={f.href}>
            <b className="kanji">{f.kanji}</b>
            <h2>{f.nome}</h2>
            <p>{f.desc}</p>
          </a>
        ))}
      </section>
    </main>
  )
}
