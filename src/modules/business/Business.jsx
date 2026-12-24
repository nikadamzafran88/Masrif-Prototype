import {useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Page, Sheet} from '../market/parts'
import {Steps} from '../../features/apply/Applications'
import {money, parseAmount} from '../../lib/demo'
import {ProductArt} from '../market/Art'
import {Row, Rows} from '../native'
import {shrinkPhoto} from '../market/photo'
import {PinSheet} from '../../components/PinSheet'
import {
  escrowOf,
  fmt,
  isFood,
  isoDay,
  menuSections,
  sellerCategories,
  sellerId,
  sellerKinds,
  shopOf
} from '../market/data'
import {OrderScreen} from './OrderScreen'
import {ShopMenu, ShopSetting} from './ShopSettings'
import {moveStock, nextStatus, orderBuckets, shopView, statusLabel} from './orders'
import {alertMe, loadStore, saveStore} from '../market/store'
import '../market/Market.css'
import './Business.css'

/* SKEB Business: register a business, create a business account for SKEB Market, sign in and run the shop.
   A new account waits for a SKEB admin to approve it. The sample account opens an approved sample shop so the dashboard can be tried.
   Sign-in is checked with the app PIN on the device; a real service must check it on the server. */

const sampleEmail = 'adamcorner@example.com'
const businessTypes = [
  'Sole proprietor',
  'Partnership',
  'Private limited (Sdn Bhd)',
  'Student business, not registered yet'
]
const blankBusiness = {name: '', type: '', ssm: '', category: '', mobile: '+60 10 000 0000', consent: false}
const goodMobile = value => /^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(value.replace(/[\s-]/g, ''))
const goodEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const blankProduct = {
  id: '',
  name: '',
  price: '',
  studentPrice: '',
  stock: '10',
  note: '',
  photo: '',
  icon: 'gift',
  art: '',
  choices: '',
  choiceLabel: '',
  section: 'Meals',
  addons: []
}
const blankApply = {
  email: '',
  name: '',
  kind: '',
  category: '',
  about: '',
  halal: false,
  certNumber: '',
  certExpires: '',
  mobile: '+60 10 000 0000',
  consent: false
}
const tone = status => (status === 'Completed' ? 'ok' : status === 'New' || status === 'Cancelled' ? 'warn' : 'open')

export function Business({go, onCredit}) {
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const save = next => {
    saveStore(next)
    setStore(next)
  }
  const [page, setPage] = useState(() => (loadStore().session ? 'dashboard' : 'home'))
  const [business, setBusiness] = useState(blankBusiness)
  const [step, setStep] = useState(0)
  const [tab, setTab] = useState('orders')
  const [confirm, setConfirm] = useState('')
  const [viewId, setViewId] = useState('')
  const [login, setLogin] = useState({email: '', pin: '', tries: 0})
  const [form, setForm] = useState(blankApply)
  const [item, setItem] = useState(blankProduct)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const seller = store.seller
  const food = isFood(shopOf(seller))
  const buyerOf = id => store.orders.find(entry => entry.id === id && entry.merchantId === sellerId)
  const orders = seller.orders.map(order => shopView(order, buyerOf(order.id)))
  const [bucket, setBucket] = useState('new')
  const [orderId, setOrderId] = useState('')
  const [section, setSection] = useState('')
  // a Market order is paid out only after SKEB releases the buyer's money
  const ready = seller.orders.filter(
    order =>
      order.status === 'Completed' &&
      !order.paid &&
      (!order.market || (buyerOf(order.id) && escrowOf(buyerOf(order.id)) === 'released'))
  )
  const readyTotal = ready.reduce((sum, order) => sum + order.total, 0)
  const pending = orders.filter(order => order.status !== 'Completed' && order.status !== 'Cancelled').length
  const editForm = (field, value) => {
    setForm(previous => ({...previous, [field]: value}))
    setError('')
  }
  const editItem = (field, value) => {
    setItem(previous => ({...previous, [field]: value}))
    setError('')
  }
  const setSeller = patch => save({...store, seller: {...seller, ...patch}})

  const accounts = store.applications.filter(entry => entry.email)
  const account = accounts.find(entry => entry.email === store.session)
  const open = next => {
    setError('')
    setPage(next)
  }
  const home = () => open('home')
  const editBusiness = (field, value) => {
    setBusiness(previous => ({...previous, [field]: value}))
    setError('')
  }
  const startSelling = () => {
    const known = store.business
    setBusiness(
      known
        ? {
            name: known.name,
            type: known.type,
            ssm: known.ssm,
            category: known.category,
            mobile: known.mobile,
            consent: false
          }
        : blankBusiness
    )
    setForm(blankApply)
    setStep(0)
    open('apply')
  }
  const signOut = () => {
    save({...store, session: null})
    home()
  }

  /* a new shop starts with what the owner already told us when applying */
  const newShop = entry => ({
    approved: true,
    owner: entry.email,
    email: entry.email,
    shopName: entry.name,
    kind: entry.kind,
    category: entry.category,
    about: entry.about,
    phone: store.business?.mobile || '',
    paidOut: 0,
    products: [],
    orders: []
  })
  function switchShop(email) {
    const owner = seller.owner || sampleEmail
    const next = accounts.find(entry => entry.email === email)
    if (email === owner || (email !== sampleEmail && next?.status !== 'Approved')) return store
    const shops = {...store.shops, [owner]: seller}
    const shop = shops[email] || newShop(next)
    delete shops[email]
    return {...store, seller: shop, shops}
  }
  function approve() {
    const next = {
      ...store,
      applications: store.applications.map(entry =>
        entry.email === account.email ? {...entry, status: 'Approved'} : entry
      )
    }
    const owner = seller.owner || sampleEmail
    save({...next, shops: {...store.shops, [owner]: seller}, seller: newShop(account)})
    alertMe('Shop approved', account.name)
    setTab('products')
  }

  const [askPin, setAskPin] = useState(false)
  function signIn(event) {
    event.preventDefault()
    const email = login.email.trim().toLowerCase()
    if (login.tries >= 5) return
    if (email !== sampleEmail && !accounts.some(entry => entry.email === email)) {
      setError('No business account uses that email. Create one first.')
      return
    }
    setError('')
    setAskPin(true)
  }
  function signedIn() {
    const email = login.email.trim().toLowerCase()
    setAskPin(false)
    save({...switchShop(email), session: email})
    setLogin({email: '', pin: '', tries: 0})
    open('dashboard')
  }

  const patchOrder = (id, patch) => seller.orders.map(entry => (entry.id === id ? {...entry, ...patch} : entry))
  const patchBuyer = (id, patch) => store.orders.map(entry => (entry.id === id ? {...entry, ...patch} : entry))
  function advance(order) {
    const status = nextStatus(order.status)
    if (!status) return
    save({
      ...store,
      seller: {...seller, orders: patchOrder(order.id, {status})},
      orders: order.market ? patchBuyer(order.id, {sellerStatus: status}) : store.orders
    })
    alertMe('Shop order ' + statusLabel({...order, status}).toLowerCase(), order.id)
  }
  function decline(order, reason) {
    const buyer = order.market && buyerOf(order.id)
    if (buyer && buyer.escrow !== 'refunded') onCredit(buyer.total, 'Market refund ' + order.id)
    save({
      ...store,
      seller: {
        ...seller,
        orders: patchOrder(order.id, {status: 'Cancelled', reason}),
        products: order.market ? moveStock(seller.products, order.lines, 1) : seller.products
      },
      orders: buyer
        ? patchBuyer(order.id, {
            escrow: 'refunded',
            refundedOn: today,
            refundReason: 'Cancelled by the shop: ' + reason.toLowerCase(),
            refund: null
          })
        : store.orders
    })
    alertMe('Order cancelled', order.id + ' · ' + reason)
  }
  function sendMessage(order, text) {
    const message = {from: 'shop', text, at: new Date().getTime()}
    save(
      order.market
        ? {...store, orders: patchBuyer(order.id, {messages: [...order.messages, message]})}
        : {...store, seller: {...seller, orders: patchOrder(order.id, {messages: [...order.messages, message]})}}
    )
  }
  function cashOut() {
    if (readyTotal <= 0) return
    onCredit(readyTotal, 'Market payout')
    setSeller({
      orders: seller.orders.map(order => (ready.includes(order) ? {...order, paid: true} : order)),
      paidOut: seller.paidOut + readyTotal
    })
    alertMe('Payout sent', money(readyTotal) + ' to your current account')
  }

  const isStudent = business.type === businessTypes[3]
  function problem() {
    const email = form.email.trim().toLowerCase()
    if (step === 0) {
      if (business.name.trim().length < 3) return 'Enter the business name.'
      if (!business.type || !business.category) return 'Choose the business type and the category.'
      if (!isStudent && business.ssm.trim().length < 6) return 'Enter the SSM registration number.'
      if (!goodMobile(business.mobile)) return 'Enter a Malaysian mobile number.'
    }
    if (step === 1) {
      if (!goodEmail(email)) return 'Enter a business email address.'
      if (email === sampleEmail || accounts.some(entry => entry.email === email))
        return 'That email already has a business account. Sign in instead.'
      if (!form.kind) return 'Choose the type of seller.'
      if (form.about.trim().length < 10) return 'Describe what you sell in a few words (at least 10 characters).'
      if (form.halal && (form.certNumber.trim().length < 4 || !form.certExpires))
        return 'Enter the halal certificate number and its expiry date.'
      if (form.halal && form.certExpires < today) return 'The halal certificate has expired. Renew it before you apply.'
    }
    if (step === 2 && !form.consent) return 'Tick the box to confirm the details and agree to the seller terms.'
    return ''
  }
  function submitApply(event) {
    event.preventDefault()
    const found = problem()
    if (found) {
      setError(found)
      return
    }
    setError('')
    if (step < 2) {
      setStep(step + 1)
      return
    }
    const email = form.email.trim().toLowerCase()
    const name = business.name.trim()
    const registered = {
      ref: store.business?.ref || 'BIZ-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      name,
      type: business.type,
      ssm: isStudent ? '' : business.ssm.trim(),
      category: business.category,
      mobile: business.mobile,
      date: today
    }
    const entry = {
      ref: 'SELL-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      name,
      kind: form.kind,
      category: business.category,
      date: today,
      status: 'Under review',
      halal: form.halal,
      email,
      about: form.about.trim()
    }
    save({...store, business: registered, applications: [entry, ...store.applications]})
    alertMe('Business account request sent', entry.ref + ' · ' + entry.name)
    setSubmitted(entry)
    setForm(blankApply)
    setPage('applied')
  }

  function saveItem(event) {
    event.preventDefault()
    const price = parseAmount(item.price.trim()),
      studentPrice = item.studentPrice.trim() ? parseAmount(item.studentPrice.trim()) : null
    if (item.name.trim().length < 2) {
      setError('Enter the product name.')
      return
    }
    if (!item.id && !item.photo) {
      setError('Add a photo so buyers can see the product.')
      return
    }
    const values = [
      ...new Set(
        item.choices
          .split(',')
          .map(value => value.trim())
          .filter(Boolean)
      )
    ]
    if (values.length === 1 || values.length > 6) {
      setError('Give two to six choices, or leave the box empty.')
      return
    }
    if (price <= 0) {
      setError('Enter a price.')
      return
    }
    if (studentPrice !== null && (studentPrice <= 0 || studentPrice >= price)) {
      setError('The student price must be lower than the normal price.')
      return
    }
    if (!/^\d{1,4}$/.test(item.stock)) {
      setError('Enter how many are in stock, 0 to 9999.')
      return
    }
    const extras = item.addons.filter(addon => addon.name.trim() || addon.price.trim())
    if (extras.some(addon => !addon.name.trim() || parseAmount(addon.price.trim()) <= 0)) {
      setError('Give each extra a name and a price.')
      return
    }
    const entry = {
      id: item.id || 's' + crypto.randomUUID().slice(0, 6),
      name: item.name.trim(),
      price,
      studentPrice,
      stock: Number(item.stock),
      note: item.note.trim(),
      icon: item.icon || 'gift',
      art: item.art || '',
      photo: item.photo || '',
      options: values.length ? {label: item.choiceLabel.trim() || 'Choose one', values} : undefined,
      ...(food && {
        section: item.section,
        addons: extras.map(addon => ({name: addon.name.trim(), price: parseAmount(addon.price.trim())}))
      })
    }
    const products = item.id
      ? seller.products.map(p => (p.id === item.id ? {...p, ...entry} : p))
      : [...seller.products, entry]
    setSeller({products})
    alertMe(item.id ? 'Product updated' : 'Product listed', entry.name)
    setItem(blankProduct)
    setPage(item.id ? 'view' : 'dashboard')
  }
  async function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose a picture file (JPG or PNG).')
      return
    }
    try {
      editItem('photo', await shrinkPhoto(file))
    } catch {
      setError('That picture could not be read. Try another one.')
    }
  }
  const removeItem = id => {
    setSeller({products: seller.products.filter(p => p.id !== id)})
    setConfirm('')
    setViewId('')
    setPage('dashboard')
  }
  const openItem = p => {
    setItem({
      id: p.id,
      name: p.name,
      price: (p.price / 100).toFixed(2),
      studentPrice: p.studentPrice ? (p.studentPrice / 100).toFixed(2) : '',
      stock: String(p.stock),
      note: p.note,
      photo: p.photo || '',
      icon: p.icon || 'gift',
      art: p.art || '',
      choices: p.options?.values.join(', ') || '',
      choiceLabel: p.options?.label === 'Choose one' ? '' : p.options?.label || '',
      section: p.section || 'Meals',
      addons: (p.addons || []).map(addon => ({name: addon.name, price: (addon.price / 100).toFixed(2)}))
    })
    setError('')
    setPage('product')
  }

  if (page === 'signin')
    return (
      <Page slug="business" title="Sign in" back={home} go={go}>
        <form id="biz-signin" className="module-panel registration-form-card" onSubmit={signIn} noValidate>
          <label>
            Business email
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={60}
              value={login.email}
              onChange={event => {
                setLogin({...login, email: event.target.value})
                setError('')
              }}
            />
          </label>
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="biz-signin" disabled={!login.email.trim() || login.tries >= 5}>
          Continue
        </Button>
        {askPin && (
          <PinSheet
            heading="Business sign in"
            description={'Enter your app PIN for ' + login.email.trim() + '.'}
            tries={login.tries}
            onIncorrect={() => setLogin(now => ({...now, tries: now.tries + 1}))}
            onSuccess={signedIn}
            onClose={() => setAskPin(false)}
          />
        )}
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setLogin({...login, email: sampleEmail})
            setError('')
          }}>
          Use the sample business account
        </button>
      </Page>
    )

  if (page === 'applied')
    return (
      <Page slug="business" title="Request sent" back={home} go={go}>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{submitted.name}</h3>
          <p>
            A SKEB admin will review your business account. We check the details and any halal claim before a shop goes
            live.
          </p>
          <strong className="rw-code">{submitted.ref}</strong>
        </div>
        <FlowDetails
          rows={[
            ['Status', 'Under review'],
            ['Decision', 'Within 3 to 5 working days'],
            ['Sign in with', submitted.email]
          ]}
        />
        <Button onClick={() => open('signin')}>Sign in</Button>
        <Button kind="secondary" onClick={home}>
          Done
        </Button>
      </Page>
    )

  if (page === 'apply')
    return (
      <Page
        slug="business"
        className="sl"
        title="Start selling"
        back={
          step === 0
            ? home
            : () => {
                setError('')
                setStep(step - 1)
              }
        }
        go={go}>
        <Steps index={step} labels={['Your business', 'Your account', 'Check and send']} />
        <form
          id="mk-apply"
          className={step < 2 ? 'module-panel registration-form-card' : 'registration-form-card'}
          onSubmit={submitApply}
          noValidate>
          {step === 0 && (
            <>
              <label>
                Business name
                <input
                  autoComplete="organization"
                  maxLength={60}
                  value={business.name}
                  onChange={event => editBusiness('name', event.target.value)}
                />
              </label>
              <Dropdown
                label="Business type"
                value={business.type}
                options={businessTypes}
                onChange={value => editBusiness('type', value)}
              />
              {!isStudent && (
                <label>
                  SSM registration number
                  <input
                    autoComplete="off"
                    maxLength={20}
                    value={business.ssm}
                    onChange={event => editBusiness('ssm', event.target.value)}
                  />
                </label>
              )}
              <Dropdown
                label="Category"
                value={business.category}
                options={sellerCategories}
                onChange={value => editBusiness('category', value)}
              />
              <label>
                Mobile number
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={16}
                  value={business.mobile}
                  onChange={event => editBusiness('mobile', event.target.value)}
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <label>
                Business email
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={60}
                  value={form.email}
                  onChange={event => editForm('email', event.target.value)}
                />
              </label>
              <Dropdown
                label="Type of seller"
                value={form.kind}
                options={sellerKinds}
                onChange={value => editForm('kind', value)}
              />
              <label>
                What you sell
                <input
                  autoComplete="off"
                  maxLength={160}
                  value={form.about}
                  onChange={event => editForm('about', event.target.value)}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.halal}
                  onChange={event => editForm('halal', event.target.checked)}
                />{' '}
                I sell food or drink and want to show a halal mark
              </label>
              {form.halal && (
                <>
                  <label>
                    Halal certificate number
                    <input
                      autoComplete="off"
                      maxLength={30}
                      value={form.certNumber}
                      onChange={event => editForm('certNumber', event.target.value)}
                    />
                  </label>
                  <label>
                    Certificate expires
                    <input
                      type="date"
                      min={today}
                      value={form.certExpires}
                      onChange={event => editForm('certExpires', event.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <FlowDetails
                rows={[
                  ['Business', business.name.trim()],
                  ['Business type', business.type],
                  ['SSM number', isStudent ? 'Not registered yet' : business.ssm.trim()],
                  ['Category', business.category],
                  ['Mobile', business.mobile],
                  ['Email', form.email.trim()],
                  ['Type of seller', form.kind],
                  ['Halal mark', form.halal ? 'Certificate ' + form.certNumber.trim() : 'Not asked for']
                ]}
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={event => editForm('consent', event.target.checked)}
                />{' '}
                The details are true and I agree to the seller terms
              </label>
              <p className="rw-note">This saves your details in SKEB. It does not register a company with SSM.</p>
            </>
          )}
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="mk-apply">
          {step < 2 ? 'Continue' : 'Send for approval'}
        </Button>
      </Page>
    )

  if (!store.session)
    return (
      <Page slug="business" className="sl" title="SKEB Business" go={go}>
        <section className="sl-start">
          <h2>Sell in SKEB Market</h2>
          <p>Apply once. A SKEB admin checks your shop before it goes live.</p>
          <Button onClick={startSelling}>Start selling</Button>
          <Button kind="secondary" onClick={() => open('signin')}>
            Sign in
          </Button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setLogin({email: sampleEmail, pin: '', tries: 0})
              open('signin')
            }}>
            Try a sample shop
          </button>
        </section>
      </Page>
    )

  if (account && account.status !== 'Approved')
    return (
      <Page slug="business" className="sl" title="Account status" go={go}>
        <Rows label="Business account">
          <Row
            icon="store"
            title={account.name}
            sub={account.ref + ' · ' + fmt(account.date) + ' · ' + account.kind}
            chip={account.status}
            tone="warn"
          />
        </Rows>
        <p className="rw-note">Your shop opens after an admin approves it. Nothing can be listed until then.</p>
        <div className="mk-demo">
          <small>Demo only: answer as the SKEB admin</small>
          <button type="button" onClick={approve}>
            Approve this shop
          </button>
        </div>
        <button type="button" className="sl-signout" onClick={signOut}>
          Sign out
        </button>
      </Page>
    )

  const viewed = seller.products.find(p => p.id === viewId)
  const patchProduct = patch =>
    setSeller({products: seller.products.map(p => (p.id === viewId ? {...p, ...patch} : p))})
  const state = !viewed
    ? ''
    : viewed.hidden
      ? 'Hidden'
      : viewed.stock < 1
        ? 'Sold out'
        : viewed.soldOutOn === today
          ? 'Sold out today'
          : 'Selling'
  function setState(next) {
    if (next === 'Sold out today')
      patchProduct({hidden: false, soldOutOn: today, stock: viewed.stock || viewed.lastStock || 1})
    else if (next === 'Sold out')
      patchProduct({hidden: false, soldOutOn: '', stock: 0, lastStock: viewed.stock || viewed.lastStock})
    else if (next === 'Hidden') patchProduct({hidden: true})
    else patchProduct({hidden: false, soldOutOn: '', stock: viewed.stock || viewed.lastStock || 1})
  }
  if (page === 'setting')
    return (
      <ShopSetting
        section={section}
        seller={seller}
        save={setSeller}
        back={() => setPage('dashboard')}
        go={go}
        today={today}
        balanceNote="You deliver the order yourself."
      />
    )
  const opened = orders.find(order => order.id === orderId)
  if (page === 'order' && opened)
    return (
      <OrderScreen
        order={opened}
        back={() => setPage('dashboard')}
        go={go}
        advance={advance}
        decline={decline}
        send={sendMessage}
      />
    )

  if (page === 'view' && viewed)
    return (
      <Page slug="business" className="sl" title="Product" back={() => setPage('dashboard')} go={go}>
        <div className="sl-photo">
          <ProductArt product={viewed} size="big" />
        </div>
        <div className="sl-head">
          <h2>{viewed.name}</h2>
          <strong>{money(viewed.price)}</strong>
        </div>
        {viewed.note && <p className="sl-note">{viewed.note}</p>}
        <section className="sl-block" aria-label="Availability">
          <div className="sl-tabs" role="group" aria-label="Availability">
            {['Selling', ...(food ? ['Sold out today'] : []), 'Sold out', 'Hidden'].map(name => (
              <button type="button" key={name} aria-pressed={state === name} onClick={() => setState(name)}>
                {name}
              </button>
            ))}
          </div>
          <small>
            {state === 'Hidden'
              ? 'Buyers cannot see it.'
              : state === 'Sold out'
                ? 'Buyers see it but cannot buy it.'
                : state === 'Sold out today'
                  ? 'Back on sale tomorrow.'
                  : 'Buyers can order it.'}
          </small>
          {state === 'Selling' && (
            <div className="sl-stock">
              <span>In stock</span>
              <button
                type="button"
                aria-label="One fewer"
                disabled={viewed.stock <= 1}
                onClick={() => patchProduct({stock: viewed.stock - 1})}>
                −
              </button>
              <b>{viewed.stock}</b>
              <button
                type="button"
                aria-label="One more"
                disabled={viewed.stock >= 9999}
                onClick={() => patchProduct({stock: viewed.stock + 1})}>
                +
              </button>
            </div>
          )}
        </section>
        <FlowDetails
          rows={[
            ['Student price', viewed.studentPrice ? money(viewed.studentPrice) : 'None'],
            ['Choices', viewed.options?.values.join(', ') || 'None']
          ]}
        />
        <Button onClick={() => openItem(viewed)}>Edit product</Button>
        <button type="button" className="sl-remove" onClick={() => setConfirm('remove')}>
          Remove product
        </button>
        {confirm === 'remove' && (
          <Sheet title={'Remove ' + viewed.name + '?'} close={() => setConfirm('')}>
            <p>Buyers will no longer see it in SKEB Market.</p>
            <Button onClick={() => removeItem(viewed.id)}>Remove product</Button>
            <Button kind="secondary" onClick={() => setConfirm('')}>
              Keep it
            </Button>
          </Sheet>
        )}
      </Page>
    )

  if (page === 'product')
    return (
      <Page
        slug="business"
        title={item.id ? 'Edit product' : 'Add a product'}
        back={() => {
          setItem(blankProduct)
          setError('')
          setPage(item.id ? 'view' : 'dashboard')
        }}
        go={go}>
        <form id="mk-item" className="module-panel registration-form-card" onSubmit={saveItem} noValidate>
          <div className="mk-photo">
            <ProductArt
              product={{id: item.id || 'new', icon: item.icon, art: item.art, photo: item.photo}}
              size="big"
            />
            <label>
              Product photo {item.id && <small>Optional</small>}
              <input type="file" accept="image/*" onChange={choosePhoto} />
            </label>
            {item.photo && (
              <button type="button" className="text-button" onClick={() => editItem('photo', '')}>
                Remove photo
              </button>
            )}
          </div>
          <label>
            Product name
            <input
              autoComplete="off"
              maxLength={60}
              value={item.name}
              onChange={event => editItem('name', event.target.value)}
            />
          </label>
          <label>
            Price (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={9}
              value={item.price}
              onChange={event => editItem('price', event.target.value)}
            />
          </label>
          <label>
            Student price (RM) <small>Optional</small>
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={9}
              value={item.studentPrice}
              onChange={event => editItem('studentPrice', event.target.value)}
            />
          </label>
          <label>
            In stock
            <input
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={item.stock}
              onChange={event => editItem('stock', event.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label>
            Short description
            <input
              autoComplete="off"
              maxLength={80}
              value={item.note}
              onChange={event => editItem('note', event.target.value)}
            />
          </label>
          {food && (
            <>
              <Dropdown
                label="Menu section"
                value={item.section}
                options={menuSections}
                onChange={value => editItem('section', value)}
              />
              <label>
                Choice name <small>Optional, such as Size or Spice</small>
                <input
                  autoComplete="off"
                  maxLength={20}
                  value={item.choiceLabel}
                  onChange={event => editItem('choiceLabel', event.target.value)}
                />
              </label>
            </>
          )}
          <label>
            Choices <small>Optional, separate with commas</small>
            <input
              autoComplete="off"
              maxLength={80}
              placeholder="Red, Blue"
              value={item.choices}
              onChange={event => editItem('choices', event.target.value)}
            />
          </label>
          {food && (
            <fieldset className="sl-addons">
              <legend>Paid extras</legend>
              {item.addons.map((addon, index) => (
                <div className="sl-addon" key={index}>
                  <input
                    aria-label={'Extra ' + (index + 1) + ' name'}
                    placeholder="Extra egg"
                    maxLength={30}
                    value={addon.name}
                    onChange={event =>
                      editItem(
                        'addons',
                        item.addons.map((other, at) => (at === index ? {...other, name: event.target.value} : other))
                      )
                    }
                  />
                  <input
                    aria-label={'Extra ' + (index + 1) + ' price in ringgit'}
                    placeholder="1.00"
                    inputMode="decimal"
                    maxLength={6}
                    value={addon.price}
                    onChange={event =>
                      editItem(
                        'addons',
                        item.addons.map((other, at) => (at === index ? {...other, price: event.target.value} : other))
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={'Remove extra ' + (index + 1)}
                    onClick={() =>
                      editItem(
                        'addons',
                        item.addons.filter((other, at) => at !== index)
                      )
                    }>
                    ×
                  </button>
                </div>
              ))}
              {item.addons.length < 4 && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => editItem('addons', [...item.addons, {name: '', price: ''}])}>
                  Add an extra
                </button>
              )}
            </fieldset>
          )}
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="mk-item">
          {item.id ? 'Save changes' : 'List this product'}
        </Button>
      </Page>
    )

  const inBucket = orderBuckets.find(([key]) => key === bucket)
  const shown = orders.filter(order => inBucket[2].includes(order.status))

  return (
    <Page slug="business" className="sl" title={seller.shopName} go={go}>
      <section className="sl-cash" aria-label="Ready to cash out">
        <span>
          <small>Ready to cash out</small>
          <strong>{money(readyTotal)}</strong>
        </span>
        <button type="button" disabled={readyTotal <= 0} onClick={() => setConfirm('cash')}>
          Cash out
        </button>
      </section>
      <div className="sl-tabs" role="group" aria-label="Shop sections">
        {[
          ['orders', 'Orders' + (pending ? ' (' + pending + ')' : '')],
          ['products', 'Products'],
          ['shop', 'Shop']
        ].map(([key, label]) => (
          <button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <>
          <div className="rw-chips" role="group" aria-label="Order status">
            {orderBuckets.map(([key, label, statuses]) => (
              <button type="button" key={key} aria-pressed={bucket === key} onClick={() => setBucket(key)}>
                {label}
                {key === 'history' ? '' : ' ' + orders.filter(order => statuses.includes(order.status)).length}
              </button>
            ))}
          </div>
          {shown.length ? (
            <ul className="sl-list" aria-label={inBucket[1] + ' orders'}>
              {shown.map(order => (
                <li key={order.id}>
                  <button
                    type="button"
                    className="sl-order-card"
                    onClick={() => {
                      setOrderId(order.id)
                      setPage('order')
                    }}>
                    <span className="sl-line">
                      <strong>{order.buyer}</strong>
                      <b>{money(order.total)}</b>
                    </span>
                    <span>{order.lines.map(line => line.qty + ' × ' + line.name).join(', ')}</span>
                    <small>
                      {order.id}, {order.method.toLowerCase()}, {fmt(order.date)}
                    </small>
                    <span className="mk-chip" data-tone={tone(order.status)}>
                      {statusLabel(order)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="rw-note">
                {bucket === 'new'
                  ? 'No new orders. Orders from SKEB Market show here.'
                  : bucket === 'progress'
                    ? 'Nothing in progress.'
                    : 'No past orders yet.'}
              </p>
              {bucket === 'new' && (
                <Button kind="secondary" onClick={() => setTab('products')}>
                  Check my products and stock
                </Button>
              )}
            </>
          )}
        </>
      )}

      {tab === 'products' && (
        <>
          <Button
            onClick={() => {
              setItem(blankProduct)
              setError('')
              setPage('product')
            }}>
            <Icon name="plus" size={18} /> Add product
          </Button>
          {seller.products.length ? (
            <ul className="sl-list" aria-label="Products">
              {seller.products.map(p => (
                <li key={p.id}>
                  <button
                    type="button"
                    className="sl-product"
                    onClick={() => {
                      setViewId(p.id)
                      setPage('view')
                    }}>
                    <ProductArt product={p} size="thumb" />
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {food ? (p.section || 'Meals') + ', ' : ''}
                        {p.hidden
                          ? 'Hidden'
                          : p.stock < 1
                            ? 'Sold out'
                            : p.soldOutOn === today
                              ? 'Sold out today'
                              : p.stock + ' in stock'}
                        {p.studentPrice ? ', student ' + money(p.studentPrice) : ''}
                      </small>
                    </span>
                    <b>{money(p.price)}</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rw-note">No products yet. Add your first one.</p>
          )}
        </>
      )}

      {tab === 'shop' && (
        <>
          <ShopMenu
            seller={seller}
            save={setSeller}
            open={key => {
              setSection(key)
              setPage('setting')
            }}
          />
          <FlowDetails
            rows={[
              ['Paid out so far', money(seller.paidOut)],
              ['Signed in as', store.session]
            ]}
          />
          {store.session === sampleEmail && <p className="rw-note">This is a sample shop for the prototype.</p>}
          <button type="button" className="sl-link" onClick={() => go('/modules/market')}>
            View my shop in SKEB Market
            <Icon name="chevron" size={18} />
          </button>
          <button type="button" className="sl-signout" onClick={() => setConfirm('signout')}>
            Sign out
          </button>
        </>
      )}

      {confirm === 'signout' && (
        <Sheet title="Sign out of your shop?" close={() => setConfirm('')}>
          <p>You'll need your PIN to get back in.</p>
          <Button
            onClick={() => {
              setConfirm('')
              setTab('orders')
              signOut()
            }}>
            Sign out
          </Button>
          <Button kind="secondary" onClick={() => setConfirm('')}>
            Stay signed in
          </Button>
        </Sheet>
      )}
      {confirm === 'cash' && (
        <Sheet title="Cash out" close={() => setConfirm('')}>
          <p>Send {money(readyTotal)} from completed orders to your current account?</p>
          <Button
            onClick={() => {
              cashOut()
              setConfirm('')
            }}>
            Send {money(readyTotal)}
          </Button>
          <Button kind="secondary" onClick={() => setConfirm('')}>
            Not now
          </Button>
        </Sheet>
      )}
    </Page>
  )
}
