// Mestre: manda uma ficha pro tabuleiro (Painéis de Zona). A ficha entra numa fila no navegador
// e o tabuleiro (aberto agora ou já aberto em outra aba) cria ou atualiza o token dela.
export function levarProTabuleiro(id) {
  try {
    const fila = JSON.parse(localStorage.getItem('jj-tab-importar') || '[]')
    if (!fila.includes(id)) fila.push(id)
    localStorage.setItem('jj-tab-importar', JSON.stringify(fila))
  } catch {
    /* sem localStorage: o mestre usa o "+ Token de uma ficha" no tabuleiro */
  }
  window.open('/ferramentas/zonas.html', 'jj-tabuleiro')
}
