// Fundo de mangá do site todo (mesmo clima da roleta): kanji vazados nos cantos, manchas de retícula e
// onomatopeias. Fica parado (fixo), atrás de tudo, sem custo por quadro. Cada página tem seus kanji.
import { useLocation } from 'react-router-dom'

const KANJI = [
  [/^\/$/, ['呪', '術', '廻', '戦'], ['ドン', 'ゴゴゴ']],
  [/^\/guia/, ['読', '学', '掟', '技'], ['パラ', 'ドン']],
  [/^\/entrar/, ['門', '入', '鍵', '印'], ['ガチャ', 'スッ']],
  [/^\/feiticeiros/, ['生', '徒', '縁', '志'], ['ザッ', 'ドン']],
  [/^\/mesa/, ['卓', '師', '采', '局'], ['ゴゴゴ', 'カッ']],
  [/^\/ficha/, ['魂', '体', '技', '命'], ['ドン', 'バッ']],
]

export default function Fundo() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/cena')) return null
  const [, k, o] = KANJI.find(([re]) => re.test(pathname)) || KANJI[0]
  return (
    <div className="fundo-manga" aria-hidden="true">
      {k.map((c, i) => (
        <span key={c + i} className={'fm-k fk' + (i + 1)}>
          {c}
        </span>
      ))}
      <i className="fm-r fr1" />
      <i className="fm-r fr2" />
      <i className="fm-r fr3" />
      {o.map((c, i) => (
        <span key={c + i} className={'fm-o fo' + (i + 1)}>
          {c}
        </span>
      ))}
    </div>
  )
}
