/**
 * Manda a ficha de um personagem para o tabuleiro (Painéis de Zona). Uso do mestre.
 *
 * A ficha entra numa fila no `localStorage`; o tabuleiro, aberto agora ou já aberto em outra aba,
 * lê a fila e cria (ou atualiza) o token correspondente.
 *
 * @param {string} id Id da ficha em `personagens`.
 */
export function levarProTabuleiro(id) {
  try {
    const fila = JSON.parse(localStorage.getItem('jj-tab-importar') || '[]')
    if (!fila.includes(id)) fila.push(id)
    localStorage.setItem('jj-tab-importar', JSON.stringify(fila))
  } catch {
    // Sem localStorage: o mestre ainda pode usar "+ Token de uma ficha" no próprio tabuleiro.
  }
  window.open('/ferramentas/zonas.html', 'jj-tabuleiro')
}
