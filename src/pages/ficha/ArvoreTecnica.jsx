/**
 * Aba Técnica da Minha árvore: Maestria (1 a 5). A técnica é usada de forma livre, montando golpes com peças
 * (ver Golpes.jsx). A Maestria define quantas peças cabem num golpe e o dado da técnica. Regras: Sistema/Técnica Livre.md
 */
import { dadoDaTecnica, maestriaDe } from './Golpes'

const NIVEIS = [
  { lv: 1, txt: 'Golpes simples: só o efeito.' },
  { lv: 2, txt: 'Um detalhe a mais: longe, vários, dura, mais forte...' },
  { lv: 3, txt: 'Golpes fortes (3 peças = 2 ações). Requisito da Expansão de Domínio.' },
  { lv: 4, txt: 'Combinações: dois efeitos com alcance ou duração.' },
  { lv: 5, txt: 'Assinatura: o máximo que sua técnica alcança.' },
]

/**
 * Escada da Maestria (1 a 5).
 *
 * @param {{d: object, mestre: boolean, comprar: Function, esquecer: Function}} props `comprar(nivel)`
 *   sobe para o nível; `esquecer()` desce um nível (só o mestre).
 */
export default function ArvoreTecnica({ d, mestre, comprar, esquecer }) {
  if (d.tecnica?.nome === 'Restrição Celestial')
    return <p className="mute">Restrição Celestial não tem técnica inata: a sua força vem do corpo.</p>
  const m = maestriaDe(d),
    saldo = d.pontosTreino ?? 0
  return (
    <div className="mae">
      <p className="mute">
        Você usa <b>{d.tecnica?.nome || 'sua técnica'}</b> do jeito que imaginar, montando golpes com peças na
        ficha (<b>✦ Montar golpe</b>). A <b>Maestria</b> diz quantas peças cabem num golpe. Subir de nível
        custa o <b>nível</b> em Pontos de Treino.
      </p>
      <ol className="mae-niveis">
        {NIVEIS.map(({ lv, txt }) => {
          const on = lv <= m,
            prox = lv === m + 1
          return (
            <li key={lv} className={on ? 'on' : prox ? 'prox' : 'lock'}>
              <span className="mae-lv">{lv}</span>
              <div className="mae-tx">
                <b>Maestria {lv}</b>
                <span>
                  Até <b>{lv}</b> {lv > 1 ? 'peças' : 'peça'} por golpe · dado da técnica{' '}
                  <b>{dadoDaTecnica(lv)}</b>
                </span>
                <small>{txt}</small>
              </div>
              {on && <span className="mae-ok">{lv === 1 ? 'Inicial' : 'Aprendida ✓'}</span>}
              {prox && (
                <button className="btn pri" disabled={saldo < lv} onClick={() => comprar(lv)}>
                  Subir ({lv} pontos)
                </button>
              )}
              {on && lv === m && lv > 1 && mestre && (
                <button className="btn mini" onClick={esquecer}>
                  Desfazer
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {saldo < m + 1 && m < 5 && (
        <p className="mute pequeno">
          Faltam pontos pra Maestria {m + 1}: você tem {saldo}.
        </p>
      )}
    </div>
  )
}
