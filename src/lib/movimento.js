/**
 * Preferência de animação do site.
 *
 * As animações ficam ligadas por padrão, mesmo que o sistema operacional peça "reduzir movimento":
 * muitos PCs com Windows vêm com essa opção desligada sem a pessoa saber, e o site ficava sem GIFs e
 * sem cinematics. A redução só acontece quando a pessoa escolhe no próprio site. A mesma chave é lida
 * pelas ferramentas em HTML (ver `public/ferramentas/movimento.js`).
 *
 * @module lib/movimento
 */

const CHAVE = 'jj-animacoes'

/**
 * Diz se a pessoa pediu animações reduzidas.
 *
 * @returns {boolean}
 */
export const calmo = () => {
  try {
    return localStorage.getItem(CHAVE) === 'reduzidas'
  } catch {
    return false
  }
}

/**
 * Liga ou desliga as animações reduzidas e atualiza a classe `calmo` do `<html>`.
 *
 * @param {boolean} sim `true` para reduzir as animações.
 */
export const setCalmo = (sim) => {
  try {
    sim ? localStorage.setItem(CHAVE, 'reduzidas') : localStorage.removeItem(CHAVE)
  } catch {
    // Sem localStorage (modo privado restrito): vale só até recarregar a página.
  }
  document.documentElement.classList.toggle('calmo', sim)
}
