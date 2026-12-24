import {Icon} from '../components/ui'
import './native.css'

/* Shared pieces that give module screens the same look as Account and Pay: a balance card with a row of round icon actions,
   and list rows with an icon tile, a title, a note and the amount or status on the right. They only draw; the screen keeps
   its own click handlers and rules. */

/* Round icon actions on their own, for screens that lead with something other than a number (for example an ID card). */
export function ActionTiles({actions = []}) {
  return actions.length > 0 ? (
    <div className="tiles nv-actions" role="group" aria-label="Quick actions">
      {actions.map(action => (
        <button type="button" className="tile" key={action.label} onClick={action.onClick} disabled={action.disabled}>
          <span className="tile-icon">
            <Icon name={action.icon} />
            {action.badge ? (
              <b className="nv-badge">
                {action.badge}
                <span className="nv-sr"> {action.badgeText}</span>
              </b>
            ) : null}
          </span>
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  ) : null
}

/* A navy card that leads with a number or a status, then up to four round icon actions underneath, like the Account screen. */
export function ModuleHero({label, value, sub, note, actions = []}) {
  return (
    <>
      <section className="rw-hero nv-hero" aria-label={note || label}>
        <small>{label}</small>
        <strong className="rw-hero-value">{value}</strong>
        {sub && <span className="rw-hero-sub">{sub}</span>}
      </section>
      <ActionTiles actions={actions} />
    </>
  )
}

/* A card that holds rows. */
export const Rows = ({children, label}) => (
  <ul className="records nv-rows" aria-label={label}>
    {children}
  </ul>
)

/* One row: icon tile, title and note on the left; amount, status or a control on the right. */
export function Row({icon, media, title, sub, amount, chip, tone = 'open', aside, direction, onClick}) {
  const content = (
    <>
      {media}
      {!media && icon && (
        <span
          className={
            'tile-icon' +
            (direction === 'in'
              ? ' incoming'
              : direction === 'out'
                ? ' outgoing'
                : direction === 'declined'
                  ? ' declined'
                  : '')
          }>
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="nv-text">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {(amount || chip || aside) && (
        <span className="nv-side">
          {amount && <strong className={'record-amount' + (direction ? ' ' + direction : '')}>{amount}</strong>}
          {chip && (
            <span className="mk-chip" data-tone={tone}>
              {chip}
            </span>
          )}
          {aside}
        </span>
      )}
    </>
  )
  return (
    <li className="nv-li">
      {onClick ? (
        <button type="button" className="record nv-row" onClick={onClick}>
          {content}
        </button>
      ) : (
        <div className="record nv-row">{content}</div>
      )}
    </li>
  )
}
