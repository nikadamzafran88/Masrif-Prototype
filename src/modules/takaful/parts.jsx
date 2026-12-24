import {ModuleBanner} from '../banner'
import studentArt from './art/student.svg'
import personalArt from './art/personal.svg'
import educationArt from './art/education.svg'
import travelArt from './art/travel.svg'
import familyArt from './art/family.svg'

/* Shared pieces for the Takaful screens: a slim banner page, a white lead card that overlaps the band, and the plan cards. */

/* flat: the page starts with a plain heading, not a card over the band. focus: a task step, so the tab bar is hidden. */
export function Screen({title, back, go, action, flat, focus, children}) {
  return (
    <div className={'module-flow rw tk' + (flat ? ' tk-flat' : '') + (focus ? ' tk-focus' : '')}>
      <ModuleBanner slug="takaful" title={title} go={go} onBack={back} compact action={action} />
      {children}
    </div>
  )
}

/* The first card on a page. It leads with the one thing the person needs most. */
export function Lead({label, title, sub, tone, center, children}) {
  return (
    <section className={'tk-lead' + (center ? ' center' : '')} data-tone={tone}>
      {label && <small>{label}</small>}
      {title && <strong className="tk-lead-title">{title}</strong>}
      {sub && <span className="tk-lead-sub">{sub}</span>}
      {children}
    </section>
  )
}

export const StepHead = ({title, index, total}) => (
  <div className="tk-head">
    <small>
      Step {index + 1} of {total}
    </small>
    <div
      className="rw-bar"
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={index + 1}
      aria-valuemin="1"
      aria-valuemax={total}>
      <i style={{width: ((index + 1) / total) * 100 + '%'}} />
    </div>
    {title && <h2>{title}</h2>}
  </div>
)

/* Sits right under the field it is about. errors maps a field name to its message, so every problem on a step shows at once. */
export const FieldError = ({errors, field}) =>
  errors[field] ? (
    <p className="tk-field-error" role="alert">
      {errors[field]}
    </p>
  ) : null

/* A thin bar that fills with the share of something that is left. */
export const Meter = ({value, label}) => (
  <div
    className="tk-meter"
    role="progressbar"
    aria-label={label}
    aria-valuenow={Math.round(value)}
    aria-valuemin="0"
    aria-valuemax="100">
    <i style={{width: Math.max(0, Math.min(100, value)) + '%'}} />
  </div>
)

/* One picture per plan. Student, personal, education and travel are Icons8 "Bouncy" illustrations; family is our own drawing. */
const art = {student: studentArt, personal: personalArt, education: educationArt, travel: travelArt, family: familyArt}

/* A full-width plan card: name, one line, price, and a drawn picture over a soft blob. */
export const PlanCard = ({plan, onClick, price}) => (
  <button type="button" className="tk-pc" data-plan={plan.id} onClick={onClick}>
    <span className="tk-pc-text">
      <strong>{plan.name}</strong>
      <small>{plan.blurb}</small>
      <b>{price}</b>
    </span>
    <img src={art[plan.id] || art.student} alt="" width="116" height="100" />
  </button>
)
