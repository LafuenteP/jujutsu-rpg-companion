/**
 * Guia do jogador (público): glossário das regras + árvore de estilos só pra consulta
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { md } from '../data/regras'

const GRUPOS = [
  { cat: 'condicao', nome: 'Condições', kj: '状' },
  { cat: 'zona', nome: 'Zonas', kj: '域' },
  { cat: 'regra', nome: 'Regras', kj: '則' },
]

/** texto fixo sobre o tabuleiro (os termos ficam coloridos pelo glossário) */
const ZONAS_TXT = `
<div class="zb"><h3><i>域</i> O que é uma zona</h3>
<p>O campo de batalha não tem quadradinhos. Ele é dividido em <b>zonas</b>: áreas com nome, como “o telhado”, “o beco” ou “dentro do vagão”. Barreiras e domínios também são zonas. Cada zona pode ter <b>características</b> que viram regra (lista no fim desta página).</p></div>
<div class="zb"><h3><i>歩</i> Andar</h3>
<ul><li><b>Andar</b> gasta 1 ação e leva pra uma <b>zona vizinha</b>, que encosta na sua.</li>
<li>Nem toda zona encosta nas outras: o mestre mostra no mapa quem é vizinha de quem. Pra chegar numa zona que não é vizinha, você passa pelas do meio.</li>
<li>No máximo <b>2 Andar por turno</b> (a não ser que uma habilidade diga outra coisa).</li>
<li>Quem está <b>Lento</b> gasta 2 ações por Andar. Entrar numa zona de <b>Difícil acesso</b> também custa 2 ações.</li></ul></div>
<div class="zb"><h3><i>距</i> Alcance</h3>
<ul><li><b>Corpo a corpo:</b> só contra quem está na <b>mesma zona</b>.</li>
<li><b>À distância:</b> a zona vizinha sem penalidade; uma zona mais longe com <b>−2</b>.</li>
<li><b>Técnicas:</b> cada uma diz o próprio alcance (toque, mesma zona, vizinha ou longe).</li></ul></div>
<div class="zb"><h3><i>離</i> Perto e longe dentro da zona</h3>
<ul><li>Dentro da mesma zona, alguém pode ficar <b>Afastado</b> de você: aí, pra bater corpo a corpo nele, você gasta 1 ação pra <b>Encurtar</b> antes.</li>
<li>Afastado não atrapalha ataques à distância nem técnicas. Armas de duas mãos (lança, naginata, bō) ignoram o Afastado.</li>
<li>Sair da zona acaba com o Afastado.</li></ul></div>
<div class="zb"><h3><i>押</i> Empurrão</h3>
<ul><li>Quem empurra escolhe: <b>mover</b> o alvo pra uma zona vizinha, <b>prensar</b> na parede (se a zona tiver Paredes) ou <b>jogar pela borda</b> (se tiver Borda alta).</li>
<li>Ninguém é empurrado pra uma zona de <b>Difícil acesso</b> nem pra uma <b>Estreita</b> que já está cheia.</li></ul></div>`

/** "Como jogar em 2 minutos": o básico pra quem nunca jogou (regras decididas no vault: Núcleo de Rolagem e Combate) */
const BASICO_TXT = `
<div class="zb b"><h3><i>骰</i> Fazer um teste</h3>
<p>Role o <b>dado do atributo</b> + o <b>dado da perícia</b> e some. Se chegar no número da dificuldade, passou. Perícia sem treino vale <b>d4</b>.</p>
<div class="dif"><span>Fácil <b>4</b></span><span>Normal <b>7</b></span><span>Difícil <b>10</b></span><span>Muito difícil <b>13</b></span><span>Lendário <b>16</b></span></div>
<p class="ex">Exemplo: pular um muro é Agilidade + Acrobacia. Com d8 e d6, saiu 5 + 3 = <b>8</b>. Normal é 7: passou.</p></div>
<div class="zb b"><h3><i>段</i> Os dados</h3>
<p>Todo atributo e perícia tem um dado: <b>d4</b> ruim, <b>d6</b> ok, <b>d8</b> bom, <b>d10</b> ótimo, <b>d12</b> excepcional. Um <b>passo</b> é subir o dado um nível (d4 → d6).</p></div>
<div class="zb b"><h3><i>番</i> O seu turno</h3>
<ul><li>No começo da luta, todo mundo rola <b>Agilidade + Reflexos</b>. A ordem vai do maior pro menor.</li>
<li>No seu turno você tem <b>3 ações</b>: andar, atacar, usar técnica, entrar em Guarda… (lista completa logo abaixo).</li></ul></div>
<div class="zb b"><h3><i>撃</i> Atacar e defender</h3>
<ul><li>Quem ataca rola o ataque, quem defende rola a defesa. <b>Maior vence; empate, vence quem ataca.</b></li>
<li>Defender é de graça e vale contra todos os ataques: <b>Esquivar</b> (Agilidade + Reflexos) ou <b>Aparar</b> (Força + Luta ou Armas, só corpo a corpo).</li></ul></div>
<div class="zb b"><h3><i>傷</i> Dano e vida</h3>
<ul><li>Não se rola dano: ele sai dos dados do ataque (o maior ou o menor, + um número da arma).</li>
<li><b>PV</b> é a sua vida. Com metade ou menos, você fica <b>Ferido</b>. Com 0, fica <b>Morrendo</b>.</li></ul></div>
<div class="zb b"><h3><i>呪</i> Energia amaldiçoada</h3>
<ul><li><b>EA</b> é o combustível: usar a <b>técnica</b> (1 ou 2 EA), dar um <b>golpe reforçado</b> (+1d4 de dano) ou <b>Revestir</b> (−1d4 no dano que você leva).</li>
<li><b>Vazão</b> é o máximo de EA que você gasta no seu turno.</li>
<li>Maldições só sentem dano de energia amaldiçoada, mas todo feiticeiro já bate com um pouco dela, de graça.</li></ul></div>`

/** "Usando a técnica inata": técnica livre (vault: Sistema/Técnica Livre.md) */
const TECNICA_TXT = `
<div class="zb b"><h3><i>術</i> Use do seu jeito</h3>
<p>Sua técnica não tem lista de poderes. Você <b>descreve o que quer fazer e como a técnica faz isso</b>, e monta o golpe na ficha (<b>✦ Montar golpe</b>).</p>
<p class="ex">Exemplo (técnica Giz): "desenho uma linha no chão entre nós e ela vira uma parede". É Efeito: Traço de zona.</p></div>
<div class="zb b"><h3><i>片</i> Peças</h3>
<ul><li>Todo golpe tem um <b>Efeito</b>: dano, condição, traço de zona, mover ou suporte.</li>
<li>Peças extras: <b>Longe</b> (fora da sua zona), <b>Vários</b> (mais alvos ou a zona inteira), <b>Dura</b> (a cena toda), <b>Outro efeito</b>, <b>Mais forte</b> (+1d4).</li>
<li><b>Cada peça custa 1 EA.</b> Com 3 peças ou mais, é técnica forte: <b>2 ações</b>.</li></ul></div>
<div class="zb b"><h3><i>試</i> O teste</h3>
<ul><li>Contra alguém: atributo da técnica + dado da técnica contra a defesa dele.</li>
<li>Sem alvo, a dificuldade vem das peças: 1–2 peças <b>7</b>, 3 peças <b>10</b>, 4 <b>13</b>, 5 <b>16</b>.</li>
<li>Explicou bem e combina com a técnica: <b>vantagem</b>. Forçado: o mestre pode cobrar <b>+1 peça</b> ou dizer "ainda não".</li></ul></div>
<div class="zb b"><h3><i>極</i> Maestria</h3>
<p>Vai de <b>1 a 5</b> e é o <b>máximo de peças</b> num golpe. Também sobe o dado da técnica (d6 → d8 no 3 → d10 no 5). Compra na <b>Minha árvore › Técnica</b>: subir pro nível N custa N Pontos de Treino.</p></div>
<div class="zb b"><h3><i>名</i> Golpes nomeados</h3>
<ul><li>Gostou de um golpe? Salve com um nome. Ele custa <b>1 EA a menos</b> (mínimo 1) e não precisa explicar de novo.</li>
<li>Quantos você pode ter depende do seu <b>Grau</b>: 4º grau 2 · 3º 3 · 2º 4 · Semi-1º 5 · 1º 6 · Especial 8.</li></ul></div>`

/** "O que dá pra fazer no seu turno": lista de ações do vault (Combate.md, seção 3) */
const ACOES = [
  [
    'Atacar',
    1,
    'Corpo a corpo (mesma zona) ou à distância (zona vizinha; uma mais longe com −2). Dá pra atacar até 3 vezes no turno, sem penalidade.',
  ],
  ['Andar', 1, 'Ir pra uma zona vizinha. No máximo 2 por turno. Lento: cada Andar custa 2 ações.'],
  ['Técnica simples', 1, 'Usar a sua técnica inata do jeito simples. Custa 1 EA.'],
  ['Técnica forte', 2, 'O uso forte da técnica. Custa 2 EA. Cada EA a mais soma +1d4.'],
  ['Derrubar', 1, 'Manobra desarmada. Se acertar, não causa dano e o alvo fica No chão.'],
  ['Agarrar', 1, 'Manobra desarmada. Se acertar, não causa dano e o alvo fica Agarrado.'],
  ['Encurtar', 1, 'Acabar com o Afastado e chegar perto de quem se afastou de você.'],
  ['Guarda', 1, '+2 nas suas defesas até o seu próximo turno.'],
  ['Ajudar', 2, 'Um aliado ganha +2 no próximo teste dele.'],
  [
    'Preparar',
    1,
    'Escolha uma ação e um gatilho ("ataco quem passar pela porta"). Ela acontece fora do seu turno, quando o gatilho vier.',
  ],
  ['Interagir', 1, 'Sacar ou guardar arma, pegar um objeto, abrir uma porta, levantar do chão.'],
  ['Erguer barreira', 2, 'Levantar uma barreira ou cortina.'],
]
const GRATIS = [
  [
    'Golpe reforçado',
    'Junto com um ataque: gaste 1 EA pra somar +1d4 de dano e rolar o Dado Negro (chance de Black Flash).',
  ],
  ['Revestir', 'Quando for atingido: gaste 1 EA pra tirar 1d4 do dano.'],
  ['Defender', 'Esquivar ou Aparar é de graça, contra todos os ataques que você receber.'],
]
const ACOES_TXT = `<div class="acoes-grid">${ACOES.map(([n, c, t]) => `<div class="acao"><div class="ac-top"><b>${n}</b><span class="custo c${c}">${c} ${c > 1 ? 'ações' : 'ação'}</span></div><p>${t}</p></div>`).join('')}</div>
<h3 class="ac-sub">De graça (não gastam ação)</h3>
<div class="acoes-grid">${GRATIS.map(([n, t]) => `<div class="acao gratis"><div class="ac-top"><b>${n}</b><span class="custo c0">grátis</span></div><p>${t}</p></div>`).join('')}</div>
<p class="ac-ex">Exemplo de turno: <b>Andar</b> até a zona do inimigo (1), <b>Atacar</b> com golpe reforçado (1 + 1 EA) e entrar em <b>Guarda</b> (1).</p>`

/** Guia do jogador: como jogar, ações do turno, técnica inata, tabuleiro e glossário pesquisável. */
export default function Guia() {
  const [termos, setTermos] = useState(null)
  const [busca, setBusca] = useState('')
  useEffect(() => {
    fetch('/data/glossario.json')
      .then((r) => r.json())
      .then((j) => setTermos(j.termos))
      .catch(() => setTermos([]))
  }, [])
  const filtrados = useMemo(() => {
    const b = busca
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
    const sem = (t) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
    return (termos || []).filter((t) => !b || sem(t.nome).includes(b) || sem(t.txt).includes(b))
  }, [termos, busca])

  return (
    <main className="wrap guia">
      <Link className="voltar" to="/">
        ← Início
      </Link>
      <h1 className="tit">Guia do jogador</h1>
      <p className="mute">Tudo o que aparece colorido nas fichas está explicado aqui.</p>

      <label className="guia-busca">
        Procurar uma regra
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Ex.: Afastado, Blitz, Paredes"
        />
      </label>

      {!busca && (
        <>
          <section className="guia-zonas" id="como-jogar">
            <h2 className="sec-etq">
              <span className="etiqueta">
                <i className="kj">骰</i> Como jogar em 2 minutos
              </span>
            </h2>
            <div className="zonas-txt" data-glossario="" dangerouslySetInnerHTML={{ __html: BASICO_TXT }} />
          </section>

          <section className="guia-zonas" id="acoes">
            <h2 className="sec-etq">
              <span className="etiqueta">
                <i className="kj">番</i> O que dá pra fazer no seu turno
              </span>
            </h2>
            <p className="mute">
              Você tem <b>3 ações</b> por turno. Gaste como quiser:
            </p>
            <div data-glossario="" dangerouslySetInnerHTML={{ __html: ACOES_TXT }} />
          </section>

          <section className="guia-zonas" id="tecnica">
            <h2 className="sec-etq">
              <span className="etiqueta">
                <i className="kj">術</i> Usando a técnica inata
              </span>
            </h2>
            <div className="zonas-txt" data-glossario="" dangerouslySetInnerHTML={{ __html: TECNICA_TXT }} />
          </section>

          <a className="card corte guia-arvore" href="/ferramentas/arvore.html">
            <b className="kanji carimbo">拳</b>
            <div>
              <h2>Árvore de estilos</h2>
              <p>
                Os 9 estilos de luta e seus caminhos. Só pra consulta: pra comprar habilidades, use a árvore
                da sua ficha.
              </p>
            </div>
          </a>

          <section className="guia-zonas">
            <h2 className="sec-etq">
              <span className="etiqueta">
                <i className="kj">域</i> Como funciona o tabuleiro
              </span>
            </h2>
            <div className="zonas-txt" data-glossario="" dangerouslySetInnerHTML={{ __html: ZONAS_TXT }} />
          </section>
        </>
      )}
      {termos === null && <p className="mute">Carregando…</p>}
      {GRUPOS.map((g) => {
        const lista = filtrados.filter((t) => t.cat === g.cat)
        if (!lista.length) return null
        return (
          <section key={g.cat} className={'guia-grupo ' + g.cat}>
            <h2 className="sec-etq">
              <span className="etiqueta">
                <i className="kj">{g.kj}</i> {g.nome}
              </span>
            </h2>
            <dl>
              {lista.map((t) => (
                <div key={t.nome} className="termo-guia">
                  <dt>
                    {t.kj && <i className="kj">{t.kj}</i>}
                    {t.nome}
                  </dt>
                  <dd dangerouslySetInnerHTML={{ __html: md(t.txt) }} />
                </div>
              ))}
            </dl>
          </section>
        )
      })}
      {termos && !filtrados.length && <p className="mute">Nada com “{busca}”.</p>}
    </main>
  )
}
