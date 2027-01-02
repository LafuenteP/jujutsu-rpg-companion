/**
 * Mesa do mestre: todas as fichas da turma ao vivo, Pontos de Treino e as ferramentas do mestre
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { levarProTabuleiro } from '../lib/tabuleiro'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { estiloRetrato } from '../lib/retrato'
import { reduzirImagem } from '../lib/imagem'
import { previaCinematica } from '../components/Cinematica'
import { abrirHandout } from '../components/Handout'

const FERRAMENTAS = [
  { kj: '域', nome: 'Painéis de Zona', href: '/ferramentas/zonas.html' },
  { kj: '術', nome: 'Roleta (teste)', href: '/ferramentas/roleta.html' },
  { kj: '拳', nome: 'Árvore', href: '/ferramentas/arvore.html' },
  { kj: '読', nome: 'Guia', to: '/guia' },
]

/** Mesa do mestre: fichas da turma ao vivo, Pontos de Treino, NPCs, cinematics e ferramentas. */
export default function Mesa() {
  const { perfil, sair } = useSessao()
  const [lista, setLista] = useState(null)
  const [donos, setDonos] = useState({})
  const [erro, setErro] = useState('')
  const [cine, setCine] = useState(null) // { p, tipo } com o editor de cinematic aberto

  useEffect(() => {
    const carregar = () =>
      supabase
        .from('personagens')
        .select('id,nome,dono,npc,dados,atualizado_em')
        .eq('mesa_id', perfil.mesa_id)
        .order('nome')
        .then(({ data, error }) => {
          if (error) setErro(error.message)
          else setLista(data)
        })
    carregar()
    supabase
      .from('perfis')
      .select('id,nome')
      .eq('mesa_id', perfil.mesa_id)
      .then(({ data }) =>
        setDonos(Object.fromEntries((Array.isArray(data) ? data : []).map((x) => [x.id, x.nome]))),
      )
    const canal = supabase
      .channel('mesa-' + perfil.mesa_id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'personagens', filter: `mesa_id=eq.${perfil.mesa_id}` },
        carregar,
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [perfil.mesa_id])

  async function darPonto(p, n) {
    // lê a ficha mais nova antes de mexer, pra não apagar o que o jogador acabou de salvar
    const { data } = await supabase.from('personagens').select('dados').eq('id', p.id).single()
    const d = data?.dados || {}
    const pontos = Math.max(0, (d.pontosTreino || 0) + n)
    const { error } = await supabase
      .from('personagens')
      .update({ dados: { ...d, pontosTreino: pontos } })
      .eq('id', p.id)
    if (error) setErro(error.message)
  }

  return (
    <main className="wrap larga mesa">
      <div className="topo">
        <Link className="voltar" to="/">
          ← Início
        </Link>
        <span className="etiqueta">
          {perfil.nome} · mestre · convite {perfil.mesas?.convite}
        </span>
        <button className="btn" onClick={sair}>
          Sair
        </button>
      </div>
      <h1 className="tit">Mesa</h1>

      <nav className="ferr-mestre" aria-label="Ferramentas do mestre">
        {FERRAMENTAS.map((f) => {
          const conteudo = (
            <>
              <b className="kj carimbo">{f.kj}</b>
              <span>{f.nome}</span>
            </>
          )
          return f.to ? (
            <Link key={f.nome} className="ferr" to={f.to}>
              {conteudo}
            </Link>
          ) : (
            <a key={f.nome} className="ferr" href={f.href}>
              {conteudo}
            </a>
          )
        })}
      </nav>

      <h2 className="sec-etq">
        <span className="etiqueta">Turma</span>
      </h2>
      {erro && <p className="erro">{erro}</p>}
      {lista === null && <p className="mute">Carregando…</p>}
      {lista && !lista.some((p) => !p.npc) && (
        <p className="mute">
          Ninguém criou feiticeiro ainda. Passe o convite <b>{perfil.mesas?.convite}</b> pros jogadores.
        </p>
      )}
      <section className="turma">
        {lista
          ?.filter((p) => !p.npc)
          .map((p) => (
            <Aluno
              key={p.id}
              p={p}
              dono={donos[p.dono]}
              darPonto={darPonto}
              abrirCine={(tipo) => setCine({ p, tipo })}
            />
          ))}
      </section>
      {lista?.some((p) => p.npc) && (
        <>
          <h2 className="sec-etq">
            <span className="etiqueta">NPCs</span>
          </h2>
          <section className="turma">
            {lista
              .filter((p) => p.npc)
              .map((p) => (
                <Aluno key={p.id} p={p} npc abrirCine={(tipo) => setCine({ p, tipo })} />
              ))}
          </section>
        </>
      )}
      <CaixaHandouts mesa={perfil?.mesa_id} />
      <EnviarVideos />
      {cine && (
        <EditorCine
          key={cine.p.id + cine.tipo}
          p={cine.p}
          tipo={cine.tipo}
          mesa={perfil.mesa_id}
          fechar={() => setCine(null)}
        />
      )}
    </main>
  )
}

/**
 * Cartão de um personagem na Mesa: retrato, PV/EA, condições e ações do mestre.
 *
 * @param {{p: object, dono?: string, npc?: boolean, darPonto?: Function, abrirCine: Function}} props
 *   `darPonto(p, n)` soma `n` Pontos de Treino; `abrirCine(tipo)` abre o editor de cinematic.
 */
function Aluno({ p, dono, npc, darPonto, abrirCine }) {
  const d = p.dados || {}
  const pronto = d.status === 'completo'
  const pv = d.pvAtual ?? d.pv ?? 0,
    ea = d.eaAtual ?? d.ea ?? 0
  const conds = Object.entries(d.cond || {}).map(([c, v]) =>
    c === 'Sangrando' && v !== true ? `${c} ${v}` : c,
  )
  if (pv === 0 && pronto) conds.unshift('Morrendo')
  else if (pronto && pv <= (d.pv || 0) / 2) conds.unshift('Ferido')
  return (
    <article className="aluno">
      <div className="foto-mini">
        <span className="mi">
          {d.retrato ? (
            <img src={d.retrato} alt="" style={estiloRetrato(d.retratoAjuste)} />
          ) : (
            <b className="kj">{d.tecnica?.kj || '呪'}</b>
          )}
        </span>
      </div>
      <div className="info">
        <h3>
          <Link to={`/ficha/${p.id}`}>{p.nome}</Link>
        </h3>
        <small className="mute">
          {npc ? 'NPC · ' : dono ? `${dono} · ` : ''}
          {pronto ? [d.estilo?.nome, d.tecnica?.nome].filter(Boolean).join(' · ') : 'Em criação'}
        </small>
        {pronto && (
          <>
            <div className="barras">
              <span className="b pv" style={{ '--p': `${(pv / (d.pv || 1)) * 100}%` }}>
                <i /> PV <b>{pv}</b>/{d.pv}
              </span>
              <span className="b ea" style={{ '--p': `${(ea / (d.ea || 1)) * 100}%` }}>
                <i /> EA <b>{ea}</b>/{d.ea}
              </span>
            </div>
            {conds.length > 0 && (
              <div className="conds-mini">
                {conds.map((c) => (
                  <span key={c} data-termo={c.replace(/ \d$/, '')}>
                    {c}
                  </span>
                ))}
              </div>
            )}
            {!npc && (
              <div className="pt">
                <span>
                  Pontos de Treino <b>{d.pontosTreino ?? 0}</b>
                </span>
                <button
                  className="btn mini"
                  aria-label={`Tirar 1 Ponto de Treino de ${p.nome}`}
                  onClick={() => darPonto(p, -1)}
                >
                  −
                </button>
                <button
                  className="btn mini"
                  aria-label={`Dar 1 Ponto de Treino a ${p.nome}`}
                  onClick={() => darPonto(p, 1)}
                >
                  +1
                </button>
              </div>
            )}
            <div className="cine-bts">
              <button className="btn mini cine-bt" onClick={() => abrirCine('black_flash')}>
                <b className="kj">黒閃</b> Black Flash
              </button>
              <button className="btn mini cine-bt" onClick={() => abrirCine('dominio')}>
                <b className="kj">領域</b> Domínio
              </button>
              <button
                className="btn mini cine-bt"
                onClick={() => levarProTabuleiro(p.id)}
                aria-label={`Levar ${p.nome} pro tabuleiro`}
              >
                <b className="kj">域</b> Pro tabuleiro
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  )
}

/**
 * Envia um arquivo grande (vídeo ou áudio de cinematic) para o Storage, numa pasta da mesa e com nome
 * sorteado, para ninguém adivinhar o endereço antes da cena.
 *
 * @param {string} mesa Id da mesa.
 * @param {File} arq
 * @returns {Promise<string>} Endereço público do arquivo.
 */
async function enviarArquivo(mesa, arq) {
  const ext = (arq.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
  const caminho = `${mesa}/cine/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from('tabuleiro')
    .upload(caminho, arq, { contentType: arq.type || undefined })
  if (error) throw error
  return supabase.storage.from('tabuleiro').getPublicUrl(caminho).data.publicUrl
}

/** Tipos de cinematic que o mestre pode editar. */
const TIPOS = {
  black_flash: { kj: '黒閃', nome: 'Black Flash' },
  dominio: { kj: '領域展開', nome: 'Expansão de Domínio' },
}
/**
 * Editor de cinematic de um personagem (só o mestre vê). "Tocar pra todos" manda o evento para a mesa.
 *
 * @param {{p: object, tipo: 'black_flash'|'dominio', mesa: string, fechar: Function}} props
 */
function EditorCine({ p, tipo, mesa, fechar }) {
  const [c, setC] = useState({ foto: '', frase: '', extra: {} })
  const [estado, setEstado] = useState('Carregando…')
  const [distorcao, setDistorcao] = useState(() => {
    try {
      return localStorage.getItem('jj-distorcao') || 'leve'
    } catch {
      return 'leve'
    }
  })
  const inp = useRef(null)
  const dm = tipo === 'dominio'
  useEffect(() => {
    supabase
      .from('cinematicas')
      .select('foto,frase,extra')
      .eq('personagem_id', p.id)
      .eq('tipo', tipo)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setC({ foto: data.foto || '', frase: data.frase || '', extra: data.extra || {} })
        setEstado('')
      })
    const esc = (e) => {
      if (e.key === 'Escape') fechar()
    }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [p.id, tipo])
  const guardar = async (n) => {
    setC(n)
    setEstado('Salvando…')
    const { error } = await supabase.from('cinematicas').upsert(
      {
        mesa_id: mesa,
        personagem_id: p.id,
        tipo,
        foto: n.foto,
        frase: n.frase,
        extra: n.extra || {},
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: 'personagem_id,tipo' },
    )
    setEstado(error ? 'Não salvou: ' + error.message : 'Salvo ✓')
  }
  const escolher = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) guardar({ ...c, foto: await reduzirImagem(f, 800, 1000) })
  }
  const arquivo = async (campo, f) => {
    if (!f) return
    try {
      setEstado('Enviando ' + f.name + '…')
      const url = await enviarArquivo(mesa, f)
      await guardar({ ...c, extra: { ...c.extra, [campo]: url } })
    } catch (err) {
      setEstado('Não enviou: ' + err.message)
    }
  }
  const evento = { nome: p.nome, foto: c.foto, frase: c.frase, distorcao, extra: c.extra, tipo }
  const mudaDist = (v) => {
    setDistorcao(v)
    try {
      localStorage.setItem('jj-distorcao', v)
    } catch {}
  }
  const tocar = async () => {
    setEstado('Tocando pra todos…')
    const { tipo: _, ...dados } = evento
    const { error } = await supabase.from('eventos').insert({ mesa_id: mesa, tipo, dados })
    setEstado(error ? 'Não tocou: ' + error.message : 'Tocou ✓')
  }
  const Arq = ({ campo, rot, aceita, dica }) => (
    <label className="arq">
      {rot}
      <span className="linha">
        <input
          type="file"
          accept={aceita}
          onChange={(e) => {
            arquivo(campo, e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {c.extra?.[campo] ? (
          <>
            <span className="ok">✓ enviado</span>
            <button
              type="button"
              className="btn mini"
              onClick={() => guardar({ ...c, extra: { ...c.extra, [campo]: '' } })}
            >
              Tirar
            </button>
          </>
        ) : (
          <small className="mute">{dica}</small>
        )}
      </span>
    </label>
  )
  return (
    <div className="modal-fundo" onClick={fechar}>
      <section
        className="modal corte"
        role="dialog"
        aria-label={`${TIPOS[tipo].nome} de ${p.nome}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="tit">
          <b className="kj carimbo">{TIPOS[tipo].kj}</b> {p.nome}
        </h2>
        <p className="mute pequeno">Tudo aqui fica só com você. O jogador só vê quando a cena toca.</p>
        <div className="cine-ed">
          <button
            className="cine-ed-foto"
            onClick={() => inp.current.click()}
            aria-label="Escolher a foto do personagem"
          >
            {c.foto ? (
              <img src={c.foto} alt="" />
            ) : (
              <span>
                PNG sem fundo
                <br />
                do personagem
              </span>
            )}
          </button>
          <div className="cine-ed-campos">
            {dm && (
              <label>
                Nome do domínio
                <input
                  value={c.extra?.nomeDominio || ''}
                  maxLength={60}
                  onChange={(e) => setC({ ...c, extra: { ...c.extra, nomeDominio: e.target.value } })}
                  onBlur={() => guardar(c)}
                  placeholder="Ex.: Santuário Malevolente"
                />
              </label>
            )}
            <label>
              Frase
              <textarea
                rows={2}
                maxLength={90}
                value={c.frase}
                onChange={(e) => setC({ ...c, frase: e.target.value })}
                onBlur={() => guardar(c)}
                placeholder="Ex.: Agora eu entendi."
              />
            </label>
            {dm && (
              <fieldset className="dist">
                <legend>Barreira</legend>
                <label>
                  <input
                    type="radio"
                    name="barreira"
                    checked={(c.extra?.barreira || 'fechada') === 'fechada'}
                    onChange={() => guardar({ ...c, extra: { ...c.extra, barreira: 'fechada' } })}
                  />{' '}
                  Fechada <small>(ninguém entra nem sai)</small>
                </label>
                <label>
                  <input
                    type="radio"
                    name="barreira"
                    checked={c.extra?.barreira === 'aberta'}
                    onChange={() => guardar({ ...c, extra: { ...c.extra, barreira: 'aberta' } })}
                  />{' '}
                  Aberta <small>(entrar é normal, sair custa 2 ações)</small>
                </label>
              </fieldset>
            )}
            {dm && (
              <>
                <Arq
                  campo="fundo"
                  rot="Vídeo de fundo do domínio"
                  aceita="video/*"
                  dica="MP4 (o mar, o metrô...). Fica em loop atrás."
                />
                <Arq
                  campo="anim"
                  rot="Animação do selo de mão (opcional)"
                  aceita="video/*"
                  dica="Vídeo do personagem; se não tiver, usa a foto."
                />
                <Arq
                  campo="voz"
                  rot="Voz “Ryōiki Tenkai” (opcional)"
                  aceita="audio/*,video/*"
                  dica="Áudio que toca junto com os kanji."
                />
                <Arq
                  campo="gota"
                  rot="Som de gota (opcional)"
                  aceita="audio/*"
                  dica="Sem arquivo, toca o sino padrão."
                />
              </>
            )}
            {!dm && (
              <fieldset className="dist">
                <legend>Distorção do começo</legend>
                <label>
                  <input
                    type="radio"
                    name="dist"
                    checked={distorcao === 'leve'}
                    onChange={() => mudaDist('leve')}
                  />{' '}
                  Leve <small>(roda em tudo)</small>
                </label>
                <label>
                  <input
                    type="radio"
                    name="dist"
                    checked={distorcao === 'real'}
                    onChange={() => mudaDist('real')}
                  />{' '}
                  De verdade <small>(PC e telão; celular continua leve)</small>
                </label>
              </fieldset>
            )}
            <div className="bts">
              <button className="btn" onClick={() => previaCinematica(evento)}>
                Prévia (só pra mim)
              </button>
              <button className="btn pri" onClick={tocar}>
                Tocar pra todos
              </button>
            </div>
            <span className="mute pequeno" aria-live="polite">
              {estado}
            </span>
          </div>
        </div>
        <input ref={inp} type="file" accept="image/*" hidden onChange={escolher} />
        <button className="btn mini fechar-modal" onClick={fechar} aria-label="Fechar">
          ×
        </button>
      </section>
    </div>
  )
}

/**
 * Caixa para o mestre subir os vídeos das habilidades (GIFs já convertidos em `.previa.mp4`) para o
 * bucket `midia/gifs/` do Storage, fora do repositório.
 */
function EnviarVideos() {
  const [log, setLog] = useState([])
  const [arrastando, setArrastando] = useState(false)
  const enviar = async (arqs) => {
    for (const a of arqs) {
      if (!/\.mp4$/i.test(a.name)) {
        setLog((l) => [...l, `✗ ${a.name}: só vídeo .mp4`])
        continue
      }
      const nome = /\.previa\.mp4$/i.test(a.name) ? a.name : a.name.replace(/\.mp4$/i, '.previa.mp4')
      setLog((l) => [...l, `… ${nome}`])
      const { error } = await supabase.storage
        .from('midia')
        .upload('gifs/' + nome, a, { contentType: 'video/mp4', upsert: true, cacheControl: '3600' })
      setLog((l) => [...l.slice(0, -1), error ? `✗ ${nome}: ${error.message}` : `✓ ${nome}`])
    }
  }
  return (
    <details className="env-videos">
      <summary>
        <span className="etiqueta">Vídeos das habilidades</span>{' '}
        <small className="mute">GIFs já convertidos</small>
      </summary>
      <label
        className={`env-alvo ${arrastando ? 'sobre' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          enviar([...e.dataTransfer.files])
        }}
      >
        <input
          type="file"
          accept="video/mp4"
          multiple
          hidden
          onChange={(e) => {
            enviar([...e.target.files])
            e.target.value = ''
          }}
        />
        <b>Arraste aqui</b> os vídeos da pasta <code>gifs/_prontos</code> do vault, ou toque pra escolher.
      </label>
      {log.length > 0 && (
        <ul className="env-log">
          {log.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
    </details>
  )
}

/**
 * Caixa "Handouts" da Mesa: sobe imagens, mostra uma prévia só pro mestre e manda pra tela de todos.
 *
 * @param {{mesa: string}} props
 */
function CaixaHandouts({ mesa }) {
  const [lista, setLista] = useState([])
  const [msg, setMsg] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const buscar = useCallback(async () => {
    if (!mesa) return
    const { data } = await supabase
      .from('handouts')
      .select('id,titulo,url,mostrado_em')
      .eq('mesa_id', mesa)
      .order('criado_em', { ascending: false })
    setLista(Array.isArray(data) ? data : [])
  }, [mesa])
  useEffect(() => {
    buscar()
  }, [buscar])
  const enviar = async (arqs) => {
    for (const a of arqs) {
      if (!a.type.startsWith('image/')) {
        setMsg(`✗ ${a.name}: só imagem`)
        continue
      }
      setMsg(`… enviando ${a.name}`)
      try {
        // handout pesado demora no celular: lado maior até 1800 px, em WebP
        const blob = await (await fetch(await reduzirImagem(a, 1800, 1800, 0.88))).blob()
        // nome aleatório: o bucket é público, então o endereço não pode ser adivinhado antes da hora
        const caminho = `${mesa}/handouts/${crypto.randomUUID()}.webp`
        const up = await supabase.storage
          .from('tabuleiro')
          .upload(caminho, blob, { contentType: 'image/webp', upsert: false })
        if (up.error) throw up.error
        const url = supabase.storage.from('tabuleiro').getPublicUrl(caminho).data.publicUrl
        const titulo = a.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        const { error } = await supabase.from('handouts').insert({ mesa_id: mesa, titulo, url })
        if (error) throw error
        setMsg(`✓ ${titulo}`)
      } catch (e) {
        setMsg(`✗ ${a.name}: ${e.message}`)
      }
    }
    buscar()
  }
  const mostrar = async (h) => {
    const agora = new Date().toISOString()
    const { error } = await supabase.from('handouts').update({ mostrado_em: agora }).eq('id', h.id)
    if (!error)
      await supabase
        .from('eventos')
        .insert({ mesa_id: mesa, tipo: 'handout', dados: { id: h.id, titulo: h.titulo, url: h.url } })
    setMsg(error ? '✗ ' + error.message : `✓ "${h.titulo}" apareceu pra mesa`)
    buscar()
  }
  const renomear = async (h, titulo) => {
    if (titulo === h.titulo) return
    await supabase.from('handouts').update({ titulo }).eq('id', h.id)
    buscar()
  }
  const apagar = async (h) => {
    if (!confirm(`Apagar o handout "${h.titulo}"?`)) return
    const caminho = h.url.split('/object/public/tabuleiro/')[1]
    if (caminho) await supabase.storage.from('tabuleiro').remove([caminho])
    await supabase.from('handouts').delete().eq('id', h.id)
    buscar()
  }
  return (
    <details className="env-videos ho-caixa">
      <summary>
        <span className="etiqueta">Handouts</span>{' '}
        <small className="mute">cartas, mapas e documentos que abrem na tela de todos</small>
      </summary>
      <label
        className={`env-alvo ${arrastando ? 'sobre' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          enviar([...e.dataTransfer.files])
        }}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            enviar([...e.target.files])
            e.target.value = ''
          }}
        />
        <b>Arraste aqui</b> as imagens dos handouts, ou toque pra escolher. Ninguém vê até você mostrar.
      </label>
      {msg && <p className="mute ho-msg">{msg}</p>}
      {lista.length > 0 && (
        <ul className="ho-lista">
          {lista.map((h) => (
            <li key={h.id}>
              <button className="ho-mini" onClick={() => abrirHandout(h)} aria-label="Prévia (só você vê)">
                <img src={h.url} alt="" loading="lazy" />
              </button>
              <input
                defaultValue={h.titulo}
                aria-label="Título do handout"
                onBlur={(e) => renomear(h, e.target.value.trim())}
              />
              <span className="ho-acoes">
                {h.mostrado_em && <small className="mute">já mostrado</small>}
                <button className="btn" onClick={() => mostrar(h)}>
                  Mostrar pra mesa
                </button>
                <button className="btn ghost" onClick={() => apagar(h)} aria-label="Apagar">
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}
