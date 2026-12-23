// Distorção do Black Flash: puxa a tela pro centro.
// - leve: só transform (encolhe, gira e entorta a página como um bloco). Roda em qualquer celular.
// - de verdade: filtro SVG que deforma os pixels (rampa = puxa pro centro, ruído = ondula). Pesado: só PC/telão.
// Uso: const desfaz = jjDistorcer(elemento, duracaoMs, { real: true })
(function () {
  let rampa = null
  const fazRampa = () => {
    if (rampa) return rampa
    const c = document.createElement('canvas'); c.width = c.height = 256
    const x = c.getContext('2d'), im = x.createImageData(256, 256)
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = (j * 256 + i) * 4; im.data[k] = i; im.data[k + 1] = j; im.data[k + 2] = 128; im.data[k + 3] = 255 }
    x.putImageData(im, 0, 0)
    return (rampa = c.toDataURL())
  }
  const fazFiltro = () => {
    let s = document.getElementById('jj-distorce-svg')
    if (s) return s
    const ns = 'http://www.w3.org/2000/svg'
    s = document.createElementNS(ns, 'svg'); s.id = 'jj-distorce-svg'
    s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute'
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
    const antes = { t: el.style.transform, o: el.style.transformOrigin, tr: el.style.transition, f: el.style.filter }
    el.style.transformOrigin = '50% 50%'
    el.style.transition = `transform ${dur}ms cubic-bezier(.55,0,.85,.35)`
    requestAnimationFrame(() => { el.style.transform = real ? 'scale(.92) rotate(-2deg)' : 'scale(.86, .74) rotate(-4deg) skewX(5deg)' })
    let id = 0
    if (real) {
      fazFiltro()
      const puxa = document.getElementById('jj-puxa'), onda = document.getElementById('jj-onda')
      el.style.filter = 'url(#jj-distorce)'
      const W = Math.max(innerWidth, innerHeight), t0 = performance.now()
      const quadro = (t) => {
        const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = p * p * (3 - 2 * p)
        puxa.setAttribute('scale', (W * 0.9 * e).toFixed(1))      // puxa pro centro
        onda.setAttribute('scale', (90 * Math.sin(p * Math.PI)).toFixed(1)) // ondula no meio do caminho
        if (p < 1) id = requestAnimationFrame(quadro)
      }
      id = requestAnimationFrame(quadro)
    }
    return () => {
      cancelAnimationFrame(id)
      el.style.transform = antes.t; el.style.transformOrigin = antes.o; el.style.transition = antes.tr; el.style.filter = antes.f
    }
  }
})()
