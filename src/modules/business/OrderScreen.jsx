import {useState} from 'react'
import {Button} from '../../components/ui'
import {money} from '../../lib/demo'
import {Chat, Page, Sheet} from '../market/parts'
import {fmt} from '../market/data'
import {declineReasons, nextAction, quickReplies, statusLabel, stepOf, stepsFor} from './orders'

/* One order in full: progress, who it is for, what to pack, and the next step. */
export function OrderScreen({order, back, go, advance, decline, send}) {
  const [sheet, setSheet] = useState('')
  const at = stepOf(order.status)
  const cancelled = order.status === 'Cancelled'
  const delivery = order.method === 'Delivery'
  const close = () => setSheet('')

  return (
    <Page slug="business" className="sl" title={'Order ' + order.id} back={back} go={go}>
      {cancelled ? (
        <p className="sl-cancelled" role="status">
          <strong>Cancelled</strong>
          {order.reason && <span>{order.reason}</span>}
        </p>
      ) : (
        <ol className="sl-steps" aria-label="Order progress">
          {stepsFor(order.method).map((name, index) => (
            <li key={name} data-state={index <= at ? 'done' : 'next'} aria-current={index === at ? 'step' : undefined}>
              {name}
            </li>
          ))}
        </ol>
      )}

      <section className="sl-block" aria-label="Customer">
        <div className="sl-line">
          <strong>{order.buyer}</strong>
          <span className="mk-chip" data-tone={cancelled ? 'warn' : order.status === 'Completed' ? 'ok' : 'open'}>
            {statusLabel(order)}
          </span>
        </div>
        <p>{delivery ? 'Deliver to: ' + (order.address || 'address not given') : 'Picks up at your shop'}</p>
        {order.note && <p className="sl-quote">“{order.note}”</p>}
        <small>
          {order.phone || 'No phone number'}, ordered {fmt(order.date)}
        </small>
        <div className="sl-contact">
          <button type="button" onClick={() => setSheet('chat')}>
            Message
          </button>
          {order.phone && <a href={'tel:' + order.phone.replace(/\s/g, '')}>Call</a>}
        </div>
      </section>

      <section className="sl-block" aria-label="Items">
        {order.lines.map((line, index) => (
          <div className="sl-line" key={index}>
            <span className="sl-item">
              {line.qty} × {line.name}
              {[line.variant, ...(line.extras || [])].filter(Boolean).length > 0 && (
                <small>{[line.variant, ...(line.extras || [])].filter(Boolean).join(', ')}</small>
              )}
              {line.note && <em>“{line.note}”</em>}
            </span>
            <span>{money(line.qty * line.price)}</span>
          </div>
        ))}
        <div className="sl-line sl-total">
          <strong>Total, paid in SKEB</strong>
          <strong>{money(order.total)}</strong>
        </div>
        {order.market && !cancelled && <small>SKEB pays you after the buyer confirms they have it.</small>}
      </section>

      {nextAction(order) && !cancelled && <Button onClick={() => advance(order)}>{nextAction(order)}</Button>}
      {(order.status === 'New' || order.status === 'Accepted') && (
        <button type="button" className="sl-remove" onClick={() => setSheet('decline')}>
          {order.status === 'New' ? 'Decline order' : 'Cancel order'}
        </button>
      )}

      {sheet === 'decline' && (
        <Sheet title={order.status === 'New' ? 'Why are you declining?' : 'Why are you cancelling?'} close={close}>
          <p>The buyer gets their money back.</p>
          {declineReasons.map(reason => (
            <Button
              key={reason}
              kind="secondary"
              onClick={() => {
                close()
                decline(order, reason)
              }}>
              {reason}
            </Button>
          ))}
        </Sheet>
      )}
      {sheet === 'chat' && (
        <Sheet title={'Message ' + order.buyer} close={close}>
          <Chat
            thread={order.messages.map(message => ({...message, from: message.from === 'shop' ? 'me' : 'shop'}))}
            quick={quickReplies}
            send={text => send(order, text)}
            label="No messages yet. Pick a quick reply or write your own."
          />
        </Sheet>
      )}
    </Page>
  )
}
