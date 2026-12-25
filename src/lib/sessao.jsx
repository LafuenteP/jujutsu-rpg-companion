/**
 * Sessão e perfil do usuário logado.
 *
 * O login não usa e-mail: o jogador entra com o convite da mesa (secreto, o mestre passa), o nome e
 * um PIN de 6 números. Por baixo, isso vira um e-mail interno do Supabase Auth que o jogador nunca vê.
 *
 * @module lib/sessao
 */
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const Ctx = createContext(null)

const CAMPOS_PERFIL = 'id,nome,papel,mesa_id,mesas(codigo,nome,convite)'

/**
 * Lê a sessão atual.
 *
 * @returns {{sessao: object|null|undefined, perfil: object|null, entrar: Function, sair: Function}}
 *   `sessao` é `undefined` enquanto carrega e `null` quando ninguém está logado.
 */
export const useSessao = () => useContext(Ctx)

/** Normaliza um texto para uso no e-mail interno: sem acento, minúsculo e com hífens. */
const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
/** E-mail interno a partir do nome e do código fixo da mesa (não do convite), ex.: `yuji-itadori.mesa@jujutsu.local`. */
const emailDe = (nome, codigo) => `${slug(nome)}.${slug(codigo)}@jujutsu.local`

/**
 * Disponibiliza a sessão para o app inteiro.
 *
 * @param {{children: React.ReactNode}} props
 */
export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(undefined)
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
      .select(CAMPOS_PERFIL)
      .eq('id', sessao.user.id)
      .maybeSingle()
      .then(({ data }) => setPerfil(data))
  }, [sessao])

  /**
   * Entra na mesa. Na primeira vez, cria a conta e o perfil do jogador.
   *
   * @param {{codigo: string, nome: string, pin: string}} dados `codigo` é o convite da mesa.
   * @throws {Error} Com uma mensagem pronta para mostrar ao jogador.
   */
  async function entrar({ codigo, nome, pin }) {
    codigo = codigo.trim().toUpperCase()
    nome = nome.trim()
    const { data } = await supabase.rpc('mesa_pelo_convite', { c: codigo })
    const mesa = data?.[0]
    if (!mesa) throw new Error('Não achei essa mesa. Confira o código com o mestre.')
    const email = emailDe(nome, mesa.codigo)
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
    const { error } = await supabase.rpc('entrar_na_mesa', { c: codigo, nome })
    if (error) throw new Error('Não deu pra criar o perfil: ' + error.message)
    const { data: p } = await supabase
      .from('perfis')
      .select(CAMPOS_PERFIL)
      .eq('id', novo.data.user.id)
      .maybeSingle()
    setPerfil(p)
  }

  const sair = () => supabase.auth.signOut()

  return <Ctx.Provider value={{ sessao, perfil, entrar, sair }}>{children}</Ctx.Provider>
}
