import {useState} from 'react'
import {Icon} from '../components/ui'

const homeUpdates = [
  ['Student account', 'Your student card comes with its own account.', 'new-student-account', '/modules/id'],
  ['Pay at cashier', 'Show your code and pay at the counter.', 'new-cashier', '/pay/code'],
  ['Zakat', 'Calculate and pay your zakat.', 'new-zakat', '/modules/zakat']
]

export function HomeUpdates({go}) {
  const [current, setCurrent] = useState(0)
  return (
    <section className="home-updates" aria-labelledby="home-updates-title">
      <h2 id="home-updates-title">What’s New?</h2>
      <div
        className="home-update-track"
        onScroll={event =>
          setCurrent(Math.round(event.currentTarget.scrollLeft / (event.currentTarget.clientWidth + 10)))
        }>
        {homeUpdates.map(([title, text, art, target]) => (
          <button
            type="button"
            className="home-update-card"
            key={target}
            style={{
              backgroundImage: 'linear-gradient(90deg,#07153ab3 40%,#07153a00 78%),url(/banners/' + art + '.webp)'
            }}
            onClick={() => go(target)}>
            <span className="home-update-copy">
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="home-update-dots" aria-hidden="true">
        {homeUpdates.map(([title], index) => (
          <i key={title} data-on={index === current || undefined} />
        ))}
      </div>
    </section>
  )
}

export function BalanceToggle({hidden, toggle}) {
  const label = hidden ? 'Show balance' : 'Hide balance'
  return (
    <button className="text-button balance-toggle" onClick={toggle}>
      <Icon name={hidden ? 'eye' : 'eyeOff'} size={18} />
      {label}
    </button>
  )
}
