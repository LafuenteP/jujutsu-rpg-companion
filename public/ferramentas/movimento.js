// Animações do site. Antes a gente seguia o "reduzir movimento" do sistema (Windows: Efeitos de animação),
// mas muito PC vem com isso desligado sem a pessoa saber, e o site ficava parado (sem GIFs, sem cinematics).
// Agora só reduz se a pessoa escolher no site: localStorage 'jj-animacoes' = 'reduzidas'.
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
