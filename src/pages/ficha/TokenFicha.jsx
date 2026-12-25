/**
 * Só o mestre: como esta ficha aparece no tabuleiro (Painéis de Zona).
 * Imagens e o cartão que abre ao clicar no token. Fica na tabela fichas_token (o jogador não vê).
 * "Pro tabuleiro" cria ou atualiza o token já com tudo isso.
 */
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { reduzirImagem } from '../../lib/imagem'
import { levarProTabuleiro } from '../../lib/tabuleiro'

const LADOS = [
  ['aliado', 'Aliado'],
  ['inimigo', 'Inimigo'],
  ['neutro', 'Neutro'],
  ['maldicao', 'Maldição'],
]
const AURAS = [
  ['azul', 'Azul'],
  ['roxo', 'Roxo'],
  ['verde', 'Verde'],
]
const IMAGENS = [
  ['img', 'Personagem', 'PNG sem fundo: sai pra fora do quadro no cartão e no token', 1400, 1600],
  ['cena', 'Cena de fundo', 'Fica em preto e branco atrás do personagem no cartão', 1600, 1600],
  ['rosto', 'Rosto (opcional)', 'Se tiver, o token usa o rosto em vez do personagem', 600, 600],
]

/** Configuração inicial do token, tirada da própria ficha (nome, retrato e lado). */
function padrao(p) {
  const d = p.dados || {}
  return {
    lado: p.npc ? 'neutro' : 'aliado',
    aura: 'azul',
    img: '',
    cena: '',
    rosto: '',
    campos: [
      { r: 'Nome', v: p.nome || '', ok: !p.npc },
      { r: 'Título', v: !p.npc && d.estilo?.nome ? `Aluno · ${d.estilo.nome}` : '', ok: !p.npc },
      { r: 'Grau', v: '', ok: false },
      { r: 'Frase', v: '', ok: false },
      { r: 'Técnica inata', v: d.tecnica?.nome || '', ok: false },
      { r: 'Sobre', v: d.conceito || '', ok: false },
    ],
  }
}

/**
 * Editor do token da ficha (só o mestre).
 *
 * @param {{p: object, mesa: string}} props
 */
export default function TokenFicha({ p, mesa }) {
  const [t, setT] = useState(null)
  const [estado, setEstado] = useState('')
  const [aberto, setAberto] = useState(false)
  const timer = useRef(null)
  useEffect(() => {
    supabase
      .from('fichas_token')
      .select('dados')
      .eq('personagem_id', p.id)
      .maybeSingle()
      .then(({ data }) => setT({ ...padrao(p), ...(data?.dados || {}) }))
  }, [p.id])
  const gravar = (n) => {
    setT(n)
    setEstado('Salvando…')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const { error } = await supabase
        .from('fichas_token')
        .upsert({ personagem_id: p.id, mesa_id: mesa, dados: n, atualizado_em: new Date().toISOString() })
      setEstado(error ? 'Não salvou: ' + error.message : 'Salvo ✓')
    }, 500)
  }
  const imagem = async (campo, f, w, h) => {
    if (!f) return
    setEstado('Preparando imagem…')
    gravar({ ...t, [campo]: await reduzirImagem(f, w, h, 0.86) })
  }
  const muda = (i, k, v) => gravar({ ...t, campos: t.campos.map((c, j) => (j === i ? { ...c, [k]: v } : c)) })
  if (!t) return null
  return (
    <section className="tok-ficha corte">
      <button className="tok-topo" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <b className="kj carimbo">域</b>
        <span>
          <b>Token do tabuleiro</b>
          <small>Só você vê. Imagens e o cartão que abre ao clicar no token.</small>
        </span>
        <i aria-hidden="true">{aberto ? '−' : '+'}</i>
      </button>
      {aberto && (
        <div className="tok-corpo">
          <div className="tok-linha">
            <label>
              Lado
              <select value={t.lado} onChange={(e) => gravar({ ...t, lado: e.target.value })}>
                {LADOS.map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Aura na Zona
              <select value={t.aura} onChange={(e) => gravar({ ...t, aura: e.target.value })}>
                {AURAS.map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="tok-imgs">
            {IMAGENS.map(([campo, rot, dica, w, h]) => (
              <div className="tok-img" key={campo}>
                <label className="tok-quadro" aria-label={`Escolher ${rot}`}>
                  {t[campo] ? (
                    <img src={t[campo]} alt="" />
                  ) : campo === 'img' && p.dados?.retrato ? (
                    <img className="fraco" src={p.dados.retrato} alt="" />
                  ) : (
                    <span>+</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      imagem(campo, e.target.files?.[0], w, h)
                      e.target.value = ''
                    }}
                  />
                </label>
                <b>{rot}</b>
                <small className="mute">
                  {campo === 'img' && !t.img ? 'Sem imagem: usa o retrato da ficha' : dica}
                </small>
                {t[campo] && (
                  <button className="btn mini" onClick={() => gravar({ ...t, [campo]: '' })}>
                    Tirar
                  </button>
                )}
              </div>
            ))}
          </div>
          <Enquadrar t={t} retrato={p.dados?.retrato} gravar={gravar} />
          <div className="tok-campos">
            <p className="mute pequeno">
              Cartão do token. Marque <b>revelado</b> pro que os jogadores já sabem; o resto aparece como ???
              até você revelar no tabuleiro.
            </p>
            {t.campos.map((c, i) => (
              <div className="tok-campo" key={c.r}>
                <span className="rot">{c.r}</span>
                {c.r === 'Sobre' ? (
                  <textarea rows={2} value={c.v} onChange={(e) => muda(i, 'v', e.target.value)} />
                ) : (
                  <input value={c.v} onChange={(e) => muda(i, 'v', e.target.value)} />
                )}
                <label className="rev">
                  <input type="checkbox" checked={c.ok} onChange={(e) => muda(i, 'ok', e.target.checked)} />{' '}
                  revelado
                </label>
              </div>
            ))}
          </div>
          <div className="tok-pe">
            <button className="btn pri" onClick={() => levarProTabuleiro(p.id)}>
              <b className="kj">域</b> Pro tabuleiro
            </button>
            <span className="mute pequeno" aria-live="polite">
              {estado}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}

/**
 * Enquadrar o rosto no token pequeno: arrasta a imagem dentro do token e ajusta o zoom.
 * Mesmos números do tabuleiro (fx, fy em % e zm), então fica igual lá.
 */
function Enquadrar({ t, retrato, gravar }) {
  const src = t.rosto || t.img || retrato
  const arr = useRef(null)
  const [v, setV] = useState({ fx: t.fx ?? 50, fy: t.fy ?? 20, zm: t.zm || 1 })
  useEffect(() => {
    setV({ fx: t.fx ?? 50, fy: t.fy ?? 20, zm: t.zm || 1 })
  }, [t.fx, t.fy, t.zm])
  if (!src) return null
  const fim = (n) => gravar({ ...t, ...n })
  const lim = (x) => Math.min(100, Math.max(0, x))
  const estilo = {
    objectPosition: `${v.fx}% ${v.fy}%`,
    transform: `scale(${v.zm})`,
    transformOrigin: `${v.fx}% ${v.fy}%`,
  }
  return (
    <div className="tok-enq">
      <div
        className="tok-prev"
        aria-label="Arraste pra centralizar o rosto no token"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          arr.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!arr.current) return
          const k = 1.2 / v.zm,
            dx = e.clientX - arr.current.x,
            dy = e.clientY - arr.current.y
          arr.current = { x: e.clientX, y: e.clientY }
          setV((o) => ({ ...o, fx: lim(o.fx - dx * k), fy: lim(o.fy - dy * k) }))
        }}
        onPointerUp={() => {
          if (arr.current) {
            arr.current = null
            fim(v)
          }
        }}
      >
        <span className="borda" />
        <span className="foto">
          <img src={src} alt="" draggable="false" style={estilo} />
        </span>
      </div>
      <div className="tok-enq-ctl">
        <b>Rosto no token</b>
        <small className="mute">Arraste a imagem dentro do token pra centralizar o rosto.</small>
        <label>
          Zoom
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={v.zm}
            onChange={(e) => setV({ ...v, zm: +e.target.value })}
            onPointerUp={() => fim(v)}
            onKeyUp={() => fim(v)}
            onBlur={() => fim(v)}
          />
        </label>
        <button
          className="btn mini"
          onClick={() => {
            const n = { fx: 50, fy: 20, zm: 1 }
            setV(n)
            fim(n)
          }}
        >
          Voltar ao padrão
        </button>
      </div>
    </div>
  )
}
