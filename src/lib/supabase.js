/**
 * Cliente do Supabase usado pelo app todo.
 *
 * A URL e a chave publicável são públicas por natureza: quem protege os dados são as regras de
 * acesso (RLS) do banco. Podem ser trocadas pelas variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`.
 *
 * @module lib/supabase
 */
import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://gmnjedwhqjapfomuwlgq.supabase.co'
const CHAVE = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_DxXbvsuIgS32vuk6DT73jg_jyFZLova'

export const supabase = createClient(URL, CHAVE, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'jujutsu-sessao' },
})
