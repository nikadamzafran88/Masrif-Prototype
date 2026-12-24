import {Icon} from '../../components/ui'
import {toneOf} from './data'

/* Product picture: the seller's photo, then the sample photo for that product (supplied by the project owner, named by product id), then our own
   drawing, and an icon tile as the last resort. Pictures are decoration; the product name is always beside them. */

const photos = Object.fromEntries(
  Object.entries(import.meta.glob('./photos/*.jpg', {eager: true, import: 'default'})).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1, -4),
    url
  ])
)

const o = {stroke: '#1d2b53', strokeWidth: 2.5, strokeLinejoin: 'round', strokeLinecap: 'round'}
const f = fill => ({...o, fill})
const l = {...o, fill: 'none'}
const steam = <path d="M40 24q-6-6 0-12M54 24q-6-6 0-12" {...l} opacity=".5" />
const plate = <ellipse cx="50" cy="66" rx="38" ry="18" {...f('#fff')} />
const mug = drink => (
  <>
    {steam}
    <path d="M25 34h42v24a18 18 0 0 1-18 18h-6a18 18 0 0 1-18-18z" {...f('#fff')} />
    <path d="M67 40h5a9 9 0 0 1 0 18h-6" {...l} />
    <ellipse cx="46" cy="34" rx="21" ry="5" {...f(drink)} />
    <path d="M18 82h56" {...l} />
  </>
)
const jar = (fill, lid) => (
  <>
    <rect x="29" y="30" width="42" height="52" rx="10" {...f(fill)} />
    <rect x="33" y="19" width="34" height="12" rx="4" {...f(lid)} />
  </>
)

const drawings = {
  kopi: ['#fdeedb', mug('#5b3420')],
  teh: ['#fdeedb', mug('#d9924a')],
  lemak: [
    '#e3f4e3',
    <>
      {plate}
      <path d="M24 64q14-30 30 0z" {...f('#fff')} />
      <ellipse cx="66" cy="62" rx="12" ry="9" {...f('#c9772f')} />
      <circle cx="52" cy="72" r="7" {...f('#d6402f')} />
      <ellipse cx="30" cy="72" rx="8" ry="4" {...f('#6bbf59')} />
    </>
  ],
  roti: [
    '#fdeedb',
    <>
      {plate}
      <ellipse cx="42" cy="62" rx="22" ry="11" {...f('#eab765')} />
      <ellipse cx="54" cy="56" rx="22" ry="11" {...f('#f3c878')} />
      <path d="M46 54q8 5 16 1" {...l} />
    </>
  ],
  mee: [
    '#ffe5dd',
    <>
      {steam}
      <path d="M18 48h64q-4 32-32 32T18 48Z" {...f('#e5533c')} />
      <path d="M24 46q8-14 16 0t16 0 16 0" {...f('#f6c453')} />
      <path d="M62 20 44 46M72 24 54 46" {...l} />
    </>
  ],
  ayam: [
    '#e3f4e3',
    <>
      {plate}
      <path d="M24 64q12-26 28 0z" {...f('#fff6df')} />
      <path d="M56 60q2-18 18-14t4 16q-8 12-22-2Z" {...f('#c9772f')} />
      <path d="m76 48 8-8" {...l} />
    </>
  ],
  sirap: [
    '#ffe3ea',
    <>
      <path d="M30 24h40l-5 58H35z" {...f('#fff')} />
      <path d="M33 40h34l-3.5 39h-27z" {...f('#ef5d7f')} />
      <rect x="40" y="46" width="11" height="11" rx="3" {...f('#ffd2dd')} />
      <rect x="50" y="60" width="11" height="11" rx="3" {...f('#ffd2dd')} />
      <path d="m58 40 10-28" {...l} />
    </>
  ],
  notebooks: [
    '#e2ecff',
    <>
      <rect x="20" y="30" width="40" height="52" rx="4" {...f('#f6c453')} />
      <rect x="30" y="24" width="40" height="52" rx="4" {...f('#6bbf9a')} />
      <rect x="40" y="18" width="40" height="52" rx="4" {...f('#5b7cfa')} />
      <path d="M50 32h20M50 41h20" {...l} stroke="#fff" />
    </>
  ],
  highlighters: [
    '#fff3c9',
    <>
      {['#f9d423', '#ff8fb1', '#7ed957', '#6ec6ff'].map((c, i) => (
        <g key={c}>
          <rect x={19 + i * 17} y="36" width="13" height="46" rx="4" {...f(c)} />
          <path d={'M' + (21 + i * 17) + ' 36v-10l9-6v16z'} {...f('#fff')} />
        </g>
      ))}
    </>
  ],
  calculator: [
    '#e2ecff',
    <>
      <rect x="27" y="14" width="46" height="72" rx="8" {...f('#34405e')} />
      <rect x="34" y="22" width="32" height="17" rx="3" {...f('#c8f0d8')} />
      {[0, 1, 2].map(r =>
        [0, 1, 2].map(c => (
          <rect
            key={r + '-' + c}
            x={34 + c * 12}
            y={46 + r * 12}
            width="8"
            height="7"
            rx="2"
            fill={r === 2 && c === 2 ? '#f5a524' : '#fff'}
          />
        ))
      )}
    </>
  ],
  powerbank: [
    '#ece6ff',
    <>
      <rect x="26" y="20" width="40" height="64" rx="9" {...f('#7b61d9')} />
      <path d="m49 36-10 17h9l-3 15 12-20h-9z" {...f('#ffd84d')} />
      <path d="M66 32q18 4 12 26t-18 22" {...l} />
    </>
  ],
  earbuds: [
    '#ece6ff',
    <>
      <rect x="22" y="50" width="56" height="32" rx="15" {...f('#fff')} />
      <path d="M22 62h56" {...l} />
      <circle cx="36" cy="26" r="10" {...f('#34405e')} />
      <path d="M36 36v10" {...l} strokeWidth={6} />
      <circle cx="64" cy="26" r="10" {...f('#34405e')} />
      <path d="M64 36v10" {...l} strokeWidth={6} />
    </>
  ],
  sleeve: [
    '#e2ecff',
    <>
      <rect x="16" y="28" width="68" height="48" rx="8" {...f('#8b95ad')} />
      <path d="M16 42h68" {...l} />
      <rect x="62" y="38" width="9" height="14" rx="3" {...f('#f5a524')} />
    </>
  ],
  honey: [
    '#fff3c9',
    <>
      {jar('#f2a81d', '#8a5a2b')}
      <path d="M40 50h20l5 9-5 9H40l-5-9z" {...f('#ffe08a')} />
    </>
  ],
  dates: [
    '#fdeedb',
    <>
      {plate}
      {[
        [34, 62, -20],
        [50, 56, 15],
        [66, 63, 35],
        [48, 70, -5]
      ].map(([x, y, r]) => (
        <ellipse
          key={x + '' + y}
          cx={x}
          cy={y}
          rx="11"
          ry="7"
          transform={'rotate(' + r + ' ' + x + ' ' + y + ')'}
          {...f('#7a3b1d')}
        />
      ))}
    </>
  ],
  nuts: [
    '#fdeedb',
    <>
      <path d="M18 50h64q-4 30-32 30T18 50Z" {...f('#6bbf9a')} />
      {[
        [32, 46],
        [46, 40],
        [60, 46],
        [70, 49],
        [40, 50],
        [54, 50]
      ].map(([x, y]) => (
        <ellipse key={x + '' + y} cx={x} cy={y} rx="8" ry="6" {...f('#d99a55')} />
      ))}
    </>
  ],
  cookies: [
    '#ffe5dd',
    <>
      {jar('#fff', '#e5533c')}
      {[
        [42, 46],
        [58, 52],
        [45, 66],
        [60, 70]
      ].map(([x, y]) => (
        <g key={x + '' + y}>
          <circle cx={x} cy={y} r="9" {...f('#e3a857')} />
          <circle cx={x - 2} cy={y - 2} r="1.5" fill="#6b3d1c" />
          <circle cx={x + 3} cy={y + 2} r="1.5" fill="#6b3d1c" />
        </g>
      ))}
    </>
  ],
  tart: [
    '#fff3c9',
    <>
      <rect x="16" y="26" width="68" height="52" rx="7" {...f('#e5533c')} />
      {[0, 1].map(r =>
        [0, 1, 2].map(c => (
          <g key={r + '-' + c}>
            <circle cx={30 + c * 20} cy={40 + r * 24} r="8" {...f('#f6c453')} />
            <circle cx={30 + c * 20} cy={40 + r * 24} r="3" fill="#b45309" />
          </g>
        ))
      )}
    </>
  ],
  tudung: [
    '#ffe3ea',
    <>
      <path
        d="M50 14c-20 0-26 18-25 36-1 14-7 24-11 32 22 8 50 8 72 0-4-8-10-18-11-32 1-18-5-36-25-36Z"
        {...f('#34508f')}
      />
      <ellipse cx="50" cy="42" rx="14" ry="17" {...f('#f3c9a5')} />
      <path d="M36 60q14 10 28 0" {...l} stroke="#fff" />
    </>
  ],
  scarf: [
    '#e3f4e3',
    <>
      <path d="M22 22h56L62 46l8 36-18-6-14 8-2-38Z" {...f('#ef8f6b')} />
      {[
        [38, 32],
        [54, 30],
        [48, 44],
        [52, 62],
        [62, 72]
      ].map(([x, y]) => (
        <circle key={x + '' + y} cx={x} cy={y} r="3.5" fill="#fff6df" />
      ))}
    </>
  ],
  guide: [
    '#e2ecff',
    <>
      <rect x="25" y="16" width="50" height="68" rx="5" {...f('#2f6bd8')} />
      <path d="M34 16v68" {...l} />
      <rect x="42" y="28" width="25" height="15" rx="3" {...f('#fff')} />
      <path d="M44 68v-9m9 9V54m9 14V50" {...l} stroke="#ffd84d" strokeWidth={5} />
    </>
  ],
  stand: [
    '#fdeedb',
    <>
      <path d="M18 44q16-10 32 0 16-10 32 0v14q-16-10-32 0-16-10-32 0Z" {...f('#fff')} />
      <path d="M50 44v14" {...l} />
      <path d="m26 58 44 26M74 58 30 84" {...l} stroke="#9a5b2a" strokeWidth={8} />
    </>
  ],
  journal: [
    '#e3f4e3',
    <>
      <rect x="26" y="16" width="48" height="68" rx="7" {...f('#2f9e7d')} />
      <path d="M63 16v68" {...l} stroke="#ffd84d" strokeWidth={5} />
      {[0, 1, 2].map(r =>
        [0, 1, 2].map(c => <circle key={r + '-' + c} cx={35 + c * 9} cy={36 + r * 10} r="1.8" fill="#fff" />)
      )}
    </>
  ],
  pencilcase: [
    '#ece6ff',
    <>
      <rect x="14" y="42" width="72" height="34" rx="16" {...f('#f5a524')} />
      <path d="M24 52h52" {...l} strokeDasharray="3 4" />
      <path d="m28 42 6-24 9 2-5 22M52 42V16h10v26" {...f('#5b7cfa')} />
    </>
  ],
  planner: [
    '#ffe5dd',
    <>
      <rect x="22" y="22" width="56" height="62" rx="7" {...f('#fff')} />
      <path d="M22 38h56" {...l} />
      <path d="M36 16v14M64 16v14" {...l} />
      <path d="m32 52 4 4 8-8M32 70l4 4 8-8M52 54h16M52 72h16" {...l} stroke="#e5533c" />
    </>
  ],
  stickers: [
    '#fff3c9',
    <>
      <circle cx="38" cy="40" r="20" {...f('#6ec6ff')} />
      <path d="M32 40q6 8 12 0" {...l} />
      <path d="m68 30 6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" {...f('#ffd84d')} />
      <path d="M40 86 26 72c-6-8 4-18 14-9 10-9 20 1 14 9Z" {...f('#ff8fb1')} />
    </>
  ]
}

export function ProductArt({product, size = 'card'}) {
  const photo = product.photo || photos[product.id]
  if (photo)
    return (
      <span className="mk-art" data-size={size}>
        <img src={photo} alt="" loading="lazy" decoding="async" />
      </span>
    )
  const drawing = drawings[product.art]
  if (drawing)
    return (
      <span className="mk-art" data-size={size} style={{background: drawing[0]}}>
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          {drawing[1]}
        </svg>
      </span>
    )
  const icon = size === 'big' ? 64 : size === 'thumb' ? 22 : 40
  return (
    <span className="mk-art" data-tone={toneOf(product.id)} data-size={size}>
      <Icon name={product.icon || 'gift'} size={icon} />
    </span>
  )
}
