// Regras usadas pela ficha e pela criação (parte dos jogadores, sem segredos)
export const ATRIBUTOS = [
  { id: 'agi', kj: '速', nome: 'Agilidade', ab: 'Agi' },
  { id: 'for', kj: '力', nome: 'Força', ab: 'For' },
  { id: 'vig', kj: '体', nome: 'Vigor', ab: 'Vig' },
  { id: 'int', kj: '知', nome: 'Intelecto', ab: 'Int' },
  { id: 'car', kj: '魅', nome: 'Carisma', ab: 'Car' },
  { id: 'ea', kj: '呪', nome: 'Energia Amaldiçoada', ab: 'EA' },
]
export const DADOS = ['d4', 'd6', 'd8', 'd10', 'd12']
export const FACES = [4, 6, 8, 10, 12]

export const PERICIAS = [
  { nome: 'Acrobacia', at: 'agi' },
  { nome: 'Furtividade', at: 'agi' },
  { nome: 'Pontaria', at: 'agi' },
  { nome: 'Reflexos', at: 'agi' },
  { nome: 'Atletismo', at: 'for' },
  { nome: 'Luta', at: 'for' },
  { nome: 'Armas', at: 'for' },
  { nome: 'Fortitude', at: 'vig' },
  { nome: 'Garra', at: 'vig' },
  { nome: 'Investigação', at: 'int' },
  { nome: 'Percepção', at: 'int' },
  { nome: 'Saber Jujutsu', at: 'int' },
  { nome: 'Medicina', at: 'int' },
  { nome: 'Persuasão', at: 'car' },
  { nome: 'Enganação', at: 'car' },
  { nome: 'Intimidação', at: 'car' },
  { nome: 'Intuição', at: 'car' },
  { nome: 'Barreiras', at: 'ea' },
  { nome: 'Sentir Energia', at: 'ea' },
  { nome: 'Blindagem', at: 'ea' },
]
// Perícia: sem treino = d4 (nível 0). d6 custa 1 passo, d8 custa 2 no total. Máximo d8 na criação.
export const PASSOS_PERICIA = 8
export const BONUS_SEM_LINHAGEM = 2
export const MAX_PERICIA_CRIACAO = 2

// Arma sugerida por estilo (categoria de dano do sistema)
export const ARMAS_POR_ESTILO = {
  Boxe: ['Faixas nas mãos (desarmado)'],
  Karatê: ['Faixas nas mãos (desarmado)'],
  Judô: ['Desarmado (faixa do judogi)'],
  Sumô: ['Desarmado'],
  'Kung Fu': ['Desarmado'],
  Taekwondo: ['Desarmado (chutes)'],
  Lâminas: ['Katana (normal)', 'Wakizashi (leve)', 'Duas wakizashi (leve)'],
  Hastes: ['Bō (duas mãos)', 'Yari (duas mãos)', 'Naginata (duas mãos)'],
  Arremesso: ['Kunais (arremesso)', 'Shuriken (arremesso)', 'Kunai de corrente (arremesso)'],
}

export const md = (t = '') =>
  String(t)
    .replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/^([a-zà-ú])/, (c) => c.toUpperCase())
