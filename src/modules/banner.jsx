import { Icon } from '../ui'
import './banner.css'

/* The picture header on the home page of each new module: a coloured band behind the status bar, a round back button that
   stays in view, and one drawn illustration. The first card after it overlaps the band. Colours come from banner.css, so
   the pictures follow light and dark mode. Pictures are decoration only. */

const ink = {stroke: 'var(--bi)', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round'}
const card = {...ink, fill: 'var(--bc)'}
const acc = {...ink, fill: 'var(--ba)'}
const soft = {...ink, fill: 'var(--bs)'}
const line = {...ink, fill: 'none'}

const art = {
  islamic: <>
    <clipPath id="mod-cres"><circle cx="128" cy="82" r="56"/></clipPath>
    <circle cx="128" cy="82" r="56" {...acc}/>
    <circle cx="156" cy="70" r="46" fill="var(--band)" stroke="var(--bi)" strokeWidth={3} clipPath="url(#mod-cres)"/>
    <path d="M184 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" {...card}/>
    <path d="M222 54v-10M214 44h16" {...line}/>
    <rect x="206" y="54" width="32" height="54" rx="13" {...card}/>
    <path d="M206 80h32M222 54v54" {...line}/>
    <rect x="212" y="108" width="20" height="9" rx="3" {...acc}/>
    <circle cx="254" cy="128" r="17" {...soft}/>
    <path d="M254 136l-8-8a4.5 4.5 0 0 1 8-5 4.5 4.5 0 0 1 8 5z" {...card} strokeWidth={2}/>
    <path d="M60 150h190" {...line}/>
  </>,
  takaful: <>
    <path d="M150 20L214 44V86C214 120 188 140 150 152C112 140 86 120 86 86V44Z" {...card}/>
    <path d="M150 20L214 44V86C214 120 188 140 150 152Z" fill="var(--bs)" stroke="none" opacity=".6"/>
    <path d="M150 20L214 44V86C214 120 188 140 150 152C112 140 86 120 86 86V44Z" {...line}/>
    <path d="M120 88l22 22 40-46" {...line} stroke="var(--ba)" strokeWidth={9}/>
    <path d="M62 56v16M54 64h16M244 58v14M237 65h14M236 124v12M230 130h12" {...line} stroke="var(--ba)" strokeWidth={4}/>
    <circle cx="66" cy="112" r="6" {...soft}/>
  </>,
  'smart-money': <>
    <ellipse cx="96" cy="128" rx="40" ry="13" {...acc}/>
    <path d="M56 128v-14a40 13 0 0 0 80 0v14" {...acc}/>
    <ellipse cx="96" cy="114" rx="40" ry="13" {...acc}/>
    <path d="M56 114v-14a40 13 0 0 0 80 0v14" {...acc}/>
    <ellipse cx="96" cy="100" rx="40" ry="13" {...soft}/>
    <path d="M154 78Q184 64 212 78V132Q184 118 154 132Z" {...card}/>
    <path d="M212 78Q240 64 270 78V132Q240 118 212 132Z" {...card}/>
    <path d="M212 78v54" {...line}/>
    <path d="M170 94q16-6 28 0M170 108q16-6 28 0M228 94q16-6 28 0M228 108q16-6 28 0" {...line} strokeWidth={2}/>
    <path d="M96 76V50" {...line}/>
    <path d="M96 56c0-14 12-20 26-18-1 14-10 22-26 18Z" {...acc}/>
    <path d="M96 62c0-10-8-16-20-14 1 11 8 17 20 14Z" {...soft}/>
  </>,
  market: <>
    <rect x="40" y="104" width="46" height="40" rx="6" {...acc}/>
    <path d="M40 120h46M63 104v40" {...line} strokeWidth={2}/>
    <path d="M110 64h96l8 80H102Z" {...card}/>
    <path d="M136 64V52a22 22 0 0 1 44 0v12" {...line}/>
    <path d="M142 100q16 14 32 0" {...line}/>
    <g transform="rotate(14 248 96)"><path d="M224 70h44l14 16-14 16h-44z" {...acc}/><circle cx="236" cy="86" r="4" fill="var(--bc)" stroke="var(--bi)" strokeWidth={2}/></g>
    <path d="M232 128h40" {...line}/>
  </>,
  family: <>
    <circle cx="120" cy="58" r="22" {...card}/>
    <path d="M80 148v-26a40 40 0 0 1 80 0v26Z" {...card}/>
    <circle cx="198" cy="88" r="16" {...acc}/>
    <path d="M170 148v-16a28 28 0 0 1 56 0v16Z" {...acc}/>
    <path d="M160 34l-9-9a6 6 0 0 1 9-8 6 6 0 0 1 9 8z" {...soft}/>
    <path d="M50 150h210" {...line}/>
  </>,
  'education-fund': <>
    <path d="M104 92v30c0 12 92 12 92 0V92" {...card}/>
    <path d="M150 38L246 72L150 106L54 72Z" {...acc}/>
    <path d="M246 72v42" {...line}/>
    <circle cx="246" cy="118" r="7" {...soft}/>
    <circle cx="70" cy="132" r="18" {...soft}/>
    <path d="M70 124v16M64 128h9a4 4 0 0 1 0 8h-9" {...line} strokeWidth={2.5}/>
    <path d="M254 40v12M248 46h12" {...line} stroke="var(--ba)" strokeWidth={4}/>
  </>,
  id: <>
    <g transform="rotate(-6 150 90)">
      <rect x="76" y="40" width="148" height="96" rx="13" {...card}/>
      <rect x="76" y="40" width="148" height="22" rx="11" {...acc}/>
      <circle cx="114" cy="90" r="16" {...soft}/>
      <path d="M92 124a22 22 0 0 1 44 0" {...soft}/>
      <path d="M146 84h58M146 98h46M146 112h32" {...line} strokeWidth={4}/>
    </g>
    <circle cx="226" cy="124" r="17" {...acc}/>
    <path d="M218 124l6 6 10-12" {...line} stroke="var(--bc)" strokeWidth={4}/>
    <path d="M52 60v12M46 66h12" {...line} stroke="var(--ba)" strokeWidth={4}/>
  </>,
  campus: <>
    <rect x="52" y="116" width="196" height="16" rx="8" {...acc}/>
    <path d="M86 116a32 32 0 0 1 64 0Z" {...card}/>
    <path d="M106 84q-5-9 0-18M122 84q-5-9 0-18" {...line} strokeWidth={2.5}/>
    <path d="M168 116V82h30v34" {...card}/>
    <path d="M198 90h8a8 8 0 0 1 0 16h-8" {...line}/>
    <rect x="212" y="98" width="30" height="18" rx="3" {...soft}/>
    <path d="M212 106h30" {...line} strokeWidth={2}/>
    <path d="M60 140h180" {...line}/>
  </>,
}

export function ModuleBanner({slug, title, go, onBack, compact, action}) {
  const back = () => { if (onBack) onBack(); else if (history.state?.from) history.back(); else go?.('/modules') }
  return <>
    <div className="mod-back"><div className="mod-bar"><h1>{title}</h1></div><button type="button" aria-label="Back" onClick={back}><Icon name="back"/></button>{action && <button type="button" className="mod-action" aria-label={action.label} onClick={action.onClick}><Icon name={action.icon}/></button>}</div>
    <header className="mod-banner" data-module={slug} data-compact={compact ? '' : undefined}>
      {!compact && <svg viewBox="0 0 300 160" aria-hidden="true" focusable="false">{art[slug]}</svg>}
    </header>
  </>
}
