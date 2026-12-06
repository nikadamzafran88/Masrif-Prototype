import { useEffect, useState } from 'react'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { Choices } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money } from '../../demo'
import { states } from '../../malaysia'
import { Seller } from './Seller'
import { allMerchants, applyPromo, cartLines, feeFor, findProduct, fmt, halalStatus, isStudent, isoDay, marketKey, marketStart, orderStage, productsOf, promos, ratingOf, reasons, schools, stagesFor, unitPrice } from './data'
import './Market.css'

/* SKEB Market: a directory of halal-certified, campus, student and local shops, with student prices.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const blankAddress = {line1: '', line2: '', postcode: '', city: '', state: ''}
const filters = ['All', 'Halal-certified', 'Campus', 'Student sellers', 'Local SMEs']
const kindOf = {'Student sellers': 'Student seller', 'Local SMEs': 'SME', Campus: 'Campus'}
const loadStore = () => {
  const saved = readDemo(marketKey, marketStart)
  return {...marketStart, ...saved, seller: {...marketStart.seller, ...saved.seller}}
}
const stars = rating => '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating))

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
function Price({product, student}) {
  const price = unitPrice(product, student)
  return <span className="mk-price"><b>{money(price)}</b>{price < product.price && <s>{money(product.price)}</s>}</span>
}

export function Market({go, balance = 0, onSpend, onCredit}) {
  const [page, setPage] = useState('home')
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [now, setNow] = useState(() => Date.now())
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [merchantId, setMerchantId] = useState('')
  const [productId, setProductId] = useState('')
  const [qty, setQty] = useState(1)
  const [orderId, setOrderId] = useState('')
  const [method, setMethod] = useState('Pickup')
  const [address, setAddress] = useState(blankAddress)
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [verify, setVerify] = useState({school: '', matric: ''})
  const [swap, setSwap] = useState(null)
  const [added, setAdded] = useState(false)
  const [sellerStart, setSellerStart] = useState('dashboard')
  const [error, setError] = useState('')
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

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  const edit = (setter, value) => { setter(value); setError('') }
  const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }

  function openShop(id) { setMerchantId(id); setAdded(false); setPage('shop') }
  function openProduct(id, shopId) { setMerchantId(shopId); setProductId(id); setQty(1); setAdded(false); setError(''); setPage('product') }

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
    if (total > balance) { setError('That is more than your current account balance of ' + money(balance) + '.'); return }
    const id = 'MKT-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    const recordId = crypto.randomUUID()
    onSpend({id: recordId, name: cart.merchant.name, category: 'Market', amount: total, orderRef: id})
    const entry = {id, merchantId: cart.merchant.id, items: cart.lines.map(line => ({productId: line.product.id, name: line.product.name, qty: line.qty, price: line.price})),
      subtotal: cart.subtotal, discount: off, fee, total, method, address: method === 'Delivery' ? address : null, placedAt: new Date().getTime(), date: today, recordId, reviewed: false, dispute: '', promo: off ? applied : ''}
    save({...store, orders: [entry, ...store.orders], cart: {merchantId: '', items: []}})
    alertMe('Order placed', cart.merchant.name + ' · ' + id)
    setOrderId(id); setApplied(null); setCode(''); setAddress(blankAddress); setError('')
    setPage('placed')
  }

  function submitReview() {
    if (rating < 1) { setError('Choose a star rating.'); return }
    const entry = {orderId: order.id, rating, comment: comment.trim(), date: today, name: 'Adam Z.'}
    save({...store, reviews: {...store.reviews, [order.merchantId]: [entry, ...(store.reviews[order.merchantId] || [])]}, orders: store.orders.map(item => item.id === order.id ? {...item, reviewed: true} : item)})
    setRating(0); setComment(''); setError('')
    setPage('order')
  }
  function submitReport() {
    if (!reason) { setError('Choose what went wrong.'); return }
    if (detail.trim().length < 10) { setError('Tell us a little more (at least 10 characters).'); return }
    const id = 'DSP-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    save({...store, disputes: [{id, orderId: order.id, reason, text: detail.trim(), date: today, status: 'Open'}, ...store.disputes], orders: store.orders.map(item => item.id === order.id ? {...item, dispute: id} : item)})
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

  if (page === 'seller') return <Seller store={store} save={save} today={today} start={sellerStart} back={home} onCredit={onCredit} alertMe={alertMe}/>

  if (swap) return <FlowStep title="Start a new cart?" back={() => setSwap(null)} backLabel="Keep my cart">
    <div className="module-panel"><p>Your cart has items from {cart.merchant?.name}. A cart can hold items from one shop at a time.</p></div>
    <Button onClick={() => addToCart(true)}>Clear cart and add this item</Button>
  </FlowStep>

  if (page === 'student') return <FlowStep title="Student status" back={home} backLabel="Back to SKEB Market">
    {student
      ? <><div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>Student prices are on</h3><p>{store.student.school} · valid until {fmt(store.student.validUntil)}</p></div>
          <Button kind="secondary" onClick={() => { save({...store, student: null}); setPage('home') }}>Remove my student status</Button></>
      : <><p className="rw-note">Verify once to see student prices and use student codes. In a full launch this comes from your SKEB student ID.</p>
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
      <Button kind="secondary" onClick={() => { setCode(promo.code); setApplied(null); setError(''); setPage(cartCount ? 'cart' : 'directory') }}>Use</Button>
    </div>)}</div>
    <p className="rw-note">Enter the code at checkout. One code per order.</p>
  </FlowStep>

  if (page === 'review' && order) return <FlowStep title="Rate this order" back={() => setPage('order')} backLabel="Cancel">
    <div className="mk-stars" role="radiogroup" aria-label="Star rating">{[1, 2, 3, 4, 5].map(value => <button type="button" key={value} role="radio" aria-checked={rating === value} aria-label={value + (value === 1 ? ' star' : ' stars')} data-on={value <= rating} onClick={() => edit(setRating, value)}>★</button>)}</div>
    <form id="mk-review" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); submitReview() }} noValidate>
      <label>Comment <small>Optional</small><input autoComplete="off" maxLength={200} value={comment} onChange={event => setComment(event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-review">Submit review</Button>
  </FlowStep>

  if (page === 'report' && order) return <FlowStep title="Report a problem" back={() => setPage('order')} backLabel="Cancel">
    <p className="rw-note">Order {order.id}. Tell us what went wrong and the shop and SKEB will look into it.</p>
    <form id="mk-report" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); submitReport() }} noValidate>
      <Dropdown label="What went wrong" value={reason} options={reasons} onChange={value => edit(setReason, value)}/>
      <label>Tell us more<input autoComplete="off" maxLength={300} value={detail} onChange={event => edit(setDetail, event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-report">Send report</Button>
  </FlowStep>

  if (page === 'order' && order) {
    const shop = merchants.find(entry => entry.id === order.merchantId)
    const stages = stagesFor(order.method), at = orderStage(order, now)
    const dispute = store.disputes.find(entry => entry.id === order.dispute)
    return <FlowStep title={'Order ' + order.id} back={() => setPage('orders')} backLabel="Back to my orders">
      <div className="module-panel tk-claim-head mk-head"><div><strong>{shop?.name}</strong><small>{fmt(order.date)} · {order.method}</small></div><span className="mk-chip" data-tone={at === 3 ? 'ok' : 'open'}>{stages[at]}</span></div>
      <ol className="mk-stages" aria-label="Order progress">{stages.map((stage, index) => <li key={stage} data-state={index < at ? 'done' : index === at ? 'now' : 'next'}><span>{index < at ? '✓' : index + 1}</span>{stage}</li>)}</ol>
      <div className="rw-list">{order.items.map(line => <div className="rw-item" key={line.productId}><span><strong>{line.name}</strong><small>{line.qty} × {money(line.price)}</small></span><b>{money(line.qty * line.price)}</b></div>)}</div>
      <FlowDetails rows={[['Items', money(order.subtotal)], ...(order.discount ? [['Discount' + (order.promo ? ' (' + order.promo + ')' : ''), '−' + money(order.discount)]] : []), [order.method === 'Delivery' ? 'Delivery' : 'Pickup', order.fee ? money(order.fee) : 'Free'], ['Total', money(order.total)], ...(order.address ? [['Delivering to', [order.address.line1, order.address.line2].filter(Boolean).join(', ') + ', ' + order.address.postcode + ' ' + order.address.city + ', ' + order.address.state]] : [])]}/>
      {dispute && <div className="module-panel"><h3>Problem reported</h3><p>{dispute.reason}. Reference {dispute.id}. {dispute.status}: we reply within 3 working days.</p></div>}
      {order.recordId && <Button kind="secondary" onClick={() => go('/receipts/' + order.recordId)}>View receipt</Button>}
      {at === 3 && !order.reviewed && <Button onClick={() => { setRating(0); setComment(''); setError(''); setPage('review') }}>Rate this order</Button>}
      {order.reviewed && <p className="rw-note">Thanks for your review.</p>}
      {!order.dispute && <Button kind="secondary" onClick={() => { setReason(''); setDetail(''); setError(''); setPage('report') }}>Report a problem</Button>}
    </FlowStep>
  }

  if (page === 'orders') return <FlowStep title="My orders" back={home} backLabel="Back to SKEB Market">
    {store.orders.length === 0 ? <p className="rw-note">No orders yet. Orders you place appear here.</p>
      : <div className="rw-list">{store.orders.map(entry => {
          const stages = stagesFor(entry.method), at = orderStage(entry, now)
          return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => { setOrderId(entry.id); setPage('order') }}>
            <span><strong>{merchants.find(item => item.id === entry.merchantId)?.name}</strong><small>{entry.id} · {fmt(entry.date)} · {money(entry.total)}</small></span>
            <span className="mk-chip" data-tone={at === 3 ? 'ok' : 'open'}>{stages[at]}</span>
          </button>
        })}</div>}
  </FlowStep>

  if (page === 'placed' && order) return <FlowStep title="Order placed">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{money(order.total)} paid</h3><p>The shop has your order. {order.method === 'Delivery' ? 'It will be on its way soon.' : 'We will tell you when it is ready.'}</p><strong className="rw-code">{order.id}</strong></div>
    <Button onClick={() => setPage('order')}>Track this order</Button>
    <Button kind="secondary" onClick={home}>Back to SKEB Market</Button>
  </FlowStep>

  if (page === 'cart') {
    if (cart.lines.length === 0) return <FlowStep title="Your cart" back={home} backLabel="Back to SKEB Market"><p className="rw-note">Your cart is empty.</p><Button onClick={() => setPage('directory')}>Browse shops</Button></FlowStep>
    const canDeliver = cart.merchant.delivery
    return <FlowStep title="Your cart" back={() => openShop(cart.merchant.id)} backLabel={'Back to ' + cart.merchant.name}>
      <div className="module-panel tk-claim-head mk-head"><div><strong>{cart.merchant.name}</strong><small>{cart.merchant.area}</small></div><HalalChip merchant={cart.merchant}/></div>
      <div className="rw-list">{cart.lines.map(line => <div className="rw-item" key={line.product.id}>
        <span><strong>{line.product.name}</strong><small>{money(line.price)} each{line.price < line.product.price ? ' · student price' : ''}</small></span>
        <span className="mk-qty"><button type="button" aria-label={'Fewer ' + line.product.name} onClick={() => setLineQty(line.product.id, line.qty - 1)}>−</button><b>{line.qty}</b><button type="button" aria-label={'More ' + line.product.name} disabled={line.qty >= line.product.stock} onClick={() => setLineQty(line.product.id, line.qty + 1)}>+</button></span>
      </div>)}</div>
      <Choices label="How you get it" options={[['Pickup', 'Pick up', 'Collect it from the shop. Free.'], ...(canDeliver ? [['Delivery', 'Delivery', money(500) + ' flat fee, free over ' + money(8000) + '.']] : [])]} value={method} onChange={value => edit(setMethod, canDeliver ? value : 'Pickup')}/>
      {method === 'Delivery' && canDeliver && <div className="module-panel registration-form-card">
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
      <p className="rw-note">Your current account balance is {money(balance)}.</p>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button onClick={pay}>Pay {money(total)}</Button>
    </FlowStep>
  }

  if (page === 'product' && product) {
    const price = unitPrice(product, student)
    const halal = halalStatus(merchant)
    return <FlowStep title={product.name} back={() => openShop(merchant.id)} backLabel={'Back to ' + merchant.name}>
      <div className="module-panel mk-product"><span className="tile-icon"><Icon name={product.icon} size={26}/></span><Price product={product} student={student}/></div>
      <p>{product.note}</p>
      {price < product.price && <p className="rw-note">Student price applied.</p>}
      {product.studentPrice && !student && <p className="rw-note">Students pay {money(product.studentPrice)}. <button type="button" className="text-button" onClick={() => setPage('student')}>Verify student status</button></p>}
      <FlowDetails rows={[['Shop', merchant.name], ['In stock', String(product.stock)], ['Halal', halal === 'valid' ? 'Certified. Certificate valid until ' + fmt(merchant.cert.expires) : halal === 'expired' ? 'Not shown. The shop’s halal certificate has expired.' : 'No halal claim'], ['Get it by', merchant.delivery ? 'Pickup or delivery' : 'Pickup']]}/>
      <div className="mk-qty mk-qty-big"><button type="button" aria-label="Fewer" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b>{qty}</b><button type="button" aria-label="More" onClick={() => setQty(Math.min(product.stock, qty + 1))}>+</button></div>
      <Button disabled={product.stock < 1} onClick={() => addToCart()}>{product.stock < 1 ? 'Sold out' : 'Add to cart · ' + money(price * qty)}</Button>
      {added && <><p className="rw-note" role="status">Added to your cart.</p><Button kind="secondary" onClick={() => setPage('cart')}>View cart ({cartCount})</Button></>}
    </FlowStep>
  }

  if (page === 'shop' && merchant) {
    const halal = halalStatus(merchant)
    const reviews = store.reviews[merchant.id] || []
    return <FlowStep title={merchant.name} back={() => setPage('directory')} backLabel="Back to shops">
      <div className="module-panel mk-shop"><div className="mk-shop-top"><span className="mk-kind">{merchant.kind}</span><HalalChip merchant={merchant}/></div><p>{merchant.about}</p><small>{merchant.category} · {merchant.area}</small><Rating merchant={merchant} store={store}/></div>
      {halal === 'valid' && <div className="module-panel mk-cert"><h3>Halal certificate</h3><FlowDetails rows={[['Number', merchant.cert.number], ['Issued by', merchant.cert.issuer], ['Valid until', fmt(merchant.cert.expires)], ['Last checked', fmt(merchant.cert.checked)]]}/><small>Sample certificate for the prototype. A real launch checks it against the certifying body.</small></div>}
      {halal === 'expired' && <div className="module-panel mk-cert mk-cert-expired" role="alert"><h3>Halal certificate expired</h3><p>The certificate ended on {merchant.cert ? fmt(merchant.cert.expires) : 'an unknown date'}. The halal mark is hidden until the shop renews it.</p></div>}
      <section className="rw-section"><h2>Products</h2>
        <div className="rw-list">{productsOf(store, merchant.id).map(entry => <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => openProduct(entry.id, merchant.id)}>
          <span className="mk-item"><span className="tile-icon"><Icon name={entry.icon} size={18}/></span><span><strong>{entry.name}</strong><small>{entry.stock < 1 ? 'Sold out' : entry.note}</small></span></span>
          <Price product={entry} student={student}/>
        </button>)}</div>
      </section>
      {reviews.length > 0 && <section className="rw-section"><h2>Reviews</h2><div className="rw-list">{reviews.slice(0, 3).map(review => <div className="rw-item" key={review.orderId}><span><strong>{stars(review.rating)}</strong><small>{review.comment || 'No comment'} · {review.name}, {fmt(review.date)}</small></span></div>)}</div></section>}
      {cartCount > 0 && <Button onClick={() => setPage('cart')}>View cart ({cartCount})</Button>}
    </FlowStep>
  }

  if (page === 'directory') {
    const text = query.trim().toLowerCase()
    const shown = merchants.filter(entry => {
      if (filter === 'Halal-certified' && halalStatus(entry) !== 'valid') return false
      if (kindOf[filter] && entry.kind !== kindOf[filter]) return false
      return !text || (entry.name + ' ' + entry.category + ' ' + entry.area).toLowerCase().includes(text)
    })
    return <FlowStep title="Shops" back={home} backLabel="Back to SKEB Market">
      <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search shops" aria-label="Search shops"/></label>
      <div className="rw-chips" role="group" aria-label="Filter shops">{filters.map(name => <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>)}</div>
      {shown.length === 0 ? <p className="rw-note">No shops match. Try another filter.</p>
        : <div className="rw-list">{shown.map(entry => <button type="button" className="rw-item rw-item-button mk-shop-row" key={entry.id} onClick={() => openShop(entry.id)}>
            <span><strong>{entry.name}</strong><small>{entry.kind} · {entry.category} · {entry.area}</small><span className="mk-row-chips"><HalalChip merchant={entry}/><Rating merchant={entry} store={store}/></span></span>
            <Icon name="arrow" size={18}/>
          </button>)}</div>}
    </FlowStep>
  }

  const deals = merchants.flatMap(entry => productsOf(store, entry.id).filter(item => item.studentPrice).map(item => ({entry, item}))).slice(0, 6)
  return <div className="module-flow rw mk">
    <section className="rw-hero" aria-label="SKEB Market">
      <small>Student and halal marketplace</small>
      <strong className="rw-hero-value">SKEB Market</strong>
      <span className="rw-hero-sub">{student ? 'Student prices are on' : 'Verify your student status for student prices'}{cartCount ? ' · ' + cartCount + (cartCount === 1 ? ' item in cart' : ' items in cart') : ''}</span>
      <div className="saving-actions">
        <Button onClick={() => setPage('directory')}>Browse shops</Button>
        <Button kind="secondary" onClick={() => setPage(cartCount ? 'cart' : 'orders')}>{cartCount ? 'View cart (' + cartCount + ')' : 'My orders (' + store.orders.length + ')'}</Button>
      </div>
    </section>

    <section className="rw-section"><h2>Browse</h2>
      <div className="mk-tiles">{[['Halal-certified', 'Verified certificates', 'shield'], ['Campus', 'Stalls on campus', 'cup'], ['Student sellers', 'Made by students', 'user'], ['Local SMEs', 'Local small businesses', 'bag']].map(([name, text, icon]) => <button type="button" className="mk-tile" key={name} onClick={() => { setFilter(name); setQuery(''); setPage('directory') }}>
        <span className="tile-icon"><Icon name={icon} size={20}/></span><strong>{name}</strong><small>{text}</small>
      </button>)}</div>
    </section>

    <section className="rw-section"><div className="row"><h2>Promotions</h2><button type="button" className="text-button" onClick={() => setPage('promos')}>See all</button></div>
      <div className="rw-list">{promos.slice(0, 2).map(promo => <button type="button" className="rw-item rw-item-button" key={promo.code} onClick={() => setPage('promos')}><span><strong>{promo.title}</strong><small>Code {promo.code}</small></span><Icon name="arrow" size={18}/></button>)}</div>
    </section>

    <section className="rw-card mk-student-card"><strong>{student ? 'Student prices are on' : 'Get student prices'}</strong>
      <small>{student ? store.student.school + ' · until ' + fmt(store.student.validUntil) : 'Verify once to see lower prices and use student codes.'}</small>
      <Button kind="secondary" onClick={() => { setError(''); setPage('student') }}>{student ? 'Manage' : 'Verify student status'}</Button>
    </section>

    <section className="rw-section"><h2>Student deals</h2>
      <div className="rw-list">{deals.map(({entry, item}) => <button type="button" className="rw-item rw-item-button" key={entry.id + item.id} onClick={() => openProduct(item.id, entry.id)}>
        <span className="mk-item"><span className="tile-icon"><Icon name={item.icon} size={18}/></span><span><strong>{item.name}</strong><small>{entry.name}</small></span></span>
        <Price product={item} student={student}/>
      </button>)}</div>
    </section>

    <section className="rw-card mk-sell"><strong>Sell on SKEB Market</strong>
      <small>Student entrepreneurs and local businesses can list products and cash out to their account.</small>
      <Button onClick={() => { setSellerStart('dashboard'); setPage('seller') }}>Open my shop</Button>
      <Button kind="secondary" onClick={() => { setSellerStart('apply'); setPage('seller') }}>Apply to sell</Button>
    </section>
  </div>
}
