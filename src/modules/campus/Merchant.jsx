import {useState} from 'react'
import {Button} from '../../components/ui'
import {money, parseAmount} from '../../lib/demo'
import {menuOf, salesFor, stageOf, ordersFor, queueNumber, slotWords} from './service'
import {myStall, stalls} from './data'
import {ModuleHero, Row, Rows} from '../native'
import {ModuleBanner} from '../banner'

/* The merchant's side of SKEB Campus: incoming orders, the menu and today's sales.
   In a real launch this is a separate tablet or web app that uses the same orders. Here it works on the orders placed on this device. */

const stall = stalls.find(entry => entry.id === myStall)
const tone = stage =>
  stage === 'Ready' || stage === 'Collected' ? 'ok' : stage === 'Declined' || stage === 'Cancelled' ? 'warn' : 'open'

function PriceField({entry, onSave}) {
  const [text, setText] = useState((entry.price / 100).toFixed(2))
  const commit = () => {
    const value = parseAmount(text.trim())
    if (Number.isFinite(value) && value >= 10 && value <= 50000) onSave(value)
    else setText((entry.price / 100).toFixed(2))
  }
  return (
    <label className="cp-price">
      Price (RM)
      <input
        inputMode="decimal"
        autoComplete="off"
        maxLength={7}
        value={text}
        onChange={event => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
    </label>
  )
}

export function Merchant({go, store, now, today, onAction, onMenu, onLunch}) {
  const [tab, setTab] = useState('orders')
  const mine = ordersFor(store.orders, myStall)
  const open = mine.filter(order => !['Collected', 'Declined', 'Cancelled'].includes(stageOf(order, now, stall)))
  const sales = salesFor(store.orders, myStall, today, now, stall)
  const menu = menuOf(stall, store.menu)
  return (
    <div className="module-flow rw mk cp">
      <ModuleBanner slug="campus" title="SKEB Campus" go={go} />
      <ModuleHero
        label={stall.name + ' · sales today'}
        value={money(sales.sales)}
        sub={sales.orders + (sales.orders === 1 ? ' order' : ' orders') + ' · ' + open.length + ' open'}
        note="Merchant"
      />
      <div className="segments" role="group" aria-label="Merchant sections">
        {[
          ['orders', 'Orders'],
          ['menu', 'Menu'],
          ['sales', 'Sales']
        ].map(([id, label]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'orders' &&
        (mine.length === 0 ? (
          <p className="rw-note">No orders yet. Orders placed by a student on this device appear here.</p>
        ) : (
          <Rows label="Orders">
            {mine.map(order => {
              const stage = stageOf(order, now, stall)
              const actions =
                stage === 'Sent'
                  ? [
                      ['accept', 'Accept'],
                      ['decline', 'Decline']
                    ]
                  : stage === 'Accepted'
                    ? [
                        ['preparing', 'Start preparing'],
                        ['decline', 'Decline']
                      ]
                    : stage === 'Preparing'
                      ? [['ready', 'Mark ready']]
                      : []
              return (
                <Row
                  key={order.id}
                  icon="bag"
                  title={order.ref + ' · ' + queueNumber(order)}
                  sub={
                    order.lines.map(line => line.qty + ' × ' + line.name).join(', ') +
                    ' · pickup ' +
                    slotWords(order.slot)
                  }
                  amount={money(order.total)}
                  chip={stage}
                  tone={tone(stage)}
                  aside={
                    actions.length > 0 && (
                      <span className="cp-order-side">
                        {actions.map(([action, label]) => (
                          <Button kind="secondary" key={action} onClick={() => onAction(order, action)}>
                            {label}
                          </Button>
                        ))}
                      </span>
                    )
                  }
                />
              )
            })}
          </Rows>
        ))}
      {tab === 'menu' && (
        <>
          <div className="rw-list">
            {menu.map(entry => (
              <div className="rw-item cp-menu-edit" key={entry.id}>
                <span>
                  <strong>{entry.name}</strong>
                  <small>{entry.sold ? 'Sold out' : 'Available'}</small>
                </span>
                <PriceField key={entry.id + entry.price} entry={entry} onSave={price => onMenu(entry.id, {price})} />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={entry.sold}
                    onChange={event => onMenu(entry.id, {sold: event.target.checked})}
                  />{' '}
                  Sold out
                </label>
              </div>
            ))}
          </div>
          <p className="rw-note">Changes show to students straight away.</p>
        </>
      )}
      {tab === 'sales' && (
        <div className="module-panel">
          <h3>Today</h3>
          <div className="rw-item">
            <span>
              <strong>Orders</strong>
            </span>
            <b>{sales.orders}</b>
          </div>
          <div className="rw-item">
            <span>
              <strong>Sales</strong>
            </span>
            <b>{money(sales.sales)}</b>
          </div>
          <div className="rw-item">
            <span>
              <strong>Collected, ready to pay out</strong>
              <small>Paid to your bank the next working day</small>
            </span>
            <b>{money(sales.payout)}</b>
          </div>
          <div className="rw-item">
            <span>
              <strong>Still to collect</strong>
              <small>Paid out once the student collects</small>
            </span>
            <b>{money(sales.waiting)}</b>
          </div>
          <p className="rw-note">Declined and cancelled orders are paid back to the student and are not counted.</p>
        </div>
      )}
      <label className="mk-switch">
        <input type="checkbox" checked={store.lunch} onChange={event => onLunch(event.target.checked)} />
        <span>
          <strong>Demo: pretend it is lunchtime (12:00)</strong>
          <small>For showing the stalls as open at any hour.</small>
        </span>
      </label>
    </div>
  )
}
