// Animações: ligadas por padrão, mesmo se o sistema pedir "reduzir movimento".
// Só ficam reduzidas se a pessoa escolher no site (ver public/ferramentas/movimento.js).
export const calmo = () => {
  try {
    return localStorage.getItem('jj-animacoes') === 'reduzidas'
  } catch {
    return false
  }
}
export const setCalmo = (sim) => {
  try {
    sim ? localStorage.setItem('jj-animacoes', 'reduzidas') : localStorage.removeItem('jj-animacoes')
  } catch {}
  document.documentElement.classList.toggle('calmo', sim)
}
