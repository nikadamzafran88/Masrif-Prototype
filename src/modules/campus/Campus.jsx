import { useEffect, useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { readDemo } from '../../demoStorage'
import { demoContactKey } from '../../demoAuth'
import { addDemoAlert } from '../../profileDemo'
import { saveFile } from '../../saveFile'
import { money, parseAmount } from '../../demo'
import { bus } from '../../events'
import { familyKey, familyStart } from '../family/data'
import { payFromChild, refundToChild } from '../family/service'
import { idKey, idStart, events as idEvents } from '../id/data'
import { fundKey, fundStart } from '../education-fund/data'
import { campusKey, campusStart, counterPresets, lunchMinute, stages, stalls } from './data'
import { activityRecord, activityText, canCancel, canCollect, cartCount, cartLines, closedText, hoursText, isFinal, isOpen, isoDay, lineTotal, menuOf, minuteNow, newRef, pickupSlots, queueNumber, refundDue, settleStage, soldOutInCart, stageOf } from './service'
import { Merchant } from './Merchant'
import '../market/Market.css'
import './Campus.css'

/* SKEB Campus: order from campus stalls, pay at the counter, pay hostel and school bills, and keep an activity record.
   Merchants run their stall from the Merchant role. Every payment goes through the shared payment check, and a linked child
   pays from their own wallet under the parent's rules. The stalls, prices and bills are sample data.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }
const loadStore = () => ({...campusStart, ...readDemo(campusKey, campusStart)})
const loadFamily = () => ({...familyStart, ...readDemo(familyKey, familyStart)})
const loadFund = () => ({...fundStart, ...readDemo(fundKey, fundStart)})
const stallOf = id => stalls.find(entry => entry.id === id)
const penny = text => { const value = parseAmount(String(text).trim()); return Number.isFinite(value) ? value : 0 }
const tone = stage => stage === 'Ready' || stage === 'Collected' ? 'ok' : stage === 'Declined' || stage === 'Cancelled' ? 'warn' : 'open'
const dueText = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})

export function Campus({go, balance = 0, onSpend, onCredit, role = 'student'}) {
  const [store, setStore] = useState(loadStore)
  const [now, setNow] = useState(() => new Date().getTime())
  const [today] = useState(() => isoDay())
  const [page, setPage] = useState('home')
  const [stallId, setStallId] = useState('')
  const [cart, setCart] = useState({})
  const [slot, setSlot] = useState('')
  const [orderId, setOrderId] = useState('')
  const [amount, setAmount] = useState('')
  const [invoiceId, setInvoiceId] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const latest = useRef(null)
  const name = readDemo(demoContactKey, {})?.name || 'Adam Zafran'
  const save = next => { localStorage.setItem(campusKey, JSON.stringify(next)); setStore(next) }
  const minute = store.lunch ? lunchMinute : minuteNow(now)
  const stall = stallOf(stallId)
  const order = store.orders.find(entry => entry.id === orderId)
  const child = role === 'student' ? loadFamily().children.find(entry => entry.status === 'active') : null
  const fund = loadFund()
  const home = () => { setError(''); setDone(null); setPage('home') }
  const go2 = target => { setError(''); setDone(null); setPage(target) }

  /* ---------- money ---------- */
  /* A linked child pays from their own wallet under the parent's rules; everyone else pays from the account. */
  function pay({name: payee, category, amount: value, ref}) {
    const family = loadFamily()
    const kid = role === 'student' ? family.children.find(entry => entry.status === 'active') : null
    const id = crypto.randomUUID()
    if (kid) {
      const {check, child: updated} = payFromChild(kid, {id, name: payee, category, amount: value}, today)
      if (check.code === 'amount') return {ok: false, reason: check.reason}
      localStorage.setItem(familyKey, JSON.stringify({...family, children: family.children.map(entry => entry.id === kid.id ? updated : entry)}))
      if (!check.ok) { alertMe(check.code === 'blocked' ? 'Blocked payment' : 'Payment declined', kid.name + ' tried ' + money(value) + ' at ' + payee + '. ' + check.reason); return {ok: false, reason: check.reason} }
      return {ok: true, payer: 'child', id: ''}
    }
    const check = canPay({amount: value, balance})
    if (!check.ok) return {ok: false, reason: check.reason}
    onSpend({id, name: payee, category: 'Campus', amount: value, orderRef: ref})
    return {ok: true, payer: 'account', id}
  }
  function refund(entry) {
    if (entry.payer === 'child') {
      const family = loadFamily()
      const kid = family.children.find(item => item.status === 'active')
      if (kid) localStorage.setItem(familyKey, JSON.stringify({...family, children: family.children.map(item => item.id === kid.id ? refundToChild(item, {id: crypto.randomUUID(), name: entry.stallName, category: entry.category, amount: entry.total}, today) : item)}))
    } else onCredit(entry.total, 'Campus refund · ' + entry.stallName, 'Refund')
  }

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
        alertMe(stage === 'Ready' ? 'Order ready' : 'Order accepted', entry.stallName + ' · ' + (stage === 'Ready' ? 'queue number ' + queueNumber(entry) : entry.ref))
      }
      if (next.final && refundDue(next, time, place)) {
        refund(next)
        next = {...next, refunded: true}
        alertMe(next.final === 'Declined' ? 'Order declined' : 'Order cancelled', entry.stallName + ' · ' + money(entry.total) + ' is back with you.')
      }
      if (next !== entry) changed = true
      return next
    })
    return changed ? {...current, orders} : current
  }
  useEffect(() => { latest.current = {store, reconcile} })
  useEffect(() => {
    const run = () => {
      const time = new Date().getTime()
      setNow(time)
      const {store: current, reconcile: step} = latest.current
      const next = step(current, time)
      if (next !== current) { localStorage.setItem(campusKey, JSON.stringify(next)); setStore(next) }
    }
    const first = setTimeout(run, 0)
    const timer = setInterval(run, 1000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [])

  const menuFor = place => menuOf(place, store.menu)
  const setQty = (id, qty) => { setCart(previous => { const next = {...previous}; if (qty <= 0) delete next[id]; else next[id] = Math.min(qty, 9); return next }); setError('') }
  const openStall = id => { if (id !== stallId) { setCart({}); setSlot('') } setStallId(id); go2('stall') }

  function placeOrder() {
    const menu = menuFor(stall)
    const lines = cartLines(menu, cart)
    const total = lineTotal(menu, cart)
    if (lines.length === 0) { setError('Add something to your order.'); return }
    if (!isOpen(stall, minute)) { setError(stall.name + ' is closed. ' + closedText(stall, minute) + '.'); return }
    const gone = soldOutInCart(menu, cart)
    if (gone.length) { setError(gone.join(', ') + ' just sold out. Remove it to continue.'); return }
    if (!slot) { setError('Choose when you will collect it.'); return }
    const ref = newRef()
    const result = pay({name: stall.name, category: stall.category, amount: total, ref})
    if (!result.ok) { setError(result.reason); return }
    const entry = {id: crypto.randomUUID(), ref, stallId: stall.id, stallName: stall.name, category: stall.category, lines, total, slot, placedAt: new Date().getTime(), date: today, payer: result.payer, recordId: result.id}
    save({...store, orders: [entry, ...store.orders]})
    bus.emit('campus.order', {ref, stall: stall.id, total})
    alertMe('Order sent', stall.name + ' · ' + ref)
    setCart({}); setSlot(''); setOrderId(entry.id); setError(''); setPage('order')
  }
  const cancelOrder = () => save(reconcile({...store, orders: store.orders.map(entry => entry.id === order.id ? {...entry, final: 'Cancelled'} : entry)}, new Date().getTime()))
  const collect = () => save({...store, orders: store.orders.map(entry => entry.id === order.id ? {...entry, final: 'Collected'} : entry)})

  /* The merchant moves an order along by hand; the clock still moves it forward if they do not. */
  function merchantAction(entry, action) {
    const patch = action === 'accept' ? {accepted: true, stage: 'Accepted'} : action === 'preparing' ? {stage: 'Preparing'} : action === 'ready' ? {stage: 'Ready'} : {final: 'Declined'}
    save(reconcile({...store, orders: store.orders.map(item => item.id === entry.id ? {...item, ...patch} : item)}, new Date().getTime()))
  }
  const editMenu = (id, patch) => save({...store, menu: {...store.menu, [id]: {...(store.menu[id] || {}), ...patch}}})

  function payCounter() {
    const value = penny(amount)
    if (!stall) { setError('Choose where you are paying.'); return }
    if (value < 100 || value > 50000) { setError('Enter an amount from RM 1 to RM 500.'); return }
    const result = pay({name: stall.name, category: stall.category, amount: value, ref: newRef()})
    if (!result.ok) { setError(result.reason); return }
    alertMe('Payment sent', stall.name + ' · ' + money(value))
    setDone({title: money(value) + ' paid', text: 'Paid to ' + stall.name + '.', receipt: result.id}); setAmount(''); setError(''); setPage('done')
  }

  const invoice = fund.invoices.find(entry => entry.id === invoiceId)
  function payBill() {
    const check = canPay({amount: invoice.amount, balance})
    if (!check.ok) { setError(check.reason); return }
    const id = crypto.randomUUID()
    onSpend({id, name: invoice.school + ' · ' + invoice.title, category: 'Fees', amount: invoice.amount, invoiceRef: invoice.id})
    const latestFund = loadFund()
    localStorage.setItem(fundKey, JSON.stringify({...latestFund, invoices: latestFund.invoices.map(entry => entry.id === invoice.id ? {...entry, paid: true, paidOn: today, recordId: id} : entry)}))
    alertMe('Bill paid', invoice.title + ' · ' + money(invoice.amount))
    setDone({title: money(invoice.amount) + ' paid', text: invoice.school + ' has been told. Keep the receipt for your records.', receipt: id}); setError(''); setPage('done')
  }

  const unpaid = fund.invoices.filter(entry => !entry.paid)
  const active = store.orders.filter(entry => !isFinal(stageOf(entry, now, stallOf(entry.stallId))))
  const record = activityRecord({...readDemo(idKey, idStart), events: idEvents, orders: store.orders})

  /* ---------- merchant ---------- */
  if (role === 'merchant') return <Merchant store={store} now={now} today={today} onAction={merchantAction} onMenu={editMenu} onLunch={lunch => save({...store, lunch})}/>

  /* ---------- shared screens ---------- */
  if (page === 'done' && done) return <FlowStep title="Done" back={home} backLabel="Back to Campus">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{done.title}</h3><p>{done.text}</p></div>
    {done.receipt && <Button kind="secondary" onClick={() => go('/receipts/' + done.receipt)}>View receipt</Button>}
  </FlowStep>

  const bills = <section className="rw-section"><h2>Hostel and school bills</h2>
    {fund.invoices.length === 0 ? <p className="rw-note">No bills.</p> : <div className="rw-list">{fund.invoices.map(entry => <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setInvoiceId(entry.id); go2('bill') }}>
      <span><strong>{entry.title}</strong><small>{entry.school} · {money(entry.amount)} · {entry.paid ? 'paid' : 'due ' + dueText(entry.due)}</small></span>
      <span className="mk-chip" data-tone={entry.paid ? 'ok' : 'open'}>{entry.paid ? 'Paid' : 'To pay'}</span></button>)}</div>}</section>
  if (page === 'bill' && invoice) return <FlowStep title={invoice.title} back={() => go2(role === 'parent' ? 'home' : 'bills')}>
    <FlowDetails rows={[['School', invoice.school], ['Amount', money(invoice.amount)], ['Due', new Date(invoice.due + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})], ['Status', invoice.paid ? 'Paid' + (invoice.paidOn ? ' on ' + invoice.paidOn : '') : 'Not paid']]}/>
    {invoice.paid ? (invoice.recordId && <Button kind="secondary" onClick={() => go('/receipts/' + invoice.recordId)}>View receipt</Button>) : <>
      <p className="rw-note">Your current account balance is {money(balance)}. Bills are paid from your account.</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={payBill}>Pay {money(invoice.amount)}</Button></>}
  </FlowStep>
  if (role === 'parent') return <div className="module-flow rw cp">
    <section className="rw-hero" aria-label="SKEB Campus"><small>Campus life</small><strong className="rw-hero-value">SKEB Campus</strong><span className="rw-hero-sub">{unpaid.length ? unpaid.length + (unpaid.length === 1 ? ' bill' : ' bills') + ' to pay' : 'All bills paid'}</span></section>
    {bills}<p className="rw-note">Parents pay bills here. Food orders are for students.</p></div>
  if (page === 'bills') return <FlowStep title="Bills" back={home}>{bills}</FlowStep>

  /* ---------- student screens ---------- */
  if (page === 'activity') return <FlowStep title="Activity record" back={home}>
    <p>Classes you checked in to, events you registered for and orders you placed, in one place.</p>
    {record.length === 0 ? <p className="rw-note">No activity yet.</p> : <div className="rw-list">{record.map(entry => <div className="rw-item" key={entry.id}><span><strong>{entry.text}</strong><small>{new Date(entry.at).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</small></span><span className="mk-chip">{entry.kind}</span></div>)}</div>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button kind="secondary" onClick={async () => { try { await saveFile(activityText(name, record), 'campus-activity.txt', 'text/plain', {text: 'Campus activity record'}); setError('') } catch { setError('The record could not be saved. Try again.') } }}>Save my record</Button>
  </FlowStep>

  if (page === 'counter') return <FlowStep title="Pay at the counter" back={home}>
    <p>Pick the stall and enter the amount, as if you had scanned its code.</p>
    <div className="rw-chips" role="group" aria-label="Stall">{stalls.map(entry => <button type="button" key={entry.id} aria-pressed={stallId === entry.id} onClick={() => { setStallId(entry.id); setError('') }}>{entry.name}</button>)}</div>
    <div className="module-panel registration-form-card"><label>Amount (RM)<input inputMode="decimal" autoComplete="off" maxLength={7} value={amount} onChange={event => { setAmount(event.target.value); setError('') }}/></label>
      <div className="rw-chips" role="group" aria-label="Quick amounts">{counterPresets.map(value => <button type="button" key={value} aria-pressed={penny(amount) === value} onClick={() => { setAmount((value / 100).toFixed(2)); setError('') }}>{money(value)}</button>)}</div></div>
    <p className="rw-note">{child ? 'You pay from ' + child.name + '’s wallet: ' + money(child.balance) + '. Your parent’s limits apply.' : 'Your current account balance is ' + money(balance) + '.'}</p>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button onClick={payCounter}>Pay</Button>
  </FlowStep>

  if (page === 'orders') return <FlowStep title="My orders" back={home}>
    {store.orders.length === 0 ? <p className="rw-note">No orders yet.</p> : <div className="rw-list">{store.orders.map(entry => { const stage = stageOf(entry, now, stallOf(entry.stallId)); return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setOrderId(entry.id); go2('order') }}>
      <span><strong>{entry.stallName}</strong><small>{entry.ref} · {money(entry.total)} · pickup {entry.slot}</small></span><span className="mk-chip" data-tone={tone(stage)}>{stage}</span></button> })}</div>}
  </FlowStep>

  if (page === 'order' && order) {
    const place = stallOf(order.stallId)
    const stage = stageOf(order, now, place)
    const at = Math.max(0, stages.indexOf(stage))
    const failed = stage === 'Declined' || stage === 'Cancelled'
    return <FlowStep title={order.stallName} back={() => go2('orders')} backLabel="All orders">
      <section className="module-panel cp-queue" role="status"><small>{failed ? 'Order ' + stage.toLowerCase() : stage === 'Collected' ? 'Collected' : stage === 'Ready' ? 'Ready to collect' : 'Your queue number'}</small><strong>{queueNumber(order)}</strong>
        <span>{failed ? money(order.total) + ' was paid back to you.' : stage === 'Collected' ? 'Enjoy your meal.' : 'Pickup ' + order.slot + ' · ' + place.place}</span></section>
      {!failed && stage !== 'Collected' && <ol className="mk-timeline" aria-label="Order progress">{stages.map((label, index) => <li key={label} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}><span className="mk-dot">{index < at ? '✓' : ''}</span><b>{label}</b><small>{index === at ? 'Now' : ''}</small></li>)}</ol>}
      <FlowDetails rows={[['Order', order.ref], ['Items', order.lines.map(line => line.qty + ' × ' + line.name).join(', ')], ['Total', money(order.total)], ['Paid from', order.payer === 'child' ? 'Your wallet' : 'Your account']]}/>
      {canCancel(order, now, place) && <Button kind="secondary" onClick={cancelOrder}>Cancel and get my money back</Button>}
      {canCollect(order, now, place) && <Button onClick={collect}><Icon name="check" size={18}/> I collected it</Button>}
      {order.recordId && !failed && <Button kind="secondary" onClick={() => go('/receipts/' + order.recordId)}>View receipt</Button>}
    </FlowStep>
  }

  if (page === 'cart' && stall) {
    const menu = menuFor(stall), lines = cartLines(menu, cart), total = lineTotal(menu, cart), slots = pickupSlots(stall, minute)
    return <FlowStep title="Your order" back={() => go2('stall')}>
      <div className="rw-list">{lines.map(line => <div className="rw-item" key={line.id}><span><strong>{line.name}</strong><small>{money(line.price)} each</small></span>
        <span className="mk-qty"><button type="button" aria-label={'Fewer ' + line.name} onClick={() => setQty(line.id, line.qty - 1)}>−</button><b>{line.qty}</b><button type="button" aria-label={'More ' + line.name} onClick={() => setQty(line.id, line.qty + 1)}>+</button></span></div>)}</div>
      <section className="module-panel"><h3 id="slot-heading">Collect at</h3>{slots.length === 0 ? <p className="rw-note">{stall.name} is closing. Try again tomorrow.</p> : <div className="rw-chips" role="group" aria-labelledby="slot-heading">{slots.map(value => <button type="button" key={value} aria-pressed={slot === value} onClick={() => { setSlot(value); setError('') }}>{value}</button>)}</div>}</section>
      <p className="rw-note">{child ? 'You pay from ' + child.name + '’s wallet: ' + money(child.balance) + '. Your parent’s limits apply.' : 'Your current account balance is ' + money(balance) + '.'}</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={placeOrder} disabled={lines.length === 0}>Pay {money(total)}</Button>
    </FlowStep>
  }

  if (page === 'stall' && stall) {
    const menu = menuFor(stall), open = isOpen(stall, minute), count = cartCount(cart), total = lineTotal(menu, cart)
    return <FlowStep title={stall.name} back={home}>
      <section className="module-panel cp-stall"><span><strong>{stall.kind}</strong><small>{hoursText(stall)} · {stall.place}</small></span>
        <span className="cp-stall-chips">{stall.halal && <span className="mk-chip" data-tone="ok">Halal</span>}<span className="mk-chip" data-tone={open ? 'ok' : 'warn'}>{open ? 'Open' : 'Closed'}</span></span></section>
      {!open && <p className="notice" role="status">{closedText(stall, minute)}. You can switch on the lunchtime demo clock on the Campus home screen.</p>}
      <div className="rw-list">{menu.map(entry => <div className="rw-item" key={entry.id}><span><strong>{entry.name}</strong><small>{money(entry.price)}{entry.sold ? ' · sold out' : ''}</small></span>
        {entry.sold ? <span className="mk-chip" data-tone="warn">Sold out</span> : <span className="mk-qty"><button type="button" aria-label={'Fewer ' + entry.name} disabled={!cart[entry.id]} onClick={() => setQty(entry.id, (cart[entry.id] || 0) - 1)}>−</button><b>{cart[entry.id] || 0}</b><button type="button" aria-label={'More ' + entry.name} disabled={!open} onClick={() => setQty(entry.id, (cart[entry.id] || 0) + 1)}>+</button></span>}</div>)}</div>
      {count > 0 && <div className="mk-cartbar"><Button onClick={() => go2('cart')}>View order · {count} {count === 1 ? 'item' : 'items'} · {money(total)}</Button></div>}
    </FlowStep>
  }

  /* ---------- home ---------- */
  const firstActive = active[0]
  const firstStage = firstActive ? stageOf(firstActive, now, stallOf(firstActive.stallId)) : ''
  return <div className="module-flow rw cp">
    <section className="rw-hero" aria-label="SKEB Campus"><small>Cashless campus life</small><strong className="rw-hero-value">SKEB Campus</strong>
      <span className="rw-hero-sub">{child ? 'Paying from ' + child.name + '’s wallet · ' + money(child.balance) : 'Paying from your account · ' + money(balance)}</span>
      <div className="saving-actions"><Button onClick={() => { setError(''); setPage('counter') }}>Pay at the counter</Button></div></section>
    {firstActive && <button type="button" className="rw-item rw-item-button cp-active" onClick={() => { setOrderId(firstActive.id); go2('order') }}><span><strong>{firstActive.stallName} · {queueNumber(firstActive)}</strong><small>{firstActive.ref} · pickup {firstActive.slot}</small></span><span className="mk-chip" data-tone={tone(firstStage)}>{firstStage}</span></button>}
    <div className="mk-quick">
      <button type="button" onClick={() => go2('orders')}><strong>My orders</strong><small>{active.length ? active.length + ' open' : store.orders.length ? store.orders.length + ' in total' : 'None yet'}</small></button>
      <button type="button" onClick={() => go2('bills')}><strong>Bills</strong><small>{unpaid.length ? unpaid.length + ' to pay' : 'All paid'}</small></button>
      <button type="button" onClick={() => go2('activity')}><strong>Activity</strong><small>{record.length ? record.length + ' items' : 'Nothing yet'}</small></button>
    </div>
    <section className="rw-section"><h2>Stalls</h2><div className="rw-list">{stalls.map(entry => { const open = isOpen(entry, minute); return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => openStall(entry.id)}>
      <span><strong>{entry.name}</strong><small>{entry.kind} · {open ? hoursText(entry) : closedText(entry, minute)}{entry.halal ? ' · halal' : ''}</small></span><span className="mk-chip" data-tone={open ? 'ok' : 'warn'}>{open ? 'Open' : 'Closed'}</span></button> })}</div></section>
    <label className="mk-switch"><input type="checkbox" checked={store.lunch} onChange={event => save({...store, lunch: event.target.checked})}/><span><strong>Pretend it is lunchtime (12:00)</strong><small>For showing the stalls as open at any hour.</small></span></label>
    <p className="rw-note">Sample stalls, prices and bills. A real campus has its own merchants and school systems.</p>
  </div>
}
