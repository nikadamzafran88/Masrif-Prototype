import {alertMe} from '../../features/profile/alerts'
import {useEffect, useRef, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {FlowDetails} from '../../components/FeatureFlow'
import {readDemo} from '../../lib/demoStorage'
import {money} from '../../lib/demo'
import {bus} from '../../app/events'
import {familyKey, familyStart} from '../family/data'
import {idKey, idStart, school} from '../id/data'
import {statusOf} from '../id/service'
import {fundKey, fundStart} from '../education-fund/data'
import {allStalls, campusKey, campusStart, campuses, lunchMinute, stages, stallPlaces} from './data'
import {
  canCancel,
  canCollect,
  cartCount,
  cartLines,
  closedText,
  closesText,
  distanceText,
  hoursText,
  isBusy,
  isFinal,
  isOpen,
  isoDay,
  lineTotal,
  menuOf,
  minuteNow,
  newRef,
  pickupSlots,
  queueNumber,
  refundDue,
  settleStage,
  soldOutInCart,
  stageOf,
  whereAmI,
  campusAccess,
  NOW,
  slotText,
  slotWords
} from './service'
import {Merchant} from './Merchant'
import {menuPhoto, stallPhoto} from './photos'
import {ModuleHero, Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import {Page, PaySheet, PromoHero, Sheet, Stepper} from '../market/parts'
import '../market/Market.css'
import './Campus.css'

/* SKEB Campus: order from campus stalls and pay hostel and school bills.
   Merchants run their stall from the Merchant role. Campus is separate from Family: it pays from the signed-in account through
   the shared payment check, and only people tied to a university (or a parent of a student) can use it. The stalls, prices
   and bills are sample data.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const loadStore = () => ({...campusStart, ...readDemo(campusKey, campusStart)})
const loadFamily = () => ({...familyStart, ...readDemo(familyKey, familyStart)})
const loadFund = () => ({...fundStart, ...readDemo(fundKey, fundStart)})
const stageHeadline = {
  Sent: 'Waiting for the stall to accept',
  Accepted: 'Accepted · in the queue',
  Preparing: 'Being prepared',
  Ready: 'Ready to collect'
}
const stallOf = id => allStalls.find(entry => entry.id === id)
const loadId = () => ({...idStart, ...readDemo(idKey, idStart)})
const tone = stage =>
  stage === 'Ready' || stage === 'Collected' ? 'ok' : stage === 'Declined' || stage === 'Cancelled' ? 'warn' : 'open'
/* An inner page: the pinned top bar carries the title, and the arrow goes back. */
const FlowStep = ({title, back, go, children}) => (
  <Page slug="campus" title={title} back={back} go={go} className="cp">
    {children}
  </Page>
)
const stamp = () =>
  new Date().toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
const dueText = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})

export function Campus({go, balance = 0, onSpend, onCredit, role = 'student'}) {
  const [store, setStore] = useState(loadStore)
  const [now, setNow] = useState(() => new Date().getTime())
  const [today] = useState(() => isoDay())
  const [page, setPage] = useState('home')
  const [stallId, setStallId] = useState('')
  const [cart, setCart] = useState({})
  const [slot, setSlot] = useState(NOW)
  const [orderId, setOrderId] = useState('')
  const [invoiceId, setInvoiceId] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [spot, setSpot] = useState({state: 'idle'})
  const [pick, setPick] = useState(false)
  const latest = useRef(null)
  const save = next => {
    localStorage.setItem(campusKey, JSON.stringify(next))
    setStore(next)
  }
  const minute = store.lunch ? lunchMinute : minuteNow(now)
  const stall = stallOf(stallId)
  const order = store.orders.find(entry => entry.id === orderId)
  const access = campusAccess({
    role,
    idActive: statusOf(loadId().credential, now) === 'active',
    hasFamily: loadFamily().children.length > 0,
    demoStudent: store.demoStudent
  })
  /* The student's own university, and the campus whose shops are showing: the one they are standing at, else their own. */
  const homeCampus = campuses.find(entry => entry.name === school.name) || campuses[0]
  const demoPlace = store.place
  const campus =
    campuses.find(
      entry =>
        entry.id ===
        (demoPlace === 'other'
          ? 'pts'
          : demoPlace === 'on'
            ? homeCampus.id
            : spot.state === 'on'
              ? spot.campusId
              : homeCampus.id)
    ) || homeCampus

  const fund = loadFund()
  const home = () => {
    setError('')
    setDone(null)
    setSheet(false)
    setCartOpen(false)
    setPage('home')
  }
  const go2 = target => {
    setError('')
    setDone(null)
    setSheet(false)
    setCartOpen(false)
    setPage(target)
  }
  /* Where the student is. The real reading is only taken when they tap, is never saved, and the demo choice overrides it. */
  const here = demoPlace === 'other' ? 'on' : demoPlace || spot.state
  function checkLocation() {
    if (!navigator.geolocation) {
      setSpot({state: 'unavailable'})
      return
    }
    setSpot({state: 'checking'})
    navigator.geolocation.getCurrentPosition(
      position => setSpot(whereAmI({lat: position.coords.latitude, lng: position.coords.longitude}, campuses)),
      failure => setSpot({state: failure.code === 1 ? 'denied' : 'unavailable'}),
      {timeout: 8000, maximumAge: 60000}
    )
  }
  const wallet = 'Your account, ' + money(balance)

  /* ---------- money ---------- */
  /* Every payment comes from the signed-in account, through the shared payment check. */
  function pay({name: payee, amount: value, ref}) {
    const check = canPay({amount: value, balance})
    if (!check.ok) return {ok: false, reason: check.reason}
    const id = crypto.randomUUID()
    onSpend({id, name: payee, category: 'Campus', amount: value, orderRef: ref})
    return {ok: true, payer: 'account', id}
  }
  /* Ask the rules before the PIN screen, so nobody enters a PIN for a payment that will be refused. Returns the reason, or '' when it can go ahead. */
  function refusal(details) {
    const check = canPay({amount: details.amount, balance})
    return check.ok ? '' : check.reason
  }
  const refund = entry => onCredit(entry.total, 'Campus refund · ' + entry.stallName, 'Refund')

  /* ---------- order progress: final stages, refunds and alerts happen once ---------- */
  function reconcile(current, time) {
    let changed = false
    const orders = current.orders.map(entry => {
      const place = stallOf(entry.stallId)
      let next = settleStage(entry, time, place)
      const stage = stageOf(next, time, place)
      const told = next.told || []
      if ((stage === 'Accepted' || stage === 'Ready') && !told.includes(stage)) {
        next = {...next, told: stage === 'Ready' ? [...told, 'Accepted', 'Ready'] : [...told, stage]}
        alertMe(
          stage === 'Ready' ? 'Order ready' : 'Order accepted',
          entry.stallName + ' · ' + (stage === 'Ready' ? 'queue number ' + queueNumber(entry) : entry.ref)
        )
      }
      if (next.final && refundDue(next, time, place)) {
        refund(next)
        next = {...next, refunded: true}
        alertMe(
          next.final === 'Declined' ? 'Order declined' : 'Order cancelled',
          entry.stallName + ' · ' + money(entry.total) + ' is back with you.'
        )
      }
      if (next !== entry) changed = true
      return next
    })
    return changed ? {...current, orders} : current
  }
  useEffect(() => {
    latest.current = {store, reconcile}
  })
  useEffect(() => {
    const run = () => {
      const time = new Date().getTime()
      setNow(time)
      const {store: current, reconcile: step} = latest.current
      const next = step(current, time)
      if (next !== current) {
        localStorage.setItem(campusKey, JSON.stringify(next))
        setStore(next)
      }
    }
    const first = setTimeout(run, 0)
    const timer = setInterval(run, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  const menuFor = place => menuOf(place, store.menu)
  const setQty = (id, qty) => {
    setCart(previous => {
      const next = {...previous}
      if (qty <= 0) delete next[id]
      else next[id] = Math.min(qty, 9)
      return next
    })
    setError('')
  }
  const openStall = id => {
    if (id !== stallId) {
      setCart({})
      setSlot(NOW)
    }
    setStallId(id)
    go2('stall')
  }

  function placeOrder(confirmed) {
    const menu = menuFor(stall)
    const lines = cartLines(menu, cart)
    const total = lineTotal(menu, cart)
    if (lines.length === 0) {
      setError('Add something to your order.')
      return
    }
    if (!isOpen(stall, minute)) {
      setError(stall.name + ' is closed. ' + closedText(stall, minute) + '.')
      return
    }
    const gone = soldOutInCart(menu, cart)
    if (gone.length) {
      setError(gone.join(', ') + ' just sold out. Remove it to continue.')
      return
    }
    if (!slot) {
      setError('Choose when you will collect it.')
      return
    }
    if (!confirmed) {
      const reason = refusal({name: stall.name, category: stall.category, amount: total, ref: ''})
      if (reason) {
        setError(reason)
        return
      }
      setError('')
      setSheet(true)
      return
    }
    const ref = newRef(),
      from = wallet
    const result = pay({name: stall.name, category: stall.category, amount: total, ref})
    if (!result.ok) {
      setError(result.reason)
      return
    }
    const entry = {
      id: crypto.randomUUID(),
      ref,
      stallId: stall.id,
      stallName: stall.name,
      category: stall.category,
      lines,
      total,
      slot,
      placedAt: new Date().getTime(),
      date: today,
      payer: result.payer,
      recordId: result.id
    }
    save({...store, orders: [entry, ...store.orders]})
    bus.emit('campus.order', {ref, stall: stall.id, total})
    alertMe('Order sent', stall.name + ' · ' + ref)
    setDone({
      amount: money(total),
      to: stall.name,
      order: entry.id,
      receipt: result.id,
      rows: [
        ['Order', ref],
        ['Queue number', queueNumber(entry)],
        ['Items', lines.map(line => line.qty + ' × ' + line.name).join(', ')],
        ['Collect at', slotText(slot) + ' · ' + stall.place],
        ['Paid from', from],
        ['Date', stamp()],
        ['Status', 'Paid, waiting for the stall']
      ]
    })
    setCart({})
    setSlot(NOW)
    setOrderId(entry.id)
    setError('')
    setPage('done')
  }
  const cancelOrder = () =>
    save(
      reconcile(
        {...store, orders: store.orders.map(entry => (entry.id === order.id ? {...entry, final: 'Cancelled'} : entry))},
        new Date().getTime()
      )
    )
  const collectOrder = entry =>
    save({...store, orders: store.orders.map(item => (item.id === entry.id ? {...item, final: 'Collected'} : item))})
  const collect = () =>
    save({
      ...store,
      orders: store.orders.map(entry => (entry.id === order.id ? {...entry, final: 'Collected'} : entry))
    })

  /* The merchant moves an order along by hand; the clock still moves it forward if they do not. */
  function merchantAction(entry, action) {
    const patch =
      action === 'accept'
        ? {accepted: true, stage: 'Accepted'}
        : action === 'preparing'
          ? {stage: 'Preparing'}
          : action === 'ready'
            ? {stage: 'Ready'}
            : {final: 'Declined'}
    save(
      reconcile(
        {...store, orders: store.orders.map(item => (item.id === entry.id ? {...item, ...patch} : item))},
        new Date().getTime()
      )
    )
  }
  const editMenu = (id, patch) => save({...store, menu: {...store.menu, [id]: {...(store.menu[id] || {}), ...patch}}})

  const invoice = fund.invoices.find(entry => entry.id === invoiceId)
  function payBill(confirmed) {
    const check = canPay({amount: invoice.amount, balance})
    if (!check.ok) {
      setError(check.reason)
      return
    }
    if (!confirmed) {
      setError('')
      setSheet(true)
      return
    }
    const id = crypto.randomUUID(),
      from = wallet
    onSpend({
      id,
      name: invoice.school + ' · ' + invoice.title,
      category: 'Fees',
      amount: invoice.amount,
      invoiceRef: invoice.id
    })
    const latestFund = loadFund()
    localStorage.setItem(
      fundKey,
      JSON.stringify({
        ...latestFund,
        invoices: latestFund.invoices.map(entry =>
          entry.id === invoice.id ? {...entry, paid: true, paidOn: today, recordId: id} : entry
        )
      })
    )
    alertMe('Bill paid', invoice.title + ' · ' + money(invoice.amount))
    setDone({
      amount: money(invoice.amount),
      to: invoice.school,
      receipt: id,
      rows: [
        ['Bill', invoice.title],
        ['Reference', invoice.id],
        ['Paid to', invoice.school],
        ['Paid from', from],
        ['Date', stamp()],
        ['Status', 'Successful. ' + invoice.school + ' has been told.']
      ]
    })
    setError('')
    setPage('done')
  }

  const unpaid = fund.invoices.filter(entry => !entry.paid)
  const active = store.orders.filter(entry => !isFinal(stageOf(entry, now, stallOf(entry.stallId))))

  /* ---------- merchant ---------- */
  if (access === 'locked')
    return (
      <div className="module-flow rw mk cp">
        <ModuleBanner slug="campus" title="SKEB Campus" go={go} />
        <section className="cp-locked">
          <span className="cp-where-icon">
            <Icon name="lock" size={24} />
          </span>
          <h2>{role === 'parent' ? 'Link a child to see school bills' : 'Campus is for university students'}</h2>
          <p>
            {role === 'parent'
              ? 'Parents use Campus to pay their child’s school and hostel bills. Link a child in SKEB Family to start.'
              : 'SKEB Campus is open to students whose school has confirmed their SKEB ID. Get your SKEB ID, and once the school confirms it, Campus opens here.'}
          </p>
          <Button onClick={() => go(role === 'parent' ? '/modules/family' : '/modules/id')}>
            {role === 'parent' ? 'Open SKEB Family' : 'Get my SKEB ID'}
          </Button>
          {role !== 'parent' && (
            <label className="mk-switch">
              <input
                type="checkbox"
                checked={store.demoStudent}
                onChange={event => save({...store, demoStudent: event.target.checked})}
              />
              <span>
                <strong>Demo: treat me as a university student</strong>
                <small>Opens Campus without waiting for a confirmed SKEB ID.</small>
              </span>
            </label>
          )}
        </section>
      </div>
    )

  if (role === 'merchant')
    return (
      <Merchant
        go={go}
        store={store}
        now={now}
        today={today}
        onAction={merchantAction}
        onMenu={editMenu}
        onLunch={lunch => save({...store, lunch})}
      />
    )

  /* ---------- shared screens ---------- */
  if (page === 'done' && done)
    return (
      <FlowStep go={go} title="Payment confirmed" back={home}>
        <section className="result-card payment-result-card" data-status="Successful" role="status">
          <div className="payment-result-symbol" aria-hidden="true">
            ✓
          </div>
          <small>Successful · Demo</small>
          <h2>Payment successful</h2>
          <p>
            {done.amount} · {done.to}
          </p>
        </section>
        <FlowDetails rows={done.rows} />
        {done.order && (
          <Button
            onClick={() => {
              setOrderId(done.order)
              go2('order')
            }}>
            Track my order
          </Button>
        )}
        {done.receipt && (
          <Button kind="secondary" onClick={() => go('/receipts/' + done.receipt)}>
            View full receipt
          </Button>
        )}
        <Button kind={done.order ? 'secondary' : 'primary'} onClick={home}>
          Back to Campus
        </Button>
      </FlowStep>
    )

  const bills = heading => (
    <section className="rw-section">
      {heading && <h2>Hostel and school bills</h2>}
      {fund.invoices.length === 0 ? (
        <p className="rw-note">No bills.</p>
      ) : (
        <Rows label="Bills">
          {fund.invoices.map(entry => (
            <Row
              key={entry.id}
              icon="receipt"
              title={entry.title}
              sub={entry.school + ' · ' + (entry.paid ? 'paid' : 'due ' + dueText(entry.due))}
              amount={money(entry.amount)}
              chip={entry.paid ? 'Paid' : 'To pay'}
              tone={entry.paid ? 'ok' : 'open'}
              onClick={() => {
                setInvoiceId(entry.id)
                go2('bill')
              }}
            />
          ))}
        </Rows>
      )}
    </section>
  )
  if (page === 'bill' && invoice)
    return (
      <FlowStep go={go} title={invoice.title} back={() => go2(role === 'parent' ? 'home' : 'bills')}>
        <FlowDetails
          rows={[
            ['School', invoice.school],
            ['Amount', money(invoice.amount)],
            [
              'Due',
              new Date(invoice.due + 'T00:00:00').toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              })
            ],
            ['Status', invoice.paid ? 'Paid' + (invoice.paidOn ? ' on ' + invoice.paidOn : '') : 'Not paid']
          ]}
        />
        {invoice.paid ? (
          invoice.recordId && (
            <Button kind="secondary" onClick={() => go('/receipts/' + invoice.recordId)}>
              View receipt
            </Button>
          )
        ) : (
          <>
            <p className="rw-note">
              Your current account balance is {money(balance)}. Bills are paid from your account.
            </p>
            {error && (
              <p className="notice passcode-error" role="alert">
                {error}
              </p>
            )}
            <Button onClick={() => payBill(false)}>Pay {money(invoice.amount)}</Button>
          </>
        )}
        {sheet && (
          <PaySheet
            shop={invoice.school}
            total={invoice.amount}
            note=""
            rows={[
              ['Bill', invoice.title],
              ['School', invoice.school],
              ['From', 'Current account, ' + money(balance)]
            ]}
            close={() => setSheet(false)}
            paid={() => {
              setSheet(false)
              payBill(true)
            }}
          />
        )}
      </FlowStep>
    )
  if (role === 'parent')
    return (
      <div className="module-flow rw mk cp">
        <ModuleBanner slug="campus" title="SKEB Campus" go={go} />
        <ModuleHero
          label="Bills to pay"
          value={money(unpaid.reduce((sum, entry) => sum + entry.amount, 0))}
          sub={
            unpaid.length ? unpaid.length + (unpaid.length === 1 ? ' bill' : ' bills') + ' waiting' : 'All bills paid'
          }
        />
        {bills(true)}
        <p className="rw-note">Parents pay bills here. Food orders are for students.</p>
      </div>
    )
  if (page === 'bills')
    return (
      <FlowStep go={go} title="Bills" back={home}>
        {bills(false)}
      </FlowStep>
    )

  /* ---------- student screens ---------- */
  if (page === 'orders')
    return (
      <FlowStep go={go} title="My orders" back={home}>
        {store.orders.length === 0 ? (
          <p className="rw-note">No orders yet.</p>
        ) : (
          <Rows label="Orders">
            {store.orders.map(entry => {
              const stage = stageOf(entry, now, stallOf(entry.stallId))
              return (
                <Row
                  key={entry.id}
                  icon={stallOf(entry.stallId).icon}
                  title={entry.stallName}
                  sub={entry.ref + ' · pickup ' + entry.slot}
                  amount={money(entry.total)}
                  chip={stage}
                  tone={tone(stage)}
                  onClick={() => {
                    setOrderId(entry.id)
                    go2('order')
                  }}
                />
              )
            })}
          </Rows>
        )}
      </FlowStep>
    )

  if (page === 'order' && order) {
    const place = stallOf(order.stallId)
    const stage = stageOf(order, now, place)
    const at = Math.max(0, stages.indexOf(stage))
    const failed = stage === 'Declined' || stage === 'Cancelled'
    return (
      <FlowStep go={go} title={order.stallName} back={() => go2('orders')} backLabel="All orders">
        <section className="module-panel cp-queue" role="status">
          <small>
            {failed
              ? 'Order ' + stage.toLowerCase()
              : stage === 'Collected'
                ? 'Collected'
                : stage === 'Ready'
                  ? 'Ready to collect'
                  : 'Your queue number'}
          </small>
          <strong>{queueNumber(order)}</strong>
          <span>
            {failed
              ? money(order.total) + ' was paid back to you.'
              : stage === 'Collected'
                ? 'Enjoy your meal.'
                : 'Pickup ' + slotWords(order.slot) + ' · ' + place.place}
          </span>
        </section>
        {!failed && stage !== 'Collected' && (
          <ol className="mk-timeline" aria-label="Order progress">
            {stages.map((label, index) => (
              <li key={label} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}>
                <span className="mk-dot">{index < at ? '✓' : ''}</span>
                <b>{label}</b>
                <small>{index === at ? 'Now' : ''}</small>
              </li>
            ))}
          </ol>
        )}
        <FlowDetails
          rows={[
            ['Order', order.ref],
            ['Items', order.lines.map(line => line.qty + ' × ' + line.name).join(', ')],
            ['Total', money(order.total)],
            ['Paid from', 'Your account']
          ]}
        />
        {canCancel(order, now, place) && (
          <Button kind="secondary" onClick={cancelOrder}>
            Cancel and get my money back
          </Button>
        )}
        {canCollect(order, now, place) && (
          <Button onClick={collect}>
            <Icon name="check" size={18} /> I collected it
          </Button>
        )}
        {order.recordId && !failed && (
          <Button kind="secondary" onClick={() => go('/receipts/' + order.recordId)}>
            View receipt
          </Button>
        )}
      </FlowStep>
    )
  }

  if (page === 'stall' && stall) {
    const menu = menuFor(stall),
      open = isOpen(stall, minute),
      count = cartCount(cart),
      total = lineTotal(menu, cart)
    const queued = store.orders.filter(
      entry => entry.stallId === stall.id && !isFinal(stageOf(entry, now, stall))
    ).length
    const busy = isBusy(stall, queued)
    return (
      <FlowStep go={go} title={stall.name} back={home}>
        <section className="cp-shophead" aria-label={stall.name + ' details'}>
          <div className="cp-cover">
            {stallPhoto(stall) ? <img src={stallPhoto(stall)} alt="" /> : <Icon name={stall.icon} size={40} />}
            <span className="cp-cover-chips">
              <span className="mk-chip" data-tone={open ? 'ok' : 'warn'}>
                {open ? 'Open' : 'Closed'}
              </span>
              {stall.halal && (
                <span className="mk-chip" data-tone="ok">
                  Halal
                </span>
              )}
              {open && (
                <span className="mk-chip" data-tone={busy ? 'warn' : 'ok'}>
                  {busy ? 'Busy' : 'Not busy'}
                </span>
              )}
            </span>
          </div>
          <div className="cp-shophead-body">
            <dl className="cp-facts">
              <div>
                <dt>Business</dt>
                <dd>{open ? (busy ? 'Busy' : 'Not busy') : 'Closed'}</dd>
                <small>{open ? (busy ? 'Expect a longer wait' : 'Good time to order') : 'Not taking orders'}</small>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>
                  {stall.from}–{stall.to}
                </dd>
                <small>{open ? closesText(stall, minute) : closedText(stall, minute)}</small>
              </div>
            </dl>
            <div className="cp-place">
              <p className="cp-shop-line">
                <Icon name="pin" size={16} />
                <span>
                  <b>{stall.kind}</b> · {stall.place}, {campuses.find(entry => entry.stalls.includes(stall)).name}
                </span>
              </p>
              <a
                className="button secondary cp-directions"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' +
                  stallPlaces[stall.id].lat +
                  ',' +
                  stallPlaces[stall.id].lng
                }>
                Get directions to {stall.name}
                <span className="nv-sr"> (opens maps in a new tab)</span>
              </a>
              <small className="cp-sample">Sample location for the prototype.</small>
            </div>
          </div>
        </section>
        {!open && (
          <p className="notice" role="status">
            {closedText(stall, minute)}. You can switch on the lunchtime demo clock on the Campus home screen.
          </p>
        )}
        {here === 'off' && (
          <p className="notice" role="status">
            You are away from campus. You can order ahead and collect it when you arrive.
          </p>
        )}
        <ul className="mk-grid cp-menu" aria-label="Menu">
          {menu.map(entry => {
            const qty = cart[entry.id] || 0,
              photo = menuPhoto(entry.id)
            return (
              <li key={entry.id}>
                <article className="mk-card cp-dish" data-sold={entry.sold || undefined}>
                  <span className="mk-card-art cp-dish-art">
                    {photo ? <img src={photo} alt="" loading="lazy" /> : <Icon name={stall.icon} size={34} />}
                    {entry.sold && <span className="mk-soldout">Sold out</span>}
                  </span>
                  <span className="mk-card-body">
                    <strong>{entry.name}</strong>
                    <span className="mk-price-line">
                      <b>{money(entry.price)}</b>
                    </span>
                  </span>
                  <span className="cp-dish-action">
                    {entry.sold ? (
                      <small>Sold out today</small>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        className="cp-add"
                        disabled={!open}
                        aria-label={'Add ' + entry.name}
                        onClick={() => setQty(entry.id, 1)}>
                        Add
                      </button>
                    ) : (
                      <span className="mk-qty">
                        <button
                          type="button"
                          aria-label={'Fewer ' + entry.name}
                          onClick={() => setQty(entry.id, qty - 1)}>
                          −
                        </button>
                        <b aria-live="polite">{qty}</b>
                        <button
                          type="button"
                          aria-label={'More ' + entry.name}
                          disabled={!open}
                          onClick={() => setQty(entry.id, qty + 1)}>
                          +
                        </button>
                      </span>
                    )}
                  </span>
                </article>
              </li>
            )
          })}
        </ul>
        {count > 0 && (
          <div className="mk-cartbar">
            <Button
              onClick={() => {
                setError('')
                setCartOpen(true)
              }}>
              View cart · {count} {count === 1 ? 'item' : 'items'} · {money(total)}
            </Button>
          </div>
        )}
        {cartOpen && (
          <Sheet
            title="Your cart"
            close={() => {
              setCartOpen(false)
              setSheet(false)
            }}
            className="mk-cart">
            {(() => {
              const lines = cartLines(menu, cart),
                slots = pickupSlots(stall, minute)
              if (lines.length === 0)
                return (
                  <>
                    <div className="mk-empty">
                      <Icon name="cart" size={40} />
                      <p>Your cart is empty.</p>
                    </div>
                    <Button onClick={() => setCartOpen(false)}>Back to the menu</Button>
                  </>
                )
              return (
                <>
                  <section className="module-panel mk-head">
                    <span>
                      <strong>{stall.name}</strong>
                      <small>{stall.place}</small>
                    </span>
                    {stall.halal && (
                      <span className="mk-chip" data-tone="ok">
                        Halal
                      </span>
                    )}
                  </section>
                  <div className="rw-list">
                    {lines.map(line => (
                      <div className="mk-line" key={line.id}>
                        {menuPhoto(line.id) ? (
                          <img className="cp-photo" src={menuPhoto(line.id)} alt="" loading="lazy" />
                        ) : (
                          <span className="cp-photo cp-photo-icon">
                            <Icon name={stall.icon} size={22} />
                          </span>
                        )}
                        <span className="mk-line-text">
                          <strong>{line.name}</strong>
                          <small>{money(line.price)} each</small>
                          <button
                            type="button"
                            className="mk-remove"
                            aria-label={'Remove ' + line.name}
                            onClick={() => setQty(line.id, 0)}>
                            Remove
                          </button>
                        </span>
                        <Stepper name={line.name} value={line.qty} max={9} change={next => setQty(line.id, next)} />
                      </div>
                    ))}
                  </div>
                  <section className="module-panel">
                    <h3 id="slot-heading">Collect at</h3>
                    {!isOpen(stall, minute) ? (
                      <p className="rw-note">{stall.name} is closing. Try again tomorrow.</p>
                    ) : (
                      <div className="rw-chips" role="group" aria-labelledby="slot-heading">
                        {[NOW, ...slots].map(value => (
                          <button
                            type="button"
                            key={value}
                            aria-pressed={slot === value}
                            onClick={() => {
                              setSlot(value)
                              setError('')
                            }}>
                            {value}
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                  <FlowDetails
                    rows={[
                      ['Items', cartCount(cart) + (cartCount(cart) === 1 ? ' item' : ' items')],
                      ['Pickup', 'Free'],
                      ['Paying from', wallet],
                      ['Total', money(lineTotal(menu, cart))]
                    ]}
                  />
                  <p className="rw-note">You can cancel for a full refund until the stall accepts your order.</p>
                  {error && (
                    <p className="notice passcode-error" role="alert">
                      {error}
                    </p>
                  )}
                  <div className="mk-cartbar mk-paybar">
                    <span>
                      <small>Total</small>
                      <b>{money(lineTotal(menu, cart))}</b>
                    </span>
                    <Button onClick={() => placeOrder(false)}>Pay now</Button>
                  </div>
                  {sheet && (
                    <PaySheet
                      shop={stall.name}
                      total={lineTotal(menu, cart)}
                      rows={[
                        ['Items', cartCount(cart)],
                        ['Collect at', slotText(slot)],
                        ['From', wallet]
                      ]}
                      close={() => setSheet(false)}
                      paid={() => {
                        setSheet(false)
                        placeOrder(true)
                      }}
                    />
                  )}
                </>
              )
            })()}
          </Sheet>
        )}
      </FlowStep>
    )
  }

  /* ---------- home ---------- */
  const firstActive = active[0]
  const firstStage = firstActive ? stageOf(firstActive, now, stallOf(firstActive.stallId)) : ''
  const nextBill = [...unpaid].sort((x, y) => x.due.localeCompare(y.due))[0]
  const daysLeft = nextBill
    ? Math.round((new Date(nextBill.due + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000)
    : 0
  const sorted = [...campus.stalls].sort((a, b) => Number(isOpen(b, minute)) - Number(isOpen(a, minute)))
  const toStalls = () =>
    document.querySelector('.cp-stalls')?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    })
  const slides = [
    {
      id: 'cp-food',
      photo: 'cp-food',
      title: 'Order ahead, skip the queue',
      text: 'Pick from campus stalls and collect when it is ready.',
      cta: 'See stalls',
      action: toStalls
    },
    {
      id: 'cp-shop',
      photo: 'cp-books',
      title: 'Books and stationery',
      text: 'Notebooks, pens and printing at the Library arcade.',
      cta: 'Open bookshop',
      action: () => openStall('s4')
    },
    {
      id: 'cp-bills',
      photo: 'cp-bills',
      title: 'Hostel and school bills',
      text: 'See what is due and pay it in one place.',
      cta: 'View bills',
      action: () => go2('bills')
    }
  ]
  const words = {
    idle: ['Are you on campus?', 'Check your location to see what you can do here.'],
    checking: ['Checking your location…', 'This takes a few seconds.'],
    on:
      campus.id === homeCampus.id
        ? ['You’re on campus', campus.name + '. Pickup is ready.']
        : [
            'You’re at ' + campus.name,
            'You can order from the shops here. Your own university is ' + homeCampus.name + '.'
          ],
    off: [
      store.place || spot.meters === undefined
        ? 'You’re away from campus'
        : 'You’re about ' + distanceText(spot.meters) + ' from campus',
      'Order ahead and collect when you arrive.'
    ],
    denied: ['Location is blocked', 'Allow location for this site in your browser settings, or use the demo below.'],
    unavailable: ['Can’t find your location', 'Try again, or use the demo below.']
  }[here]
  return (
    <div className="module-flow rw mk cp">
      <ModuleBanner slug="campus" title="SKEB Campus" go={go} picture={<PromoHero slides={slides} />} />
      <section className="cp-where" data-state={here} aria-label="Campus location">
        <div className="cp-where-top">
          <span className="cp-where-icon">
            <Icon name="pin" size={24} />
          </span>
          <span role="status">
            <strong>{words[0]}</strong>
            <small>{words[1]}</small>
          </span>
        </div>
        <Button
          kind={here === 'on' || here === 'checking' ? 'secondary' : 'primary'}
          onClick={() => setPick(true)}
          disabled={here === 'checking'}>
          {here === 'idle'
            ? 'Check my location'
            : here === 'checking'
              ? 'Checking…'
              : here === 'denied' || here === 'unavailable'
                ? 'Try again'
                : 'Check again'}
        </Button>
      </section>
      <div className="cp-status">
        <section
          className="cp-statuscard"
          data-state={firstActive ? (firstStage === 'Ready' ? 'ready' : 'busy') : 'idle'}
          aria-label="Orders">
          <button
            type="button"
            className="cp-statusmain"
            onClick={() => (firstActive ? (setOrderId(firstActive.id), go2('order')) : toStalls())}>
            <span className="cp-statusicon">
              <Icon name="bag" size={22} />
            </span>
            <span className="cp-statustext">
              <small>Orders</small>
              <strong aria-live="polite">{firstActive ? stageHeadline[firstStage] : 'No open orders'}</strong>
              <span>
                {firstActive
                  ? queueNumber(firstActive) +
                    ' · ' +
                    firstActive.stallName +
                    ' · pickup ' +
                    slotWords(firstActive.slot)
                  : 'Pick something from the stalls below.'}
              </span>
              {firstActive && (
                <ol className="cp-track" aria-label={'Order progress: ' + firstStage}>
                  {stages.map((label, index) => {
                    const at = stages.indexOf(firstStage)
                    return (
                      <li
                        key={label}
                        data-s={index < at ? 'done' : index === at ? 'now' : 'next'}
                        aria-current={index === at ? 'step' : undefined}>
                        <i>
                          {index < at || (index === at && label === 'Ready') ? <Icon name="check" size={12} /> : null}
                        </i>
                        <span>{label}</span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </span>
          </button>
          {(firstStage === 'Ready' || active.length > 1) && (
            <div className="cp-statusactions">
              {firstStage === 'Ready' && (
                <Button onClick={() => collectOrder(firstActive)}>
                  <Icon name="check" size={18} /> I collected it
                </Button>
              )}
              {active.length > 1 && (
                <Button kind="secondary" onClick={() => go2('orders')}>
                  All {active.length} orders
                </Button>
              )}
            </div>
          )}
        </section>
        <section
          className="cp-statuscard"
          data-state={nextBill ? (daysLeft < 0 ? 'overdue' : daysLeft <= 3 ? 'soon' : 'idle') : 'paid'}
          aria-label="Bills">
          <button type="button" className="cp-statusmain" onClick={() => go2('bills')}>
            <span className="cp-statusicon">
              <Icon name="receipt" size={22} />
            </span>
            <span className="cp-statustext">
              <small>Bills</small>
              <strong>
                {nextBill ? money(unpaid.reduce((sum, entry) => sum + entry.amount, 0)) + ' due' : 'All paid'}
              </strong>
              <span>
                {nextBill
                  ? nextBill.title +
                    ' · ' +
                    (daysLeft < 0
                      ? 'overdue by ' + -daysLeft + (daysLeft === -1 ? ' day' : ' days')
                      : daysLeft === 0
                        ? 'due today'
                        : 'due in ' + daysLeft + (daysLeft === 1 ? ' day' : ' days'))
                  : 'Nothing is waiting for you.'}
              </span>
              <small>Paying from your account · {money(balance)}</small>
            </span>
          </button>
          {nextBill && (
            <div className="cp-statusactions">
              <Button
                onClick={() => {
                  setInvoiceId(nextBill.id)
                  go2('bill')
                }}>
                Pay {money(nextBill.amount)}
              </Button>
              {unpaid.length > 1 && (
                <Button kind="secondary" onClick={() => go2('bills')}>
                  All {unpaid.length} bills
                </Button>
              )}
            </div>
          )}
        </section>
      </div>
      <section className="rw-section">
        <h2>Eat and shop at {campus.name}</h2>
        <ul className="cp-stalls" aria-label="Stalls">
          {sorted.map(entry => {
            const open = isOpen(entry, minute)
            return (
              <li key={entry.id}>
                <button type="button" className="cp-stallcard" data-open={open} onClick={() => openStall(entry.id)}>
                  <span className="cp-stallart">
                    {stallPhoto(entry) ? (
                      <img src={stallPhoto(entry)} alt="" loading="lazy" />
                    ) : (
                      <Icon name={entry.icon} size={34} />
                    )}
                  </span>
                  <strong>{entry.name}</strong>
                  <small>
                    {entry.kind} · {entry.place}
                  </small>
                  <small>{open ? hoursText(entry) : closedText(entry, minute)}</small>
                  <span className="cp-stall-chips">
                    <span className="mk-chip" data-tone={open ? 'ok' : 'warn'}>
                      {open ? 'Open' : 'Closed'}
                    </span>
                    {entry.busy && open && (
                      <span className="mk-chip" data-tone="open">
                        Busy
                      </span>
                    )}
                    {entry.halal && (
                      <span className="mk-chip" data-tone="ok">
                        Halal
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      {pick && (
        <Sheet title="Check your location" close={() => setPick(false)}>
          <div className="cp-pick" role="group" aria-label="Where are you?">
            <button
              type="button"
              aria-pressed={store.place === '' && spot.state !== 'idle'}
              onClick={() => {
                save({...store, place: ''})
                setPick(false)
                checkLocation()
              }}>
              <strong>Use my real location</strong>
              <small>Your phone shares where you are, once.</small>
            </button>
            {[
              ['on', 'I’m at my campus', homeCampus.name],
              ['other', 'I’m at another campus', campuses.find(entry => entry.id !== homeCampus.id).name],
              ['off', 'I’m away from campus', 'Order ahead and collect later']
            ].map(([value, label, text]) => (
              <button
                type="button"
                key={value}
                aria-pressed={store.place === value}
                onClick={() => {
                  save({...store, place: value})
                  setPick(false)
                }}>
                <span>
                  <strong>{label}</strong>
                  <small>{text}</small>
                </span>
                <span className="mk-chip" data-tone="open">
                  Demo
                </span>
              </button>
            ))}
          </div>
          <p className="rw-note">Your real location is read only when you choose it here, and SKEB does not save it.</p>
        </Sheet>
      )}
      <label className="mk-switch">
        <input
          type="checkbox"
          checked={store.lunch}
          onChange={event => save({...store, lunch: event.target.checked})}
        />
        <span>
          <strong>Demo: pretend it is lunchtime (12:00)</strong>
          <small>For showing the stalls as open at any hour.</small>
        </span>
      </label>
      <p className="rw-note">
        Sample stalls, prices and bills. A real campus has its own merchants and school systems.
      </p>
    </div>
  )
}
