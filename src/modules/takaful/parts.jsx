import { ModuleBanner } from '../banner'
import { Icon } from '../../ui'
import { planIcon } from './data'

/* Shared pieces for the Takaful screens: a slim banner page, a white lead card that overlaps the band, and the plan pictures. */

export function Screen({title, back, go, children}) {
  return <div className="module-flow rw tk">
    <ModuleBanner slug="takaful" title={title} go={go} onBack={back} compact/>
    {children}
  </div>
}

/* The first card on a page. It leads with the one thing the person needs most. */
export function Lead({label, title, sub, tone, center, children}) {
  return <section className={'tk-lead' + (center ? ' center' : '')} data-tone={tone}>
    {label && <small>{label}</small>}{title && <strong className="tk-lead-title">{title}</strong>}{sub && <span className="tk-lead-sub">{sub}</span>}{children}
  </section>
}

/* A thin bar that fills with the share of something that is left. */
export const Meter = ({value, label}) => <div className="tk-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100"><i style={{width: Math.max(0, Math.min(100, value)) + '%'}}/></div>


export const PlanTile = ({plan, onClick, price}) => <button type="button" className="tk-pc" data-plan={plan.id} onClick={onClick}>
  <span className="tk-pc-icon"><Icon name={planIcon[plan.id] || 'shield'} size={22}/></span>
  <strong>{plan.name}</strong><small>{plan.tag}</small><b>{price}</b>
</button>
