import {useEffect, useRef, useState} from 'react'

/* The centre Pay button. A tap opens Pay as before. Pressing and holding opens three quick actions that fan out above the button:
   scan to pay, receive money and show the payment code. Lift your finger on one to choose it, or lift and tap one. */
const actions = [
  {key: 'code', label: 'Pay at cashier', icon: 'barcode', to: '/pay/code'},
  {key: 'scan', label: 'Scan to pay', icon: 'scan', to: '/pay/scan'},
  {key: 'receive', label: 'My QR code', icon: 'myQr', to: '/pay/receive'}
]
const HOLD_MS = 380

export function PayTabButton({selected, onTap, go}) {
  const [open, setOpen] = useState(false)
  const [hot, setHot] = useState('')
  const [byKey, setByKey] = useState(false)
  const timer = useRef(0)
  const held = useRef(false)
  const menu = useRef(null)

  const close = () => {
    setOpen(false)
    setHot('')
  }
  const choose = item => {
    close()
    go(item.to, false, '', 'pay-up')
  }
  const openMenu = () => {
    held.current = true
    setByKey(false)
    setOpen(true)
    navigator.vibrate?.(12)
  }

  useEffect(() => {
    if (!open) return
    const onKey = event => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => () => clearTimeout(timer.current), [])

  const hotAt = event =>
    document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-quick]')?.dataset.quick || ''

  return (
    <>
      {open && <div className="quick-dim" onPointerDown={close} aria-hidden="true" />}
      {open && (
        <div className="quick-menu" role="menu" aria-label="Quick actions" ref={menu}>
          {actions.map((item, index) => (
            <button
              type="button"
              role="menuitem"
              key={item.key}
              data-quick={item.key}
              data-hot={hot === item.key || undefined}
              style={{'--quick-order': index}}
              onClick={() => choose(item)}
              autoFocus={index === 0 && byKey}>
              <span>
                <img src={'/masrif/' + item.icon + '.svg'} width="26" height="26" alt="" />
              </span>
              {item.label}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={'pay-tab ' + (selected ? 'selected' : '')}
        aria-current={selected ? 'page' : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={event => {
          held.current = false
          if (event.pointerType === 'mouse' && event.button !== 0) return
          clearTimeout(timer.current)
          timer.current = setTimeout(openMenu, HOLD_MS)
        }}
        onPointerMove={event => {
          if (open && held.current) setHot(hotAt(event))
        }}
        onPointerUp={event => {
          clearTimeout(timer.current)
          if (open && held.current) {
            const key = hotAt(event)
            const item = actions.find(entry => entry.key === key)
            if (item) choose(item)
          }
        }}
        onPointerCancel={() => clearTimeout(timer.current)}
        onPointerLeave={() => {
          if (!open) clearTimeout(timer.current)
        }}
        onContextMenu={event => event.preventDefault()}
        onKeyDown={event => {
          if (event.key === 'ArrowUp' || event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            held.current = false
            setByKey(true)
            setOpen(true)
          }
        }}
        onClick={() => {
          if (held.current) {
            held.current = false
            return
          }
          if (open) close()
          else onTap()
        }}>
        <span>
          <img src="/masrif/pay-tab.svg" width="48" height="48" alt="" />
        </span>
        Pay
      </button>
    </>
  )
}
