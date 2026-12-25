/**
 * Enquadramento do retrato do personagem, usado na ficha, no mural e na Mesa.
 *
 * O ajuste fica salvo em `dados.retratoAjuste` como `{ x, y, z }`: deslocamento em porcentagem do
 * tamanho da imagem e zoom, sempre ancorado no meio da borda de baixo.
 *
 * @module lib/retrato
 */

/** Ajuste neutro: sem deslocamento e sem zoom. */
export const AJUSTE_PADRAO = { x: 0, y: 0, z: 1 }

/**
 * Converte o ajuste salvo em estilo CSS para a `<img>` do retrato.
 *
 * @param {{x?: number, y?: number, z?: number}} [a] Ajuste salvo na ficha.
 * @returns {{transform: string, transformOrigin: string}}
 */
export const estiloRetrato = (a) => {
  const { x, y, z } = { ...AJUSTE_PADRAO, ...(a || {}) }
  return { transform: `translate(${x}%, ${y}%) scale(${z})`, transformOrigin: '50% 100%' }
}
