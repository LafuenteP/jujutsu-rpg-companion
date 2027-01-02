/**
 * Rotas do app e camadas fixas (fundo de mangá, cinematics, handouts e o aviso de vez, que ficam por cima de qualquer página).
 */
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSessao } from './lib/sessao'
import Home from './pages/Home'
import Entrar from './pages/Entrar'
import Feiticeiros from './pages/Feiticeiros'
import Ficha from './pages/Ficha'
import Guia from './pages/Guia'
import Cinematica from './components/Cinematica'
import AvisoVez from './components/AvisoVez'
import Handout from './components/Handout'
import Fundo from './components/Fundo'
import Mesa from './pages/Mesa'
import Cena from './pages/Cena'
import MinhaArvore from './pages/ficha/MinhaArvore'

/**
 * Protege uma rota: exige login e, se `mestre` for verdadeiro, exige o papel de mestre.
 *
 * @param {{children: React.ReactNode, mestre?: boolean}} props
 */
function Protegida({ children, mestre }) {
  const { sessao, perfil } = useSessao()
  if (sessao === undefined || (sessao && mestre && !perfil))
    return (
      <main className="wrap">
        <p className="mute">Carregando…</p>
      </main>
    )
  if (!sessao) return <Navigate to="/entrar" replace />
  if (mestre && perfil?.papel !== 'mestre') return <Navigate to="/feiticeiros" replace />
  return children
}

/** Raiz do app. */
export default function App() {
  return (
    <>
      <Fundo />
      <Cinematica />
      <AvisoVez />
      <Handout />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route
          path="/feiticeiros"
          element={
            <Protegida>
              <Feiticeiros />
            </Protegida>
          }
        />
        <Route path="/guia" element={<Guia />} />
        <Route path="/cena" element={<Cena />} />
        <Route
          path="/mesa"
          element={
            <Protegida mestre>
              <Mesa />
            </Protegida>
          }
        />
        <Route
          path="/ficha/:id/arvore"
          element={
            <Protegida>
              <MinhaArvore />
            </Protegida>
          }
        />
        <Route
          path="/ficha/:id"
          element={
            <Protegida>
              <Ficha />
            </Protegida>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
