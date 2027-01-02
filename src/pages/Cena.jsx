/**
 * /cena: fica escondida dentro dos Painéis de Zona (telão), com fundo transparente.
 * Toca as cinematics da mesa e deixa o mestre disparar o Black Flash pelo menu do token.
 * Conversa com a página de fora por postMessage (mesmo site):
 *   pede 'jj-cena-lista'      → responde { papel, lista: [{ id, nome }] }
 *   pede 'jj-cena-ficha' { id } (mestre) → responde { ficha: { id, nome, npc, dados } } pra virar token
 *   pede 'jj-cena-disparar'   → { personagem, distorcao, cena?, token? } (domínio também responde 'jj-cena-dominio' pro tabuleiro)
 *                                → busca foto/frase do mestre e toca pra todos
 * Tabuleiro ao vivo (a mesma ponte):
 *   mestre:  'jj-tab-publicar' { ao_vivo, estado } → envia as artes (data:) pro Storage e grava a cópia sem segredos
 *            (sem Ao vivo grava só { vez }, de quem é a vez na iniciativa)
 *            recebe 'jj-tab-mov' quando um jogador move o próprio token; responde 'jj-tab-mov-ok' { id } pra apagar
 *   jogador: 'jj-tab-assinar' → recebe 'jj-tab-estado' { ao_vivo, estado, meus } agora e a cada mudança
 *            'jj-tab-mover' { token, zona, personagem } → pede o movimento
 */
import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

/** artes já enviadas nesta sessão (hash do conteúdo → endereço público) */
const enviadas = new Map()
const hash = async (txt) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(txt)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
/**
 * Sobe para o Storage as artes que ainda estão como `data:` no estado do tabuleiro e troca pelo
 * endereço público, para a cópia ao vivo ficar leve.
 *
 * @param {*} valor Estado do tabuleiro (ou parte dele), percorrido recursivamente.
 * @param {string} mesa Id da mesa.
 * @returns {Promise<*>} O mesmo valor, com as artes trocadas por endereços.
 */
async function enviarArtes(valor, mesa) {
  if (typeof valor === 'string' && valor.startsWith('data:image/')) {
    const h = await hash(valor)
    if (enviadas.has(h)) return enviadas.get(h)
    const tipo = valor.slice(5, valor.indexOf(';')),
      ext = tipo.split('/')[1] || 'png'
    const blob = await (await fetch(valor)).blob()
    const caminho = `${mesa}/${h}.${ext}`
    const { error } = await supabase.storage
      .from('tabuleiro')
      .upload(caminho, blob, { contentType: tipo, upsert: false })
    if (error && !/exist|duplicate/i.test(error.message)) throw error
    const url = supabase.storage.from('tabuleiro').getPublicUrl(caminho).data.publicUrl
    enviadas.set(h, url)
    return url
  }
  if (Array.isArray(valor)) return Promise.all(valor.map((v) => enviarArtes(v, mesa)))
  if (valor && typeof valor === 'object') {
    const o = {}
    for (const [k, v] of Object.entries(valor)) o[k] = await enviarArtes(v, mesa)
    return o
  }
  return valor
}

/** Página invisível de ponte entre o tabuleiro (HTML) e o app (Supabase). */
export default function Cena() {
  const { sessao, perfil } = useSessao()
  useEffect(() => {
    document.body.classList.add('cena')
    return () => document.body.classList.remove('cena')
  }, [])
  useEffect(() => {
    if (sessao === undefined || (sessao && !perfil)) return
    const responder = (m) => parent.postMessage(m, location.origin)
    const ouvir = async (e) => {
      if (e.origin !== location.origin || e.source !== parent) return
      const m = e.data || {}
      if (m.tipo === 'jj-cena-lista') {
        if (!perfil) return responder({ tipo: 'jj-cena-lista', papel: null, lista: [] })
        const { data } = await supabase
          .from('personagens')
          .select('id,nome,npc')
          .eq('mesa_id', perfil.mesa_id)
          .order('nome')
        responder({ tipo: 'jj-cena-lista', papel: perfil.papel, lista: Array.isArray(data) ? data : [] })
      }
      if (m.tipo === 'jj-cena-ficha' && perfil?.papel === 'mestre') {
        const [{ data }, { data: tk }] = await Promise.all([
          supabase.from('personagens').select('id,nome,npc,dados').eq('id', m.id).maybeSingle(),
          supabase.from('fichas_token').select('dados').eq('personagem_id', m.id).maybeSingle(),
        ])
        if (data) {
          const d = data.dados || {}
          responder({
            tipo: 'jj-cena-ficha',
            ficha: {
              id: data.id,
              nome: data.nome,
              npc: data.npc,
              token: tk?.dados || null,
              dados: {
                retrato: d.retrato || '',
                retratoAjuste: d.retratoAjuste,
                tecnica: d.tecnica ? { nome: d.tecnica.nome } : null,
                conceito: d.conceito || '',
                estilo: d.estilo ? { nome: d.estilo.nome } : null,
              },
            },
          })
        }
      }
      if (m.tipo === 'jj-cena-disparar' && perfil?.papel === 'mestre') {
        const [{ data: c }, { data: p }] = await Promise.all([
          supabase
            .from('cinematicas')
            .select('foto,frase,extra')
            .eq('personagem_id', m.personagem)
            .eq('tipo', m.cena === 'dominio' ? 'dominio' : 'black_flash')
            .maybeSingle(),
          supabase.from('personagens').select('nome').eq('id', m.personagem).maybeSingle(),
        ])
        const { error } = await supabase.from('eventos').insert({
          mesa_id: perfil.mesa_id,
          tipo: m.cena === 'dominio' ? 'dominio' : 'black_flash',
          dados: {
            nome: p?.nome || '',
            foto: c?.foto || '',
            frase: c?.frase || '',
            distorcao: m.distorcao || 'leve',
            extra: c?.extra || {},
          },
        })
        responder({ tipo: 'jj-cena-disparou', ok: !error, erro: error?.message })
        // domínio: o tabuleiro transforma a zona do token (nome, vídeo de fundo, aberto/fechado)
        if (m.cena === 'dominio') {
          const x = c?.extra || {}
          responder({
            tipo: 'jj-cena-dominio',
            token: m.token,
            nome: x.nomeDominio || 'Expansão de Domínio',
            fundo: x.fundo || '',
            barreira: x.barreira === 'aberta' ? 'aberta' : 'fechada',
          })
        }
      }
    }
    // ---- tabuleiro ao vivo ----
    let canalTab = null,
      canalMov = null,
      relogio = null,
      publicando = Promise.resolve()
    const mesa = perfil?.mesa_id
    if (perfil?.papel === 'mestre') {
      canalMov = supabase
        .channel('mov-' + mesa)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'movimentos', filter: `mesa_id=eq.${mesa}` },
          ({ new: m }) => responder({ tipo: 'jj-tab-mov', mov: m }),
        )
        .subscribe()
    }
    const assinar = async () => {
      const [{ data: t }, { data: meus }] = await Promise.all([
        supabase.from('tabuleiros').select('ao_vivo,estado').eq('mesa_id', mesa).maybeSingle(),
        supabase.from('personagens').select('id').eq('dono', sessao.user.id),
      ])
      const ids = (meus || []).map((x) => x.id)
      let ultimo = JSON.stringify(t?.estado || null) + !!t?.ao_vivo
      responder({ tipo: 'jj-tab-estado', ao_vivo: !!t?.ao_vivo, estado: t?.estado || null, meus: ids })
      if (canalTab) return
      // o aviso do realtime pode vir sem o estado (linha grande): busca a linha de novo
      const buscar = async () => {
        const { data: n } = await supabase
          .from('tabuleiros')
          .select('ao_vivo,estado')
          .eq('mesa_id', mesa)
          .maybeSingle()
        const chave = JSON.stringify(n?.estado || null) + !!n?.ao_vivo
        if (chave === ultimo) return
        ultimo = chave
        responder({ tipo: 'jj-tab-estado', ao_vivo: !!n?.ao_vivo, estado: n?.estado || null, meus: ids })
      }
      canalTab = supabase
        .channel('tab-' + mesa)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tabuleiros', filter: `mesa_id=eq.${mesa}` },
          buscar,
        )
        .subscribe()
      relogio = setInterval(buscar, 15000) // garantia, se o realtime cair
    }
    const ouvirTab = async (e) => {
      if (e.origin !== location.origin || e.source !== parent || !perfil) return
      const m = e.data || {}
      if (m.tipo === 'jj-tab-publicar' && perfil.papel === 'mestre') {
        // um envio de cada vez, na ordem
        // um envio travado não pode segurar os próximos: desiste depois de 30 s
        const limite = (p) =>
          Promise.race([
            p,
            new Promise((_, nao) =>
              setTimeout(
                () => nao(new Error('demorou demais (internet lenta ou imagem muito grande)')),
                30000,
              ),
            ),
          ])
        publicando = publicando.then(async () => {
          try {
            // sem Ao vivo só passa "de quem é a vez" (aviso na ficha do jogador), nada do tabuleiro
            const estado = m.ao_vivo
              ? await limite(enviarArtes(m.estado, mesa))
              : { vez: m.estado?.vez ?? null }
            const { error } = await limite(
              supabase.from('tabuleiros').upsert({
                mesa_id: mesa,
                ao_vivo: !!m.ao_vivo,
                estado,
                atualizado_em: new Date().toISOString(),
              }),
            )
            responder({ tipo: 'jj-tab-publicado', ok: !error, erro: error?.message })
          } catch (err) {
            responder({ tipo: 'jj-tab-publicado', ok: false, erro: err.message })
          }
        })
      }
      if (m.tipo === 'jj-tab-mov-ok' && perfil.papel === 'mestre')
        supabase
          .from('movimentos')
          .delete()
          .eq('id', m.id)
          .then(() => {})
      if (m.tipo === 'jj-tab-assinar') assinar()
      if (m.tipo === 'jj-tab-mover') {
        const { error } = await supabase
          .from('movimentos')
          .insert({ mesa_id: mesa, token: m.token, zona: m.zona, personagem_id: m.personagem })
        if (error) responder({ tipo: 'jj-tab-mover-erro', erro: error.message })
      }
    }
    addEventListener('message', ouvir)
    addEventListener('message', ouvirTab)
    responder({ tipo: 'jj-cena-pronta', papel: perfil?.papel || null })
    return () => {
      removeEventListener('message', ouvir)
      removeEventListener('message', ouvirTab)
      if (canalTab) supabase.removeChannel(canalTab)
      clearInterval(relogio)
      if (canalMov) supabase.removeChannel(canalMov)
    }
  }, [sessao, perfil])
  return null
}
