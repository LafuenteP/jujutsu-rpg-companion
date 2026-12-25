import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const Ctx = createContext(null)
export const useSessao = () => useContext(Ctx)

// "Yuji Itadori" + "TOKYO89" → yuji-itadori.tokyo89@jujutsu.local (o jogador nunca vê isso)
const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const emailDe = (nome, codigo) => `${slug(nome)}.${slug(codigo)}@jujutsu.local`

export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(undefined) // undefined = carregando
  const [perfil, setPerfil] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!sessao) {
      setPerfil(null)
      return
    }
    supabase
      .from('perfis')
      .select('id,nome,papel,mesa_id,mesas(codigo,nome)')
      .eq('id', sessao.user.id)
      .maybeSingle()
      .then(({ data }) => setPerfil(data))
  }, [sessao])

  // Entrar: tenta logar; se a conta não existe, cria (primeira vez na mesa)
  async function entrar({ codigo, nome, pin }) {
    codigo = codigo.trim().toUpperCase()
    nome = nome.trim()
    const { data: mesa } = await supabase.from('mesas').select('id,codigo').eq('codigo', codigo).maybeSingle()
    if (!mesa) throw new Error('Não achei essa mesa. Confira o código com o mestre.')
    const email = emailDe(nome, codigo)
    let r = await supabase.auth.signInWithPassword({ email, password: pin })
    if (!r.error) return
    const novo = await supabase.auth.signUp({ email, password: pin, options: { data: { nome } } })
    if (novo.error) {
      if (/already|registered/i.test(novo.error.message)) throw new Error('PIN errado pra esse nome.')
      throw new Error('Não deu pra entrar: ' + novo.error.message)
    }
    if (!novo.data.session)
      throw new Error(
        'A conta foi criada, mas o login precisa de confirmação. Avise o mestre (desligar "Confirm email" no Supabase).',
      )
    const { error } = await supabase.from('perfis').insert({ id: novo.data.user.id, mesa_id: mesa.id, nome })
    if (error) throw new Error('Não deu pra criar o perfil: ' + error.message)
    const { data: p } = await supabase
      .from('perfis')
      .select('id,nome,papel,mesa_id,mesas(codigo,nome)')
      .eq('id', novo.data.user.id)
      .maybeSingle()
    setPerfil(p)
  }

  const sair = () => supabase.auth.signOut()

  return <Ctx.Provider value={{ sessao, perfil, entrar, sair }}>{children}</Ctx.Provider>
}
