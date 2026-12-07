import { ModuleBanner } from '../banner'

/* Shared pieces for the Takaful screens: a slim banner page, a white lead card that overlaps the band, and the plan pictures. */

export function Screen({title, back, go, children}) {
  return <div className="module-flow rw tk">
    <ModuleBanner slug="takaful" title={title} go={go} onBack={back} compact/>
    {children}
  </div>
}

/* The first card on a page. It leads with the one thing the person needs most. */
export function Lead({label, title, sub, tone, center, seal, children}) {
  return <section className={'tk-lead' + (center ? ' center' : '')} data-tone={tone}>
    {seal && <span className="tk-lead-seal"><Seal size={56}/></span>}
    {label && <small>{label}</small>}{title && <strong className="tk-lead-title">{title}</strong>}{sub && <span className="tk-lead-sub">{sub}</span>}{children}
  </section>
}

/* A thin bar that fills with the share of something that is left. */
export const Meter = ({value, label}) => <div className="tk-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100"><i style={{width: Math.max(0, Math.min(100, value)) + '%'}}/></div>


const ink = {stroke: 'var(--bi)', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round'}
const card = {...ink, fill: 'var(--bc)'}
const acc = {...ink, fill: 'var(--pa)'}
const line = {...ink, fill: 'none'}

/* The seal: an eight-point star with a ring and a mark. It says whether the cover is in force. */
export function Seal({tone = 'ok', size = 88}) {
  const mark = tone === 'ok' ? 'M37 51l9 9 17-20' : tone === 'bad' ? 'M39 39l22 22M61 39L39 61' : 'M38 50h24'
  return <svg className="tk-seal" data-tone={tone} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <g className="tk-seal-star"><rect x="18" y="18" width="64" height="64" rx="6"/><rect x="18" y="18" width="64" height="64" rx="6" transform="rotate(45 50 50)"/></g>
    <circle cx="50" cy="50" r="27" className="tk-seal-ring"/>
    <path d={mark} className="tk-seal-mark"/>
  </svg>
}

/* A strip of eight-point stars for the top edge of the certificate. */
export const Lattice = () => <svg className="tk-lattice" width="100%" height="30" aria-hidden="true" focusable="false">
  <defs><pattern id="tk-lat" width="30" height="30" patternUnits="userSpaceOnUse">
    <polygon points="15.0,3.0 17.4,9.1 23.5,6.5 20.9,12.6 27.0,15.0 20.9,17.4 23.5,23.5 17.4,20.9 15.0,27.0 12.6,20.9 6.5,23.5 9.1,17.4 3.0,15.0 9.1,12.6 6.5,6.5 12.6,9.1" className="tk-lat-star"/><circle cx="15" cy="15" r="2" className="tk-lat-dot"/>
  </pattern></defs>
  <rect width="100%" height="30" fill="url(#tk-lat)"/>
</svg>

/* One drawn picture per plan. Colours come from the card (--pa) and the banner palette, so they follow dark mode. */
const art = {
  student: <>
    <path d="M70 26L118 46L70 66L22 46Z" {...acc}/>
    <path d="M44 56v20c0 10 52 10 52 0V56" {...card}/>
    <path d="M118 46v26" {...line}/><circle cx="118" cy="76" r="4.5" {...card}/>
    <path d="M104 88l14-5 14 5v12c0 10-8 15-14 18-6-3-14-8-14-18Z" {...card} transform="translate(-6 -6) scale(.9)"/>
  </>,
  personal: <>
    <path d="M24 62a46 46 0 0 1 92 0Z" {...acc}/>
    <path d="M70 62v34a7 7 0 0 1-14 0" {...line}/>
    <circle cx="100" cy="82" r="10" {...card}/>
    <path d="M82 116v-8a18 18 0 0 1 36 0v8Z" {...card}/>
  </>,
  education: <>
    <path d="M18 40q26-10 50 0V96q-24-10-50 0Z" {...card}/>
    <path d="M68 40q26-10 50 0V96q-24-10-50 0Z" {...card}/>
    <path d="M68 40v56" {...line}/>
    <path d="M30 56q14-4 26 0M30 68q14-4 26 0M80 56q14-4 26 0" {...line} strokeWidth={2}/>
    <ellipse cx="108" cy="104" rx="20" ry="7" {...acc}/><ellipse cx="108" cy="96" rx="20" ry="7" {...acc}/>
    <path d="M100 30v-8M96 26h8" {...line} strokeWidth={3}/>
  </>,
  travel: <>
    <rect x="30" y="56" width="64" height="48" rx="8" {...acc}/>
    <path d="M52 56v-9a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v9M30 76h64M46 56v48M78 56v48" {...line}/>
    <path d="M102 38l22-10-4 6 14 4-4 5-14-2-6 8-4-1 4-10z" {...card} transform="translate(-10 -4)"/>
    <path d="M118 78a9 9 0 1 1 18 0c0 7-9 16-9 16s-9-9-9-16Z" {...card} transform="translate(-8 4)"/>
  </>,
  family: <>
    <path d="M14 56a56 56 0 0 1 112 0Z" {...acc}/>
    <circle cx="48" cy="76" r="9" {...card}/><path d="M32 112v-8a16 16 0 0 1 32 0v8Z" {...card}/>
    <circle cx="92" cy="76" r="9" {...card}/><path d="M76 112v-8a16 16 0 0 1 32 0v8Z" {...card}/>
    <circle cx="70" cy="90" r="6.5" {...acc}/><path d="M59 112v-5a11 11 0 0 1 22 0v5Z" {...acc}/>
  </>,
}

/* A full-width plan card: name, one line, price, and a drawn picture over a soft blob. */
export const PlanCard = ({plan, onClick, price}) => <button type="button" className="tk-pc" data-plan={plan.id} onClick={onClick}>
  <span className="tk-pc-text"><strong>{plan.name}</strong><small>{plan.blurb}</small><b>{price}</b></span>
  <svg viewBox="0 0 140 120" aria-hidden="true" focusable="false">{art[plan.id] || art.student}</svg>
</button>
