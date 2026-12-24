import {evaluatePassword} from '../../lib/passwordRules'

/* The rules as a list: grey, green when met, red when missed after Save. */
export function PasswordChecklist({password, person, attempted}) {
  const rules = evaluatePassword(password, person).filter(rule => !rule.hidden)
  return (
    <div className="password-rules-box">
      <strong id="password-rules-title">Password must have</strong>
      <ul className="password-rules" aria-labelledby="password-rules-title">
        {rules.map(rule => {
          const state = rule.met ? 'met' : attempted ? 'failed' : 'idle'
          return (
            <li key={rule.id} className={state}>
              <span className="password-rule-mark" aria-hidden="true">
                {state === 'met' ? '✓' : state === 'failed' ? '✕' : ''}
              </span>
              <span>{rule.label}</span>
              <span className="sr-only">{state === 'met' ? ' — done' : state === 'failed' ? ' — not met' : ''}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
