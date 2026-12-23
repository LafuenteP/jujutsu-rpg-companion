import { createClient } from '@supabase/supabase-js'

// URL e chave publicável são públicas por natureza (quem protege os dados são as regras do banco).
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://gmnjedwhqjapfomuwlgq.supabase.co'
const CHAVE = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_DxXbvsuIgS32vuk6DT73jg_jyFZLova'

export const supabase = createClient(URL, CHAVE, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'jujutsu-sessao' },
})
