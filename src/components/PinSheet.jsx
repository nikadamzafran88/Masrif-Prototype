import {useCallback, useState} from 'react'
import {createPortal} from 'react-dom'
import {CodeScreen} from '../features/auth/AccessFlow'
import {storedDemoPin} from '../features/auth/demoAuth'

/* The one PIN page for anything that needs the app PIN: the sign-in keypad over the whole app.
   Six digits check themselves and five wrong tries lock it. */
export function PinSheet({
  heading,
  description,
  onSuccess,
  onClose,
  footer,
  notice,
  onBiometric,
  create,
  action,
  tries,
  onIncorrect
}) {
  const [host, setHost] = useState(null)
  const [wrong, setWrong] = useState(0)
  const used = tries ?? wrong
  const locked = used >= 5
  const anchor = useCallback(node => setHost(node?.closest('.app') ?? null), [])
  // While it is open, nothing behind it can be reached, and typing goes straight to the keypad.
  const screen = useCallback(node => {
    if (!node) return
    const behind = [...node.parentElement.children].filter(child => child !== node && !child.inert)
    behind.forEach(child => {
      child.inert = true
    })
    const form = node.querySelector('form')
    form.tabIndex = -1
    form.focus()
    return () =>
      behind.forEach(child => {
        child.inert = false
      })
  }, [])
  return (
    <span ref={anchor}>
      {host &&
        createPortal(
          <div
            className="pin-screen"
            role="dialog"
            aria-label={heading}
            ref={screen}
            onKeyDown={event => {
              if (event.key === 'Escape') onClose()
            }}>
            <CodeScreen
              heading={heading}
              description={description}
              expected={storedDemoPin()}
              create={create}
              action={action}
              onSuccess={onSuccess}
              onBack={onClose}
              footer={footer}
              onBiometric={onBiometric}
              locked={locked}
              attemptsLeft={5 - used}
              onIncorrect={() => {
                setWrong(value => value + 1)
                onIncorrect?.()
              }}
              notice={locked ? 'Too many wrong tries. Go back and try again.' : notice}
              biometricTitle="Verify with Face ID"
              biometricText="Preview of confirming with Face ID."
            />
          </div>,
          host
        )}
    </span>
  )
}
