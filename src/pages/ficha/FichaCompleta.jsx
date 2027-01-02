/**
 * Ficha principal do feiticeiro (depois da criação).
 * Web: 3 colunas (perícias | arte | vida e habilidades). Celular: uma coluna, com PV/EA fixos no topo.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ATRIBUTOS, DADOS, PERICIAS, md } from '../../data/regras'
import { AJUSTE_PADRAO, estiloRetrato } from '../../lib/retrato'
import { useSessao } from '../../lib/sessao'
import BlocoGolpes from './Golpes'
import { HandoutsRecebidos } from '../../components/Handout'

/** Cor de cada raridade de técnica (comum → lendária). */
const RARIDADE = ['#a9a6b2', '#4cc76a', '#3f8cff', '#b05cff', '#f5c242']
/** condições que o jogador marca na mão. Sangrando acumula de 1 a 3 (Garra de Tigre). */
const CONDICOES = [
  'No chão',
  'Atordoado',
  'Sangrando',
  'Lento',
  'Cego',
  'Surdo',
  'Zonzo',
  'Agarrado',
  'Afastado',
  'Ferida Grave',
]

let estilosCache = null
/** Carrega `styles.json` uma vez e guarda em memória. */
const useEstilos = () => {
  const [e, setE] = useState(estilosCache)
  useEffect(() => {
    if (!estilosCache)
      fetch('/data/styles.json')
        .then((r) => r.json())
        .then((j) => {
          estilosCache = j
          setE(j)
        })
        .catch(() => setE([]))
  }, [])
  return e
}

/** diminui a imagem no celular antes de salvar (vai dentro da ficha, então precisa ser leve) */
const reduzir = (arquivo) =>
  new Promise((ok, erro) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 900 / img.height, 700 / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      ok(c.toDataURL('image/webp', 0.82))
    }
    img.onerror = erro
    img.src = URL.createObjectURL(arquivo)
  })

/**
 * Ficha completa do feiticeiro (depois da criação).
 *
 * @param {{p: object, salvar: Function, estado: string}} props `salvar(patch)` mescla em `dados`;
 *   `estado` é o texto "Salvo ✓" / "Salvando…".
 */
export default function FichaCompleta({ p, salvar, estado }) {
  const d = p.dados || {}
  const r = d.roleta?.resumo || {}
  const estilos = useEstilos()
  const { perfil } = useSessao()
  const mestre = perfil?.papel === 'mestre'
  const pv = d.pvAtual ?? d.pv ?? 0,
    ea = d.eaAtual ?? d.ea ?? 0
  const muda = (k, max) => (v) => salvar({ [k]: Math.max(0, Math.min(max, v)) })
  const mudaPV = muda('pvAtual', d.pv || 0),
    mudaEA = muda('eaAtual', d.ea || 0)

  // habilidades do estilo: a de nível 1 escolhida na criação + as compradas depois (d.habilidades)
  const st = estilos?.find((s) => s.name === d.estilo?.nome)
  const habs = []
  if (st && d.estilo?.caminho != null) {
    const lista = [{ estilo: d.estilo.nome, caminho: d.estilo.caminho, lv: 1 }, ...(d.habilidades || [])]
    lista.forEach((h) => {
      const e = estilos.find((s) => s.name === (h.estilo || d.estilo.nome)),
        c = e?.paths[h.caminho],
        n = c?.nodes.find((x) => x.lv === h.lv)
      if (n)
        habs.push({
          ...n,
          caminho: (e.name !== d.estilo.nome ? e.name + ' · ' : '') + c.name.replace(/\s*\(.*\)/, ''),
        })
    })
  }

  return (
    <div className="fc">
      <BarraFixa nome={p.nome} pv={pv} pvMax={d.pv} ea={ea} eaMax={d.ea} mudaPV={mudaPV} mudaEA={mudaEA} />

      <header className="fc-cab">
        <h1 className="fc-nome">{p.nome}</h1>
        <div className="fc-tags">
          {r.origem && (
            <span className="tag">
              <i className="kj">{r.origem.kj}</i>
              {r.origem.nome}
            </span>
          )}
          {d.estilo?.nome && (
            <span className="tag">
              <i className="kj">{d.estilo.kj}</i>
              {d.estilo.nome}
            </span>
          )}
          <span className="fc-estado mute">{estado}</span>
        </div>
        {d.conceito && <p className="fc-conceito">{d.conceito}</p>}
      </header>

      <Retrato d={d} salvar={salvar} nome={p.nome} />

      <div className="fc-esq">
        <section className="fc-atr" aria-label="Atributos">
          <h2 className="fc-sec">
            <span>Atributos</span>
          </h2>
          <ol>
            {ATRIBUTOS.map((a, i) => (
              <li key={a.id}>
                <span className="kj">{a.kj}</span>
                <span className="nm">{a.nome}</span>
                <b className="selo">{r.rc && i === 5 ? '—' : DADOS[d.atributos?.[i] ?? 0]}</b>
              </li>
            ))}
          </ol>
        </section>

        <Pericias d={d} r={r} />
      </div>

      <div className="fc-lado">
        <section className="fc-vida" aria-label="Vida e energia">
          <Medidor rot="PV" cor="var(--pv)" atual={pv} max={d.pv || 0} muda={mudaPV} />
          <Medidor
            rot="EA"
            cor="var(--ea)"
            atual={ea}
            max={d.ea || 0}
            muda={mudaEA}
            extra={
              r.rc ? (
                'Restrição Celestial: sem EA'
              ) : (
                <>
                  Vazão <b>{d.vazao ?? r.vazao ?? 0}</b> por turno
                </>
              )
            }
          />
          <Estado d={d} pv={pv} salvar={salvar} />
        </section>

        <section className="fc-hab" aria-label="Técnica e habilidades">
          <h2 className="fc-sec">
            <span>Técnica e habilidades</span>
          </h2>
          {d.tecnica && (
            <article className="bloco tecnica" style={{ '--cor': RARIDADE[d.tecnica.r ?? 0] }}>
              <h3>
                <i className="kj">{d.tecnica.kj}</i>
                {d.tecnica.nome}
                <small>{d.tecnica.raridade}</small>
              </h3>
              <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(d.tecnica.desc) }} />
              {d.tecnica.uso && d.tecnica.nome !== 'Restrição Celestial' && (
                <p
                  className="tec-uso"
                  data-glossario=""
                  dangerouslySetInnerHTML={{ __html: md(d.tecnica.uso) }}
                />
              )}
              {d.tecnica.nome !== 'Restrição Celestial' && (
                <BlocoGolpes d={d} salvar={salvar} mestre={mestre} />
              )}
            </article>
          )}
          <ExtrasArvore d={d} />
          {habs.map((h) => (
            <article className="bloco" key={h.name}>
              <h3>
                {h.name}
                <small>
                  {h.caminho} · Nv {h.lv}
                </small>
              </h3>
              <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(h.fx) }} />
            </article>
          ))}
          {!estilos && <p className="mute">Carregando habilidades…</p>}
          <Link className="btn arvore-bt" to={`/ficha/${p.id}/arvore`}>
            <b className="kj">拳</b> Minha árvore{' '}
            <span>
              Pontos de Treino <b>{d.pontosTreino ?? 0}</b>
            </span>
          </Link>
        </section>
      </div>

      <HandoutsRecebidos />
      <Inventario d={d} salvar={salvar} />
    </div>
  )
}

/** No celular, PV e EA ficam sempre visíveis no topo */
function BarraFixa({ nome, pv, pvMax, ea, eaMax, mudaPV, mudaEA }) {
  return (
    <div className="fc-barra" aria-label="PV e EA">
      <b className="nm">{nome}</b>
      <a className="mini tab" href="/ferramentas/zonas.html?ver" aria-label="Abrir o tabuleiro">
        <b className="kj">域</b>
        <span>Tabuleiro</span>
      </a>
      <span className="mini pv">
        <button aria-label="Tirar 1 PV" onClick={() => mudaPV(pv - 1)}>
          −
        </button>
        <span>
          PV <b>{pv}</b>/{pvMax}
        </span>
        <button aria-label="Somar 1 PV" onClick={() => mudaPV(pv + 1)}>
          +
        </button>
      </span>
      <span className="mini ea">
        <button aria-label="Tirar 1 EA" onClick={() => mudaEA(ea - 1)}>
          −
        </button>
        <span>
          EA <b>{ea}</b>/{eaMax}
        </span>
        <button aria-label="Somar 1 EA" onClick={() => mudaEA(ea + 1)}>
          +
        </button>
      </span>
    </div>
  )
}

/** Quadradinhos: tocar num quadrado marca até ali. Botões − e + mudam de 1 em 1. */
function Medidor({ rot, cor, atual, max, muda, extra }) {
  return (
    <div className="medidor" style={{ '--cor': cor }}>
      <div className="lin">
        <b className="rot">{rot}</b>
        <span className="num">
          <b>{atual}</b>/{max}
        </span>
        <span className="bts">
          <button className="btn mini" aria-label={`Tirar 1 ${rot}`} onClick={() => muda(atual - 1)}>
            −
          </button>
          <button className="btn mini" aria-label={`Somar 1 ${rot}`} onClick={() => muda(atual + 1)}>
            +
          </button>
          <button
            className="btn mini encher"
            title={`Encher ${rot}`}
            aria-label={`Encher ${rot}`}
            onClick={() => muda(max)}
          >
            Encher
          </button>
        </span>
      </div>
      {max > 0 && (
        <div className="caixas" role="group" aria-label={`${rot}: ${atual} de ${max}`}>
          {Array.from({ length: max }, (_, i) => (
            <button
              key={i}
              className={i < atual ? 'cheia' : ''}
              aria-label={`${rot} ${i + 1}`}
              onClick={() => muda(i + 1 === atual ? i : i + 1)}
            />
          ))}
        </div>
      )}
      {extra && <small className="mute">{extra}</small>}
    </div>
  )
}

/** Ferido e Morrendo aparecem sozinhos pelos PV; as outras condições o jogador marca */
function Estado({ d, pv, salvar }) {
  const cond = d.cond || {}
  const caido = d.caido || { s: 0, f: 0 }
  const ferido = pv > 0 && pv <= (d.pv || 0) / 2
  const [add, setAdd] = useState(false)
  const ativas = CONDICOES.filter((c) => cond[c])
  const tirar = (c) => {
    const n = { ...cond }
    delete n[c]
    salvar({ cond: n })
  }
  const marcar = (c) => {
    const n = { ...cond }
    if (c === 'Sangrando') {
      const v = (+n[c] || 0) + 1
      if (v > 3) delete n[c]
      else n[c] = v
    } else if (n[c]) delete n[c]
    else n[c] = true
    salvar({ cond: n })
  }
  const teste = (k, v) => salvar({ caido: { ...caido, [k]: caido[k] === v ? v - 1 : v } })
  return (
    <div className="estado">
      {(ferido || pv === 0) && (
        <p
          className="auto"
          data-glossario=""
          dangerouslySetInnerHTML={{
            __html:
              pv === 0
                ? 'Você está <b>Morrendo</b>. Teste de Vigor + Garra a cada rodada (Normal 7): 3 sucessos estabiliza, 3 falhas morre.'
                : 'Você está <b>Ferido</b>: entra em Momento de Pressão.',
          }}
        />
      )}
      {pv === 0 && (
        <div className="caido">
          {[
            ['s', 'Sucessos'],
            ['f', 'Falhas'],
          ].map(([k, t]) => (
            <span key={k} className={k}>
              {t}
              {[1, 2, 3].map((v) => (
                <button
                  key={v}
                  className={caido[k] >= v ? 'on' : ''}
                  aria-label={`${t}: ${v}`}
                  onClick={() => teste(k, v)}
                />
              ))}
            </span>
          ))}
        </div>
      )}
      <div className="conds" aria-label="Condições">
        {!ativas.length && <span className="mute pequeno">Nenhuma condição.</span>}
        {ativas.map((c) => (
          <span key={c} className="cond on">
            <span className="cn" data-termo={c} tabIndex={0}>
              {c}
              {c === 'Sangrando' ? ` ${cond[c]}` : ''}
            </span>
            <button className="x" aria-label={`Tirar ${c}`} onClick={() => tirar(c)}>
              ×
            </button>
          </span>
        ))}
        <button className="cond add" aria-expanded={add} onClick={() => setAdd(!add)}>
          {add ? 'Pronto' : '+ condição'}
        </button>
      </div>
      {add && (
        <div className="conds-add" aria-label="Adicionar condição">
          {CONDICOES.map((c) => (
            <button
              key={c}
              className={'cond' + (cond[c] ? ' on' : '')}
              aria-pressed={!!cond[c]}
              onClick={() => marcar(c)}
            >
              {c}
              {c === 'Sangrando' ? (cond[c] ? ` ${cond[c]} (+1)` : '') : ''}
            </button>
          ))}
          <small className="mute">Toque pra marcar ou desmarcar. Sangrando sobe até 3.</small>
        </div>
      )}
    </div>
  )
}

/** Retrato em moldura de foto colada: trocar, ajustar o enquadramento (arrastar e zoom) e tirar. */
function Retrato({ d, salvar, nome }) {
  const inp = useRef(null)
  const [erro, setErro] = useState('')
  const [ajustando, setAjustando] = useState(false)
  const [aj, setAj] = useState({ ...AJUSTE_PADRAO, ...(d.retratoAjuste || {}) })
  const arrasto = useRef(null)
  useEffect(() => {
    if (!ajustando) setAj({ ...AJUSTE_PADRAO, ...(d.retratoAjuste || {}) })
  }, [d.retratoAjuste, ajustando])
  const escolher = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setErro('')
      salvar({ retrato: await reduzir(f), retratoAjuste: AJUSTE_PADRAO })
      setAjustando(true)
    } catch {
      setErro('Não deu pra abrir essa imagem.')
    }
  }
  const guardar = (n) => {
    setAj(n)
    salvar({ retratoAjuste: n })
  }
  const desce = (e) => {
    if (!ajustando) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect()
    arrasto.current = { x: e.clientX, y: e.clientY, a: aj, w: r.width, h: r.height }
  }
  const move = (e) => {
    const g = arrasto.current
    if (!g) return
    const lim = (v) => Math.max(-80, Math.min(80, Math.round(v * 10) / 10))
    setAj({
      ...g.a,
      x: lim(g.a.x + (((e.clientX - g.x) / g.w) * 100) / g.a.z),
      y: lim(g.a.y + (((e.clientY - g.y) / g.h) * 100) / g.a.z),
    })
  }
  const sobe = () => {
    if (arrasto.current) {
      arrasto.current = null
      salvar({ retratoAjuste: aj })
    }
  }
  return (
    <figure className={'fc-arte' + (d.retrato ? '' : ' vazia') + (ajustando ? ' ajustando' : '')}>
      <div className="foto">
        <div
          className="miolo"
          onPointerDown={desce}
          onPointerMove={move}
          onPointerUp={sobe}
          onPointerCancel={sobe}
        >
          {d.retrato ? (
            <img src={d.retrato} alt="" draggable="false" style={estiloRetrato(aj)} />
          ) : (
            <span className="kj fundo" aria-hidden="true">
              {d.tecnica?.kj || '呪'}
            </span>
          )}
        </div>
        <p className="legenda">{nome} · 1989</p>
        <i className="fita f1" aria-hidden="true" />
        <i className="fita f2" aria-hidden="true" />
      </div>
      {ajustando ? (
        <figcaption className="ajuste">
          <span className="mute pequeno">Arraste a imagem pra posicionar</span>
          <label className="zoom">
            Zoom
            <input
              type="range"
              min="0.6"
              max="2.5"
              step="0.05"
              value={aj.z}
              onChange={(e) => guardar({ ...aj, z: +e.target.value })}
            />
          </label>
          <span className="bts">
            <button className="btn mini" onClick={() => guardar(AJUSTE_PADRAO)}>
              Centralizar
            </button>
            <button
              className="btn mini pri"
              onClick={() => {
                salvar({ retratoAjuste: aj })
                setAjustando(false)
              }}
            >
              Pronto
            </button>
          </span>
        </figcaption>
      ) : (
        <figcaption>
          <button className="btn mini" onClick={() => inp.current.click()}>
            {d.retrato ? 'Trocar' : 'Pôr imagem do personagem'}
          </button>
          {d.retrato && (
            <button className="btn mini" onClick={() => setAjustando(true)}>
              Ajustar
            </button>
          )}
          {d.retrato && (
            <button
              className="btn mini perigo"
              onClick={() => salvar({ retrato: null, retratoAjuste: null })}
            >
              Tirar
            </button>
          )}
          {erro && <span className="erro">{erro}</span>}
        </figcaption>
      )}
      <input ref={inp} type="file" accept="image/*" hidden onChange={escolher} />
    </figure>
  )
}

/** Inventário: arma do estilo, itens e anotações livres. */
function Inventario({ d, salvar }) {
  const [novo, setNovo] = useState('')
  const inv = d.inventario || []
  const add = (e) => {
    e.preventDefault()
    const t = novo.trim()
    if (!t) return
    salvar({ inventario: [...inv, t] })
    setNovo('')
  }
  return (
    <section className="fc-inv" aria-label="Inventário">
      <h2 className="fc-sec">
        <span>Inventário</span>
      </h2>
      <ul>
        <li>
          <span>Uniforme do Colégio</span>
        </li>
        {d.equip?.arma && (
          <li>
            <span>{d.equip.arma}</span>
            <small className="mute">arma</small>
          </li>
        )}
        {d.equip?.item && (
          <li>
            <span>{d.equip.item}</span>
            <small className="mute">item pessoal</small>
          </li>
        )}
        {inv.map((t, i) => (
          <li key={i}>
            <span>{t}</span>
            <button
              className="x"
              aria-label={`Tirar ${t}`}
              onClick={() => salvar({ inventario: inv.filter((_, j) => j !== i) })}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form className="add" onSubmit={add}>
        <input
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          placeholder="Novo item"
          aria-label="Novo item"
        />
        <button className="btn mini" disabled={!novo.trim()}>
          Pôr
        </button>
      </form>
      <label className="notas">
        Anotações
        <textarea
          value={d.notas || ''}
          onChange={(e) => salvar({ notas: e.target.value })}
          rows={4}
          placeholder="Pistas, nomes, dívidas…"
        />
      </label>
    </section>
  )
}

/** Lista de perícias com o dado de cada uma e o atributo que acompanha no teste. */
function Pericias({ d, r }) {
  return (
    <section className="fc-per" aria-label="Perícias">
      <h2 className="fc-sec">
        <span>Perícias</span>
      </h2>
      <p className="per-dica mute">
        Teste: role os dois dados e some. Fácil 4 · Normal 7 · Difícil 10 · Muito difícil 13 · Lendário 16.
      </p>
      <ul>
        {[...PERICIAS]
          .sort((a, b) => a.nome.localeCompare(b.nome))
          .map((pe) => {
            const nv = d.pericias?.[pe.nome] ?? 0,
              ai = ATRIBUTOS.findIndex((a) => a.id === pe.at)
            const semEA = r.rc && pe.at === 'ea'
            return (
              <li key={pe.nome} className={nv ? 'treinada' : ''}>
                <span className="nm">{pe.nome}</span>
                <b className="dp">{DADOS[nv]}</b>
                <span className="mais">+</span>
                <span className="da" title={ATRIBUTOS[ai].nome}>
                  <i className="ab">{ATRIBUTOS[ai].ab}</i>
                  {semEA ? '—' : DADOS[d.atributos?.[ai] ?? 0]}
                </span>
              </li>
            )
          })}
      </ul>
    </section>
  )
}

/** habilidades das árvores de Energia e da Técnica que o personagem já aprendeu */
let energiaCache = null
function ExtrasArvore({ d }) {
  const [en, setEn] = useState(energiaCache)
  useEffect(() => {
    if (!energiaCache && d.energia && Object.keys(d.energia).length)
      fetch('/data/energia.json')
        .then((r) => r.json())
        .then((j) => {
          energiaCache = j
          setEn(j)
        })
  }, [d.energia])
  const lista = []
  if (en && d.energia) {
    const anda = (no, raiz, nv) => {
      if (d.energia[no.id])
        lista.push({
          k: no.id,
          nome: no.nome,
          sub: `Energia · ${raiz.nome} · Nv ${nv}`,
          fx: no.fx,
          cor: raiz.cor,
        })
      ;(no.filhos || []).forEach((f) => anda(f, raiz, nv + 1))
    }
    en.raizes.forEach((r) => anda(r.no, r, 1))
  }
  Object.entries(d.tecArvore || {}).forEach(([lv, v]) => {
    const op = (d.tecnica?.arvore || []).find((x) => x.lv === +lv)?.op?.[v.op]
    if (op)
      lista.push({
        k: 't' + lv,
        nome: op.nome,
        sub: `Técnica · Nv ${lv}`,
        fx: op.fx || '',
        cor: 'var(--regra)',
      })
  })
  return lista.map((h) => (
    <article className="bloco" key={h.k} style={{ borderLeftColor: h.cor }}>
      <h3>
        {h.nome}
        <small>{h.sub}</small>
      </h3>
      <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(h.fx) }} />
    </article>
  ))
}
