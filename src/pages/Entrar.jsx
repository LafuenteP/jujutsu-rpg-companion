/**
 * Tela de entrada: código da mesa, nome e PIN. Na primeira vez, cria a conta do jogador.
 */
import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { useSessao } from '../lib/sessao'

export default function Entrar() {
  const { sessao, entrar } = useSessao()
  const nav = useNavigate()
  const [f, setF] = useState({ codigo: localStorage.getItem('jj-mesa') || '', nome: '', pin: '' })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  if (sessao) return <Navigate to="/feiticeiros" replace />

  const muda = (k) => (e) => {
    setErro('')
    setF({ ...f, [k]: k === 'pin' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value })
  }
  async function enviar(e) {
    e.preventDefault()
    if (!f.codigo.trim() || !f.nome.trim()) return setErro('Preencha o código da mesa e o seu nome.')
    if (f.pin.length !== 6) return setErro('O PIN tem 6 números.')
    setCarregando(true)
    try {
      await entrar(f)
      localStorage.setItem('jj-mesa', f.codigo.trim().toUpperCase())
      nav('/feiticeiros')
    } catch (x) {
      setErro(x.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="wrap estreito">
      <Link className="voltar" to="/">
        ← Início
      </Link>
      <form className="painel" onSubmit={enviar} noValidate>
        <b className="kanji grande-kj" aria-hidden="true">
          入
        </b>
        <h1 className="tit">Entrar</h1>
        <p className="mute">
          Primeira vez? É só escolher um PIN de 6 números: ele vira a sua senha nesta mesa.
        </p>
        <label>
          Código da mesa <small className="mute">(peça ao mestre)</small>
          <input
            value={f.codigo}
            onChange={muda('codigo')}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="Ex.: ABCD-1234"
          />
        </label>
        <label>
          Seu nome
          <input
            value={f.nome}
            onChange={muda('nome')}
            autoComplete="nickname"
            placeholder="Como o mestre te chama"
          />
        </label>
        <label>
          PIN (6 números)
          <input
            value={f.pin}
            onChange={muda('pin')}
            inputMode="numeric"
            type="password"
            autoComplete="current-password"
            placeholder="••••••"
            aria-describedby="erro"
          />
        </label>
        <p id="erro" className="erro" aria-live="polite">
          {erro}
        </p>
        <button className="btn pri grande" disabled={carregando}>
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="mute pequeno">Esqueceu o PIN? Fale com o mestre.</p>
      </form>
    </main>
  )
}
