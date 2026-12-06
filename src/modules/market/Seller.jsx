import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { money, parseAmount } from '../../demo'
import { ProductArt } from './Art'
import { shrinkPhoto } from './photo'
import { fmt, nextSellerAction, sellerCategories, sellerKinds, sellerStatuses } from './data'

/* Seller side of SKEB Market: apply to sell, run a shop, cash out.
   An application waits for a SKEB admin to approve it. The shop below is a sample approved shop so the dashboard can be tried. */

const blankProduct = {id: '', name: '', price: '', studentPrice: '', stock: '10', note: '', photo: '', icon: 'gift'}
const blankApply = {name: '', kind: '', category: '', about: '', halal: false, certNumber: '', certExpires: '', mobile: '+60 10 000 0000', consent: false}
const tone = status => status === 'Completed' ? 'ok' : status === 'New' ? 'warn' : 'open'

export function Seller({store, save, today, start, back, onCredit, alertMe}) {
  const [page, setPage] = useState(start === 'apply' ? 'apply' : 'dashboard')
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
    if (form.name.trim().length < 3) { setError('Enter the shop name.'); return }
    if (!form.kind || !form.category) { setError('Choose the type of seller and the category.'); return }
    if (form.about.trim().length < 10) { setError('Describe what you sell in a few words (at least 10 characters).'); return }
    if (form.halal && (form.certNumber.trim().length < 4 || !form.certExpires)) { setError('Enter the halal certificate number and its expiry date.'); return }
    if (form.halal && form.certExpires < today) { setError('The halal certificate has expired. Renew it before you apply.'); return }
    if (!/^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(form.mobile.replace(/[\s-]/g, ''))) { setError('Enter a Malaysian mobile number.'); return }
    if (!form.consent) { setError('Tick the box to confirm the details and agree to the seller terms.'); return }
    const entry = {ref: 'SELL-' + crypto.randomUUID().slice(0, 6).toUpperCase(), name: form.name.trim(), kind: form.kind, category: form.category, date: today, status: 'Under review', halal: form.halal}
    save({...store, applications: [entry, ...store.applications]})
    alertMe('Seller application sent', entry.ref + ' · ' + entry.name)
    setSubmitted(entry); setForm(blankApply); setPage('applied')
  }

  function saveItem(event) {
    event.preventDefault()
    const price = parseAmount(item.price.trim()), studentPrice = item.studentPrice.trim() ? parseAmount(item.studentPrice.trim()) : null
    if (item.name.trim().length < 2) { setError('Enter the product name.'); return }
    if (price <= 0) { setError('Enter a price.'); return }
    if (studentPrice !== null && (studentPrice <= 0 || studentPrice >= price)) { setError('The student price must be lower than the normal price.'); return }
    if (!/^\d{1,4}$/.test(item.stock)) { setError('Enter how many are in stock, 0 to 9999.'); return }
    const entry = {id: item.id || 's' + crypto.randomUUID().slice(0, 6), name: item.name.trim(), price, studentPrice, stock: Number(item.stock), note: item.note.trim(), icon: item.icon || 'gift', photo: item.photo || ''}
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
  const openItem = p => { setItem({id: p.id, name: p.name, price: (p.price / 100).toFixed(2), studentPrice: p.studentPrice ? (p.studentPrice / 100).toFixed(2) : '', stock: String(p.stock), note: p.note, photo: p.photo || '', icon: p.icon || 'gift'}); setError(''); setPage('product') }

  if (page === 'applied') return <FlowStep title="Application sent">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{submitted.name}</h3><p>A SKEB admin will review your application. We check the details and any halal claim before a shop goes live.</p><strong className="rw-code">{submitted.ref}</strong></div>
    <FlowDetails rows={[['Status', 'Under review'], ['Decision', 'Within 3 to 5 working days'], ['Seller type', submitted.kind]]}/>
    <Button onClick={() => setPage('dashboard')}>Go to my shop</Button>
    <Button kind="secondary" onClick={back}>Back to SKEB Market</Button>
  </FlowStep>

  if (page === 'apply') return <FlowStep title="Apply to sell" back={() => setPage('dashboard')} backLabel="Cancel">
    <p className="rw-note">Tell us about your shop. An admin approves every seller before listings go live.</p>
    <form id="mk-apply" className="module-panel registration-form-card" onSubmit={submitApply} noValidate>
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
    <Button type="submit" form="mk-apply">Send application</Button>
  </FlowStep>

  if (page === 'product') return <FlowStep title={item.id ? 'Edit product' : 'Add a product'} back={() => { setItem(blankProduct); setError(''); setPage('dashboard') }} backLabel="Cancel">
    <form id="mk-item" className="module-panel registration-form-card" onSubmit={saveItem} noValidate>
      <div className="mk-photo"><ProductArt product={{id: item.id || 'new', icon: item.icon, photo: item.photo}} size="big"/>
        <label>Product photo <small>Optional</small><input type="file" accept="image/*" onChange={choosePhoto}/></label>
        {item.photo && <button type="button" className="text-button" onClick={() => editItem('photo', '')}>Remove photo</button>}</div>
      <label>Product name<input autoComplete="off" maxLength={60} value={item.name} onChange={event => editItem('name', event.target.value)}/></label>
      <label>Price (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={9} value={item.price} onChange={event => editItem('price', event.target.value)}/></label>
      <label>Student price (RM) <small>Optional</small><input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={9} value={item.studentPrice} onChange={event => editItem('studentPrice', event.target.value)}/></label>
      <label>In stock<input inputMode="numeric" autoComplete="off" maxLength={4} value={item.stock} onChange={event => editItem('stock', event.target.value.replace(/\D/g, ''))}/></label>
      <label>Short description<input autoComplete="off" maxLength={80} value={item.note} onChange={event => editItem('note', event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="mk-item">{item.id ? 'Save changes' : 'List this product'}</Button>
    {item.id && <button type="button" className="text-button tk-danger" onClick={removeItem}>Remove this product</button>}
  </FlowStep>

  return <div className="module-flow rw mk">
    <section className="rw-hero" aria-label="Your shop">
      <small>Your shop</small>
      <strong className="rw-hero-value">{seller.shopName}</strong>
      <span className="rw-hero-sub">{pending} open {pending === 1 ? 'order' : 'orders'} · ready to cash out {money(readyTotal)}</span>
      <div className="saving-actions">
        <Button onClick={cashOut} disabled={readyTotal <= 0}>{readyTotal > 0 ? 'Cash out ' + money(readyTotal) : 'Nothing to cash out yet'}</Button>
        <Button kind="secondary" onClick={() => { setItem(blankProduct); setError(''); setPage('product') }}>Add a product</Button>
      </div>
    </section>

    <section className="rw-section"><h2>Orders</h2>
      <div className="rw-list">{seller.orders.map(order => <div className="rw-item mk-sorder" key={order.id}>
        <span><strong>{order.id} · {order.buyer}</strong><small>{order.lines.map(line => line.qty + ' × ' + line.name).join(', ')}</small><small>{order.method} · {fmt(order.date)} · {money(order.total)}{order.paid ? ' · paid out' : ''}</small></span>
        <span className="mk-sorder-side"><span className="mk-chip" data-tone={tone(order.status)}>{order.status}</span>{nextSellerAction(order.status) && <button type="button" className="text-button" onClick={() => advance(order)}>{nextSellerAction(order.status)}</button>}</span>
      </div>)}</div>
    </section>

    <section className="rw-section"><h2>Products</h2>
      <div className="rw-list">{seller.products.map(p => <button type="button" className="rw-item rw-item-button" key={p.id} onClick={() => openItem(p)}>
        <span className="mk-item"><ProductArt product={p} size="thumb"/><span><strong>{p.name}</strong><small>{p.stock < 1 ? 'Sold out' : p.stock + ' in stock'}{p.studentPrice ? ' · student ' + money(p.studentPrice) : ''}</small></span></span><b>{money(p.price)}</b>
      </button>)}</div>
      {seller.products.length === 0 && <p className="rw-note">No products yet. Add your first one.</p>}
    </section>

    {store.applications.length > 0 && <section className="rw-section"><h2>Applications</h2>
      <div className="rw-list">{store.applications.map(entry => <div className="rw-item" key={entry.ref}><span><strong>{entry.name}</strong><small>{entry.ref} · {fmt(entry.date)} · {entry.kind}</small></span><span className="mk-chip" data-tone="warn">{entry.status}</span></div>)}</div>
    </section>}

    <p className="rw-note">Paid out so far: {money(seller.paidOut)}. This is a sample shop for the prototype.</p>
    <Button kind="secondary" onClick={() => { setError(''); setPage('apply') }}>Apply to open another shop</Button>
    <Button kind="secondary" onClick={back}>Back to SKEB Market</Button>
  </div>
}

