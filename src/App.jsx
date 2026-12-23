import { Routes, Route, Navigate } from 'react-router-dom'
import { useSessao } from './lib/sessao'
import Home from './pages/Home'
import Entrar from './pages/Entrar'
import Feiticeiros from './pages/Feiticeiros'
import Ficha from './pages/Ficha'

function Protegida({ children }) {
  const { sessao } = useSessao()
  if (sessao === undefined) return <main className="wrap"><p className="mute">Carregando…</p></main>
  return sessao ? children : <Navigate to="/entrar" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/feiticeiros" element={<Protegida><Feiticeiros /></Protegida>} />
      <Route path="/ficha/:id" element={<Protegida><Ficha /></Protegida>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
