import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// Rascunho: a ficha completa é o próximo passo.
export default function Ficha() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [erro, setErro] = useState('')
  useEffect(() => {
    supabase.from('personagens').select('*').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error || !data) setErro('Ficha não encontrada.'); else setP(data)
    })
  }, [id])
  async function renomear(e) {
    const nome = e.target.value
    setP({ ...p, nome })
    clearTimeout(renomear.t)
    renomear.t = setTimeout(() => supabase.from('personagens').update({ nome }).eq('id', id), 400)
  }
  return (
    <main className="wrap">
      <Link className="voltar" to="/feiticeiros">← Meus feiticeiros</Link>
      {erro && <p className="erro">{erro}</p>}
      {p && <>
        <label className="nome-ficha">Nome<input value={p.nome || ''} onChange={renomear} /></label>
        <p className="mute">A ficha completa (atributos, PV, EA, perícias, técnica e habilidades) é o próximo passo. O nome já salva sozinho.</p>
      </>}
    </main>
  )
}
