/**
 * Preferência de animação para as ferramentas em HTML (carregar no `<head>`).
 *
 * O site não segue o "reduzir movimento" do sistema: muito PC com Windows vem com "Efeitos de
 * animação" desligado sem a pessoa saber, e tudo ficava parado. A redução só vale quando a pessoa
 * escolhe no site (`localStorage['jj-animacoes'] = 'reduzidas'`).
 *
 * Expõe `window.jjCalmo()` e mantém a classe `calmo` no `<html>` (usada no CSS: `html.calmo ...`).
 */
;(function () {
  var calmo = function () {
    try {
      return localStorage.getItem('jj-animacoes') === 'reduzidas'
    } catch (e) {
      return false
    }
  }
  window.jjCalmo = calmo
  document.documentElement.classList.toggle('calmo', calmo())
  addEventListener('storage', function (e) {
    if (e.key === 'jj-animacoes') document.documentElement.classList.toggle('calmo', calmo())
  })
})()
