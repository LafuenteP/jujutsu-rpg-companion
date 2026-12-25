/**
 * Efeitos de tela das cinematics: `window.jjDistorcer` (Black Flash) e `window.jjOndular` (Expansão de
 * Domínio). Cada um tem dois modos:
 *
 * - leve: só `transform`, a página se mexe como um bloco. Roda em qualquer celular.
 * - de verdade (`{ real: true }`): filtro SVG que deforma os pixels. Pesado: só PC e telão.
 *
 * Os dois respeitam a chave de animações do site e devolvem uma função que desfaz o efeito.
 */

/**
 * Distorção do Black Flash: puxa a tela para o centro (rampa) e faz ondular (ruído).
 *
 * @example const desfaz = jjDistorcer(elemento, 1100, { real: true })
 */
;(function () {
  let rampa = null
  const fazRampa = () => {
    if (rampa) return rampa
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d'),
      im = x.createImageData(256, 256)
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const k = (j * 256 + i) * 4
        im.data[k] = i
        im.data[k + 1] = j
        im.data[k + 2] = 128
        im.data[k + 3] = 255
      }
    x.putImageData(im, 0, 0)
    return (rampa = c.toDataURL())
  }
  const fazFiltro = () => {
    let s = document.getElementById('jj-distorce-svg')
    if (s) return s
    const ns = 'http://www.w3.org/2000/svg'
    s = document.createElementNS(ns, 'svg')
    s.id = 'jj-distorce-svg'
    s.setAttribute('width', '0')
    s.setAttribute('height', '0')
    s.style.position = 'absolute'
    s.innerHTML = `<filter id="jj-distorce" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feImage href="${fazRampa()}" preserveAspectRatio="none" result="rampa"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="7" result="ruido"/>
      <feDisplacementMap id="jj-puxa" in="SourceGraphic" in2="rampa" scale="0" xChannelSelector="R" yChannelSelector="G" result="puxado"/>
      <feDisplacementMap id="jj-onda" in="puxado" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`
    document.body.appendChild(s)
    return s
  }
  window.jjDistorcer = (el, dur, op = {}) => {
    if (!el) return () => {}
    const real = !!op.real
    const antes = {
      t: el.style.transform,
      o: el.style.transformOrigin,
      tr: el.style.transition,
      f: el.style.filter,
    }
    el.style.transformOrigin = '50% 50%'
    el.style.transition = `transform ${dur}ms cubic-bezier(.55,0,.85,.35)`
    requestAnimationFrame(() => {
      el.style.transform = real ? 'scale(.92) rotate(-2deg)' : 'scale(.86, .74) rotate(-4deg) skewX(5deg)'
    })
    let id = 0
    if (real) {
      fazFiltro()
      const puxa = document.getElementById('jj-puxa'),
        onda = document.getElementById('jj-onda')
      el.style.filter = 'url(#jj-distorce)'
      const W = Math.max(innerWidth, innerHeight),
        t0 = performance.now()
      const quadro = (t) => {
        const p = Math.min(1, Math.max(0, (t - t0) / dur)),
          e = p * p * (3 - 2 * p)
        puxa.setAttribute('scale', (W * 0.9 * e).toFixed(1)) // puxa pro centro
        onda.setAttribute('scale', (90 * Math.sin(p * Math.PI)).toFixed(1)) // ondula no meio do caminho
        if (p < 1) id = requestAnimationFrame(quadro)
      }
      id = requestAnimationFrame(quadro)
    }
    return () => {
      cancelAnimationFrame(id)
      el.style.transform = antes.t
      el.style.transformOrigin = antes.o
      el.style.transition = antes.tr
      el.style.filter = antes.f
    }
  }
})()

/**
 * Ondas da gota (Expansão de Domínio): a tela tremula em anéis que saem do centro, como água.
 * No modo de verdade, um mapa de anéis cresce do centro e deforma os pixels.
 *
 * @example const desfaz = jjOndular(elemento, 1900, { real: true })
 */
;(function () {
  let mapa = null
  const fazMapa = () => {
    if (mapa) return mapa
    const N = 384,
      c = document.createElement('canvas')
    c.width = c.height = N
    const x = c.getContext('2d'),
      im = x.createImageData(N, N)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const dx = (i - N / 2) / (N / 2),
          dy = (j - N / 2) / (N / 2),
          r = Math.hypot(dx, dy),
          k = (j * N + i) * 4
        // 3 anéis; mais fortes perto da borda (a frente da onda), somem no centro e fora do círculo
        const env = r >= 1 ? 0 : Math.pow(r, 1.4) * (1 - r) * 4
        const a = Math.sin(r * Math.PI * 6) * env
        const ux = r ? dx / r : 0,
          uy = r ? dy / r : 0
        im.data[k] = 128 + 127 * a * ux
        im.data[k + 1] = 128 + 127 * a * uy
        im.data[k + 2] = 128
        im.data[k + 3] = 255
      }
    x.putImageData(im, 0, 0)
    return (mapa = c.toDataURL())
  }
  const fazFiltro = () => {
    let s = document.getElementById('jj-ondas-svg')
    if (s) return s
    const ns = 'http://www.w3.org/2000/svg'
    s = document.createElementNS(ns, 'svg')
    s.id = 'jj-ondas-svg'
    s.setAttribute('width', '0')
    s.setAttribute('height', '0')
    s.style.position = 'absolute'
    s.innerHTML = `<filter id="jj-ondas" filterUnits="userSpaceOnUse" x="-50" y="-50" width="5000" height="5000" color-interpolation-filters="sRGB">
      <feFlood flood-color="rgb(128,128,128)" result="neutro"/>
      <feImage id="jj-anel" href="${fazMapa()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="anel"/>
      <feComposite in="anel" in2="neutro" operator="over" result="mapa"/>
      <feDisplacementMap id="jj-ondula" in="SourceGraphic" in2="mapa" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`
    document.body.appendChild(s)
    return s
  }
  window.jjOndular = (el, dur, op = {}) => {
    if (!el || (window.jjCalmo ? window.jjCalmo() : false)) return () => {}
    const antes = { f: el.style.filter, o: el.style.transformOrigin }
    let id = 0,
      anim = null
    if (op.real) {
      fazFiltro()
      const anel = document.getElementById('jj-anel'),
        ond = document.getElementById('jj-ondula')
      el.style.filter = 'url(#jj-ondas)'
      const r = el.getBoundingClientRect()
      const cx = (op.x ?? innerWidth / 2) - r.left,
        cy = (op.y ?? innerHeight / 2) - r.top
      const M = Math.hypot(Math.max(cx, r.width - cx), Math.max(cy, r.height - cy)) * 2.3,
        t0 = performance.now()
      const quadro = (t) => {
        const p = Math.min(1, (t - t0) / dur),
          s = 40 + M * (1 - Math.pow(1 - p, 2))
        anel.setAttribute('x', (cx - s / 2).toFixed(1))
        anel.setAttribute('y', (cy - s / 2).toFixed(1))
        anel.setAttribute('width', s.toFixed(1))
        anel.setAttribute('height', s.toFixed(1))
        ond.setAttribute('scale', (120 * Math.min(1, p * 8) * Math.pow(1 - p, 1.1)).toFixed(1))
        if (p < 1) id = requestAnimationFrame(quadro)
        else el.style.filter = antes.f
      }
      id = requestAnimationFrame(quadro)
    } else {
      el.style.transformOrigin = '50% 50%'
      anim = el.animate(
        [
          { transform: 'none' },
          { transform: 'scale(1.018)', offset: 0.12 },
          { transform: 'scale(.99) translateY(2px)', offset: 0.3 },
          { transform: 'scale(1.008)', offset: 0.5 },
          { transform: 'scale(.997)', offset: 0.72 },
          { transform: 'none' },
        ],
        { duration: dur, easing: 'ease-out' },
      )
    }
    return () => {
      cancelAnimationFrame(id)
      anim?.cancel()
      el.style.filter = antes.f
      el.style.transformOrigin = antes.o
    }
  }
})()
