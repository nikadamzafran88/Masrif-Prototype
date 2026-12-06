import { useEffect, useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { Choices } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money } from '../../demo'
import { states } from '../../malaysia'
import { Seller } from './Seller'
import { ProductArt } from './Art'
import {
  allMerchants, applyPromo, browseProducts, cartLines, cashbackFor, categories, clock, escrowDays, escrowOf, feeFor, findProduct, fmt, halalStatus, isStudent, isoDay,
  marketKey, marketStart, orderStage, percentOff, productRating, productsOf, promos, quickMessages, ratingOf, reasons, releaseDate, schools, shopReply, soldOf,
  sorts, stageOffsets, stagesFor, unitPrice,
} from './data'
import './Market.css'

/* SKEB Market: an online marketplace of halal-certified, campus, student and local shops, with student prices.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const notifyKey = 'masrif-demo-market-notified'
const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }
const blankAddress = {line1: '', line2: '', postcode: '', city: '', state: ''}
const filters = ['All', 'Halal-certified', 'Campus', 'Student sellers', 'Local SMEs']
const kindOf = {'Student sellers': 'Student seller', 'Local SMEs': 'SME', Campus: 'Campus'}
const loadStore = () => {
  const saved = readDemo(marketKey, marketStart)
  return {...marketStart, ...saved, seller: {...marketStart.seller, ...saved.seller}}
}
const stars = rating => '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating))
const addressText = address => [address.line1, address.line2].filter(Boolean).join(', ') + ', ' + address.postcode + ' ' + address.city + ', ' + address.state

function Rating({merchant, store}) {
  const {avg, count} = ratingOf(merchant, store)
  return <span className="mk-rating" aria-label={'Rated ' + avg.toFixed(1) + ' out of 5 from ' + count + ' reviews'}>★ {avg.toFixed(1)} <small>({count})</small></span>
}
function HalalChip({merchant}) {
  const status = halalStatus(merchant)
  if (status === 'valid') return <span className="mk-chip" data-tone="ok">Halal certified</span>
  if (status === 'expired') return <span className="mk-chip" data-tone="warn">Certificate expired</span>
  return null
}
function ProductCard({product, merchant, student, open}) {
  const off = percentOff(product, student)
  return <button type="button" className="mk-card" onClick={open}>
    <span className="mk-card-art"><ProductArt product={product}/>{off > 0 && <span className="mk-off">−{off}%</span>}{halalStatus(merchant) === 'valid' && <span className="mk-halal">Halal</span>}{product.stock < 1 && <span className="mk-soldout">Sold out</span>}</span>
    <span className="mk-card-body">
      <strong>{product.name}</strong>
      <span className="mk-price-line"><b>{money(unitPrice(product, student))}</b>{off > 0 && <s>{money(product.price)}</s>}</span>
      {!student && product.studentPrice && <small className="mk-student-line">Student {money(product.studentPrice)}</small>}
      <small>★ {productRating(product, merchant).toFixed(1)} · {soldOf(product.id)} sold</small>
      <small className="mk-card-shop">{merchant.name}</small>
    </span>
  </button>
}

export function Market({go, balance = 0, onSpend, onCredit, role = 'student'}) {
  const [page, setPage] = useState(role === 'merchant' ? 'seller' : 'home')
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [now, setNow] = useState(() => new Date().getTime())
  const [filter, setFilter] = useState('All')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('Best selling')
  const [query, setQuery] = useState('')
  const [merchantId, setMerchantId] = useState('')
  const [productId, setProductId] = useState('')
  const [qty, setQty] = useState(1)
  const [orderId, setOrderId] = useState('')
  const [method, setMethod] = useState('Pickup')
  const [address, setAddress] = useState(() => loadStore().address || blankAddress)
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [message, setMessage] = useState('')
  const [verify, setVerify] = useState({school: '', matric: ''})
  const [swap, setSwap] = useState(null)
  const [added, setAdded] = useState(false)
  const [sellerStart, setSellerStart] = useState('dashboard')
  const [error, setError] = useState('')
  const storeRef = useRef(store)
  const save = next => { localStorage.setItem(marketKey, JSON.stringify(next)); setStore(next) }
  const student = isStudent(store, today)
  const merchants = allMerchants(store)
  const merchant = merchants.find(entry => entry.id === merchantId)
  const product = merchant && findProduct(store, merchant.id, productId)
  const cart = cartLines(store, student)
  const cartCount = cart.lines.reduce((sum, line) => sum + line.qty, 0)
  const order = store.orders.find(entry => entry.id === orderId)
  const discount = applied && cart.merchant ? applyPromo(applied, {subtotal: cart.subtotal, merchant: cart.merchant, student, today}) : null
  const off = discount?.ok ? discount.discount : 0
  const fee = feeFor(method, cart.subtotal - off)
  const total = cart.subtotal - off + fee
  const home = () => { setPage('home'); setError('') }

  useEffect(() => { storeRef.current = store })
  useEffect(() => {
    /* every 15 seconds: refresh the order timeline and tell the buyer when an order moves to its next stage */
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const seen = JSON.parse(localStorage.getItem(notifyKey) || '{}')
      let changed = false
      for (const entry of storeRef.current.orders) {
        if (!entry.placedAt) continue
        const at = orderStage(entry, time)
        if ((seen[entry.id] ?? 0) < at) { seen[entry.id] = at; changed = true; alertMe('Order update', entry.id + ' · ' + stagesFor(entry.method)[at]) }
      }
      if (changed) localStorage.setItem(notifyKey, JSON.stringify(seen))
    }, 15000)
    return () => clearInterval(timer)
  }, [])

  const edit = (setter, value) => { setter(value); setError('') }
  const updateOrder = (id, patch) => store.orders.map(item => item.id === id ? {...item, ...patch} : item)

  function openShop(id) { setMerchantId(id); setAdded(false); setPage('shop') }
  function openProduct(id, shopId) { setMerchantId(shopId); setProductId(id); setQty(1); setAdded(false); setError(''); setPage('product') }
  function openProducts(nextCategory = 'All', nextQuery = '') { setCategory(nextCategory); setQuery(nextQuery); setPage('products') }

  function addToCart(forceReplace = false) {
    const current = store.cart
    if (current.items.length && current.merchantId !== merchant.id && !forceReplace) { setSwap(true); return }
    const base = forceReplace || current.merchantId !== merchant.id ? [] : current.items
    const existing = base.find(line => line.productId === product.id)
    const items = existing ? base.map(line => line.productId === product.id ? {...line, qty: Math.min(product.stock, line.qty + qty)} : line) : [...base, {productId: product.id, qty}]
    save({...store, cart: {merchantId: merchant.id, items}})
    setSwap(null); setAdded(true)
  }
  const setLineQty = (id, next) => save({...store, cart: {...store.cart, items: next <= 0 ? store.cart.items.filter(line => line.productId !== id) : store.cart.items.map(line => line.productId === id ? {...line, qty: next} : line)}})

  function applyCode(value = code) {
    const result = applyPromo(value, {subtotal: cart.subtotal, merchant: cart.merchant, student, today})
    if (!result.ok) { setApplied(null); setError(result.reason); return }
    setApplied(value.trim().toUpperCase()); setError('')
  }

  function pay() {
    if (method === 'Delivery' && !(address.line1.trim() && /^\d{5}$/.test(address.postcode) && address.city.trim() && states.includes(address.state))) { setError('Enter a delivery address, a five-digit postcode, city or town, and state.'); return }
    { const check = canPay({amount: total, balance}); if (!check.ok) { setError(check.reason); return } }
    const id = 'MKT-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    const recordId = crypto.randomUUID()
    onSpend({id: recordId, name: cart.merchant.name, category: 'Market', amount: total, orderRef: id})
    const entry = {id, merchantId: cart.merchant.id, items: cart.lines.map(line => ({productId: line.product.id, name: line.product.name, qty: line.qty, price: line.price})),
      subtotal: cart.subtotal, discount: off, fee, total, method, address: method === 'Delivery' ? address : null, placedAt: new Date().getTime(), date: today, recordId, reviewed: false, dispute: '', promo: off ? applied : '', escrow: 'held', messages: []}
    save({...store, orders: [entry, ...store.orders], cart: {merchantId: '', items: []}, address: method === 'Delivery' ? address : store.address})
    alertMe('Order placed', cart.merchant.name + ' · ' + id)
    setOrderId(id); setApplied(null); setCode(''); setError('')
    setPage('placed')
  }

  function confirmReceived() {
    const cashback = cashbackFor(order, student)
    save({...store, orders: updateOrder(order.id, {escrow: 'released', cashback})})
    if (cashback > 0) onCredit(cashback, 'Market cashback')
    alertMe('Payment released to the shop', order.id + (cashback ? ' · ' + money(cashback) + ' cashback' : ''))
  }
  function submitRefund() {
    if (!reason) { setError('Choose why you want a refund.'); return }
    if (detail.trim().length < 10) { setError('Tell us a little more (at least 10 characters).'); return }
    onCredit(order.total, 'Market refund ' + order.id)
    save({...store, orders: updateOrder(order.id, {escrow: 'refunded', refundedOn: today, refundReason: reason})})
    alertMe('Refund sent', money(order.total) + ' to your current account · ' + order.id)
    setReason(''); setDetail(''); setError('')
    setPage('order')
  }
  function sendMessage(text) {
    const clean = text.trim()
    if (clean.length < 2) { setError('Write a message first.'); return }
    const at = new Date().getTime()
    save({...store, orders: updateOrder(order.id, {messages: [...(order.messages || []), {from: 'me', text: clean, at}, {from: 'shop', text: shopReply(clean), at: at + 1000}]})})
    setMessage(''); setError('')
  }
  function submitReview() {
    if (rating < 1) { setError('Choose a star rating.'); return }
    const entry = {orderId: order.id, rating, comment: comment.trim(), date: today, name: 'Adam Z.', productIds: order.items.map(line => line.productId)}
    save({...store, reviews: {...store.reviews, [order.merchantId]: [entry, ...(store.reviews[order.merchantId] || [])]}, orders: updateOrder(order.id, {reviewed: true})})
    setRating(0); setComment(''); setError('')
    setPage('order')
  }
  function submitReport() {
    if (!reason) { setError('Choose what went wrong.'); return }
    if (detail.trim().length < 10) { setError('Tell us a little more (at least 10 characters).'); return }
    const id = 'DSP-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    save({...store, disputes: [{id, orderId: order.id, reason, text: detail.trim(), date: today, status: 'Open'}, ...store.disputes], orders: updateOrder(order.id, {dispute: id})})
    alertMe('Problem reported', order.id + ' · ' + id)
    setReason(''); setDetail(''); setError('')
    setPage('order')
  }
  function verifyStudent(event) {
    event.preventDefault()
    if (!verify.school) { setError('Choose your school.'); return }
    if (!/^[A-Za-z0-9]{6,12}$/.test(verify.matric.trim())) { setError('Enter your matric number, 6 to 12 letters and digits.'); return }
    save({...store, student: {school: verify.school, matric: verify.matric.trim().toUpperCase(), verifiedOn: today, validUntil: '2027-12-31'}})
    alertMe('Student status verified', verify.school)
    setError(''); setPage('home')
  }
  const toggleHalal = () => save({...store, halalOnly: !store.halalOnly})
  const halalSwitch = store.halalOnly
    ? <div className="mk-halalbar" role="status"><span>Showing halal-certified shops only</span><button type="button" className="text-button" onClick={toggleHalal}>Turn off</button></div>
    : <label className="mk-switch"><input type="checkbox" checked={false} onChange={toggleHalal}/><span><strong>Halal-certified shops only</strong><small>Hides shops without a valid certificate everywhere in SKEB Market.</small></span></label>
  const cartBar = cartCount > 0 && <div className="mk-cartbar"><Button onClick={() => setPage('cart')}>View cart ({cartCount}) · {money(cart.subtotal)}</Button></div>

  if (page === 'seller') return <Seller store={store} save={save} today={today} start={sellerStart} back={home} onCredit={onCredit} alertMe={alertMe}/>

  if (swap) return <FlowStep title="Start a new cart?" back={() => setSwap(null)} backLabel="Keep my cart">
    <div className="module-panel"><p>Your cart has items from {cart.merchant?.name}. A cart can hold items from one shop at a time.</p></div>
    <Button onClick={() => addToCart(true)}>Clear cart and add this item</Button>
  </FlowStep>

  if (page === 'student') return <FlowStep title="Student status" back={home} backLabel="Back to SKEB Market">
    {student
      ? <><div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>Student prices are on</h3><p>{store.student.school} · valid until {fmt(store.student.validUntil)}</p></div>
          <Button kind="secondary" onClick={() => { save({...store, student: null}); setPage('home') }}>Remove my student status</Button></>
      : <><p className="rw-note">Verify once to see student prices, use student codes and earn double cashback. In a full launch this comes from your SKEB student ID.</p>
          <form id="mk-student" className="module-panel registration-form-card" onSubmit={verifyStudent} noValidate>
            <Dropdown label="School or university" value={verify.school} options={schools} onChange={value => edit(setVerify, {...verify, school: value})}/>
            <label>Matric number<input autoComplete="off" maxLength={12} value={verify.matric} onChange={event => edit(setVerify, {...verify, matric: event.target.value})}/></label>
          </form>
          {error && <p className="notice passcode-error" role="alert">{error}</p>}
          <Button type="submit" form="mk-student">Verify</Button></>}
  </FlowStep>

  if (page === 'promos') return <FlowStep title="Promotions" back={home} backLabel="Back to SKEB Market">
    <div className="rw-list">{promos.map(promo => <div className="rw-item mk-promo" key={promo.code}>
      <span><strong>{promo.title}</strong><small>{promo.text}</small><code className="mk-code">{promo.code}</code></span>
      <Button kind="secondary" onClick={() => { setCode(promo.code); setApplied(null); setError(''); if (cartCount) setPage('cart'); else openProducts() }}>Use</Button>
    </div>)}</div>
    <p className="rw-note">Enter the code at checkout. One code per order. You also earn 1% cashback on every order you confirm, or 2% with student status.</p>
  </FlowStep>

  if (page === 'review' && order) return <FlowStep title="Rate this order" back={() => setPage('order')} backLabel="Cancel">
    <div className="mk-stars" role="radiogroup" aria-label="Star rating">{[1, 2, 3, 4, 5].map(value => <button type="button" key={value} role="radio" aria-checked={rating === value} aria-label={value + (value === 1 ? ' star' : ' stars')} data-on={value <= rating} onClick={() => edit(setRating, value)}>★</button>)}</div>
    <form id="mk-review" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); submitReview() }} noValidate>
      <label>Comment <small>Optional</small><input autoComplete="off" maxLength={200} value={comment} onChange={event => setComment(event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-review">Submit review</Button>
  </FlowStep>

  if (page === 'report' && order) return <FlowStep title="Report a problem" back={() => setPage('help')} backLabel="Cancel">
    <p className="rw-note">Order {order.id}. Tell us what went wrong and the shop and SKEB will look into it.</p>
    <form id="mk-report" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); submitReport() }} noValidate>
      <Dropdown label="What went wrong" value={reason} options={reasons} onChange={value => edit(setReason, value)}/>
      <label>Tell us more<input autoComplete="off" maxLength={300} value={detail} onChange={event => edit(setDetail, event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-report">Send report</Button>
  </FlowStep>

  if (page === 'help' && order) {
    const held = escrowOf(order, today) === 'held'
    const options = [
      ...(held ? [['I want my money back', 'Get ' + money(order.total) + ' back now. Possible until ' + fmt(releaseDate(order)) + '.', () => { setReason(''); setDetail(''); setError(''); setPage('refund') }]] : []),
      ...(!order.dispute ? [['Something is wrong with my order', 'Tell us what went wrong. The shop and SKEB look into it.', () => { setReason(''); setDetail(''); setError(''); setPage('report') }]] : []),
      ['Ask the shop a question', 'Message the shop about this order.', () => { setError(''); setMessage(''); setPage('chat') }],
    ]
    return <FlowStep title="Get help" back={() => setPage('order')} backLabel={'Back to order ' + order.id}>
      <p className="rw-note">What do you need for order {order.id}?</p>
      <div className="rw-list">{options.map(([title, text, action]) => <button type="button" className="rw-item rw-item-button" key={title} onClick={action}><span><strong>{title}</strong><small>{text}</small></span><Icon name="arrow" size={18}/></button>)}</div>
    </FlowStep>
  }

  if (page === 'refund' && order) return <FlowStep title="Request a refund" back={() => setPage('help')} backLabel="Cancel">
    <p className="rw-note">SKEB is still holding {money(order.total)} for {order.id}. A refund returns all of it to your current account straight away.</p>
    <form id="mk-refund" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); submitRefund() }} noValidate>
      <Dropdown label="Why do you want a refund" value={reason} options={reasons} onChange={value => edit(setReason, value)}/>
      <label>Tell us more<input autoComplete="off" maxLength={300} value={detail} onChange={event => edit(setDetail, event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-refund">Refund {money(order.total)}</Button>
  </FlowStep>

  if (page === 'chat' && order) {
    const shop = merchants.find(entry => entry.id === order.merchantId)
    const thread = order.messages || []
    return <FlowStep title={'Message ' + (shop?.name || 'the shop')} back={() => setPage('order')} backLabel={'Back to order ' + order.id}>
      <div className="mk-chat" aria-live="polite">{thread.length === 0 ? <p className="rw-note">No messages yet. Pick a quick message or write your own.</p>
        : thread.map(item => <div className="mk-bubble" data-from={item.from} key={item.at + item.from}><span>{item.text}</span><small>{clock(item.at)}</small></div>)}</div>
      <div className="rw-chips" role="group" aria-label="Quick messages">{quickMessages.map(text => <button type="button" key={text} onClick={() => sendMessage(text)}>{text}</button>)}</div>
      <form className="mk-promo-row" onSubmit={event => { event.preventDefault(); sendMessage(message) }}>
        <label>Your message<input autoComplete="off" maxLength={200} value={message} onChange={event => edit(setMessage, event.target.value)}/></label>
        <Button type="submit" kind="secondary">Send</Button>
      </form>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
    </FlowStep>
  }

  if (page === 'order' && order) {
    const shop = merchants.find(entry => entry.id === order.merchantId)
    const stages = stagesFor(order.method), at = orderStage(order, now)
    const dispute = store.disputes.find(entry => entry.id === order.dispute)
    const escrow = escrowOf(order, today)
    const timeFor = index => {
      if (!order.placedAt) return index === 0 || index === 3 ? fmt(order.date) : ''
      const time = clock(order.placedAt + stageOffsets[index] * 60000)
      return index <= at ? time : 'About ' + time
    }
    return <FlowStep title={'Order ' + order.id} back={() => setPage('orders')} backLabel="Back to my orders">
      <div className="module-panel tk-claim-head mk-head"><div><strong>{shop?.name}</strong><small>{fmt(order.date)} · {order.method}</small></div><span className="mk-chip" data-tone={escrow === 'refunded' ? 'warn' : at === 3 ? 'ok' : 'open'}>{escrow === 'refunded' ? 'Refunded' : stages[at]}</span></div>
      <ol className="mk-timeline" aria-label="Order progress">{stages.map((stage, index) => <li key={stage} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}><span className="mk-dot">{index < at ? '✓' : ''}</span><b>{stage}</b><small>{timeFor(index)}</small></li>)}</ol>
      <div className={'module-panel mk-escrow' + (escrow === 'refunded' ? ' mk-escrow-off' : '')}>
        <strong>{escrow === 'held' ? 'SKEB is holding your payment' : escrow === 'released' ? 'Payment released to the shop' : 'Refunded to your current account'}</strong>
        <small>{escrow === 'held' ? 'The shop is paid when you confirm you got your order, or on ' + fmt(releaseDate(order)) + '. Need help? Use Get help below.'
          : escrow === 'released' ? (order.cashback ? 'You earned ' + money(order.cashback) + ' cashback.' : 'The protection window of ' + escrowDays + ' days has ended.')
          : money(order.total) + ' returned on ' + fmt(order.refundedOn || today) + (order.refundReason ? ' · ' + order.refundReason : '') + '.'}</small>
        {escrow === 'held' && at === 3 && <Button onClick={confirmReceived}>{order.method === 'Delivery' ? 'I received my order' : 'I collected my order'}</Button>}
      </div>
      <div className="rw-list">{order.items.map(line => <div className="rw-item" key={line.productId}><span><strong>{line.name}</strong><small>{line.qty} × {money(line.price)}</small></span><b>{money(line.qty * line.price)}</b></div>)}</div>
      <FlowDetails rows={[['Items', money(order.subtotal)], ...(order.discount ? [['Discount' + (order.promo ? ' (' + order.promo + ')' : ''), '−' + money(order.discount)]] : []), [order.method === 'Delivery' ? 'Delivery' : 'Pickup', order.fee ? money(order.fee) : 'Free'], ['Total', money(order.total)], ...(order.address ? [['Delivering to', addressText(order.address)]] : [])]}/>
      {dispute && <div className="module-panel"><h3>Problem reported</h3><p>{dispute.reason}. Reference {dispute.id}. {dispute.status}: we reply within 3 working days.</p></div>}
      <Button kind="secondary" onClick={() => setPage('help')}>Get help</Button>
      {order.recordId && <Button kind="secondary" onClick={() => go('/receipts/' + order.recordId)}>View receipt</Button>}
      {at === 3 && escrow !== 'refunded' && !order.reviewed && <Button onClick={() => { setRating(0); setComment(''); setError(''); setPage('review') }}>Rate this order</Button>}
      {order.reviewed && <p className="rw-note">Thanks for your review.</p>}
    </FlowStep>
  }

  if (page === 'orders') return <FlowStep title="My orders" back={home} backLabel="Back to SKEB Market">
    {store.orders.length === 0 ? <p className="rw-note">No orders yet. Orders you place appear here.</p>
      : <div className="rw-list">{store.orders.map(entry => {
          const stages = stagesFor(entry.method), at = orderStage(entry, now)
          const escrow = escrowOf(entry, today)
          return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setOrderId(entry.id); setPage('order') }}>
            <span><strong>{merchants.find(item => item.id === entry.merchantId)?.name}</strong><small>{entry.id} · {fmt(entry.date)} · {money(entry.total)}</small></span>
            <span className="mk-chip" data-tone={escrow === 'refunded' ? 'warn' : at === 3 ? 'ok' : 'open'}>{escrow === 'refunded' ? 'Refunded' : stages[at]}</span>
          </button>
        })}</div>}
  </FlowStep>

  if (page === 'placed' && order) return <FlowStep title="Order placed">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{money(order.total)} paid</h3><p>SKEB holds the payment and the shop has your order. {order.method === 'Delivery' ? 'It will be on its way soon.' : 'We will tell you when it is ready.'}</p><strong className="rw-code">{order.id}</strong></div>
    <Button onClick={() => setPage('order')}>Track this order</Button>
    <Button kind="secondary" onClick={home}>Back to SKEB Market</Button>
  </FlowStep>

  if (page === 'cart') {
    if (cart.lines.length === 0) return <FlowStep title="Your cart" back={home} backLabel="Back to SKEB Market"><p className="rw-note">Your cart is empty.</p><Button onClick={() => openProducts()}>Browse products</Button></FlowStep>
    const canDeliver = cart.merchant.delivery
    return <FlowStep title="Your cart" back={() => openShop(cart.merchant.id)} backLabel={'Back to ' + cart.merchant.name}>
      <div className="module-panel tk-claim-head mk-head"><div><strong>{cart.merchant.name}</strong><small>{cart.merchant.area}</small></div><HalalChip merchant={cart.merchant}/></div>
      <div className="rw-list">{cart.lines.map(line => <div className="rw-item" key={line.product.id}>
        <span className="mk-item"><ProductArt product={line.product} size="thumb"/><span><strong>{line.product.name}</strong><small>{money(line.price)} each{line.price < line.product.price ? ' · student price' : ''}</small></span></span>
        <span className="mk-qty"><button type="button" aria-label={'Fewer ' + line.product.name} onClick={() => setLineQty(line.product.id, line.qty - 1)}>−</button><b>{line.qty}</b><button type="button" aria-label={'More ' + line.product.name} disabled={line.qty >= line.product.stock} onClick={() => setLineQty(line.product.id, line.qty + 1)}>+</button></span>
      </div>)}</div>
      <Choices label="How you get it" options={[['Pickup', 'Pick up', 'Collect it from the shop. Free.'], ...(canDeliver ? [['Delivery', 'Delivery', money(500) + ' flat fee, free over ' + money(8000) + '.']] : [])]} value={method} onChange={value => edit(setMethod, canDeliver ? value : 'Pickup')}/>
      {method === 'Delivery' && canDeliver && <div className="module-panel registration-form-card">
        {store.address && <small className="mk-saved">Your last delivery address is filled in. Change it if you need to.</small>}
        <label>Address line 1<input autoComplete="address-line1" maxLength={100} value={address.line1} onChange={event => edit(setAddress, {...address, line1: event.target.value})}/></label>
        <label>Address line 2 <small>Optional</small><input autoComplete="address-line2" maxLength={100} value={address.line2} onChange={event => edit(setAddress, {...address, line2: event.target.value})}/></label>
        <div className="registration-address-locality">
          <label>Postcode<input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={address.postcode} onChange={event => edit(setAddress, {...address, postcode: event.target.value.replace(/\D/g, '')})}/></label>
          <label>City or town<input autoComplete="address-level2" maxLength={60} value={address.city} onChange={event => edit(setAddress, {...address, city: event.target.value})}/></label>
        </div>
        <Dropdown label="State or federal territory" value={address.state} options={states} onChange={value => edit(setAddress, {...address, state: value})}/>
      </div>}
      <div className="mk-promo-row"><label>Promo code<input autoComplete="off" maxLength={20} value={code} onChange={event => { setCode(event.target.value.toUpperCase()); setError('') }}/></label><Button kind="secondary" onClick={() => applyCode()}>Apply</Button></div>
      {applied && discount?.ok && <p className="rw-note" role="status">{applied} applied: {money(off)} off.</p>}
      <FlowDetails rows={[['Items', money(cart.subtotal)], ...(off ? [['Discount', '−' + money(off)]] : []), ['Delivery', fee ? money(fee) : method === 'Delivery' ? 'Free' : '—'], ['Total', money(total)]]}/>
      <p className="rw-note">SKEB holds your payment until you confirm your order. Your current account balance is {money(balance)}.</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={pay}>Pay {money(total)}</Button>
    </FlowStep>
  }

  if (page === 'product' && product) {
    const price = unitPrice(product, student)
    const halal = halalStatus(merchant)
    const off = percentOff(product, student)
    const reviews = (store.reviews[merchant.id] || []).filter(review => (review.productIds || []).includes(product.id))
    const more = productsOf(store, merchant.id).filter(entry => entry.id !== product.id)
    return <FlowStep title={product.name} back={() => openShop(merchant.id)} backLabel={'Back to ' + merchant.name}>
      <div className="mk-hero-art"><ProductArt product={product} size="big"/>{off > 0 && <span className="mk-off">−{off}%</span>}</div>
      <div className="module-panel mk-buybox">
        <div className="mk-price-big"><b>{money(price)}</b>{price < product.price && <s>{money(product.price)}</s>}</div>
        <strong>{product.name}</strong>
        <span className="mk-rating">★ {productRating(product, merchant).toFixed(1)} <small>· {soldOf(product.id)} sold · {product.stock < 1 ? 'Sold out' : product.stock + ' in stock'}</small></span>
        <p>{product.note}</p>
        {product.studentPrice && !student && <p className="rw-note">Students pay {money(product.studentPrice)}. <button type="button" className="text-button" onClick={() => setPage('student')}>Verify student status</button></p>}
        {price < product.price && <p className="rw-note">Student price applied.</p>}
      </div>
      <button type="button" className="rw-item rw-item-button" onClick={() => openShop(merchant.id)}><span><strong>{merchant.name}</strong><small>{merchant.area}</small><span className="mk-row-chips"><HalalChip merchant={merchant}/><Rating merchant={merchant} store={store}/></span></span><Icon name="arrow" size={18}/></button>
      <FlowDetails rows={[['Halal', halal === 'valid' ? 'Certified. Certificate valid until ' + fmt(merchant.cert.expires) : halal === 'expired' ? 'Not shown. The shop’s halal certificate has expired.' : 'No halal claim'], ['Get it by', merchant.delivery ? 'Pickup or delivery' : 'Pickup'], ['Payment', 'Held by SKEB until you confirm']]}/>
      {reviews.length > 0 && <section className="rw-section"><h2>Reviews of this product</h2><div className="rw-list">{reviews.slice(0, 3).map(review => <div className="rw-item" key={review.orderId}><span><strong>{stars(review.rating)}</strong><small>{review.comment || 'No comment'} · {review.name}, {fmt(review.date)}</small></span></div>)}</div></section>}
      {more.length > 0 && <section className="rw-section"><h2>More from this shop</h2><div className="mk-scroll">{more.slice(0, 6).map(entry => <ProductCard key={entry.id} product={entry} merchant={merchant} student={student} open={() => openProduct(entry.id, merchant.id)}/>)}</div></section>}
      <div className="mk-qty mk-qty-big"><button type="button" aria-label="Fewer" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b>{qty}</b><button type="button" aria-label="More" onClick={() => setQty(Math.min(Math.max(product.stock, 1), qty + 1))}>+</button></div>
      <div className="mk-cartbar"><Button disabled={product.stock < 1} onClick={() => addToCart()}>{product.stock < 1 ? 'Sold out' : 'Add to cart · ' + money(price * qty)}</Button></div>
      {added && <><p className="rw-note" role="status">Added to your cart.</p><Button kind="secondary" onClick={() => setPage('cart')}>View cart ({cartCount})</Button></>}
    </FlowStep>
  }

  if (page === 'shop' && merchant) {
    const halal = halalStatus(merchant)
    const reviews = store.reviews[merchant.id] || []
    const list = productsOf(store, merchant.id)
    return <FlowStep title={merchant.name} back={() => setPage('directory')} backLabel="Back to shops">
      <div className="module-panel mk-shop"><div className="mk-shop-top"><span className="mk-kind">{merchant.kind}</span><HalalChip merchant={merchant}/></div><p>{merchant.about}</p><small>{merchant.category} · {merchant.area}</small><Rating merchant={merchant} store={store}/></div>
      {halal === 'valid' && <div className="module-panel mk-cert"><h3>Halal certificate</h3><FlowDetails rows={[['Number', merchant.cert.number], ['Issued by', merchant.cert.issuer], ['Valid until', fmt(merchant.cert.expires)], ['Last checked', fmt(merchant.cert.checked)]]}/><small>Sample certificate for the prototype. A real launch checks it against the certifying body.</small></div>}
      {halal === 'expired' && <div className="module-panel mk-cert mk-cert-expired" role="alert"><h3>Halal certificate expired</h3><p>The certificate ended on {merchant.cert ? fmt(merchant.cert.expires) : 'an unknown date'}. The halal mark is hidden until the shop renews it.</p></div>}
      <section className="rw-section"><h2>Products</h2>
        <div className="mk-grid">{list.map(entry => <ProductCard key={entry.id} product={entry} merchant={merchant} student={student} open={() => openProduct(entry.id, merchant.id)}/>)}</div>
        {list.length === 0 && <p className="rw-note">This shop has no products yet.</p>}
      </section>
      {reviews.length > 0 && <section className="rw-section"><h2>Reviews</h2><div className="rw-list">{reviews.slice(0, 3).map(review => <div className="rw-item" key={review.orderId}><span><strong>{stars(review.rating)}</strong><small>{review.comment || 'No comment'} · {review.name}, {fmt(review.date)}</small></span></div>)}</div></section>}
      {cartBar}
    </FlowStep>
  }

  if (page === 'directory') {
    const text = query.trim().toLowerCase()
    const shown = merchants.filter(entry => {
      if ((filter === 'Halal-certified' || store.halalOnly) && halalStatus(entry) !== 'valid') return false
      if (kindOf[filter] && entry.kind !== kindOf[filter]) return false
      return !text || (entry.name + ' ' + entry.category + ' ' + entry.area).toLowerCase().includes(text)
    })
    return <FlowStep title="Shops" back={home} backLabel="Back to SKEB Market">
      <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search shops" aria-label="Search shops"/></label>
      <div className="rw-chips" role="group" aria-label="Filter shops">{filters.map(name => <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>)}</div>
      {halalSwitch}
      {shown.length === 0 ? <p className="rw-note">No shops match. Try another filter.</p>
        : <div className="rw-list">{shown.map(entry => <button type="button" className="rw-item rw-item-button mk-shop-row" key={entry.id} onClick={() => openShop(entry.id)}>
            <span><strong>{entry.name}</strong><small>{entry.kind} · {entry.category} · {entry.area}</small><span className="mk-row-chips"><HalalChip merchant={entry}/><Rating merchant={entry} store={store}/></span></span>
            <Icon name="arrow" size={18}/>
          </button>)}</div>}
      {cartBar}
    </FlowStep>
  }

  if (page === 'products') {
    const list = browseProducts(store, {query, category, sort, halalOnly: Boolean(store.halalOnly), student, today})
    return <FlowStep title="Products" back={home} backLabel="Back to SKEB Market">
      <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products and shops" aria-label="Search products and shops"/></label>
      <div className="rw-chips" role="group" aria-label="Category">{['All', ...categories.map(([name]) => name)].map(name => <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}</div>
      <div className="rw-chips" role="group" aria-label="Sort by">{sorts.map(name => <button type="button" key={name} aria-pressed={sort === name} onClick={() => setSort(name)}>{name}</button>)}</div>
      {halalSwitch}
      <p className="rw-note" role="status">{list.length} {list.length === 1 ? 'product' : 'products'}</p>
      {list.length === 0 ? <p className="rw-note">Nothing matches. Try another category or search.</p>
        : <div className="mk-grid">{list.map(({product: entry, merchant: shop}) => <ProductCard key={shop.id + entry.id} product={entry} merchant={shop} student={student} open={() => openProduct(entry.id, shop.id)}/>)}</div>}
      <button type="button" className="text-button" onClick={() => { setFilter('All'); setQuery(''); setPage('directory') }}>Browse by shop instead</button>
      {cartBar}
    </FlowStep>
  }

  const inProgress = store.orders.filter(entry => orderStage(entry, now) < 3 && escrowOf(entry, today) !== 'refunded').length
  const forYou = browseProducts(store, {halalOnly: Boolean(store.halalOnly), student, today}).slice(0, 8)
  const deals = browseProducts(store, {halalOnly: Boolean(store.halalOnly), student, today, sort: 'Price: low to high'}).filter(({product: entry}) => entry.studentPrice).slice(0, 8)
  const banners = [
    {id: 'student', tone: 0, title: student ? 'Student prices are on' : 'Student prices', text: student ? store.student.school : 'Verify once and save in every shop.', action: () => { setError(''); setPage('student') }},
    {id: 'halal', tone: 1, title: 'Halal-certified shops', text: 'Certificates are checked and shown.', action: () => openProducts('Halal')},
    {id: 'campus', tone: 2, title: 'RM 5 off on campus', text: 'Code CAMPUS5 on orders of RM 30 or more.', action: () => setPage('promos')},
    {id: 'delivery', tone: 3, title: 'Free delivery over RM 80', text: 'Flat RM 5 under that.', action: () => openProducts()},
  ]
  return <div className="module-flow rw mk">
    <form className="mk-top" role="search" onSubmit={event => { event.preventDefault(); openProducts('All', query) }}>
      <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products and shops" aria-label="Search products and shops"/></label>
      <button type="button" className="mk-cart-btn" aria-label={'Cart, ' + cartCount + (cartCount === 1 ? ' item' : ' items')} onClick={() => setPage('cart')}><Icon name="bag" size={22}/>{cartCount > 0 && <span className="mk-badge">{cartCount}</span>}</button>
    </form>

    <div className="mk-banners" role="group" aria-label="Offers">{banners.map(banner => <button type="button" className="mk-banner" data-tone={banner.tone} key={banner.id} onClick={banner.action}><strong>{banner.title}</strong><small>{banner.text}</small></button>)}</div>

    <div className="mk-cats" role="group" aria-label="Categories">{categories.map(([name, icon]) => <button type="button" key={name} onClick={() => openProducts(name)}><span className="tile-icon"><Icon name={icon} size={20}/></span>{name}</button>)}
      <button type="button" onClick={() => { setFilter('All'); setQuery(''); setPage('directory') }}><span className="tile-icon"><Icon name="arrow" size={20}/></span>All shops</button></div>

    <div className="mk-quick">
      <button type="button" onClick={() => setPage('orders')}><strong>My orders</strong><small>{inProgress ? inProgress + ' in progress' : 'View history'}</small></button>
      <button type="button" onClick={() => setPage('promos')}><strong>Promotions</strong><small>Codes and offers</small></button>
      <button type="button" onClick={() => { setError(''); setPage('student') }}><strong>Student prices</strong><small>{student ? 'On' : 'Off · verify'}</small></button>
    </div>

    {halalSwitch}

    {deals.length > 0 && <section className="rw-section"><div className="row"><h2>Student deals</h2><button type="button" className="text-button" onClick={() => openProducts()}>See all</button></div>
      <div className="mk-scroll">{deals.map(({product: entry, merchant: shop}) => <ProductCard key={shop.id + entry.id} product={entry} merchant={shop} student={student} open={() => openProduct(entry.id, shop.id)}/>)}</div>
    </section>}

    <section className="rw-section"><div className="row"><h2>Popular now</h2><button type="button" className="text-button" onClick={() => openProducts()}>See all</button></div>
      <div className="mk-grid">{forYou.map(({product: entry, merchant: shop}) => <ProductCard key={shop.id + entry.id} product={entry} merchant={shop} student={student} open={() => openProduct(entry.id, shop.id)}/>)}</div>
    </section>

    <section className="rw-card mk-sell"><strong>Sell on SKEB Market</strong>
      <small>Student entrepreneurs and local businesses can list products and cash out to their account.</small>
      <Button onClick={() => { setSellerStart('dashboard'); setPage('seller') }}>Open my shop</Button>
      <Button kind="secondary" onClick={() => { setSellerStart('apply'); setPage('seller') }}>Apply to sell</Button>
    </section>
    <p className="mk-sample">Prices, ratings and sales figures are sample data.</p>
    {cartBar}
  </div>
}
