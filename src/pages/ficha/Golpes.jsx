/**
 * Técnica livre: o jogador monta o uso da técnica com peças (cada peça = 1 EA), limitado pela Maestria.
 * Pode salvar como golpe nomeado (custa 1 EA a menos, mínimo 1). Quantos golpes nomeados: pelo Grau de feiticeiro.
 * Regras no vault: Sistema/Técnica Livre.md
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { md } from '../../data/regras'

export const EFEITOS = [
  { id: 'dano', nome: 'Dano', txt: 'o dado da técnica + metade da EA' },
  { id: 'cond', nome: 'Condição', txt: 'aplica uma condição (Zonzo, Lento, No chão...)' },
  { id: 'zona', nome: 'Traço de zona', txt: 'cria ou tira um traço da zona (Paredes, Instável...)' },
  { id: 'mover', nome: 'Mover', txt: 'move alguém (ou você) uma zona' },
  { id: 'suporte', nome: 'Suporte', txt: 'ajuda um aliado (vantagem, cura pequena, proteção)' },
]
export const PECAS = [
  { id: 'longe', nome: 'Longe', txt: 'fora da sua zona' },
  { id: 'varios', nome: 'Vários', txt: 'mais de um alvo, ou a zona inteira' },
  { id: 'dura', nome: 'Dura', txt: 'vale até o fim da cena' },
  { id: 'outro', nome: 'Outro efeito', txt: 'um segundo efeito junto', efeito: true },
  { id: 'forte', nome: 'Mais forte', txt: '+1d4 no dano ou no efeito', repete: true },
]
export const GRAUS = ['4º grau', '3º grau', '2º grau', 'Semi-1º grau', '1º grau', 'Grau Especial']
export const LIMITE_GOLPES = [2, 3, 4, 5, 6, 8]
export const DIF = ['—', 7, 7, 10, 13, 16]

export const maestriaDe = (d) => Math.max(1, Math.min(5, d.maestria || 1))
export const dadoDaTecnica = (m) => (m >= 5 ? 'd10' : m >= 3 ? 'd8' : 'd6')
export const limiteGolpes = (d) => LIMITE_GOLPES[Math.max(0, GRAUS.indexOf(d.grau || GRAUS[0]))]

/** peças de um golpe → números da mesa */
export const contar = (g) =>
  1 + ['longe', 'varios', 'dura'].filter((k) => g[k]).length + (g.outro ? 1 : 0) + (g.forte || 0)
export const resumo = (g, nomeado) => {
  const n = contar(g)
  return { pecas: n, ea: nomeado ? Math.max(1, n - 1) : n, acoes: n >= 3 ? 2 : 1, dif: DIF[Math.min(5, n)] }
}
const nomeEf = (id) => EFEITOS.find((e) => e.id === id)?.nome || ''
export const textoGolpe = (g) =>
  [
    nomeEf(g.efeito),
    g.outro && '+ ' + nomeEf(g.outro),
    g.longe && 'longe',
    g.varios && 'vários',
    g.dura && 'dura a cena',
    g.forte && `+${g.forte}d4`,
  ]
    .filter(Boolean)
    .join(' · ')

/**
 * Posição do encaixe (furo/dente) entre a peça `k` e a próxima, de 24% a 74% da borda.
 * Depende de `giro`, que muda a cada peça posta ou tirada: os encaixes trocam de lugar quando a
 * tábua muda, como peças de quebra-cabeça de verdade (nunca no meio certinho).
 */
const encaixe = (giro, k) => 24 + (((giro + 3) * 37 + k * 53 + ((giro * k) % 7) * 11) % 50)
/** Formato de cada peça: 4 recortes assimétricos que se alternam (ver `.f0`…`.f3` no CSS). */
const forma = (giro, k) => 'f' + ((giro + k * 3) % 4)

const VAZIO = {
  efeito: 'dano',
  longe: false,
  varios: false,
  dura: false,
  outro: null,
  forte: 0,
  desc: '',
  nome: '',
}

/**
 * Bloco de golpes dentro do cartão da técnica: Maestria, grau, golpes nomeados e o botão de montar.
 *
 * @param {{d: object, salvar: Function, mestre: boolean}} props `d` são os dados da ficha.
 */
export default function BlocoGolpes({ d, salvar, mestre }) {
  const [aberto, setAberto] = useState(null) // null | { golpe, i }
  const golpes = d.golpes || []
  const m = maestriaDe(d),
    lim = limiteGolpes(d)
  return (
    <div className="golpes">
      <div className="golpes-cab">
        <span className="mute">
          Maestria <b>{m}</b> · até <b>{m}</b> {m > 1 ? 'peças' : 'peça'} · dado da técnica{' '}
          <b>{dadoDaTecnica(m)}</b>
        </span>
        {mestre ? (
          <label className="grau-sel">
            Grau{' '}
            <select value={d.grau || GRAUS[0]} onChange={(e) => salvar({ grau: e.target.value })}>
              {GRAUS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        ) : (
          <span className="mute">
            {d.grau || GRAUS[0]} · golpes{' '}
            <b>
              {golpes.length}/{lim}
            </b>
          </span>
        )}
      </div>
      {golpes.map((g, i) => {
        const r = resumo(g, true)
        return (
          <button key={i} className="golpe-item" onClick={() => setAberto({ golpe: g, i })}>
            <b>{g.nome}</b>
            <span className="gi-custo">
              {r.ea} EA · {r.acoes} {r.acoes > 1 ? 'ações' : 'ação'}
            </span>
            <small>{textoGolpe(g)}</small>
          </button>
        )
      })}
      <button className="btn montar" onClick={() => setAberto({ golpe: { ...VAZIO }, i: null })}>
        ✦ Montar golpe
      </button>
      {/* portal: o bloco da técnica tem recorte (clip-path), que cortaria o pop-up */}
      {aberto &&
        createPortal(
          <Construtor
            inicial={aberto.golpe}
            indice={aberto.i}
            d={d}
            salvar={salvar}
            fechar={() => setAberto(null)}
          />,
          document.body,
        )}
    </div>
  )
}

/**
 * Pop-up de montar golpe: peças como encaixes de quebra-cabeça, limitadas pela Maestria.
 *
 * @param {{inicial: object, indice: number|null, d: object, salvar: Function, fechar: Function}} props
 *   `indice` é a posição do golpe nomeado sendo editado, ou `null` para um golpe novo.
 */
function Construtor({ inicial, indice, d, salvar, fechar }) {
  const [g, setG] = useState(inicial)
  const [nomeando, setNomeando] = useState(false)
  const [giro, setGiro] = useState(0)
  /** Estilo de encaixe da peça na posição `k` da tábua (furo em cima/à esquerda, dente embaixo/à direita). */
  const junta = (k) => ({
    '--jin': k > 0 ? encaixe(giro, k - 1) + '%' : '50%',
    '--jout': encaixe(giro, k) + '%',
  })
  const m = maestriaDe(d),
    golpes = d.golpes || [],
    lim = limiteGolpes(d)
  const n = contar(g),
    cheio = n >= m
  const r = resumo(g, false),
    rn = resumo(g, true)
  const muda = (p) => setG((x) => ({ ...x, ...p }))
  const podeSalvar = indice != null || golpes.length < lim
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && fechar()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [fechar])

  const tem = (p) => (p.id === 'forte' ? g.forte > 0 : p.id === 'outro' ? !!g.outro : g[p.id])
  const por = (p) => {
    if (cheio) return
    setGiro((x) => x + 1)
    if (p.id === 'forte') muda({ forte: g.forte + 1 })
    else if (p.id === 'outro') muda({ outro: EFEITOS.find((e) => e.id !== g.efeito).id })
    else muda({ [p.id]: true })
  }
  const tira = (id) => {
    setGiro((x) => x + 1)
    if (id === 'forte') muda({ forte: Math.max(0, g.forte - 1) })
    else if (id === 'outro') muda({ outro: null })
    else muda({ [id]: false })
  }
  // Arrastar peças (mouse ou dedo): da bandeja pra tábua encaixa, da tábua pra fora tira.
  // Um toque sem arrastar continua funcionando como clique.
  const tabua = useRef(null)
  const [arrasto, setArrasto] = useState(null)
  const sobreTabua = (x, y) => {
    const b = tabua.current?.getBoundingClientRect()
    return !!b && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom
  }
  const pegar = (e, p, origem) => {
    if (e.button > 0) return
    const ini = { x: e.clientX, y: e.clientY }
    let andou = false
    const alvo = e.currentTarget
    // a peça sobe do ponto onde foi pega, com o mesmo tamanho, em vez de pular pro centro do dedo
    const caixa = alvo.getBoundingClientRect()
    const pega = { dx: e.clientX - caixa.left, dy: e.clientY - caixa.top, w: caixa.width, h: caixa.height }
    alvo.setPointerCapture?.(e.pointerId)
    // reforço pro Safari antigo, que às vezes rola a tela mesmo com touch-action: none
    const segura = (ev) => andou && ev.cancelable && ev.preventDefault()
    document.addEventListener('touchmove', segura, { passive: false })
    const mover = (ev) => {
      if (!andou && Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) < 8) return
      andou = true
      setArrasto({
        p,
        origem,
        pega,
        x: ev.clientX,
        y: ev.clientY,
        dentro: sobreTabua(ev.clientX, ev.clientY),
      })
    }
    const soltar = (ev) => {
      document.removeEventListener('touchmove', segura)
      alvo.removeEventListener('pointermove', mover)
      alvo.removeEventListener('pointerup', soltar)
      alvo.removeEventListener('pointercancel', soltar)
      setArrasto(null)
      if (ev.type === 'pointercancel') return
      const dentro = sobreTabua(ev.clientX, ev.clientY)
      if (origem === 'bandeja' && (!andou || dentro)) por(p)
      if (origem === 'tabua' && andou && !dentro) tira(p.id)
    }
    alvo.addEventListener('pointermove', mover)
    alvo.addEventListener('pointerup', soltar)
    alvo.addEventListener('pointercancel', soltar)
  }

  const encaixadas = [
    ...['longe', 'varios', 'dura'].filter((k) => g[k]).map((k) => PECAS.find((p) => p.id === k)),
    ...(g.outro ? [PECAS.find((p) => p.id === 'outro')] : []),
    ...Array.from({ length: g.forte }, () => PECAS.find((p) => p.id === 'forte')),
  ]
  const gravar = () => {
    const nome = g.nome.trim()
    if (!nome) return
    const lista = [...golpes]
    const novo = { ...g, nome }
    if (indice != null) lista[indice] = novo
    else lista.push(novo)
    salvar({ golpes: lista })
    fechar()
  }
  const apagar = () => {
    const lista = golpes.filter((_, i) => i !== indice)
    salvar({ golpes: lista })
    fechar()
  }

  return (
    <div className="modal-fundo" onClick={fechar}>
      <section
        className="modal corte construtor"
        role="dialog"
        aria-label="Montar golpe"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="fechar-modal btn" onClick={fechar} aria-label="Fechar">
          ×
        </button>
        <h2 className="tit">
          <b className="kj carimbo">{d.tecnica?.kj || '術'}</b> Montar golpe
        </h2>
        <p className="mute pequeno">
          Cada peça custa <b>1 EA</b>. Sua <b>Maestria {m}</b> deixa encaixar até <b>{m}</b>{' '}
          {m > 1 ? 'peças' : 'peça'}.
        </p>

        <div
          ref={tabua}
          className={`tabua ${arrasto?.origem === 'bandeja' && arrasto.dentro ? 'recebe' : ''}`}
          aria-label={`Peças encaixadas: ${n} de ${m}`}
        >
          <div className={`peca ef ${forma(giro, 0)}`} style={junta(0)}>
            <i className="pf" />
            <span className="pn">Efeito</span>
            <select
              value={g.efeito}
              onChange={(e) =>
                muda({ efeito: e.target.value, outro: g.outro === e.target.value ? null : g.outro })
              }
              aria-label="Efeito principal"
            >
              {EFEITOS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </div>
          {encaixadas.map((p, i) => (
            <div
              key={p.id + i}
              className={`peca p-${p.id} ${forma(giro, i + 1)} ${arrasto?.origem === 'tabua' && arrasto.p === p ? 'saindo' : ''}`}
              style={junta(i + 1)}
              onPointerDown={(e) => !e.target.closest('select, button') && pegar(e, p, 'tabua')}
            >
              <i className="pf" />
              <span className="pn">{p.nome}</span>
              {p.efeito ? (
                <select
                  value={g.outro}
                  onChange={(e) => muda({ outro: e.target.value })}
                  aria-label="Segundo efeito"
                >
                  {EFEITOS.filter((e) => e.id !== g.efeito).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              ) : (
                <small>{p.txt}</small>
              )}
              <button className="tira" onClick={() => tira(p.id)} aria-label={`Tirar ${p.nome}`}>
                ×
              </button>
            </div>
          ))}
          {Array.from({ length: Math.max(0, m - n) }, (_, i) => (
            <div
              key={'v' + i}
              className={`peca vazia ${forma(giro, n + i)}`}
              style={junta(n + i)}
              aria-hidden="true"
            />
          ))}
        </div>

        <div className="bandeja" aria-label="Peças pra encaixar">
          {PECAS.map((p, k) => {
            const off = cheio || (!p.repete && tem(p))
            return (
              <button
                key={p.id}
                className={`peca solta p-${p.id} f${(k * 3 + 1) % 4} ${arrasto?.origem === 'bandeja' && arrasto.p === p ? 'saindo' : ''}`}
                style={{ '--jin': 30 + ((k * 23) % 40) + '%', '--jout': 28 + ((k * 31 + 17) % 44) + '%' }}
                disabled={off}
                onPointerDown={(e) => pegar(e, p, 'bandeja')}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), por(p))}
              >
                <i className="pf" />
                <span className="pn">+ {p.nome}</span>
                <small>{p.txt}</small>
              </button>
            )
          })}
        </div>
        <p className="mute pequeno dica-arrastar">
          Arraste uma peça pra tábua (ou toque nela). Pra tirar, arraste pra fora ou toque no ×.
        </p>
        {arrasto &&
          createPortal(
            <div
              className={`peca fantasma p-${arrasto.p.id} f2`}
              style={{
                left: arrasto.x - arrasto.pega.dx,
                top: arrasto.y - arrasto.pega.dy,
                width: arrasto.pega.w,
                minHeight: arrasto.pega.h,
                transformOrigin: `${arrasto.pega.dx}px ${arrasto.pega.dy}px`,
              }}
              aria-hidden="true"
            >
              <i className="pf" />
              <span className="pn">{arrasto.p.nome}</span>
              <small>
                {arrasto.origem === 'tabua' && !arrasto.dentro ? 'solte pra tirar' : arrasto.p.txt}
              </small>
            </div>,
            document.body,
          )}
        {cheio && m < 5 && (
          <p className="aviso-m">
            Encaixes cheios. Mais peças pedem uma Maestria maior (Minha árvore › Técnica).
          </p>
        )}

        <div className="conta">
          <div>
            <small>Custo</small>
            <b>{r.ea} EA</b>
            <span>nomeado: {rn.ea} EA</span>
          </div>
          <div>
            <small>Ações</small>
            <b>{r.acoes}</b>
            <span>{r.acoes > 1 ? 'técnica forte' : 'técnica simples'}</span>
          </div>
          <div>
            <small>Teste</small>
            <b>vs. defesa</b>
            <span>sem alvo: dificuldade {r.dif}</span>
          </div>
        </div>

        <label className="como">
          Como sua técnica faz isso?
          <textarea
            rows={3}
            value={g.desc}
            onChange={(e) => muda({ desc: e.target.value })}
            placeholder="Ex.: desenho uma linha de giz no chão entre nós, e ela vira uma parede."
          />
        </label>
        <p
          className="mute pequeno"
          data-glossario=""
          dangerouslySetInnerHTML={{
            __html: md(
              'Bem explicado e combinando com a técnica: **vantagem** no teste. Forçado: o mestre pode cobrar **+1 peça** ou dizer que sua técnica ainda não faz isso.',
            ),
          }}
        />

        {nomeando ? (
          <div className="nomear">
            <input
              autoFocus
              value={g.nome}
              onChange={(e) => muda({ nome: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && gravar()}
              placeholder="Nome do golpe"
              maxLength={40}
              aria-label="Nome do golpe"
            />
            <button className="btn pri" disabled={!g.nome.trim()} onClick={gravar}>
              Salvar
            </button>
            <button className="btn" onClick={() => setNomeando(false)}>
              Voltar
            </button>
          </div>
        ) : (
          <div className="acoes-c">
            <button className="btn pri" disabled={!podeSalvar} onClick={() => setNomeando(true)}>
              {indice != null ? 'Salvar mudanças' : 'Salvar como golpe'}
            </button>
            {indice != null && (
              <button className="btn perigo" onClick={apagar}>
                Apagar golpe
              </button>
            )}
            <button className="btn" onClick={fechar}>
              {indice != null ? 'Fechar' : 'Usar sem salvar'}
            </button>
            {!podeSalvar && (
              <small className="mute">
                Você já tem {golpes.length} de {lim} golpes nomeados ({d.grau || GRAUS[0]}).
              </small>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
