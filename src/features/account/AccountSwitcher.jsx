import {useRef} from 'react'
import {Button, CloseButton, Icon} from '../../components/ui'

export function AccountSwitcher({accounts, selected, onSelect, openNew}) {
  const sheet = useRef(null)
  const choose = id => {
    onSelect(id)
    sheet.current.close()
  }
  return (
    <>
      <button type="button" className="account-switch" aria-haspopup="dialog" onClick={() => sheet.current.showModal()}>
        Switch <Icon name="chevron" size={14} />
      </button>
      <dialog
        ref={sheet}
        className="sheet"
        aria-labelledby="account-switch-title"
        onClick={event => {
          if (event.target === sheet.current) sheet.current.close()
        }}>
        <div className="sheet-body stack">
          <div className="row">
            <h2 id="account-switch-title">Your accounts</h2>
            <CloseButton label="Close accounts" onClick={() => sheet.current.close()} />
          </div>
          {accounts.map(item => (
            <button
              type="button"
              key={item.id}
              className="module-row account-option"
              aria-pressed={selected === item.id}
              onClick={() => choose(item.id)}>
              <span>
                <strong>{item.name}</strong>
                <small>
                  •••• {item.number.slice(-4)}
                  {item.student ? ' · Linked to your student card' : ''}
                </small>
              </span>
              {selected === item.id && <Icon name="check" size={20} />}
            </button>
          ))}
          <Button
            kind="secondary"
            onClick={() => {
              sheet.current.close()
              openNew()
            }}>
            Open a new account
          </Button>
        </div>
      </dialog>
    </>
  )
}
