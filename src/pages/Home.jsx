import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useSessao } from '../lib/sessao'
import { calmo, setCalmo } from '../lib/movimento'

export default function Home() {
  const { sessao } = useSessao()
  const [reduz, setReduz] = useState(calmo())
  return (
    <main className="wrap home">
      <header className="capa">
        {/* faixa vertical, como lombada de mangá */}
        <div className="lombada" aria-hidden="true">
          <span>東京 · 一九八九 · 呪術</span>
        </div>
        <h1 className="desalinhado">
          <b className="jp">呪術</b>
        </h1>
        <p className="etiqueta grande">Antes do Gojo</p>
        <p className="recorte">
          <span>Tóquio,</span> <span>anos 80.</span> <span>Guia digital</span> <span>dos jogadores.</span>
        </p>
        <Link className="btn pri grande" to={sessao ? '/feiticeiros' : '/entrar'}>
          {sessao ? 'Meus feiticeiros' : 'Entrar'}
        </Link>
      </header>
      <h2 className="sec-etq">
        <span className="etiqueta">Pra quem vai jogar</span>
      </h2>
      <section className="grid">
        <Link className="card corte" to="/guia">
          <b className="kanji carimbo">読</b>
          <h2>Guia do jogador</h2>
          <p>
            Comece por aqui: como jogar em 2 minutos, depois as regras, condições, zonas e os 9 estilos de
            luta.
          </p>
        </Link>
      </section>
      {/* animações ficam ligadas mesmo se o Windows estiver com "Efeitos de animação" desligado; aqui a pessoa pode reduzir */}
      <label className="anim-chave">
        <input
          type="checkbox"
          checked={!reduz}
          onChange={(e) => {
            setCalmo(!e.target.checked)
            setReduz(!e.target.checked)
          }}
        />
        <span>Animações e vídeos {reduz ? 'reduzidos' : 'ligados'}</span>
      </label>
    </main>
  )
}
