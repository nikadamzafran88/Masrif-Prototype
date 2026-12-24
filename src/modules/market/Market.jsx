import {useEffect, useRef, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Choices} from '../../features/apply/Applications'
import {money} from '../../lib/demo'
import {states} from '../../lib/malaysia'
import {ProductArt} from './Art'
import {Chat, Page, PaySheet, ProductCard, PromoHero, Score, Sheet, Stepper, VoucherSheet} from './parts'
import {
  addLine,
  allMerchants,
  applyPromo,
  askMessages,
  askReply,
  bestVoucher,
  browseProducts,
  canCancel,
  cartLines,
  cashbackFor,
  categories,
  clock,
  escrowDays,
  escrowOf,
  feeFor,
  findProduct,
  fmt,
  halalStatus,
  isStudent,
  isoDay,
  lineKey,
  extrasPrice,
  isFood,
  menuSections,
  hoursText,
  orderStage,
  sellerId,
  percentOff,
  productRating,
  productsOf,
  promos,
  quickMessages,
  ratingOf,
  reasons,
  refundLabels,
  releaseDate,
  reviewsOfProduct,
  schools,
  shopReply,
  sorts,
  stageOffsets,
  stagesFor,
  traderOf,
  unitPrice
} from './data'
import {Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import {alertMe, loadStore, saveStore} from './store'
import './Market.css'
import {fromMarket, moveStock} from '../business/orders'

/* SKEB Market: an online marketplace of halal-certified, campus, student and local shops, with student prices.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const notifyKey = 'masrif-demo-market-notified'
const blankAddress = {line1: '', line2: '', postcode: '', city: '', state: ''}
const filters = ['All', 'Halal-certified', 'Campus', 'Student sellers', 'Local SMEs']
const kindOf = {'Student sellers': 'Student seller', 'Local SMEs': 'SME', Campus: 'Campus'}
const stars = rating => '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating))
const addressText = address =>
  [address.line1, address.line2].filter(Boolean).join(', ') +
  ', ' +
  address.postcode +
  ' ' +
  address.city +
  ', ' +
  address.state

function HalalChip({merchant}) {
  const status = halalStatus(merchant)
  if (status === 'valid')
    return (
      <span className="mk-chip" data-tone="ok">
        Halal certified
      </span>
    )
  if (status === 'expired')
    return (
      <span className="mk-chip" data-tone="warn">
        Certificate expired
      </span>
    )
  return null
}
const reviewRows = reviews => (
  <Rows label="Reviews">
    {reviews.slice(0, 3).map(review => (
      <Row
        key={review.orderId}
        title={
          <span className="mk-gold" aria-label={review.rating + ' out of 5 stars'}>
            {stars(review.rating)}
          </span>
        }
        sub={(review.comment || 'No comment') + ' · ' + review.name + ', ' + fmt(review.date)}
      />
    ))}
  </Rows>
)

export function Market({go, balance = 0, onSpend, onCredit}) {
  const [page, setPage] = useState('home')
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [now, setNow] = useState(() => new Date().getTime())
  const [filter, setFilter] = useState('All')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('Recommended')
  const [query, setQuery] = useState('')
  const [merchantId, setMerchantId] = useState('')
  const [productId, setProductId] = useState('')
  const [qty, setQty] = useState(1)
  const [orderId, setOrderId] = useState('')
  const [method, setMethod] = useState('Pickup')
  const [address, setAddress] = useState(() => loadStore().address || blankAddress)
  const [voucher, setVoucher] = useState(null) // null: pick the best one for the buyer; '': none
  const [sheet, setSheet] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [variant, setVariant] = useState('')
  const [extras, setExtras] = useState([])
  const [note, setNote] = useState('')
  const [from, setFrom] = useState('shop')
  const [toast, setToast] = useState('')
  const [adding, setAdding] = useState(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [verify, setVerify] = useState({school: '', matric: ''})
  const [swap, setSwap] = useState(null)
  const [error, setError] = useState('')
  const storeRef = useRef(store)
  const save = next => {
    saveStore(next)
    setStore(next)
  }
  const student = isStudent(store, today)
  const merchants = allMerchants(store)
  const merchant = merchants.find(entry => entry.id === merchantId)
  const product = merchant && findProduct(store, merchant.id, productId)
  const cart = cartLines(store, student)
  const cartCount = cart.lines.reduce((sum, line) => sum + line.qty, 0)
  const order = store.orders.find(entry => entry.id === orderId)
  const basket = {subtotal: cart.subtotal, merchant: cart.merchant, student, today}
  const best = cart.merchant ? bestVoucher(basket) : null
  const wanted = voucher === null ? best : voucher
  const discount = wanted && cart.merchant ? applyPromo(wanted, basket) : null
  const applied = discount?.ok ? wanted : ''
  const off = discount?.ok ? discount.discount : 0
  const fee = feeFor(method, cart.subtotal - off)
  const total = cart.subtotal - off + fee
  const home = () => {
    setPage('home')
    setError('')
  }
  /* The cart sits at the right of the top bar on every shopping page. */
  const cartAction = {
    label: 'Cart, ' + cartCount + (cartCount === 1 ? ' item' : ' items'),
    icon: 'cart',
    badge: cartCount,
    onClick: () => openCart()
  }

  useEffect(() => {
    storeRef.current = store
  })
  useEffect(() => {
    /* every 15 seconds: refresh the order timeline and tell the buyer when an order moves to its next stage */
    const timer = setInterval(() => {
      const time = new Date().getTime()
      setNow(time)
      const seen = JSON.parse(localStorage.getItem(notifyKey) || '{}')
      let changed = false
      for (const entry of storeRef.current.orders) {
        if (!entry.placedAt || entry.escrow === 'refunded') continue
        const at = orderStage(entry, time)
        if ((seen[entry.id] ?? 0) < at) {
          seen[entry.id] = at
          changed = true
          alertMe('Order update', entry.id + ' · ' + stagesFor(entry.method)[at])
        }
      }
      if (changed) localStorage.setItem(notifyKey, JSON.stringify(seen))
    }, 15000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const edit = (setter, value) => {
    setter(value)
    setError('')
  }
  const updateOrder = (id, patch) => store.orders.map(item => (item.id === id ? {...item, ...patch} : item))

  function openShop(id) {
    setMerchantId(id)
    setToast('')
    setPage('shop')
  }
  function openProduct(id, shopId) {
    setFrom(page === 'product' ? from : page)
    setMerchantId(shopId)
    setProductId(id)
    setQty(1)
    setToast('')
    setError('')
    setVariant(findProduct(store, shopId, id)?.options?.values[0] || '')
    setExtras([])
    setNote('')
    setPage('product')
  }
  /* a menu item is added from the shop page itself */
  function addFromMenu(id) {
    setProductId(id)
    setQty(1)
    setToast('')
    setError('')
    setVariant(findProduct(store, merchant.id, id)?.options?.values[0] || '')
    setExtras([])
    setNote('')
    setAdding('add')
  }
  function openProducts(nextCategory = 'All', nextQuery = '') {
    setCategory(nextCategory)
    setQuery(nextQuery)
    setPage('products')
  }
  const openCart = () => {
    setError('')
    setToast('')
    setCartOpen(true)
  }
  const closeCart = () => {
    setCartOpen(false)
    setSheet('')
    setError('')
  }

  function addToCart({replace = false, buy = false} = {}) {
    if (merchant.closed) return
    const current = store.cart
    if (current.items.length && current.merchantId !== merchant.id && !replace) {
      setSwap({buy})
      return
    }
    const base = replace || current.merchantId !== merchant.id ? [] : current.items
    const items = addLine(base, {productId: product.id, variant, extras, note: note.trim(), qty}, product.stock)
    setSwap(null)
    if (items === base && !buy) {
      setToast('You already have all the stock in your cart.')
      return
    }
    save({...store, cart: {merchantId: merchant.id, items}})
    if (current.merchantId !== merchant.id) setVoucher(null)
    if (buy) openCart()
    else {
      setToast(qty + ' × ' + product.name + ' added to your cart.')
      setQty(1)
    }
  }
  const setLineQty = (key, next) =>
    save({
      ...store,
      cart: {
        ...store.cart,
        items:
          next <= 0
            ? store.cart.items.filter(line => lineKey(line) !== key)
            : store.cart.items.map(line => (lineKey(line) === key ? {...line, qty: next} : line))
      }
    })

  /* Checks the details and the balance, then asks for the PIN. Nothing is charged here. */
  function review() {
    if (
      method === 'Delivery' &&
      cart.merchant.delivery &&
      !(
        address.line1.trim() &&
        /^\d{5}$/.test(address.postcode) &&
        address.city.trim() &&
        states.includes(address.state)
      )
    ) {
      setError('Enter a delivery address, a five-digit postcode, city or town, and state.')
      return
    }
    if (cart.merchant.closed) {
      setError(cart.merchant.name + ' is closed right now.')
      return
    }
    const check = canPay({amount: total, balance})
    if (!check.ok) {
      setError(check.reason)
      return
    }
    setError('')
    setSheet('pay')
  }

  function pay() {
    const how = cart.merchant.delivery ? method : 'Pickup'
    const id = 'MKT-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    const recordId = crypto.randomUUID()
    onSpend({id: recordId, name: cart.merchant.name, category: 'Market', amount: total, orderRef: id})
    const entry = {
      id,
      merchantId: cart.merchant.id,
      items: cart.lines.map(line => ({
        productId: line.product.id,
        name: line.product.name,
        variant: line.variant,
        extras: line.extras,
        note: line.note,
        qty: line.qty,
        price: line.price
      })),
      subtotal: cart.subtotal,
      discount: off,
      fee,
      total,
      method: how,
      address: how === 'Delivery' ? address : null,
      placedAt: new Date().getTime(),
      date: today,
      recordId,
      reviewed: false,
      dispute: '',
      promo: off ? applied : '',
      escrow: 'held',
      messages: []
    }
    const own = entry.merchantId === sellerId
    if (own) entry.sellerStatus = 'New'
    const seller = own
      ? {
          ...store.seller,
          orders: [fromMarket(entry, how === 'Delivery' ? addressText(address) : ''), ...store.seller.orders],
          products: moveStock(store.seller.products, entry.items, -1)
        }
      : store.seller
    save({
      ...store,
      seller,
      orders: [entry, ...store.orders],
      cart: {merchantId: '', items: []},
      address: how === 'Delivery' ? address : store.address
    })
    alertMe('Order placed', cart.merchant.name + ' · ' + id)
    setNow(entry.placedAt)
    setOrderId(id)
    setVoucher(null)
    setSheet('')
    setError('')
    setCartOpen(false)
    setPage('placed')
  }

  function confirmReceived() {
    const cashback = cashbackFor(order, student)
    save({...store, orders: updateOrder(order.id, {escrow: 'released', cashback})})
    if (cashback > 0) onCredit(cashback, 'Market cashback')
    alertMe('Payment released to the shop', order.id + (cashback ? ' · ' + money(cashback) + ' cashback' : ''))
  }
  const giveBack = (target, why) => {
    onCredit(target.total, 'Market refund ' + target.id)
    // nothing was made yet, so the items go back on the shelf
    const seller =
      target.sellerStatus === 'New'
        ? {...store.seller, products: moveStock(store.seller.products, target.items, 1)}
        : store.seller
    save({
      ...store,
      seller,
      orders: updateOrder(target.id, {escrow: 'refunded', refundedOn: today, refundReason: why, refund: null})
    })
    alertMe('Refund sent', money(target.total) + ' to your current account · ' + target.id)
  }
  function cancelOrder() {
    setSheet('')
    if (!canCancel(order, new Date().getTime(), today)) {
      setNow(new Date().getTime())
      setError('The shop has started on this order. Ask for a refund in Get help.')
      return
    }
    giveBack(order, 'Cancelled before preparing')
  }
  function submitRefund() {
    if (!reason) {
      setError('Choose why you want a refund.')
      return
    }
    if (detail.trim().length < 10) {
      setError('Tell us a little more (at least 10 characters).')
      return
    }
    save({
      ...store,
      orders: updateOrder(order.id, {refund: {status: 'requested', reason, text: detail.trim(), date: today}})
    })
    alertMe('Refund requested', order.id + ' · waiting for the shop')
    setReason('')
    setDetail('')
    setError('')
    setPage('order')
  }
  const setRefund = status => {
    save({...store, orders: updateOrder(order.id, {refund: status ? {...order.refund, status} : null})})
    alertMe(
      status === 'declined'
        ? 'The shop declined your refund'
        : status === 'escalated'
          ? 'SKEB will decide your refund'
          : 'Refund request closed',
      order.id
    )
  }
  function sendMessage(text) {
    const at = new Date().getTime()
    save({
      ...store,
      orders: updateOrder(order.id, {
        messages: [...(order.messages || []), {from: 'me', text, at}, {from: 'shop', text: shopReply(text), at: at + 1}]
      })
    })
  }
  function askShop(text) {
    const at = new Date().getTime()
    save({
      ...store,
      chats: {
        ...store.chats,
        [merchant.id]: [
          ...(store.chats[merchant.id] || []),
          {from: 'me', text, at},
          {from: 'shop', text: askReply(text, merchant), at: at + 1}
        ]
      }
    })
  }
  function submitReview() {
    if (rating < 1) {
      setError('Choose a star rating.')
      return
    }
    const entry = {
      orderId: order.id,
      rating,
      comment: comment.trim(),
      date: today,
      name: 'You',
      productIds: order.items.map(line => line.productId)
    }
    save({
      ...store,
      reviews: {...store.reviews, [order.merchantId]: [entry, ...(store.reviews[order.merchantId] || [])]},
      orders: updateOrder(order.id, {reviewed: true})
    })
    setRating(0)
    setComment('')
    setError('')
    setPage('order')
  }
  function submitReport() {
    if (!reason) {
      setError('Choose what went wrong.')
      return
    }
    if (detail.trim().length < 10) {
      setError('Tell us a little more (at least 10 characters).')
      return
    }
    const id = 'DSP-' + crypto.randomUUID().slice(0, 6).toUpperCase()
    save({
      ...store,
      disputes: [{id, orderId: order.id, reason, text: detail.trim(), date: today, status: 'Open'}, ...store.disputes],
      orders: updateOrder(order.id, {dispute: id})
    })
    alertMe('Problem reported', order.id + ' · ' + id)
    setReason('')
    setDetail('')
    setError('')
    setPage('order')
  }
  function verifyStudent(event) {
    event.preventDefault()
    if (!verify.school) {
      setError('Choose your school.')
      return
    }
    if (!/^[A-Za-z0-9]{6,12}$/.test(verify.matric.trim())) {
      setError('Enter your matric number, 6 to 12 letters and digits.')
      return
    }
    save({
      ...store,
      student: {
        school: verify.school,
        matric: verify.matric.trim().toUpperCase(),
        verifiedOn: today,
        validUntil: '2027-12-31'
      }
    })
    alertMe('Student status verified', verify.school)
    setError('')
    setPage('home')
  }
  function cartSheet() {
    if (cart.lines.length === 0)
      return (
        <Sheet title="Your cart" close={closeCart} className="mk-cart">
          <div className="mk-empty">
            <Icon name="cart" size={40} />
            <p>Your cart is empty.</p>
          </div>
          <Button
            onClick={() => {
              closeCart()
              openProducts()
            }}>
            Browse products
          </Button>
        </Sheet>
      )
    const canDeliver = cart.merchant.delivery
    return (
      <Sheet title="Your cart" close={closeCart} className="mk-cart">
        <button
          type="button"
          className="module-panel tk-claim-head mk-head mk-link"
          onClick={() => {
            closeCart()
            openShop(cart.merchant.id)
          }}>
          <span>
            <strong>{cart.merchant.name}</strong>
            <small>{cart.merchant.area}</small>
          </span>
          <HalalChip merchant={cart.merchant} />
        </button>
        <div className="rw-list">
          {cart.lines.map(line => {
            const key = lineKey(line)
            const others = cart.lines
              .filter(other => other.product.id === line.product.id && lineKey(other) !== key)
              .reduce((sum, other) => sum + other.qty, 0)
            return (
              <div className="mk-line" key={key}>
                <ProductArt product={line.product} size="thumb" />
                <span className="mk-line-text">
                  <strong>{line.product.name}</strong>
                  <small>
                    {[
                      line.variant,
                      ...line.extras,
                      line.note && '“' + line.note + '”',
                      money(line.price) + ' each',
                      line.price - extrasPrice(line.product, line.extras) < line.product.price ? 'student price' : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                  <button
                    type="button"
                    className="mk-remove"
                    onClick={() => setLineQty(key, 0)}
                    aria-label={'Remove ' + line.product.name}>
                    Remove
                  </button>
                </span>
                <Stepper
                  name={line.product.name}
                  value={line.qty}
                  max={line.product.stock - others}
                  change={next => setLineQty(key, next)}
                />
              </div>
            )
          })}
        </div>
        <Choices
          label="How you get it"
          options={[
            ['Pickup', 'Pick up', 'Collect it from the shop. Free.'],
            ...(canDeliver ? [['Delivery', 'Delivery', money(500) + ' flat fee, free over ' + money(8000) + '.']] : [])
          ]}
          value={canDeliver ? method : 'Pickup'}
          onChange={value => edit(setMethod, value)}
        />
        {method === 'Delivery' && canDeliver && (
          <div className="module-panel registration-form-card">
            {store.address && (
              <small className="mk-saved">Your last delivery address is filled in. Change it if you need to.</small>
            )}
            <label>
              Address line 1
              <input
                autoComplete="address-line1"
                maxLength={100}
                value={address.line1}
                onChange={event => edit(setAddress, {...address, line1: event.target.value})}
              />
            </label>
            <label>
              Address line 2 <small>Optional</small>
              <input
                autoComplete="address-line2"
                maxLength={100}
                value={address.line2}
                onChange={event => edit(setAddress, {...address, line2: event.target.value})}
              />
            </label>
            <div className="registration-address-locality">
              <label>
                Postcode
                <input
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  value={address.postcode}
                  onChange={event => edit(setAddress, {...address, postcode: event.target.value.replace(/\D/g, '')})}
                />
              </label>
              <label>
                City or town
                <input
                  autoComplete="address-level2"
                  maxLength={60}
                  value={address.city}
                  onChange={event => edit(setAddress, {...address, city: event.target.value})}
                />
              </label>
            </div>
            <Dropdown
              label="State or federal territory"
              value={address.state}
              options={states}
              onChange={value => edit(setAddress, {...address, state: value})}
            />
          </div>
        )}
        <button type="button" className="mk-voucher-row" onClick={() => setSheet('voucher')}>
          <Icon name="ticket" size={20} />
          <span>
            <strong>{applied ? applied + ' applied' : 'Add a voucher'}</strong>
            <small>
              {applied
                ? 'You save ' + money(off) + (applied === best ? ', the best one for this cart' : '')
                : best
                  ? 'You have a voucher you can use'
                  : 'None can be used on this cart yet'}
            </small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <FlowDetails
          rows={[
            ['Items', money(cart.subtotal)],
            ...(off ? [['Voucher', '−' + money(off)]] : []),
            [canDeliver && method === 'Delivery' ? 'Delivery' : 'Pickup', fee ? money(fee) : 'Free'],
            ['Total', money(total)]
          ]}
        />
        <p className="rw-note">SKEB holds your payment until you confirm your order.</p>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <div className="mk-cartbar mk-paybar">
          <span>
            <small>Total</small>
            <b>{money(total)}</b>
          </span>
          <Button onClick={review}>Pay now</Button>
        </div>
        {sheet === 'voucher' && (
          <VoucherSheet
            cart={basket}
            chosen={applied}
            choose={code => {
              setVoucher(code)
              setSheet('')
            }}
            close={() => setSheet('')}
          />
        )}
        {sheet === 'pay' && (
          <PaySheet
            shop={cart.merchant.name}
            total={total}
            count={cartCount}
            method={canDeliver ? method : 'Pickup'}
            balance={balance}
            close={() => setSheet('')}
            paid={pay}
          />
        )}
      </Sheet>
    )
  }

  /* The page under the cart sheet. */
  function screen() {
    const toggleHalal = () => save({...store, halalOnly: !store.halalOnly})
    const halalSwitch = (
      <button type="button" className="mk-toggle" aria-pressed={Boolean(store.halalOnly)} onClick={toggleHalal}>
        <Icon name={store.halalOnly ? 'check' : 'shield'} size={16} />
        {store.halalOnly ? 'Showing halal-certified shops only' : 'Halal-certified shops only'}
      </button>
    )

    if (page === 'student')
      return (
        <Page title="Student status" back={home} go={go}>
          {student ? (
            <>
              <div className="module-panel rw-done">
                <span className="rw-done-icon">
                  <Icon name="check" size={28} />
                </span>
                <h3>Student prices are on</h3>
                <p>
                  {store.student.school} · valid until {fmt(store.student.validUntil)}
                </p>
              </div>
              <Button
                kind="secondary"
                onClick={() => {
                  save({...store, student: null})
                  setPage('home')
                }}>
                Remove my student status
              </Button>
            </>
          ) : (
            <>
              <p className="rw-note">
                Verify once to see student prices, use student codes and earn double cashback. In a full launch this
                comes from your SKEB student ID.
              </p>
              <form id="mk-student" className="module-panel registration-form-card" onSubmit={verifyStudent} noValidate>
                <Dropdown
                  label="School or university"
                  value={verify.school}
                  options={schools}
                  onChange={value => edit(setVerify, {...verify, school: value})}
                />
                <label>
                  Matric number
                  <input
                    autoComplete="off"
                    maxLength={12}
                    value={verify.matric}
                    onChange={event => edit(setVerify, {...verify, matric: event.target.value})}
                  />
                </label>
              </form>
              {error && (
                <p className="notice passcode-error" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" form="mk-student">
                Verify
              </Button>
            </>
          )}
        </Page>
      )

    if (page === 'promos')
      return (
        <Page title="Vouchers" back={home} go={go}>
          <Rows label="Vouchers">
            {promos.map(promo => (
              <Row key={promo.code} icon="ticket" title={promo.title} sub={promo.text} />
            ))}
          </Rows>
          <p className="rw-note">
            The voucher that saves you the most is applied at checkout, and you can change it there. One per order. You
            also earn 1% cashback on every order you confirm, or 2% with student status.
          </p>
          <Button onClick={() => (cartCount ? openCart() : openProducts())}>
            {cartCount ? 'Go to my cart' : 'Start shopping'}
          </Button>
        </Page>
      )

    if (page === 'review' && order)
      return (
        <Page title="Rate this order" back={() => setPage('order')} go={go}>
          <div className="mk-stars" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map(value => (
              <button
                type="button"
                key={value}
                role="radio"
                aria-checked={rating === value}
                aria-label={value + (value === 1 ? ' star' : ' stars')}
                data-on={value <= rating}
                onClick={() => edit(setRating, value)}>
                ★
              </button>
            ))}
          </div>
          <form
            id="mk-review"
            className="module-panel registration-form-card"
            onSubmit={event => {
              event.preventDefault()
              submitReview()
            }}
            noValidate>
            <label>
              Comment <small>Optional</small>
              <input
                autoComplete="off"
                maxLength={200}
                value={comment}
                onChange={event => setComment(event.target.value)}
              />
            </label>
          </form>
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" form="mk-review">
            Submit review
          </Button>
        </Page>
      )

    if (page === 'report' && order)
      return (
        <Page title="Report a problem" back={() => setPage('help')} go={go}>
          <p className="rw-note">Order {order.id}. Tell us what went wrong and the shop and SKEB will look into it.</p>
          <form
            id="mk-report"
            className="module-panel registration-form-card"
            onSubmit={event => {
              event.preventDefault()
              submitReport()
            }}
            noValidate>
            <Dropdown
              label="What went wrong"
              value={reason}
              options={reasons}
              onChange={value => edit(setReason, value)}
            />
            <label>
              Tell us more
              <input
                autoComplete="off"
                maxLength={300}
                value={detail}
                onChange={event => edit(setDetail, event.target.value)}
              />
            </label>
          </form>
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" form="mk-report">
            Send report
          </Button>
        </Page>
      )

    if (page === 'help' && order) {
      const held = escrowOf(order, today) === 'held'
      const clear = next => {
        setReason('')
        setDetail('')
        setError('')
        setPage(next)
      }
      const options = [
        ...(canCancel(order, now, today)
          ? [
              [
                'cashback',
                'Cancel my order',
                'The shop has not started, so ' + money(order.total) + ' comes back now.',
                () => {
                  setPage('order')
                  setSheet('cancel')
                }
              ]
            ]
          : held && !order.refund
            ? [
                [
                  'cashback',
                  'Ask for a refund',
                  'The shop replies first. Possible until ' + fmt(releaseDate(order)) + '.',
                  () => clear('refund')
                ]
              ]
            : []),
        ...(!order.dispute
          ? [
              [
                'alert',
                'Something is wrong with my order',
                'Tell us what went wrong. The shop and SKEB look into it.',
                () => clear('report')
              ]
            ]
          : []),
        ['mail', 'Ask the shop a question', 'Message the shop about this order.', () => clear('chat')]
      ]
      return (
        <Page title="Get help" back={() => setPage('order')} go={go}>
          <p className="rw-note">What do you need for order {order.id}?</p>
          <Rows label="Help options">
            {options.map(([icon, title, text, action]) => (
              <Row key={title} icon={icon} title={title} sub={text} onClick={action} />
            ))}
          </Rows>
        </Page>
      )
    }

    if (page === 'refund' && order)
      return (
        <Page title="Ask for a refund" back={() => setPage('help')} go={go}>
          <ol className="mk-steps" aria-label="How a refund works">
            <li>
              <b>You ask</b>
              <small>SKEB keeps holding {money(order.total)}.</small>
            </li>
            <li>
              <b>The shop replies</b>
              <small>If it agrees, the money returns to your account.</small>
            </li>
            <li>
              <b>SKEB decides</b>
              <small>Only if the shop says no and you disagree.</small>
            </li>
          </ol>
          <form
            id="mk-refund"
            className="module-panel registration-form-card"
            onSubmit={event => {
              event.preventDefault()
              submitRefund()
            }}
            noValidate>
            <Dropdown
              label="Why do you want a refund"
              value={reason}
              options={reasons}
              onChange={value => edit(setReason, value)}
            />
            <label>
              Tell us more
              <textarea
                rows={3}
                maxLength={300}
                value={detail}
                onChange={event => edit(setDetail, event.target.value)}
              />
            </label>
          </form>
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" form="mk-refund">
            Send refund request
          </Button>
        </Page>
      )

    if (page === 'chat' && order) {
      const shop = merchants.find(entry => entry.id === order.merchantId)
      return (
        <Page title={shop?.name || 'The shop'} back={() => setPage('order')} go={go}>
          <p className="rw-note">About order {order.id}</p>
          <Chat
            thread={order.messages || []}
            quick={quickMessages}
            send={sendMessage}
            label="No messages yet. Pick a quick message or write your own."
          />
        </Page>
      )
    }

    if (page === 'ask' && merchant)
      return (
        <Page title={merchant.name} back={() => setPage(product ? 'product' : 'shop')} go={go}>
          <Chat
            thread={store.chats[merchant.id] || []}
            quick={askMessages}
            send={askShop}
            label="Ask before you buy. Keep payments inside SKEB so your money is protected."
          />
        </Page>
      )

    if (page === 'trader' && merchant) {
      const info = traderOf(merchant.id)
      return (
        <Page title="Seller details" back={() => setPage('shop')} go={go}>
          <FlowDetails
            rows={[
              ['Shop', merchant.name],
              ['Registered name', info.legalName],
              ['Registration', info.registration],
              ['Seller type', merchant.kind],
              ['Address', info.address],
              ['Email', info.email],
              ['Phone', info.phone]
            ]}
          />
          <p className="rw-note">
            Sample details for the prototype. To complain about a seller, use Get help on your order.
          </p>
        </Page>
      )
    }

    if (page === 'order' && order) {
      const shop = merchants.find(entry => entry.id === order.merchantId)
      const stages = stagesFor(order.method),
        at = orderStage(order, now)
      const dispute = store.disputes.find(entry => entry.id === order.dispute)
      const escrow = escrowOf(order, today)
      const refund = escrow === 'held' ? order.refund : null
      const timeFor = index => {
        if (!order.placedAt) return index === 0 || index === 3 ? fmt(order.date) : ''
        if (order.sellerStatus && index > 0) return ''
        const time = clock(order.placedAt + stageOffsets[index] * 60000)
        return index <= at ? time : 'About ' + time
      }
      return (
        <Page title={'Order ' + order.id} back={() => setPage('orders')} go={go}>
          <div className="module-panel tk-claim-head mk-head">
            <div>
              <strong>{shop?.name}</strong>
              <small>
                {fmt(order.date)} · {order.method}
              </small>
            </div>
            <span className="mk-chip" data-tone={escrow === 'refunded' || refund ? 'warn' : at === 3 ? 'ok' : 'open'}>
              {escrow === 'refunded' ? 'Refunded' : refund ? 'Refund asked' : stages[at]}
            </span>
          </div>
          {escrow !== 'refunded' && (
            <ol className="mk-timeline" aria-label="Order progress">
              {stages.map((stage, index) => (
                <li
                  key={stage}
                  data-state={index < at || at === 3 ? 'done' : index === at ? 'now' : 'next'}
                  aria-current={index === at ? 'step' : undefined}>
                  <span className="mk-dot">{index < at || at === 3 ? '✓' : ''}</span>
                  <b>{stage}</b>
                  <small>{timeFor(index)}</small>
                </li>
              ))}
            </ol>
          )}
          <div
            className={'module-panel mk-escrow' + (escrow === 'refunded' || refund ? ' mk-escrow-off' : '')}
            role="status">
            <strong>
              {refund
                ? 'Refund: ' + refundLabels[refund.status]
                : escrow === 'held'
                  ? 'SKEB is holding your payment'
                  : escrow === 'released'
                    ? 'Payment released to the shop'
                    : 'Refunded to your current account'}
            </strong>
            <small>
              {refund
                ? refund.reason + '. SKEB keeps holding ' + money(order.total) + ' until this is settled.'
                : escrow === 'held'
                  ? 'The shop is paid when you confirm you got your order, or on ' + fmt(releaseDate(order)) + '.'
                  : escrow === 'released'
                    ? order.cashback
                      ? 'You earned ' + money(order.cashback) + ' cashback.'
                      : 'The protection window of ' + escrowDays + ' days has ended.'
                    : money(order.total) +
                      ' returned on ' +
                      fmt(order.refundedOn || today) +
                      (order.refundReason ? ' · ' + order.refundReason : '') +
                      '.'}
            </small>
            {escrow === 'held' && !refund && at === 3 && (
              <Button onClick={confirmReceived}>
                {order.method === 'Delivery' ? 'I received my order' : 'I collected my order'}
              </Button>
            )}
            {refund?.status === 'declined' && (
              <Button onClick={() => setRefund('escalated')}>Ask SKEB to decide</Button>
            )}
            {refund && (
              <Button kind="secondary" onClick={() => setRefund(null)}>
                Withdraw my request
              </Button>
            )}
          </div>
          {refund && refund.status !== 'declined' && (
            <div className="mk-demo">
              <small>Demo only: answer as {refund.status === 'escalated' ? 'SKEB' : 'the shop'}</small>
              <button type="button" onClick={() => giveBack(order, refund.reason)}>
                Approve refund
              </button>
              <button type="button" onClick={() => setRefund(refund.status === 'escalated' ? null : 'declined')}>
                Decline
              </button>
            </div>
          )}
          <Rows label="Items">
            {order.items.map(line => (
              <Row
                key={lineKey(line)}
                icon="bag"
                title={line.name}
                sub={[
                  line.variant,
                  ...(line.extras || []),
                  line.note && '“' + line.note + '”',
                  line.qty + ' × ' + money(line.price)
                ]
                  .filter(Boolean)
                  .join(' · ')}
                amount={money(line.qty * line.price)}
              />
            ))}
          </Rows>
          <FlowDetails
            rows={[
              ['Items', money(order.subtotal)],
              ...(order.discount
                ? [['Voucher' + (order.promo ? ' (' + order.promo + ')' : ''), '−' + money(order.discount)]]
                : []),
              [order.method === 'Delivery' ? 'Delivery' : 'Pickup', order.fee ? money(order.fee) : 'Free'],
              ['Total', money(order.total)],
              ...(order.address ? [['Delivering to', addressText(order.address)]] : [])
            ]}
          />
          {dispute && (
            <div className="module-panel">
              <h3>Problem reported</h3>
              <p>
                {dispute.reason}. Reference {dispute.id}. {dispute.status}: we reply within 3 working days.
              </p>
            </div>
          )}
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
          {at === 3 && escrow !== 'refunded' && !order.reviewed && (
            <Button
              onClick={() => {
                setRating(0)
                setComment('')
                setError('')
                setPage('review')
              }}>
              Rate this order
            </Button>
          )}
          {order.reviewed && <p className="rw-note">Thanks for your review.</p>}
          {canCancel(order, now, today) && (
            <Button kind="secondary" onClick={() => setSheet('cancel')}>
              Cancel order
            </Button>
          )}
          <Button
            kind="secondary"
            onClick={() => {
              setError('')
              setPage('help')
            }}>
            Get help
          </Button>
          {order.recordId && (
            <button type="button" className="text-button" onClick={() => go('/receipts/' + order.recordId)}>
              View receipt
            </button>
          )}
          {sheet === 'cancel' && (
            <Sheet title="Cancel this order?" close={() => setSheet('')}>
              <p className="rw-note">{money(order.total)} goes back to your current account now.</p>
              <Button onClick={cancelOrder}>Cancel order and refund</Button>
              <Button kind="secondary" onClick={() => setSheet('')}>
                Keep my order
              </Button>
            </Sheet>
          )}
        </Page>
      )
    }

    if (page === 'orders')
      return (
        <Page title="My orders" back={home} go={go}>
          {store.orders.length === 0 ? (
            <>
              <p className="rw-note">No orders yet. Orders you place appear here.</p>
              <Button onClick={() => openProducts()}>Start shopping</Button>
            </>
          ) : (
            <Rows label="Orders">
              {store.orders.map(entry => {
                const stages = stagesFor(entry.method),
                  at = orderStage(entry, now)
                const escrow = escrowOf(entry, today)
                const refund = escrow === 'held' && entry.refund
                const first = productsOf(store, entry.merchantId).find(item => item.id === entry.items[0]?.productId)
                return (
                  <Row
                    key={entry.id}
                    icon="bag"
                    media={first && <ProductArt product={first} size="thumb" />}
                    title={merchants.find(item => item.id === entry.merchantId)?.name}
                    sub={entry.id + ' · ' + fmt(entry.date)}
                    amount={money(entry.total)}
                    chip={escrow === 'refunded' ? 'Refunded' : refund ? 'Refund asked' : stages[at]}
                    tone={escrow === 'refunded' || refund ? 'warn' : at === 3 ? 'ok' : 'open'}
                    onClick={() => {
                      setOrderId(entry.id)
                      setError('')
                      setPage('order')
                    }}
                  />
                )
              })}
            </Rows>
          )}
        </Page>
      )

    if (page === 'placed' && order)
      return (
        <Page title="Order placed" back={home} go={go}>
          <div className="module-panel rw-done mk-done">
            <span className="rw-done-icon">
              <Icon name="check" size={28} />
            </span>
            <h3>{money(order.total)} paid</h3>
            <p>
              SKEB holds the payment and the shop has your order.{' '}
              {order.method === 'Delivery' ? 'It will be on its way soon.' : 'We will tell you when it is ready.'}
            </p>
            <strong className="rw-code">{order.id}</strong>
          </div>
          <Button onClick={() => setPage('order')}>Track this order</Button>
          <Button kind="secondary" onClick={home}>
            Keep shopping
          </Button>
        </Page>
      )

    const sheets =
      product && merchant ? (
        <>
          {adding && (
            <Sheet title={adding === 'buy' ? 'Buy now' : 'Add to cart'} close={() => setAdding(null)}>
              <div className="mk-adding">
                <ProductArt product={product} size="thumb" />
                <span>
                  <strong>{product.name}</strong>
                  <b>{money(unitPrice(product, student) + extrasPrice(product, extras))}</b>
                </span>
              </div>
              {product.options && (
                <fieldset className="mk-options">
                  <legend>{product.options.label}</legend>
                  {product.options.values.map(value => (
                    <label key={value}>
                      <input
                        type="radio"
                        name="mk-sheet-option"
                        checked={variant === value}
                        onChange={() => setVariant(value)}
                      />
                      <span>{value}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {product.addons?.length > 0 && (
                <fieldset className="mk-extras">
                  <legend>Add extras</legend>
                  {product.addons.map(addon => (
                    <label key={addon.name}>
                      <input
                        type="checkbox"
                        checked={extras.includes(addon.name)}
                        onChange={event =>
                          setExtras(
                            event.target.checked ? [...extras, addon.name] : extras.filter(name => name !== addon.name)
                          )
                        }
                      />
                      <span>{addon.name}</span>
                      <b>+{money(addon.price)}</b>
                    </label>
                  ))}
                </fieldset>
              )}
              {isFood(merchant) && (
                <label className="mk-note">
                  Note to the shop (optional)
                  <input
                    autoComplete="off"
                    maxLength={60}
                    placeholder="No sambal"
                    value={note}
                    onChange={event => setNote(event.target.value)}
                  />
                </label>
              )}
              <div className="mk-adding-qty">
                <span>Quantity</span>
                <Stepper name={product.name} value={qty} max={product.stock} change={setQty} />
              </div>
              <Button
                onClick={() => {
                  const buy = adding === 'buy'
                  setAdding(null)
                  addToCart({buy})
                }}>
                {(adding === 'buy' ? 'Buy for ' : 'Add for ') +
                  money((unitPrice(product, student) + extrasPrice(product, extras)) * qty)}
              </Button>
            </Sheet>
          )}
          {swap && (
            <Sheet title="Start a new cart?" close={() => setSwap(null)}>
              <p className="rw-note">Your cart has items from {cart.merchant?.name}. One order comes from one shop.</p>
              <Button onClick={() => addToCart({replace: true, buy: swap.buy})}>Clear cart and add this item</Button>
              <Button kind="secondary" onClick={() => setSwap(null)}>
                Keep my cart
              </Button>
            </Sheet>
          )}
        </>
      ) : null

    if (page === 'product' && product) {
      const price = unitPrice(product, student)
      const halal = halalStatus(merchant)
      const off = percentOff(product, student)
      const reviews = reviewsOfProduct(store, merchant.id, product.id)
      const more = productsOf(store, merchant.id).filter(entry => entry.id !== product.id)
      const soldOut = product.stock < 1
      const leave = () => {
        setToast('')
        if (from === 'shop') openShop(merchant.id)
        else if (from === 'products') setPage('products')
        else home()
      }
      return (
        <Page title={product.name} back={leave} go={go} action={cartAction} className="mk-product">
          <div className="mk-hero-art" key={product.id}>
            <ProductArt product={product} size="big" />
            {off > 0 && <span className="mk-off">−{off}%</span>}
          </div>
          <div className="mk-buybox">
            <div className="mk-price-big">
              <b>{money(price)}</b>
              {price < product.price && <s>{money(product.price)}</s>}
            </div>
            <h2>{product.name}</h2>
            <div className="mk-meta">
              <Score {...productRating(store, merchant.id, product.id)} />
              <span>{soldOut ? 'Sold out' : product.stock + ' in stock'}</span>
              {halal === 'valid' && (
                <span className="mk-chip" data-tone="ok">
                  Halal certified
                </span>
              )}
            </div>
            {product.note && <p>{product.note}</p>}
            {product.studentPrice && !student && (
              <button
                type="button"
                className="mk-student-offer"
                onClick={() => {
                  setError('')
                  setPage('student')
                }}>
                <span>
                  Students pay <b>{money(product.studentPrice)}</b>
                </span>
                <span>Verify</span>
              </button>
            )}
          </div>
          {product.options && (
            <fieldset className="mk-options">
              <legend>{product.options.label}</legend>
              {product.options.values.map(value => (
                <label key={value}>
                  <input type="radio" name="mk-option" checked={variant === value} onChange={() => setVariant(value)} />
                  <span>{value}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="module-panel mk-seller">
            <button type="button" className="mk-link mk-seller-name" onClick={() => openShop(merchant.id)}>
              {merchant.photo ? (
                <img className="mk-logo" src={merchant.photo} alt="" />
              ) : (
                <span className="tile-icon">
                  <Icon name="store" size={20} />
                </span>
              )}
              <span>
                <strong>{merchant.name}</strong>
                <small>{merchant.area}</small>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          </div>
          <FlowDetails
            rows={[
              [
                'Halal',
                halal === 'valid'
                  ? 'Certificate valid until ' + fmt(merchant.cert.expires)
                  : halal === 'expired'
                    ? 'Not shown. The shop’s halal certificate has expired.'
                    : 'No halal claim'
              ],
              ['Get it by', merchant.delivery ? 'Pickup or delivery' : 'Pickup'],
              ['Payment', 'Held by SKEB until you confirm']
            ]}
          />
          <section className="rw-section">
            <h2>Reviews</h2>
            {reviews.length ? (
              reviewRows(reviews)
            ) : (
              <p className="rw-note">No reviews yet. Buyers can review after their order.</p>
            )}
          </section>
          {more.length > 0 && (
            <section className="rw-section">
              <h2>More from this shop</h2>
              <div className="mk-scroll">
                {more.slice(0, 6).map(entry => (
                  <ProductCard
                    inShop
                    key={entry.id}
                    store={store}
                    product={entry}
                    merchant={merchant}
                    student={student}
                    open={() => openProduct(entry.id, merchant.id)}
                  />
                ))}
              </div>
            </section>
          )}
          <div className="mk-cartbar mk-buybar">
            {toast && (
              <div className="mk-toast" role="status">
                <span>{toast}</span>
                <button type="button" onClick={openCart}>
                  View cart
                </button>
              </div>
            )}
            <div className="mk-buyrow">
              <button type="button" className="mk-buyrow-chat" onClick={() => setPage('ask')}>
                Chat
              </button>
              {soldOut || merchant.closed ? (
                <Button disabled>{soldOut ? 'Sold out' : 'Shop closed'}</Button>
              ) : (
                <>
                  <Button kind="secondary" onClick={() => setAdding('add')}>
                    Add to cart
                  </Button>
                  <Button onClick={() => setAdding('buy')}>Buy now</Button>
                </>
              )}
            </div>
          </div>
          {sheets}
        </Page>
      )
    }

    if (page === 'shop' && merchant) {
      const halal = halalStatus(merchant)
      const reviews = store.reviews[merchant.id] || []
      const list = productsOf(store, merchant.id)
      return (
        <Page title={merchant.name} back={() => setPage('directory')} go={go} action={cartAction}>
          {merchant.cover && <img className="mk-cover" src={merchant.cover} alt="" />}
          {merchant.photo && <img className="mk-logo mk-logo-big" src={merchant.photo} alt={merchant.name} />}
          {merchant.closed && (
            <p className="notice" role="status">
              This shop is closed right now.
            </p>
          )}
          {merchant.opensAt && (
            <p className="rw-note">
              Open {hoursText(merchant)}. Orders take about {merchant.prep.toLowerCase()}
              {merchant.busy ? ', plus 15 minutes while the shop is busy' : ''}.
            </p>
          )}
          <div className="module-panel mk-shop">
            <div className="mk-shop-top">
              <span className="mk-kind">{merchant.kind}</span>
              <HalalChip merchant={merchant} />
            </div>
            <p>{merchant.about}</p>
            <small>
              {merchant.category} · {merchant.area}
            </small>
            <Score {...ratingOf(merchant, store)} />
            <div className="mk-buybar-actions">
              <Button
                kind="secondary"
                onClick={() => {
                  setProductId('')
                  setPage('ask')
                }}>
                Chat
              </Button>
              <Button kind="secondary" onClick={() => setPage('trader')}>
                Seller details
              </Button>
            </div>
          </div>
          {halal === 'valid' && (
            <details className="module-panel mk-cert">
              <summary>Halal certificate, valid until {fmt(merchant.cert.expires)}</summary>
              <FlowDetails
                rows={[
                  ['Number', merchant.cert.number],
                  ['Issued by', merchant.cert.issuer],
                  ['Last checked', fmt(merchant.cert.checked)]
                ]}
              />
              <small>Sample certificate for the prototype. A real launch checks it against the certifying body.</small>
            </details>
          )}
          {halal === 'expired' && (
            <div className="module-panel mk-cert mk-cert-expired" role="alert">
              <h3>Halal certificate expired</h3>
              <p>
                The certificate ended on {merchant.cert ? fmt(merchant.cert.expires) : 'an unknown date'}. The halal
                mark is hidden until the shop renews it.
              </p>
            </div>
          )}
          {isFood(merchant) && list.length > 0 ? (
            <>
              {toast && (
                <div className="mk-menu-toast" role="status">
                  <span>{toast}</span>
                  <button type="button" onClick={openCart}>
                    View cart
                  </button>
                </div>
              )}
              {menuSections.map(section => {
                const items = list.filter(entry => (entry.section || 'Meals') === section)
                return (
                  items.length > 0 && (
                    <section className="rw-section" key={section}>
                      <h2>{section}</h2>
                      <ul className="mk-menu">
                        {items.map(entry => (
                          <li key={entry.id}>
                            <button
                              type="button"
                              className="mk-menu-item"
                              onClick={() => openProduct(entry.id, merchant.id)}>
                              <ProductArt product={entry} size="thumb" />
                              <span>
                                <strong>{entry.name}</strong>
                                {entry.note && <small>{entry.note}</small>}
                                <b>{money(unitPrice(entry, student))}</b>
                              </span>
                            </button>
                            <button
                              type="button"
                              className="mk-menu-add"
                              aria-label={'Add ' + entry.name}
                              disabled={entry.stock < 1 || merchant.closed}
                              onClick={() => addFromMenu(entry.id)}>
                              {entry.stock < 1 ? 'Sold out' : 'Add'}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )
                )
              })}
              {sheets}
            </>
          ) : (
            <section className="rw-section">
              <h2>Products</h2>
              <div className="mk-grid">
                {list.map(entry => (
                  <ProductCard
                    inShop
                    key={entry.id}
                    store={store}
                    product={entry}
                    merchant={merchant}
                    student={student}
                    open={() => openProduct(entry.id, merchant.id)}
                  />
                ))}
              </div>
              {list.length === 0 && <p className="rw-note">This shop has no products yet.</p>}
            </section>
          )}
          {reviews.length > 0 && (
            <section className="rw-section">
              <h2>Reviews</h2>
              {reviewRows(reviews)}
            </section>
          )}
        </Page>
      )
    }

    if (page === 'directory') {
      const text = query.trim().toLowerCase()
      const shown = merchants.filter(entry => {
        if ((filter === 'Halal-certified' || store.halalOnly) && halalStatus(entry) !== 'valid') return false
        if (kindOf[filter] && entry.kind !== kindOf[filter]) return false
        return !text || (entry.name + ' ' + entry.category + ' ' + entry.area).toLowerCase().includes(text)
      })
      return (
        <Page title="Shops" back={home} go={go} action={cartAction}>
          <label className="rw-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search shops"
              aria-label="Search shops"
            />
          </label>
          <div className="rw-chips" role="group" aria-label="Filter shops">
            {filters.map(name => (
              <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
                {name}
              </button>
            ))}
          </div>
          {halalSwitch}
          {shown.length === 0 ? (
            <p className="rw-note">No shops match. Try another filter.</p>
          ) : (
            <Rows label="Shops">
              {shown.map(entry => (
                <Row
                  key={entry.id}
                  icon="store"
                  media={entry.photo && <img className="mk-logo" src={entry.photo} alt="" />}
                  title={entry.name}
                  sub={
                    <>
                      {entry.kind + ' · ' + entry.category + ' · ' + entry.area}
                      <span className="mk-row-chips">
                        <HalalChip merchant={entry} />
                        <Score {...ratingOf(entry, store)} />
                      </span>
                    </>
                  }
                  onClick={() => openShop(entry.id)}
                />
              ))}
            </Rows>
          )}
        </Page>
      )
    }

    if (page === 'products') {
      const list = browseProducts(store, {query, category, sort, halalOnly: Boolean(store.halalOnly), student, today})
      return (
        <Page title="Products" back={home} go={go} action={cartAction}>
          <label className="rw-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search products"
              aria-label="Search products and shops"
            />
          </label>
          <div className="rw-chips" role="group" aria-label="Category">
            {['All', ...categories.map(([name]) => name)].map(name => (
              <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>
                {name}
              </button>
            ))}
          </div>
          {halalSwitch}
          <div className="mk-listhead">
            <p className="rw-note" role="status">
              {list.length} {list.length === 1 ? 'product' : 'products'}
            </p>
            <Dropdown label="Sort by" value={sort} options={sorts} onChange={setSort} />
          </div>
          {list.length === 0 ? (
            <>
              <p className="rw-note">Nothing matches your search.</p>
              <Button
                kind="secondary"
                onClick={() => {
                  setQuery('')
                  setCategory('All')
                }}>
                Clear search and filters
              </Button>
            </>
          ) : (
            <div className="mk-grid">
              {list.map(({product: entry, merchant: shop}) => (
                <ProductCard
                  key={shop.id + entry.id}
                  store={store}
                  product={entry}
                  merchant={shop}
                  student={student}
                  open={() => openProduct(entry.id, shop.id)}
                />
              ))}
            </div>
          )}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setFilter('All')
              setQuery('')
              setPage('directory')
            }}>
            Browse by shop instead
          </button>
        </Page>
      )
    }

    const open = store.orders.filter(entry => orderStage(entry, now) < 3 && escrowOf(entry, today) !== 'refunded')
    const deals = browseProducts(store, {
      halalOnly: Boolean(store.halalOnly),
      student,
      today,
      sort: 'Price: low to high'
    })
      .filter(({product: entry}) => entry.studentPrice)
      .slice(0, 8)
    const popular = browseProducts(store, {halalOnly: Boolean(store.halalOnly), student, today})
      .filter(({product: entry}) => !deals.some(deal => deal.product.id === entry.id))
      .slice(0, 8)
    const slides = [
      {
        id: 'student',
        photo: 'mk-student',
        title: student ? 'Student prices are on' : 'Student prices',
        text: student ? store.student.school : 'Verify once and save in every shop.',
        cta: student ? 'Shop deals' : 'Verify now',
        action: () => {
          if (student) openProducts()
          else {
            setError('')
            setPage('student')
          }
        }
      },
      {
        id: 'campus',
        photo: 'mk-campus',
        title: 'RM 5 off on campus',
        text: 'Campus shops, orders of RM 30 or more.',
        cta: 'Order food',
        action: () => openProducts('Campus')
      },
      {
        id: 'halal',
        photo: 'mk-halal',
        title: '5% off halal shops',
        text: 'Up to RM 5 off orders of RM 15 or more.',
        cta: 'Shop halal',
        action: () => openProducts('Halal')
      },
      {
        id: 'delivery',
        photo: 'mk-delivery',
        title: 'Free delivery over RM 80',
        text: 'A flat RM 5 under that.',
        cta: 'Browse',
        action: () => openProducts()
      }
    ]
    const shortcuts = [
      ['Orders', () => setPage('orders'), open.length],
      ['Vouchers', () => setPage('promos')],
      [
        'Student',
        () => {
          setError('')
          setPage('student')
        }
      ],
      [
        'Shops',
        () => {
          setFilter('All')
          setQuery('')
          setPage('directory')
        }
      ]
    ]
    const next = open[0]
    return (
      <div className="module-flow rw mk">
        <ModuleBanner
          slug="market"
          title="SKEB Market"
          go={go}
          action={cartAction}
          picture={<PromoHero slides={slides} />}
        />
        <form
          className="mk-top"
          role="search"
          onSubmit={event => {
            event.preventDefault()
            openProducts('All', query)
          }}>
          <label className="rw-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search products"
              aria-label="Search products and shops"
            />
          </label>
        </form>

        <div className="mk-shortcuts" role="group" aria-label="Quick actions">
          {shortcuts.map(([label, action, count]) => (
            <button type="button" key={label} onClick={action}>
              <span className="mk-icon">
                <img src={'/market-icons/' + label.toLowerCase() + '.png'} alt="" />
                {count > 0 && <span className="mk-badge">{count}</span>}
              </span>
              {label}
            </button>
          ))}
        </div>

        {next && (
          <button
            type="button"
            className="mk-track"
            onClick={() => {
              setOrderId(next.id)
              setError('')
              setPage('order')
            }}>
            <span className="mk-pulse" aria-hidden="true" />
            <span>
              <strong>{stagesFor(next.method)[orderStage(next, now)]}</strong>
              <small>
                {merchants.find(entry => entry.id === next.merchantId)?.name} · {next.id}
              </small>
            </span>
            <span>Track</span>
          </button>
        )}

        <div className="rw-chips" role="group" aria-label="Categories">
          {categories.map(([name]) => (
            <button type="button" key={name} onClick={() => openProducts(name)}>
              {name}
            </button>
          ))}
        </div>

        {deals.length > 0 && (
          <section className="rw-section">
            <div className="row">
              <h2>Student deals</h2>
              <button type="button" className="text-button" onClick={() => openProducts()}>
                See all
              </button>
            </div>
            <div className="mk-scroll">
              {deals.map(({product: entry, merchant: shop}) => (
                <ProductCard
                  key={shop.id + entry.id}
                  store={store}
                  product={entry}
                  merchant={shop}
                  student={student}
                  open={() => openProduct(entry.id, shop.id)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="rw-section">
          <div className="row">
            <h2>Popular on campus</h2>
            <button type="button" className="text-button" onClick={() => openProducts()}>
              See all
            </button>
          </div>
          {halalSwitch}
          <div className="mk-grid">
            {popular.map(({product: entry, merchant: shop}) => (
              <ProductCard
                key={shop.id + entry.id}
                store={store}
                product={entry}
                merchant={shop}
                student={student}
                open={() => openProduct(entry.id, shop.id)}
              />
            ))}
          </div>
        </section>

        <section className="rw-card mk-sell">
          <strong>Sell on SKEB Market</strong>
          <small>Student entrepreneurs and local businesses can list products and cash out to their account.</small>
          <Button kind="secondary" onClick={() => go('/modules/business')}>
            Open SKEB Business
          </Button>
        </section>
        <p className="mk-sample">Shops, products and prices are sample data.</p>
      </div>
    )
  }

  return (
    <>
      {screen()}
      {cartOpen && cartSheet()}
    </>
  )
}
