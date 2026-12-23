// Enquadramento do retrato: deslocamento (% do tamanho da imagem) e zoom, ancorado embaixo no meio.
// Guardado na ficha em dados.retratoAjuste = { x, y, z }. Usado na ficha, no mural e na Mesa.
export const AJUSTE_PADRAO = { x: 0, y: 0, z: 1 }
export const estiloRetrato = (a) => {
  const { x, y, z } = { ...AJUSTE_PADRAO, ...(a || {}) }
  return { transform: `translate(${x}%, ${y}%) scale(${z})`, transformOrigin: '50% 100%' }
}
