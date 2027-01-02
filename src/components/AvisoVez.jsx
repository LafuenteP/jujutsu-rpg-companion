/**
 * Aviso discreto "Sua vez" para o jogador, quando o mestre passa a iniciativa no tabuleiro.
 *
 * O tabuleiro do mestre grava em `tabuleiros.estado.vez` só `{ token, ficha, n, rodada }` (a ordem
 * inteira fica com ele). Aqui o jogador escuta essa linha e, quando a ficha da vez é dele, sobe um
 * cartãozinho flutuante com uma dica curta, que some sozinho.
 *
 * @module components/AvisoVez
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { sortearDica } from '../lib/dicas'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'

/** Quanto tempo o aviso fica na tela, em milissegundos. */
const DURACAO = 7000

/** Camada global: só faz algo para jogadores com personagem na mesa. */
export default function AvisoVez() {
  const { sessao, perfil } = useSessao()
  const [aviso, setAviso] = useState(null)
  const ultimo = useRef(null)
  const dica = useRef('')
  const timer = useRef(null)

  useEffect(() => {
    if (!sessao || !perfil?.mesa_id || perfil.papel === 'mestre') return
    let vivo = true,
      meus = [],
      canal = null
    const fechar = () => setAviso(null)
    const olhar = async () => {
      // só a parte da vez: a linha inteira do tabuleiro pode ser grande
      const { data } = await supabase
        .from('tabuleiros')
        .select('vez:estado->vez')
        .eq('mesa_id', perfil.mesa_id)
        .maybeSingle()
      const v = data?.vez
      if (!vivo || !v) return
      const chave = `${v.token}-${v.n}`
      // a primeira leitura só marca onde está, pra não avisar uma vez antiga ao abrir a ficha
      if (ultimo.current === null) {
        ultimo.current = chave
        return
      }
      if (chave === ultimo.current) return
      ultimo.current = chave
      clearTimeout(timer.current)
      if (!v.ficha || !meus.includes(v.ficha)) return fechar()
      dica.current = sortearDica(dica.current)
      setAviso({ chave, dica: dica.current, rodada: v.rodada })
      timer.current = setTimeout(fechar, DURACAO)
      navigator.vibrate?.(60)
    }
    ;(async () => {
      const { data } = await supabase.from('personagens').select('id').eq('dono', sessao.user.id)
      meus = (data || []).map((p) => p.id)
      if (!vivo || !meus.length) return
      await olhar()
      canal = supabase
        .channel('vez-' + perfil.mesa_id)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tabuleiros', filter: `mesa_id=eq.${perfil.mesa_id}` },
          olhar,
        )
        .subscribe()
    })()
    const relogio = setInterval(olhar, 10000) // garantia, se o realtime cair
    return () => {
      vivo = false
      clearInterval(relogio)
      clearTimeout(timer.current)
      if (canal) supabase.removeChannel(canal)
    }
  }, [sessao, perfil?.mesa_id, perfil?.papel])

  if (!aviso) return null
  return createPortal(
    <div
      key={aviso.chave}
      className="aviso-vez"
      role="status"
      onClick={() => setAviso(null)}
      style={{ '--dur': DURACAO + 'ms' }}
    >
      <span className="av-kj" aria-hidden="true">
        番
      </span>
      <div>
        <p className="av-tit">
          Sua vez <span>· 3 ações</span>
        </p>
        <p className="av-dica" data-glossario="" dangerouslySetInnerHTML={{ __html: aviso.dica }} />
      </div>
      <i className="av-tempo" aria-hidden="true" />
    </div>,
    document.body,
  )
}
