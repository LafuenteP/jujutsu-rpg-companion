/**
 * Dicas curtas que aparecem no aviso "Sua vez" (uma sorteada por turno).
 *
 * Saem das regras do Guia (ações do turno, zonas e Técnica Livre). Os termos de regra ficam escritos
 * do jeito do glossário, para o `glossario.js` colorir e explicar no toque.
 *
 * @module lib/dicas
 */

/** @type {string[]} Texto em HTML simples (só `<b>`). */
export const DICAS = [
  '<b>Andar</b> custa 1 ação. No máximo 2 por turno.',
  'Entrar numa zona de Difícil acesso custa <b>2 ações</b>.',
  '<b>Guarda</b> (1 ação): +2 nas suas defesas até o seu próximo turno.',
  'Dá pra atacar até <b>3 vezes</b> no turno, sem penalidade.',
  '<b>Golpe reforçado</b>: 1 EA junto com o ataque soma +1d4 e rola o Dado Negro.',
  'Defender é de graça, contra <b>todos</b> os ataques que você receber.',
  '<b>Revestir</b>: quando for atingido, 1 EA tira 1d4 do dano.',
  'Alvo Afastado? Gaste 1 ação pra <b>Encurtar</b> antes do corpo a corpo.',
  '<b>Ajudar</b> (2 ações): um aliado ganha +2 no próximo teste dele.',
  '<b>Preparar</b>: escolha uma ação e um gatilho. Ela acontece fora do seu turno.',
  'Golpe nomeado custa <b>1 EA a menos</b> (mínimo 1).',
  'Vazão é o máximo de EA que você gasta neste turno.',
  'Golpe com 3 peças ou mais é técnica forte: <b>2 ações</b>.',
  '<b>Agarrar</b> e <b>Derrubar</b> não dão dano, mas deixam o alvo Agarrado ou No chão.',
  'Explicou bem como a técnica faz aquilo? O mestre pode dar <b>vantagem</b>.',
]

/**
 * Sorteia uma dica diferente da anterior.
 *
 * @param {string} [anterior] Dica mostrada da última vez.
 * @returns {string}
 */
export function sortearDica(anterior) {
  const opcoes = DICAS.filter((d) => d !== anterior)
  return opcoes[Math.floor(Math.random() * opcoes.length)]
}
