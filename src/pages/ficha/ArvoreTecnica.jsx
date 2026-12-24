// Árvore da técnica inata: 5 níveis, 2 opções por nível (molde). O mestre escreve os níveis 1 e 2 quando a
// técnica cai e o resto conforme a campanha (dados.tecnica.arvore = [{ lv, op: [{nome, fx}, {nome, fx}] }]).
// Até lá aparece "?". Compra: uma opção por nível, em ordem; custo = nível.
import { useState } from 'react'
import { md } from '../../data/regras'

export default function ArvoreTecnica({ d, mestre, comprar, esquecer }) {
  const [sel, setSel] = useState(null)
  const arv = d.tecnica?.arvore || []
  const tem = d.tecArvore || {}, saldo = d.pontosTreino ?? 0
  const nivel = (lv) => arv.find((x) => x.lv === lv)
  const escolhido = (lv) => tem[lv]?.op
  const livre = (lv) => lv === 1 || escolhido(lv - 1) != null
  if (d.tecnica?.nome === 'Restrição Celestial') return <p className="mute">Restrição Celestial não tem técnica inata: a sua força vem do corpo.</p>
  const opSel = sel && nivel(sel.lv)?.op?.[sel.i]
  return (
    <div className="at">
      <p className="mute">A árvore de <b>{d.tecnica?.nome || 'sua técnica'}</b>: 5 níveis, 2 opções em cada (você escolhe uma por nível, em ordem). Custa o <b>nível</b> em Pontos de Treino. O mestre escreve os níveis conforme a campanha avança; o que ainda não foi escrito aparece como <b>?</b>.</p>
      <ol className="at-niveis">
        {[1, 2, 3, 4, 5].map((lv) => {
          const n = nivel(lv)
          return (
            <li key={lv} className={livre(lv) ? '' : 'lock'}>
              <span className="at-lv">Nv {lv}</span>
              {[0, 1].map((i) => {
                const op = n?.op?.[i], on = escolhido(lv) === i, outra = escolhido(lv) != null && !on
                return (
                  <button key={i} className={'at-op' + (on ? ' on' : '') + (outra ? ' off' : '') + (!op ? ' q' : '') + (sel?.lv === lv && sel?.i === i ? ' sel' : '')} onClick={() => setSel({ lv, i })}>
                    {op ? op.nome : '?'}
                  </button>
                )
              })}
            </li>
          )
        })}
      </ol>
      {sel && (
        <aside className="ae-painel" aria-live="polite">
          {!opSel ? <><h3>Nível {sel.lv}</h3><p className="mute">O mestre ainda não escreveu este nível. Ele aparece conforme a campanha avança.</p></> : (
            <>
              <small className="ae-ramo-nm">Nível {sel.lv} · opção {sel.i ? 'B' : 'A'}</small>
              <h3>{opSel.nome}</h3>
              <p data-glossario="" dangerouslySetInnerHTML={{ __html: md(opSel.fx || '') }} />
              <div className="ae-acoes">
                {escolhido(sel.lv) === sel.i
                  ? <>{<button className="btn" disabled>Aprendida ✓</button>}{mestre && escolhido(sel.lv + 1) == null && <button className="btn" onClick={() => esquecer(sel.lv)}>Esquecer</button>}</>
                  : escolhido(sel.lv) != null ? <button className="btn" disabled>Você escolheu a outra opção</button>
                    : !livre(sel.lv) ? <button className="btn" disabled>Exige o nível anterior</button>
                      : <button className="btn pri" disabled={saldo < sel.lv} onClick={() => comprar(sel.lv, sel.i)}>Aprender ({sel.lv} {sel.lv > 1 ? 'pontos' : 'ponto'})</button>}
              </div>
            </>
          )}
        </aside>
      )}
    </div>
  )
}
