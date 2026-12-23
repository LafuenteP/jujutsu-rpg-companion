// /cena: fica escondida dentro dos Painéis de Zona (telão), com fundo transparente.
// Toca as cinematics da mesa e deixa o mestre disparar o Black Flash pelo menu do token.
// Conversa com a página de fora por postMessage (mesmo site):
//   pede 'jj-cena-lista'      → responde { papel, lista: [{ id, nome }] }
//   pede 'jj-cena-disparar'   → { personagem, distorcao } → busca foto/frase do mestre e toca pra todos
import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

export default function Cena() {
  const { sessao, perfil } = useSessao()
  useEffect(() => { document.body.classList.add('cena'); return () => document.body.classList.remove('cena') }, [])
  useEffect(() => {
    if (sessao === undefined || (sessao && !perfil)) return
    const responder = (m) => parent.postMessage(m, location.origin)
    const ouvir = async (e) => {
      if (e.origin !== location.origin || e.source !== parent) return
      const m = e.data || {}
      if (m.tipo === 'jj-cena-lista') {
        if (!perfil) return responder({ tipo: 'jj-cena-lista', papel: null, lista: [] })
        const { data } = await supabase.from('personagens').select('id,nome').eq('mesa_id', perfil.mesa_id).order('nome')
        responder({ tipo: 'jj-cena-lista', papel: perfil.papel, lista: data || [] })
      }
      if (m.tipo === 'jj-cena-disparar' && perfil?.papel === 'mestre') {
        const [{ data: c }, { data: p }] = await Promise.all([
          supabase.from('cinematicas').select('foto,frase').eq('personagem_id', m.personagem).eq('tipo', 'black_flash').maybeSingle(),
          supabase.from('personagens').select('nome').eq('id', m.personagem).maybeSingle(),
        ])
        const { error } = await supabase.from('eventos').insert({ mesa_id: perfil.mesa_id, tipo: 'black_flash', dados: { nome: p?.nome || '', foto: c?.foto || '', frase: c?.frase || '', distorcao: m.distorcao || 'leve' } })
        responder({ tipo: 'jj-cena-disparou', ok: !error, erro: error?.message })
      }
    }
    addEventListener('message', ouvir)
    responder({ tipo: 'jj-cena-pronta' })
    return () => removeEventListener('message', ouvir)
  }, [sessao, perfil])
  return null
}
