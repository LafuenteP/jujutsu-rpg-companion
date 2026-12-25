/* Glossário. Dois modos:
   1) Texto: dentro de [data-glossario], cada termo vira uma palavra colorida.
   2) Rótulo pronto: qualquer elemento com data-termo="Nome" ganha a explicação sem mudar o visual.
   Glossário: deixa colorido todo termo de regra (condição, zona, regra) dentro de
   elementos com o atributo data-glossario. Mouse em cima, foco ou toque mostram a explicação.
   Os termos vêm de /data/glossario.json. Conteúdo que muda (painéis) é marcado de novo sozinho. */
;(() => {
  const COR = { condicao: '#ff6b7a', zona: '#4fd6a0', regra: '#f0b44c' }
  const ROTULO = { condicao: 'Condição', zona: 'Zona', regra: 'Regra' }
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')

  const css = document.createElement('style')
  css.textContent = `
.termo{all:unset;cursor:help;font-weight:700;color:var(--cor);border-bottom:1.5px dotted color-mix(in srgb,var(--cor) 70%,transparent);border-radius:2px}
.termo:hover,.termo[aria-expanded="true"]{background:color-mix(in srgb,var(--cor) 16%,transparent)}
.termo:focus-visible{outline:2px solid var(--cor);outline-offset:2px}
#glossario-pop{position:fixed;z-index:30000;max-width:min(320px,calc(100vw - 16px));padding:10px 12px;border-radius:10px;
  background:#120f17;border:1px solid var(--cor,#3a3444);box-shadow:0 10px 30px rgba(0,0,0,.55);color:#efeaf5;
  font:14px/1.45 "Zen Kaku Gothic New",system-ui,sans-serif;pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .12s,transform .12s}
#glossario-pop.on{opacity:1;transform:none}
#glossario-pop .t{display:flex;align-items:center;gap:8px;margin-bottom:4px}
#glossario-pop .t b{color:var(--cor);font-size:15px}
#glossario-pop .t small{margin-left:auto;color:#9a93a8;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
#glossario-pop .kj{font-family:"Shippori Mincho B1",serif;font-weight:800;font-size:18px;color:var(--cor)}`
  document.head.appendChild(css)

  const pop = document.createElement('div')
  pop.id = 'glossario-pop'
  pop.setAttribute('role', 'tooltip')
  document.body.appendChild(pop)

  let termos = [],
    regex = null,
    aberto = null

  const montar = (lista) => {
    termos = lista
    // termos mais longos primeiro ("Ferida Grave" antes de "Ferido")
    // parênteses de dentro das formas viram não-capturantes, pra numeração dos grupos bater
    const limpa = (f) => f.replace(/\((?!\?)/g, '(?:')
    const partes = lista
      .flatMap((t, i) => t.formas.map((f) => ({ f: limpa(f), i })))
      .sort((a, b) => b.f.length - a.f.length)
    regex = new RegExp(
      `(?<![\\p{L}\\p{N}])(?:${partes.map((p) => `(${p.f})`).join('|')})(?![\\p{L}\\p{N}])`,
      'giu',
    )
    regex.mapa = partes.map((p) => p.i)
  }

  const marcar = (raiz) => {
    if (!regex) return
    const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.parentElement.closest('.termo,button,a,script,style,textarea,input,svg')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    })
    const nos = []
    while (andar.nextNode()) nos.push(andar.currentNode)
    for (const n of nos) {
      const txt = n.nodeValue
      regex.lastIndex = 0
      if (!regex.test(txt)) continue
      regex.lastIndex = 0
      const frag = document.createDocumentFragment()
      let ult = 0,
        m
      while ((m = regex.exec(txt))) {
        const g = m.slice(1).findIndex((x) => x !== undefined)
        const t = termos[regex.mapa[g]]
        frag.append(txt.slice(ult, m.index))
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'termo'
        b.dataset.termo = regex.mapa[g]
        b.style.setProperty('--cor', COR[t.cat])
        b.setAttribute('aria-describedby', 'glossario-pop')
        b.setAttribute('aria-expanded', 'false')
        b.textContent = m[0]
        frag.append(b)
        ult = m.index + m[0].length
      }
      frag.append(txt.slice(ult))
      n.replaceWith(frag)
    }
  }

  const idx = (el) =>
    el.dataset.termo !== undefined && /^\d+$/.test(el.dataset.termo) && el.classList.contains('termo')
      ? +el.dataset.termo
      : termos.findIndex((t) => t.nome.toLowerCase() === String(el.dataset.termo).toLowerCase())
  const ALVO = '.termo,[data-termo]'
  const mostrar = (b) => {
    const t = termos[idx(b)]
    if (!t) return
    if (aberto && aberto !== b) aberto.setAttribute('aria-expanded', 'false')
    aberto = b
    b.setAttribute('aria-expanded', 'true')
    // um <dialog> aberto fica numa camada por cima de tudo: a explicação vai junto pra dentro dele
    const camada = b.closest('dialog[open]') || document.body
    if (pop.parentNode !== camada) camada.appendChild(pop)
    pop.style.setProperty('--cor', COR[t.cat])
    pop.innerHTML = `<div class="t">${t.kj ? `<span class="kj">${t.kj}</span>` : ''}<b>${esc(t.nome)}</b><small>${ROTULO[t.cat]}</small></div>${md(t.txt)}`
    // posiciona acima do termo; se não couber, abaixo
    const r = b.getBoundingClientRect()
    pop.style.left = '0px'
    pop.style.top = '0px'
    pop.classList.add('on')
    const w = pop.offsetWidth,
      h = pop.offsetHeight
    let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)
    let y = r.top - h - 8
    if (y < 8) y = r.bottom + 8
    pop.style.left = x + 'px'
    pop.style.top = y + 'px'
  }
  const esconder = () => {
    pop.classList.remove('on')
    if (aberto) aberto.setAttribute('aria-expanded', 'false')
    aberto = null
  }

  // mouse e teclado
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest?.(ALVO)
    if (b && e.pointerType === 'mouse') mostrar(b)
  })
  document.addEventListener('pointerout', (e) => {
    const b = e.target.closest?.(ALVO)
    if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) esconder()
  })
  // no toque o foco chega antes do clique: guarda a hora pra o clique não fechar o balão que acabou de abrir
  let focoEm = 0
  document.addEventListener('focusin', (e) => {
    const b = e.target.closest?.(ALVO)
    if (b) {
      focoEm = performance.now()
      mostrar(b)
    }
  })
  document.addEventListener('focusout', (e) => {
    if (e.target.closest?.(ALVO)) esconder()
  })
  // toque: abre/fecha; tocar fora fecha
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest?.(ALVO)
      // rótulo que já é um botão (ex.: ligar/desligar característica) continua funcionando normal
      if (b && !b.classList.contains('termo') && b.matches('button,a,input,[data-a]')) {
        esconder()
        return
      }
      if (b) {
        e.preventDefault()
        e.stopPropagation()
        if (aberto === b && performance.now() - focoEm > 400) esconder()
        else mostrar(b)
        return
      }
      if (aberto) esconder()
    },
    true,
  )
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') esconder()
  })
  addEventListener('scroll', esconder, { passive: true, capture: true })

  // marca agora e sempre que o conteúdo mudar (inclusive telas do app que aparecem depois)
  const alvos = () => document.querySelectorAll('[data-glossario]')
  let pend = 0
  const obs = new MutationObserver(() => {
    if (pend) return
    pend = requestAnimationFrame(() => {
      pend = 0
      obs.disconnect()
      alvos().forEach(marcar)
      if (aberto && !aberto.isConnected) esconder()
      obs.observe(document.body, { childList: true, subtree: true, characterData: true })
    })
  })

  fetch('/data/glossario.json')
    .then((r) => r.json())
    .then((j) => {
      montar(j.termos)
      alvos().forEach(marcar)
      obs.observe(document.body, { childList: true, subtree: true, characterData: true })
    })
    .catch(() => {})

  window.Glossario = { marcar: (el) => marcar(el) }
})()
