import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails } from '../../FeatureFlow'
import { Page } from '../market/parts'
import { money, parseAmount } from '../../demo'
import { ProductArt } from '../market/Art'
import { ModuleHero, Row, Rows } from '../native'
import { ModuleBanner } from '../banner'
import { shrinkPhoto } from '../market/photo'
import { demoCode, storedDemoPin } from '../../demoAuth'
import { fmt, isoDay, nextSellerAction, sellerCategories, sellerKinds, sellerStatuses } from '../market/data'
import { alertMe, loadStore, saveStore } from '../market/store'
import '../market/Market.css'

/* SKEB Business: register a business, create a business account for SKEB Market, sign in and run the shop.
   A new account waits for a SKEB admin to approve it. The sample account opens an approved sample shop so the dashboard can be tried.
   Sign-in is checked with the app PIN on the device; a real service must check it on the server. */

const sampleEmail = 'adamcorner@example.com'
const businessTypes = ['Sole proprietor', 'Partnership', 'Private limited (Sdn Bhd)', 'Student business, not registered yet']
const blankBusiness = {name: '', type: '', ssm: '', category: '', mobile: '+60 10 000 0000', consent: false}
const goodMobile = value => /^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(value.replace(/[\s-]/g, ''))
const goodEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const blankProduct = {id: '', name: '', price: '', studentPrice: '', stock: '10', note: '', photo: '', icon: 'gift', art: '', choices: ''}
const blankApply = {email: '', name: '', kind: '', category: '', about: '', halal: false, certNumber: '', certExpires: '', mobile: '+60 10 000 0000', consent: false}
const tone = status => status === 'Completed' ? 'ok' : status === 'New' ? 'warn' : 'open'

export function Business({go, onCredit}) {
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const save = next => { saveStore(next); setStore(next) }
  const [page, setPage] = useState(() => loadStore().session ? 'dashboard' : 'home')
  const [business, setBusiness] = useState(blankBusiness)
  const [login, setLogin] = useState({email: '', pin: '', tries: 0})
  const [form, setForm] = useState(blankApply)
  const [item, setItem] = useState(blankProduct)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const seller = store.seller
  const ready = seller.orders.filter(order => order.status === 'Completed' && !order.paid)
  const readyTotal = ready.reduce((sum, order) => sum + order.total, 0)
  const pending = seller.orders.filter(order => order.status !== 'Completed').length
  const editForm = (field, value) => { setForm(previous => ({...previous, [field]: value})); setError('') }
  const editItem = (field, value) => { setItem(previous => ({...previous, [field]: value})); setError('') }
  const setSeller = patch => save({...store, seller: {...seller, ...patch}})

  const accounts = store.applications.filter(entry => entry.email)
  const account = accounts.find(entry => entry.email === store.session)
  const open = next => { setError(''); setPage(next) }
  const home = () => open('home')
  const editBusiness = (field, value) => { setBusiness(previous => ({...previous, [field]: value})); setError('') }
  const startAccount = () => {
    const known = store.business
    setForm({...blankApply, ...(known && {name: known.name, category: known.category, mobile: known.mobile})})
    open('apply')
  }
  const signOut = () => { save({...store, session: null}); home() }

  function submitBusiness(event) {
    event.preventDefault()
    const student = business.type === businessTypes[3]
    if (business.name.trim().length < 3) { setError('Enter the business name.'); return }
    if (!business.type || !business.category) { setError('Choose the business type and the category.'); return }
    if (!student && business.ssm.trim().length < 6) { setError('Enter the SSM registration number.'); return }
    if (!goodMobile(business.mobile)) { setError('Enter a Malaysian mobile number.'); return }
    if (!business.consent) { setError('Tick the box to confirm the details are true.'); return }
    const entry = {ref: 'BIZ-' + crypto.randomUUID().slice(0, 6).toUpperCase(), name: business.name.trim(), type: business.type, ssm: student ? '' : business.ssm.trim(), category: business.category, mobile: business.mobile, date: today}
    save({...store, business: entry})
    alertMe('Business registered', entry.ref + ' · ' + entry.name)
    setBusiness(blankBusiness); open('registered')
  }

  function signIn(event) {
    event.preventDefault()
    const email = login.email.trim().toLowerCase()
    if (login.tries >= 5) return
    if (email !== sampleEmail && !accounts.some(entry => entry.email === email)) { setError('No business account uses that email. Create one first.'); return }
    if (login.pin !== storedDemoPin()) {
      const tries = login.tries + 1
      setLogin({...login, pin: '', tries})
      setError(tries >= 5 ? 'Too many wrong tries. Leave this page and try again.' : 'That PIN is not right. You have ' + (5 - tries) + (5 - tries === 1 ? ' try' : ' tries') + ' left.')
      return
    }
    save({...store, session: email})
    setLogin({email: '', pin: '', tries: 0}); open('dashboard')
  }

  function advance(order) {
    const next = sellerStatuses[sellerStatuses.indexOf(order.status) + 1]
    if (!next) return
    setSeller({orders: seller.orders.map(entry => entry.id === order.id ? {...entry, status: next} : entry)})
    alertMe('Shop order ' + next.toLowerCase(), order.id)
  }
  function cashOut() {
    if (readyTotal <= 0) return
    onCredit(readyTotal, 'Market payout')
    setSeller({orders: seller.orders.map(order => ready.includes(order) ? {...order, paid: true} : order), paidOut: seller.paidOut + readyTotal})
    alertMe('Payout sent', money(readyTotal) + ' to your current account')
  }

  function submitApply(event) {
    event.preventDefault()
    const email = form.email.trim().toLowerCase()
    if (!goodEmail(email)) { setError('Enter a business email address.'); return }
    if (email === sampleEmail || accounts.some(entry => entry.email === email)) { setError('That email already has a business account. Sign in instead.'); return }
    if (form.name.trim().length < 3) { setError('Enter the shop name.'); return }
    if (!form.kind || !form.category) { setError('Choose the type of seller and the category.'); return }
    if (form.about.trim().length < 10) { setError('Describe what you sell in a few words (at least 10 characters).'); return }
    if (form.halal && (form.certNumber.trim().length < 4 || !form.certExpires)) { setError('Enter the halal certificate number and its expiry date.'); return }
    if (form.halal && form.certExpires < today) { setError('The halal certificate has expired. Renew it before you apply.'); return }
    if (!goodMobile(form.mobile)) { setError('Enter a Malaysian mobile number.'); return }
    if (!form.consent) { setError('Tick the box to confirm the details and agree to the seller terms.'); return }
    const entry = {ref: 'SELL-' + crypto.randomUUID().slice(0, 6).toUpperCase(), name: form.name.trim(), kind: form.kind, category: form.category, date: today, status: 'Under review', halal: form.halal, email}
    save({...store, applications: [entry, ...store.applications]})
    alertMe('Business account request sent', entry.ref + ' · ' + entry.name)
    setSubmitted(entry); setForm(blankApply); setPage('applied')
  }

  function saveItem(event) {
    event.preventDefault()
    const price = parseAmount(item.price.trim()), studentPrice = item.studentPrice.trim() ? parseAmount(item.studentPrice.trim()) : null
    if (item.name.trim().length < 2) { setError('Enter the product name.'); return }
    if (!item.id && !item.photo) { setError('Add a photo so buyers can see the product.'); return }
    const values = [...new Set(item.choices.split(',').map(value => value.trim()).filter(Boolean))]
    if (values.length === 1 || values.length > 6) { setError('Give two to six choices, or leave the box empty.'); return }
    if (price <= 0) { setError('Enter a price.'); return }
    if (studentPrice !== null && (studentPrice <= 0 || studentPrice >= price)) { setError('The student price must be lower than the normal price.'); return }
    if (!/^\d{1,4}$/.test(item.stock)) { setError('Enter how many are in stock, 0 to 9999.'); return }
    const entry = {id: item.id || 's' + crypto.randomUUID().slice(0, 6), name: item.name.trim(), price, studentPrice, stock: Number(item.stock), note: item.note.trim(), icon: item.icon || 'gift', art: item.art || '', photo: item.photo || '', options: values.length ? {label: 'Choose one', values} : undefined}
    const products = item.id ? seller.products.map(p => p.id === item.id ? {...p, ...entry} : p) : [...seller.products, entry]
    setSeller({products})
    alertMe(item.id ? 'Product updated' : 'Product listed', entry.name)
    setItem(blankProduct); setPage('dashboard')
  }
  async function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Choose a picture file (JPG or PNG).'); return }
    try { editItem('photo', await shrinkPhoto(file)) } catch { setError('That picture could not be read. Try another one.') }
  }
  const removeItem = () => { setSeller({products: seller.products.filter(p => p.id !== item.id)}); setItem(blankProduct); setPage('dashboard') }
  const openItem = p => { setItem({id: p.id, name: p.name, price: (p.price / 100).toFixed(2), studentPrice: p.studentPrice ? (p.studentPrice / 100).toFixed(2) : '', stock: String(p.stock), note: p.note, photo: p.photo || '', icon: p.icon || 'gift', art: p.art || '', choices: p.options?.values.join(', ') || ''}); setError(''); setPage('product') }

  if (page === 'registered') return <Page slug="business" title="Business registered" back={home} go={go}>
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{store.business.name}</h3><p>Your business details are saved in SKEB. Next, create a business account to sell in SKEB Market.</p><strong className="rw-code">{store.business.ref}</strong></div>
    <FlowDetails rows={[['Business type', store.business.type], ['SSM number', store.business.ssm || 'Not registered yet'], ['Category', store.business.category]]}/>
    <Button onClick={startAccount}>Create business account</Button>
    <Button kind="secondary" onClick={home}>Done</Button>
  </Page>

  if (page === 'register') return <Page slug="business" title="Register business" back={home} go={go}>
    <p className="rw-note">This saves your business details in SKEB. It does not register a company with SSM.</p>
    <form id="biz-register" className="module-panel registration-form-card" onSubmit={submitBusiness} noValidate>
      <label>Business name<input autoComplete="organization" maxLength={60} value={business.name} onChange={event => editBusiness('name', event.target.value)}/></label>
      <Dropdown label="Business type" value={business.type} options={businessTypes} onChange={value => editBusiness('type', value)}/>
      {business.type !== businessTypes[3] && <label>SSM registration number<input autoComplete="off" maxLength={20} value={business.ssm} onChange={event => editBusiness('ssm', event.target.value)}/></label>}
      <Dropdown label="Category" value={business.category} options={sellerCategories} onChange={value => editBusiness('category', value)}/>
      <label>Mobile number<input type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={business.mobile} onChange={event => editBusiness('mobile', event.target.value)}/></label>
      <label className="check"><input type="checkbox" checked={business.consent} onChange={event => editBusiness('consent', event.target.checked)}/> The details are true</label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="biz-register">Register business</Button>
  </Page>

  if (page === 'signin') return <Page slug="business" title="Sign in" back={home} go={go}>
    <form id="biz-signin" className="module-panel registration-form-card" onSubmit={signIn} noValidate>
      <label>Business email<input type="email" inputMode="email" autoComplete="email" maxLength={60} value={login.email} onChange={event => { setLogin({...login, email: event.target.value}); setError('') }}/></label>
      <label>6-digit app PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={6} disabled={login.tries >= 5} value={login.pin} onChange={event => { setLogin({...login, pin: event.target.value.replace(/\D/g, '')}); setError('') }}/></label>
      <small>{storedDemoPin() === demoCode ? 'Demo: the fictional PIN is ' + demoCode + '.' : 'Use the PIN you set for this session.'}</small>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="biz-signin" disabled={!login.email.trim() || login.pin.length !== 6 || login.tries >= 5}>Sign in</Button>
    <button type="button" className="text-button" onClick={() => { setLogin({...login, email: sampleEmail}); setError('') }}>Use the sample business account</button>
  </Page>

  if (page === 'applied') return <Page slug="business" title="Request sent" back={home} go={go}>
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{submitted.name}</h3><p>A SKEB admin will review your business account. We check the details and any halal claim before a shop goes live.</p><strong className="rw-code">{submitted.ref}</strong></div>
    <FlowDetails rows={[['Status', 'Under review'], ['Decision', 'Within 3 to 5 working days'], ['Sign in with', submitted.email]]}/>
    <Button onClick={() => open('signin')}>Sign in</Button>
    <Button kind="secondary" onClick={home}>Done</Button>
  </Page>

  if (page === 'apply') return <Page slug="business" title="Create business account" back={home} go={go}>
    <p className="rw-note">This account lets you sell in SKEB Market. An admin approves every seller before listings go live.</p>
    <form id="mk-apply" className="module-panel registration-form-card" onSubmit={submitApply} noValidate>
      <label>Business email<input type="email" inputMode="email" autoComplete="email" maxLength={60} value={form.email} onChange={event => editForm('email', event.target.value)}/></label>
      <label>Shop name<input autoComplete="organization" maxLength={60} value={form.name} onChange={event => editForm('name', event.target.value)}/></label>
      <Dropdown label="Type of seller" value={form.kind} options={sellerKinds} onChange={value => editForm('kind', value)}/>
      <Dropdown label="Category" value={form.category} options={sellerCategories} onChange={value => editForm('category', value)}/>
      <label>What you sell<input autoComplete="off" maxLength={160} value={form.about} onChange={event => editForm('about', event.target.value)}/></label>
      <label className="check"><input type="checkbox" checked={form.halal} onChange={event => editForm('halal', event.target.checked)}/> I sell food or drink and want to show a halal mark</label>
      {form.halal && <>
        <label>Halal certificate number<input autoComplete="off" maxLength={30} value={form.certNumber} onChange={event => editForm('certNumber', event.target.value)}/></label>
        <label>Certificate expires<input type="date" min={today} value={form.certExpires} onChange={event => editForm('certExpires', event.target.value)}/></label>
      </>}
      <label>Mobile number<input type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={form.mobile} onChange={event => editForm('mobile', event.target.value)}/></label>
      <label className="check"><input type="checkbox" checked={form.consent} onChange={event => editForm('consent', event.target.checked)}/> The details are true and I agree to the seller terms</label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-apply">Create account</Button>
  </Page>

  if (page === 'home' || !store.session) return <div className="module-flow rw mk sl">
    <ModuleBanner slug="business" title="SKEB Business" go={go}/>
    <div className="rw-list sl-options">{[
      ['statement', 'Register business', store.business ? store.business.name + ' · ' + store.business.ref : 'Save your business details', () => open('register')],
      ['user', 'Sign in', store.session ? 'Signed in as ' + store.session : 'Open your business account', () => open(store.session ? 'dashboard' : 'signin')],
      ['bag', 'Create business account for Market', 'Apply to sell in SKEB Market', startAccount],
    ].map(([icon, title, text, action]) => <button type="button" className="rw-item rw-item-button" key={title} onClick={action}>
      <span className="sl-option"><span className="tile-icon"><Icon name={icon} size={20}/></span><span><strong>{title}</strong><small>{text}</small></span></span><Icon name="chevron" size={18}/>
    </button>)}</div>
  </div>

  if (account) return <Page slug="business" title="Account status" back={home} go={go}>
    <Rows label="Business account"><Row icon="statement" title={account.name} sub={account.ref + ' · ' + fmt(account.date) + ' · ' + account.kind} chip={account.status} tone="warn"/></Rows>
    <p className="rw-note">Your shop opens after an admin approves it. Nothing can be listed until then.</p>
    <Button kind="secondary" onClick={signOut}>Sign out of business</Button>
  </Page>

  if (page === 'product') return <Page slug="business" title={item.id ? 'Edit product' : 'Add a product'} back={() => { setItem(blankProduct); setError(''); setPage('dashboard') }} go={go}>
    <form id="mk-item" className="module-panel registration-form-card" onSubmit={saveItem} noValidate>
      <div className="mk-photo"><ProductArt product={{id: item.id || 'new', icon: item.icon, art: item.art, photo: item.photo}} size="big"/>
        <label>Product photo {item.id && <small>Optional</small>}<input type="file" accept="image/*" onChange={choosePhoto}/></label>
        {item.photo && <button type="button" className="text-button" onClick={() => editItem('photo', '')}>Remove photo</button>}</div>
      <label>Product name<input autoComplete="off" maxLength={60} value={item.name} onChange={event => editItem('name', event.target.value)}/></label>
      <label>Price (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={9} value={item.price} onChange={event => editItem('price', event.target.value)}/></label>
      <label>Student price (RM) <small>Optional</small><input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={9} value={item.studentPrice} onChange={event => editItem('studentPrice', event.target.value)}/></label>
      <label>In stock<input inputMode="numeric" autoComplete="off" maxLength={4} value={item.stock} onChange={event => editItem('stock', event.target.value.replace(/\D/g, ''))}/></label>
      <label>Short description<input autoComplete="off" maxLength={80} value={item.note} onChange={event => editItem('note', event.target.value)}/></label>
      <label>Choices <small>Optional, separate with commas</small><input autoComplete="off" maxLength={80} placeholder="Red, Blue" value={item.choices} onChange={event => editItem('choices', event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-item">{item.id ? 'Save changes' : 'List this product'}</Button>
    {item.id && <button type="button" className="text-button tk-danger" onClick={removeItem}>Remove this product</button>}
  </Page>

  return <div className="module-flow rw mk sl">
    <ModuleBanner slug="business" title="SKEB Business" go={go}/>
    <ModuleHero label="Your shop" value={seller.shopName} sub={pending + ' open ' + (pending === 1 ? 'order' : 'orders') + ' · ready to cash out ' + money(readyTotal)} actions={[
      {label: 'Cash out', icon: 'cashback', disabled: readyTotal <= 0, onClick: cashOut},
      {label: 'Add product', icon: 'plus', onClick: () => { setItem(blankProduct); setError(''); setPage('product') }},
      {label: 'Orders', icon: 'bag', badge: pending || '', badgeText: 'open', onClick: () => document.getElementById('mk-seller-orders')?.scrollIntoView()}]}/>

    <section className="rw-section" id="mk-seller-orders"><h2>Orders</h2>
      <Rows label="Shop orders">{seller.orders.map(order => <Row key={order.id} icon="bag" title={order.id + ' · ' + order.buyer} sub={order.lines.map(line => line.qty + ' × ' + line.name).join(', ') + ' · ' + order.method + ' · ' + fmt(order.date) + (order.paid ? ' · paid out' : '')} amount={money(order.total)} direction="in" chip={order.status} tone={tone(order.status)} aside={nextSellerAction(order.status) && <button type="button" className="text-button" onClick={() => advance(order)}>{nextSellerAction(order.status)}</button>}/>)}</Rows>
    </section>

    <section className="rw-section"><h2>Products</h2>
      <div className="rw-list">{seller.products.map(p => <button type="button" className="rw-item rw-item-button" key={p.id} onClick={() => openItem(p)}>
        <span className="mk-item"><ProductArt product={p} size="thumb"/><span><strong>{p.name}</strong><small>{p.stock < 1 ? 'Sold out' : p.stock + ' in stock'}{p.studentPrice ? ' · student ' + money(p.studentPrice) : ''}</small></span></span><b>{money(p.price)}</b>
      </button>)}</div>
      {seller.products.length === 0 && <p className="rw-note">No products yet. Add your first one.</p>}
    </section>

    <p className="rw-note">Paid out so far: {money(seller.paidOut)}. This is a sample shop for the prototype.</p>
    <Button kind="secondary" onClick={() => go('/modules/market')}>See SKEB Market</Button>
    <Button kind="secondary" onClick={signOut}>Sign out of business</Button>
  </div>
}

