/**
 * Página da ficha: carrega o personagem, salva as mudanças e acompanha alterações ao vivo.
 * Mostra a criação enquanto a ficha não está completa e a ficha completa depois.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Criacao from './criacao/Criacao'
import { useSessao } from '../lib/sessao'
import { levarProTabuleiro } from '../lib/tabuleiro'
import FichaCompleta from './ficha/FichaCompleta'
import TokenFicha from './ficha/TokenFicha'

export default function Ficha() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [erro, setErro] = useState('')
  const [estado, setEstado] = useState('Salvo ✓')
  const { perfil } = useSessao()
  const pend = useRef({ dados: null, campos: {}, chaves: new Set() })
  const timer = useRef(null)
  const atual = useRef(null)

  useEffect(() => {
    supabase
      .from('personagens')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) setErro('Ficha não encontrada.')
        else {
          setP(data)
          atual.current = data
        }
      })
  }, [id])

  // Agrupa as mudanças dos últimos instantes numa gravação só, em vez de uma requisição por tecla.
  const gravar = useCallback(async () => {
    const { dados, campos } = pend.current
    pend.current = { dados: null, campos: {}, chaves: new Set() }
    const up = { ...campos }
    if (dados) up.dados = dados
    if (!Object.keys(up).length) return
    setEstado('Salvando…')
    const { error } = await supabase.from('personagens').update(up).eq('id', id)
    setEstado(error ? 'Não salvou. Confira a internet.' : 'Salvo ✓')
  }, [id])

  /**
   * Aplica mudanças na ficha na hora (na tela) e agenda a gravação no banco.
   *
   * @param {object} [patchDados] Campos que entram em `dados` (mesclados com o que já existe).
   * @param {object} [patchCampos] Colunas da tabela, como `nome`.
   */
  const salvar = useCallback(
    (patchDados = {}, patchCampos = {}) => {
      const base = atual.current
      const novo = { ...base, ...patchCampos, dados: { ...(base.dados || {}), ...patchDados } }
      atual.current = novo
      setP(novo)
      Object.keys(patchDados).forEach((k) => pend.current.chaves.add(k))
      pend.current = {
        ...pend.current,
        dados: Object.keys(patchDados).length ? novo.dados : pend.current.dados,
        campos: { ...pend.current.campos, ...patchCampos },
      }
      setEstado('Salvando…')
      clearTimeout(timer.current)
      timer.current = setTimeout(gravar, 500)
    },
    [gravar],
  )

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      gravar()
    },
    [gravar],
  )

  // Se o mestre mudar a ficha ao vivo (ex.: dar Pontos de Treino), junta com o que o jogador ainda não
  // salvou, para nenhum dos dois perder alteração.
  useEffect(() => {
    const canal = supabase
      .channel('ficha-' + id)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'personagens', filter: `id=eq.${id}` },
        ({ new: novo }) => {
          const base = atual.current
          if (!base || !novo?.dados) return
          const meus = {}
          pend.current.chaves.forEach((k) => {
            meus[k] = base.dados?.[k]
          })
          const junto = { ...base, ...novo, ...pend.current.campos, dados: { ...novo.dados, ...meus } }
          atual.current = junto
          setP(junto)
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [id])

  const finalizar = () => {
    const d = atual.current.dados
    salvar({ status: 'completo', pvAtual: d.pv, eaAtual: d.ea, faiscas: 0, pontosTreino: 0 })
    window.scrollTo({ top: 0 })
  }

  return (
    <main className={'wrap' + (p?.dados?.status === 'completo' ? ' larga' : '')}>
      <div className="ficha-topo">
        {perfil?.papel === 'mestre' ? (
          <Link className="voltar" to="/mesa">
            ← Mesa
          </Link>
        ) : (
          <Link className="voltar" to="/feiticeiros">
            ← Meus feiticeiros
          </Link>
        )}
        {p?.dados?.status === 'completo' &&
          (perfil?.papel === 'mestre' ? (
            <button className="btn tab-bt" onClick={() => levarProTabuleiro(p.id)}>
              <b className="kj">域</b> Pro tabuleiro
            </button>
          ) : (
            <a className="btn tab-bt" href="/ferramentas/zonas.html?ver">
              <b className="kj">域</b> Tabuleiro
            </a>
          ))}
      </div>
      {erro && <p className="erro">{erro}</p>}
      {p &&
        (p.dados?.status === 'completo' ? (
          <FichaCompleta p={p} salvar={salvar} estado={estado} />
        ) : (
          <Criacao p={p} salvar={salvar} finalizar={finalizar} estado={estado} />
        ))}
      {p && p.dados?.status === 'completo' && perfil?.papel === 'mestre' && (
        <TokenFicha p={p} mesa={p.mesa_id} />
      )}
    </main>
  )
}
