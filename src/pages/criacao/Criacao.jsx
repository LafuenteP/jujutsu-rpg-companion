import { MIDIA } from '../../lib/midia'
import { calmo } from '../../lib/movimento'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ATRIBUTOS,
  DADOS,
  PERICIAS,
  PASSOS_PERICIA,
  BONUS_SEM_LINHAGEM,
  MAX_PERICIA_CRIACAO,
  ARMAS_POR_ESTILO,
  md,
} from '../../data/regras'

/** Os passos do assistente, na ordem. */
const PASSOS = [
  { id: 'nome', titulo: 'Nome', kj: '名' },
  { id: 'tecnica', titulo: 'Técnica e atributos', kj: '術' },
  { id: 'estilo', titulo: 'Estilo de luta', kj: '拳' },
  { id: 'pericias', titulo: 'Perícias', kj: '技' },
  { id: 'equip', titulo: 'Equipamento', kj: '具' },
  { id: 'revisao', titulo: 'Revisão', kj: '確' },
]
/** Custo acumulado em passos de cada nível de perícia: d4, d6, d8. */
const CUSTO = [0, 1, 2]

/**
 * Assistente de criação de personagem, em passos: nome, técnica (roleta), estilo, perícias,
 * equipamento e revisão.
 *
 * @param {{p: object, salvar: Function, finalizar: Function, estado: string}} props
 */
export default function Criacao({ p, salvar, finalizar, estado }) {
  const d = p.dados || {}
  const c = d.criacao || {}
  const passo = Math.min(c.passo || 0, PASSOS.length - 1)
  const [estilos, setEstilos] = useState(null)
  useEffect(() => {
    fetch('/data/styles.json')
      .then((r) => r.json())
      .then(setEstilos)
  }, [])

  const semLinhagem = d.roleta?.resumo?.origem?.id === 'sem'
  const totalPassos = PASSOS_PERICIA + (semLinhagem ? BONUS_SEM_LINHAGEM : 0)
  const per = d.pericias || {}
  const gastos = Object.values(per).reduce((s, n) => s + CUSTO[n], 0)

  // o que falta pra avançar em cada passo (vazio = pode avançar)
  const falta = useMemo(() => {
    const r = d.roleta?.resumo
    return [
      !p.nome?.trim() || p.nome.trim() === 'Novo feiticeiro' ? 'Escolha um nome pro seu feiticeiro.' : '',
      !r?.tecnica
        ? 'Gire a roleta pra descobrir sua técnica.'
        : !r.travada
          ? 'Toque em "Ficar com esta" pra escolher a técnica.'
          : r.restantes > 0
            ? `Faltam ${r.restantes} ${r.restantes > 1 ? 'pontos' : 'ponto'} de atributo pra gastar.`
            : '',
      !d.estilo?.nome
        ? 'Escolha um estilo de luta.'
        : d.estilo.caminho == null
          ? 'Escolha a habilidade de nível 1.'
          : '',
      totalPassos - gastos > 0
        ? `Gaste ${totalPassos - gastos > 1 ? 'os' : 'o'} ${totalPassos - gastos} ${totalPassos - gastos > 1 ? 'passos que restam' : 'passo que resta'}.`
        : '',
      !d.equip?.arma ? 'Escolha a sua arma.' : '',
      '',
    ]
  }, [p.nome, d, gastos, totalPassos])

  const podeIr = (i) => falta.slice(0, i).every((f) => !f)
  const ir = (i) => {
    if (podeIr(i)) {
      salvar({ criacao: { ...c, passo: i } })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
  const atual = PASSOS[passo]

  return (
    <div className="criacao">
      <nav className="passos" aria-label="Passos da criação">
        <div className="barra">
          <i style={{ width: `${((passo + 1) / PASSOS.length) * 100}%` }} />
        </div>
        <ol>
          {PASSOS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={i === passo ? 'atual' : i < passo || podeIr(i) ? 'feito' : ''}
                onClick={() => ir(i)}
                disabled={!podeIr(i)}
                aria-current={i === passo ? 'step' : undefined}
              >
                <b className="kj">{s.kj}</b>
                <span>{s.titulo}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mute pequeno">
          Passo {passo + 1} de {PASSOS.length} · <span aria-live="polite">{estado}</span>
        </p>
      </nav>

      <section className="passo" aria-labelledby="tit-passo">
        <h1 id="tit-passo" className="tit">
          <b className="kj">{atual.kj}</b> {atual.titulo}
        </h1>
        {atual.id === 'nome' && <PassoNome p={p} salvar={salvar} d={d} />}
        {atual.id === 'tecnica' && <PassoTecnica d={d} salvar={salvar} />}
        {atual.id === 'pericias' && (
          <PassoPericias
            d={d}
            salvar={salvar}
            per={per}
            restam={totalPassos - gastos}
            total={totalPassos}
            semLinhagem={semLinhagem}
            perEstilo={estilos?.find((x) => x.name === d.estilo?.nome)?.per}
          />
        )}
        {atual.id === 'estilo' && <PassoEstilo d={d} salvar={salvar} estilos={estilos} />}
        {atual.id === 'equip' && <PassoEquip d={d} salvar={salvar} />}
        {atual.id === 'revisao' && <PassoRevisao p={p} d={d} estilos={estilos} />}
      </section>

      <div className="acoes-fixas">
        <button className="btn" onClick={() => ir(passo - 1)} disabled={passo === 0}>
          ← Voltar
        </button>
        <p className="falta" aria-live="polite">
          {falta[passo]}
        </p>
        {passo < PASSOS.length - 1 ? (
          <button className="btn pri" onClick={() => ir(passo + 1)} disabled={!!falta[passo]}>
            Próximo →
          </button>
        ) : (
          <button className="btn pri" onClick={finalizar} disabled={!podeIr(PASSOS.length - 1)}>
            Criar feiticeiro
          </button>
        )}
      </div>
    </div>
  )
}

/** Passo 1: nome, conceito e origem do personagem. */
function PassoNome({ p, salvar, d }) {
  return (
    <div className="campos">
      <label>
        Nome do feiticeiro
        <input
          autoFocus
          value={p.nome === 'Novo feiticeiro' ? '' : p.nome || ''}
          onChange={(e) => salvar({}, { nome: e.target.value })}
          placeholder="Ex.: Kenji Morita"
        />
      </label>
      <label>
        Conceito em uma frase <span className="mute">(opcional)</span>
        <input
          value={d.conceito || ''}
          onChange={(e) => salvar({ conceito: e.target.value })}
          placeholder="Ex.: Filho de pescador que vê maldições desde criança"
        />
      </label>
    </div>
  )
}

/** Passo 2: a roleta de técnica inata, embutida (o resultado vem por mensagem e fica salvo na ficha). */
function PassoTecnica({ d, salvar }) {
  const ref = useRef(null)
  const [h, setH] = useState(900)
  const inicial = useRef(d.roleta?.estado || null)
  useEffect(() => {
    const ouvir = (e) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return
      const m = e.data
      if (m?.tipo === 'jj-roleta-pronta')
        ref.current.contentWindow.postMessage(
          { tipo: 'jj-roleta-iniciar', estado: inicial.current },
          location.origin,
        )
      if (m?.tipo === 'jj-altura') setH(Math.max(600, m.h))
      if (m?.tipo === 'jj-roleta') {
        const r = m.resumo
        salvar({
          roleta: { estado: m.estado, resumo: r },
          origem: r.origem?.nome,
          tecnica: r.tecnica,
          atributos: r.atributos,
          pv: r.pv,
          ea: r.ea,
          vazao: r.vazao,
        })
      }
    }
    addEventListener('message', ouvir)
    return () => removeEventListener('message', ouvir)
  }, [])
  return (
    <>
      <p
        className="mute"
        data-glossario=""
        dangerouslySetInnerHTML={{
          __html:
            'Escolha a origem, gire a roleta pra sortear a sua técnica inata (até 4 giros; fique com a que quiser) e gaste todos os pontos de atributo. Eles definem seus PV, sua EA e sua Vazão. Tudo fica salvo na ficha.',
        }}
      />
      <iframe
        ref={ref}
        className="roleta-emb"
        title="Roleta de técnica"
        src="/ferramentas/roleta.html?criacao"
        style={{ height: h }}
      />
    </>
  )
}

/** Passo das perícias: distribui os passos (d4 → d6 → d8), com destaque para a perícia do estilo. */
function PassoPericias({ d, salvar, per, restam, total, semLinhagem, perEstilo }) {
  const muda = (nome, delta) => {
    const atual = per[nome] || 0,
      novo = atual + delta
    if (novo < 0 || novo > MAX_PERICIA_CRIACAO) return
    if (delta > 0 && CUSTO[novo] - CUSTO[atual] > restam) return
    const n = { ...per, [nome]: novo }
    if (!novo) delete n[nome]
    salvar({ pericias: n })
  }
  return (
    <>
      <div className="contador" aria-live="polite">
        Restam <b>{restam}</b> de {total} passos{semLinhagem ? ' (Sem linhagem: +2)' : ''}
      </div>
      <p
        className="mute"
        data-glossario=""
        dangerouslySetInnerHTML={{
          __html:
            'Sem treino, toda perícia é <b>d4</b>. Cada passo de perícia sobe o dado um nível: d6 custa 1, d8 custa 2. Na criação, o máximo é d8. O teste soma o dado do atributo com o da perícia.',
        }}
      />
      {perEstilo && (
        <p className="aviso-estilo">
          Seu estilo, <b>{d.estilo.nome}</b>, ataca com <b>{perEstilo}</b>. Vale treinar essa perícia.
        </p>
      )}
      <div className="grupos">
        {ATRIBUTOS.map((a) => (
          <fieldset key={a.id} className="grupo">
            <legend>
              <b className="kj">{a.kj}</b> {a.nome}{' '}
              <span className="mute">{DADOS[d.atributos?.[ATRIBUTOS.indexOf(a)] ?? 0]}</span>
            </legend>
            {PERICIAS.filter((x) => x.at === a.id).map((x) => {
              const n = per[x.nome] || 0
              return (
                <div key={x.nome} className={'linha' + (x.nome === perEstilo ? ' do-estilo' : '')}>
                  <span>
                    {x.nome}
                    {x.nome === perEstilo && <small className="tag-estilo">seu estilo</small>}
                  </span>
                  <span className="step">
                    <button
                      type="button"
                      onClick={() => muda(x.nome, -1)}
                      disabled={!n}
                      aria-label={`Diminuir ${x.nome}`}
                    >
                      −
                    </button>
                    <output className={n ? 'on' : ''}>{DADOS[n]}</output>
                    <button
                      type="button"
                      onClick={() => muda(x.nome, 1)}
                      disabled={n >= MAX_PERICIA_CRIACAO || CUSTO[n + 1] - CUSTO[n] > restam}
                      aria-label={`Aumentar ${x.nome}`}
                    >
                      +
                    </button>
                  </span>
                </div>
              )
            })}
          </fieldset>
        ))}
      </div>
    </>
  )
}

/** Mapa estilo → habilidade → GIF, de `public/gifs/gifs.json`. Os vídeos ficam no Storage (`MIDIA`). */
let gifsCache = null
const useGifs = () => {
  const [g, setG] = useState(gifsCache)
  useEffect(() => {
    if (!gifsCache)
      fetch('/gifs/gifs.json')
        .then((r) => (r.ok ? r.json() : {}))
        .then((j) => {
          gifsCache = j || {}
          setG(gifsCache)
        })
        .catch(() => setG({}))
  }, [])
  return g || {}
}
/** Endereço da prévia em vídeo de uma habilidade (ou do estilo), ou `null` se não houver. */
const previa = (gifs, estilo, hab) => {
  const g = gifs[estilo] || {},
    f = (hab && g[hab]) || (!hab && g.estilo)
  return f ? MIDIA + 'gifs/' + encodeURI(f.replace(/\.gif$/i, '')) + '.previa.mp4' : null
}
const movimento = !calmo()

/** Prévia em vídeo de uma habilidade; mostra o kanji quando não há vídeo. */
function Video({ src, tocar = true, kj }) {
  const ref = useRef(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (tocar && movimento) v.play().catch(() => {})
    else v.pause()
  }, [tocar, src])
  if (!src || erro)
    return (
      <div className="sem-video kj" aria-hidden="true">
        {kj}
      </div>
    )
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      aria-hidden="true"
      onError={() => setErro(true)}
    />
  )
}

/** Passo do estilo de luta: escolhe o estilo e o caminho, e já ganha o nível 1 dele. */
function PassoEstilo({ d, salvar, estilos }) {
  const gifs = useGifs()
  const [sobre, setSobre] = useState(null)
  const detalhe = useRef(null)
  if (!estilos) return <p className="mute">Carregando estilos…</p>
  const st = estilos.find((s) => s.name === d.estilo?.nome)
  const escolherEstilo = (s) => {
    salvar({ estilo: { nome: s.name, kj: s.kj, caminho: null } })
    setTimeout(() => detalhe.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  const escolherCaminho = (c, i) => {
    const n = c.nodes.find((x) => x.lv === 1)
    salvar({ estilo: { ...d.estilo, caminho: i, habilidade: n?.name, caminhoNome: c.name } })
  }
  return (
    <>
      <p className="mute">
        Escolha 1 estilo e a habilidade de <b>nível 1</b> de um dos três caminhos. Os outros caminhos dá pra
        aprender depois, com Pontos de Treino.
      </p>
      <div className="estilos2" role="radiogroup" aria-label="Estilo de luta">
        {estilos.map((s) => {
          const on = s.name === d.estilo?.nome
          return (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={on}
              className={'estilo2' + (on ? ' on' : '')}
              onClick={() => escolherEstilo(s)}
              onMouseEnter={() => setSobre(s.name)}
              onMouseLeave={() => setSobre(null)}
              onFocus={() => setSobre(s.name)}
              onBlur={() => setSobre(null)}
            >
              <span className="midia">
                <Video src={previa(gifs, s.name)} tocar={on || sobre === s.name} kj={s.kj} />
              </span>
              <b className="kj marca">{s.kj}</b>
              <span className="nm">{s.name}</span>
              <span className="cc">{s.concept}</span>
              {s.per && <span className="per-estilo">Usa {s.per}</span>}
            </button>
          )
        })}
      </div>

      {st && (
        <div className="detalhe" ref={detalhe}>
          <div className="faixa-estilo">
            <b className="kj">{st.kj}</b>
            <div>
              <h2>{st.name}</h2>
              <p className="mute">
                {st.concept}
                {st.per ? ` · Perícia: ${st.per}` : ''}
              </p>
            </div>
          </div>
          <p className="sub">Escolha o caminho e a sua primeira habilidade:</p>
          <div className="caminhos2" role="radiogroup" aria-label="Habilidade de nível 1">
            {st.paths.map((c, i) => {
              const n = c.nodes.find((x) => x.lv === 1),
                on = d.estilo.caminho === i
              return (
                <div
                  key={c.name}
                  className={'caminho2 c' + i + (on ? ' on' : '')}
                  onClick={() => escolherCaminho(c, i)}
                >
                  <div className="midia">
                    <Video src={previa(gifs, st.name, n?.name)} kj={st.kj} />
                  </div>
                  <div className="corpo">
                    <span className="cn">{c.name}</span>
                    <strong>{n?.name}</strong>
                    <p className="fx" data-glossario dangerouslySetInnerHTML={{ __html: md(n?.fx) }} />
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={'btn ' + (on ? 'pri' : '')}
                      onClick={(e) => {
                        e.stopPropagation()
                        escolherCaminho(c, i)
                      }}
                    >
                      {on ? '✓ Escolhida' : 'Escolher esta'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}

/** Passo do equipamento: a arma do estilo e os itens iniciais. */
function PassoEquip({ d, salvar }) {
  const op = ARMAS_POR_ESTILO[d.estilo?.nome] || ['Desarmado']
  const e = d.equip || {}
  const muda = (k, v) => salvar({ equip: { ...e, [k]: v } })
  // só uma arma possível: já vem marcada
  useEffect(() => {
    if (op.length === 1 && e.arma !== op[0]) muda('arma', op[0])
  }, [op.length, e.arma])
  return (
    <div className="campos">
      <p className="mute">
        Todo mundo começa com o <b>uniforme do Colégio</b>, uma <b>arma</b> ligada ao estilo e um{' '}
        <b>item pessoal</b>.
      </p>
      <fieldset className="grupo">
        <legend>
          {op.length > 1 ? `Arma (${d.estilo?.nome}): escolha uma` : `Arma (${d.estilo?.nome})`}
        </legend>
        <div className="chips" role="radiogroup">
          {op.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={e.arma === a}
              className={'chip' + (e.arma === a ? ' on' : '')}
              onClick={() => muda('arma', a)}
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Item pessoal <span className="mute">(opcional)</span>
        <input
          value={e.item || ''}
          onChange={(x) => muda('item', x.target.value)}
          placeholder="Ex.: walkman da irmã, amuleto de templo"
        />
      </label>
    </div>
  )
}

/** Último passo: revisão de tudo antes de finalizar a ficha. */
function PassoRevisao({ p, d, estilos }) {
  const r = d.roleta?.resumo
  const per = Object.entries(d.pericias || {}).map(([n, v]) => `${n} ${DADOS[v]}`)
  return (
    <div className="revisao">
      <div className="rv">
        <span>Nome</span>
        <b>{p.nome}</b>
        {d.conceito && <small>{d.conceito}</small>}
      </div>
      <div className="rv">
        <span>Origem</span>
        <b>
          {r?.origem?.kj} {r?.origem?.nome}
        </b>
      </div>
      <div className="rv">
        <span>Técnica inata</span>
        <b>
          {r?.tecnica?.kj} {r?.tecnica?.nome}
        </b>
        <small>
          {r?.tecnica?.raridade} · {r?.tecnica?.desc}
        </small>
      </div>
      <div className="rv">
        <span>Atributos</span>
        <b className="ats">
          {ATRIBUTOS.map((a, i) => (
            <span key={a.id}>
              <i className="kj">{a.kj}</i>
              {r?.rc && i === 5 ? '—' : DADOS[d.atributos?.[i] ?? 0]}
            </span>
          ))}
        </b>
      </div>
      <div className="rv">
        <span>PV · EA · Vazão</span>
        <b>
          {r?.pv} · {r?.ea} · {r?.vazao}
        </b>
      </div>
      <div className="rv">
        <span>Perícias treinadas</span>
        <b>{per.join(', ') || '—'}</b>
      </div>
      <div className="rv">
        <span>Estilo de luta</span>
        <b>
          {d.estilo?.kj} {d.estilo?.nome}
        </b>
        <small>
          {d.estilo?.caminhoNome} · {d.estilo?.habilidade}
        </small>
      </div>
      <div className="rv">
        <span>Equipamento</span>
        <b>
          Uniforme · {d.equip?.arma}
          {d.equip?.item ? ` · ${d.equip.item}` : ''}
        </b>
      </div>
    </div>
  )
}
