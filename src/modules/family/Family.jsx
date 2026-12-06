import { useEffect, useRef, useState } from 'react'
import { canPay } from '../../payments'
import { Button, Icon } from '../../ui'
import { Dropdown } from '../../Dropdown'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { Choices } from '../../Applications'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money, parseAmount } from '../../demo'
import { idKey, idStart } from '../id/data'
import { visibleToParent } from '../id/service'
import { categories, familyKey, familyStart, notShared, relations, sharedWithParent, shops } from './data'
import { categoryTotals, checkPayment, fmt, isoDay, monthStart, newInvite, planAllowance, spentSince, weekStart } from './service'
import './Family.css'

/* SKEB Family: a parent funds a linked child on a schedule, sets limits and blocked categories, and sees where the money goes.
   The child has their own view with their wallet, rules and a way to ask. In this prototype both views are on one device,
   switched with the chips at the top. List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const alertMe = (title, text) => { if (alertsOn()) addDemoAlert('Updates', title, text) }
const loadStore = () => ({...familyStart, ...readDemo(familyKey, familyStart)})
const limitText = child => {
  const p = child.policy
  const parts = [p.perPayment && money(p.perPayment) + ' per payment', p.perDay && money(p.perDay) + ' a day', p.perWeek && money(p.perWeek) + ' a week'].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'No spending limits'
}
const allowanceText = child => child.allowance?.active ? money(child.allowance.amount) + ' ' + child.allowance.freq.toLowerCase() + ' · next ' + fmt(child.allowance.next) : child.allowance ? 'Allowance paused' : 'No allowance yet'
const statusChip = child => child.status === 'pending' ? ['warn', 'Invite sent'] : child.allowance && !child.allowance.active ? ['warn', 'Paused'] : ['ok', 'Active']
const allowancePresets = [2000, 5000, 10000, 20000]
const sendPresets = [1000, 2000, 5000, 10000]
const penny = text => { const value = parseAmount(String(text).trim()); return Number.isFinite(value) ? value : 0 }

function Presets({values, amount, onPick}) {
  return <div className="rw-chips" role="group" aria-label="Quick amounts">{values.map(value => <button type="button" key={value} aria-pressed={penny(amount) === value} onClick={() => onPick((value / 100).toFixed(2))}>{money(value)}</button>)}</div>
}
function Bars({rows}) {
  const top = Math.max(1, ...rows.map(row => row[1]))
  return <div className="fm-bars">{rows.length === 0 ? <p className="rw-note">No spending in this period.</p> : rows.map(([name, value]) => <div className="fm-bar" key={name}><span>{name}</span><span className="fm-track"><i style={{width: Math.max(4, value / top * 100) + '%'}}/></span><b>{money(value)}</b></div>)}</div>
}
function Txn({entry}) {
  const declined = entry.status === 'Declined'
  return <div className="rw-item"><span><strong>{entry.name}</strong><small>{entry.category} · {fmt(entry.date)}{declined ? ' · ' + entry.reason : ''}</small></span><b className={declined ? 'fm-declined' : entry.amount > 0 ? 'fm-in' : ''}>{declined ? 'Declined' : (entry.amount > 0 ? '+' : '−') + money(Math.abs(entry.amount))}</b></div>
}

export function Family({go, balance = 0, onSpend, role = 'parent'}) {
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [page, setPage] = useState('home')
  const [childId, setChildId] = useState('')
  const [period, setPeriod] = useState('This month')
  const [amount, setAmount] = useState('')
  const [freq, setFreq] = useState('Weekly')
  const [first, setFirst] = useState('')
  const [limits, setLimits] = useState({perPayment: '', perDay: '', perWeek: '', blocked: []})
  const [form, setForm] = useState({name: '', age: '', relation: '', consent: false})
  const [shopId, setShopId] = useState('')
  const [result, setResult] = useState(null)
  const [ask, setAsk] = useState({kind: 'Money', category: '', text: ''})
  const [sent, setSent] = useState(null)
  const [error, setError] = useState('')
  const ran = useRef(false)
  const save = next => { localStorage.setItem(familyKey, JSON.stringify(next)); setStore(next) }
  const child = store.children.find(entry => entry.id === childId)
  /* The role decides the view: a parent manages the children, a student sees their own wallet and rules. */
  const view = role === 'student' ? (store.children[0]?.id || 'none') : 'parent'
  const viewChild = store.children.find(entry => entry.id === view)
  const pending = store.children.flatMap(entry => entry.requests.filter(req => req.status === 'Pending').map(req => ({child: entry, req})))
  const setChild = (id, patch) => save({...store, children: store.children.map(entry => entry.id === id ? {...entry, ...(typeof patch === 'function' ? patch(entry) : patch)} : entry)})
  const edit = (setter, value) => { setter(value); setError('') }
  const openChild = id => { setChildId(id); setError(''); setPage('child') }
  const back = () => { setError(''); setPage(child ? 'child' : 'home') }

  /* Runs every allowance that has come due, once when the module opens and again after a new schedule is saved. */
  function processDue(current) {
    let left = balance, changed = false
    const children = current.children.map(entry => {
      const plan = planAllowance(entry, today, left, () => crypto.randomUUID())
      if (plan.child === entry) return entry
      changed = true
      plan.transfers.forEach(item => { onSpend({id: item.id, name: 'Allowance to ' + entry.name, category: 'Allowance', amount: item.amount}); left -= item.amount; alertMe('Allowance sent', money(item.amount) + ' to ' + entry.name) })
      plan.missed.forEach(item => alertMe('Allowance missed', money(item.amount) + ' for ' + entry.name + ' on ' + fmt(item.date) + ' could not be sent. Add money to your account.'))
      return plan.child
    })
    if (changed) save({...current, children})
  }
  useEffect(() => { if (!ran.current) { ran.current = true; processDue(store) } })

  function addChild(event) {
    event.preventDefault()
    const age = Number(form.age)
    if (form.name.trim().length < 2) { setError('Enter your child’s first name.'); return }
    if (!/^\d{1,2}$/.test(form.age) || age < 7 || age > 20) { setError('Enter an age from 7 to 20.'); return }
    if (!form.relation) { setError('Choose your relationship.'); return }
    if (!form.consent) { setError('Tick the box to confirm you are the parent or guardian.'); return }
    const entry = {id: 'ch' + crypto.randomUUID().slice(0, 6), name: form.name.trim(), age, relation: form.relation, status: 'pending', invite: newInvite(), consentAt: '', balance: 0, allowance: null,
      policy: {perPayment: null, perDay: null, perWeek: null, blocked: []}, allowOnce: [], missedRuns: [], records: [], requests: []}
    save({...store, children: [...store.children, entry]})
    alertMe('Family invite sent', entry.name + ' · ' + entry.invite)
    setForm({name: '', age: '', relation: '', consent: false}); setChildId(entry.id); setError(''); setPage('invited')
  }
  function respondInvite(accept) {
    if (accept) { setChild(viewChild.id, {status: 'active', consentAt: today}); alertMe('Family link accepted', viewChild.name + ' accepted your invite.') }
    else { save({...store, children: store.children.filter(entry => entry.id !== viewChild.id)}); setPage('home') }
  }

  function saveAllowance() {
    const value = penny(amount)
    if (value < 500 || value > 50000) { setError('Enter an allowance from RM 5 to RM 500.'); return }
    if (!first || first < today) { setError('Choose a first date that is today or later.'); return }
    const next = {...store, children: store.children.map(entry => entry.id === child.id ? {...entry, allowance: {amount: value, freq, first, next: first, active: true}} : entry)}
    save(next)
    alertMe('Allowance set', child.name + ' · ' + money(value) + ' ' + freq.toLowerCase())
    processDue(next)
    setError(''); setPage('child')
  }
  function toggleAllowance() {
    setChild(child.id, entry => ({allowance: {...entry.allowance, active: !entry.allowance.active}}))
    alertMe(child.allowance.active ? 'Allowance paused' : 'Allowance resumed', child.name)
  }
  function sendNow(event) {
    event.preventDefault()
    const value = penny(amount)
    if (value < 100 || value > 100000) { setError('Enter an amount from RM 1 to RM 1,000.'); return }
    { const check = canPay({amount: value, balance}); if (!check.ok) { setError(check.reason); return } }
    const id = crypto.randomUUID()
    onSpend({id, name: 'Sent to ' + child.name, category: 'Allowance', amount: value})
    setChild(child.id, entry => ({balance: entry.balance + value, records: [{id, name: 'Money from parent', category: 'Allowance', amount: value, date: today, status: 'Successful'}, ...entry.records]}))
    alertMe('Money sent', money(value) + ' to ' + child.name)
    setSent({id, value}); setAmount(''); setError(''); setPage('sent')
  }
  function saveLimits() {
    const [payment, day, week] = [penny(limits.perPayment), penny(limits.perDay), penny(limits.perWeek)]
    if (payment && day && day < payment) { setError('The daily limit cannot be lower than the limit for one payment.'); return }
    if (day && week && week < day) { setError('The weekly limit cannot be lower than the daily limit.'); return }
    if (payment && week && week < payment) { setError('The weekly limit cannot be lower than the limit for one payment.'); return }
    setChild(child.id, {policy: {perPayment: payment || null, perDay: day || null, perWeek: week || null, blocked: limits.blocked}})
    alertMe('Limits updated', child.name + ' · ' + (limits.blocked.length ? limits.blocked.length + ' blocked' : 'nothing blocked'))
    setError(''); setPage('child')
  }
  const openLimits = () => { const p = child.policy; setLimits({perPayment: p.perPayment ? (p.perPayment / 100).toFixed(2) : '', perDay: p.perDay ? (p.perDay / 100).toFixed(2) : '', perWeek: p.perWeek ? (p.perWeek / 100).toFixed(2) : '', blocked: p.blocked}); setError(''); setPage('limits') }
  const openAllowance = () => { setAmount(child.allowance ? (child.allowance.amount / 100).toFixed(2) : ''); setFreq(child.allowance?.freq || 'Weekly'); setFirst(child.allowance?.next >= today ? child.allowance.next : today); setError(''); setPage('allowance') }
  function unlink() {
    save({...store, children: store.children.filter(entry => entry.id !== child.id)})
    alertMe('Family link removed', child.name)
    setChildId(''); setPage('home')
  }

  function decide(owner, req, approve) {
    if (approve && req.kind === 'Money') {
      if (req.amount > balance) { setError('Your balance is ' + money(balance) + '. Add money to approve this.'); return }
      const id = crypto.randomUUID()
      onSpend({id, name: 'Sent to ' + owner.name, category: 'Allowance', amount: req.amount})
      alertMe('Request approved', money(req.amount) + ' sent to ' + owner.name)
      setChild(owner.id, entry => ({balance: entry.balance + req.amount, records: [{id, name: 'Money from parent', category: 'Allowance', amount: req.amount, date: today, status: 'Successful'}, ...entry.records], requests: entry.requests.map(item => item.id === req.id ? {...item, status: 'Approved'} : item)}))
    } else {
      setChild(owner.id, entry => ({allowOnce: approve ? [...entry.allowOnce, req.category] : entry.allowOnce, requests: entry.requests.map(item => item.id === req.id ? {...item, status: approve ? 'Approved' : 'Declined'} : item)}))
      alertMe(approve ? 'Request approved' : 'Request declined', owner.name + ' · ' + (req.kind === 'Money' ? money(req.amount) : req.category))
    }
    setError('')
  }

  function pay() {
    const shop = shops.find(entry => entry.id === shopId)
    const value = penny(amount)
    if (!shop) { setError('Choose where you are paying.'); return }
    const check = checkPayment(viewChild, {amount: value, category: shop.category}, today)
    if (check.code === 'amount') { setError(check.reason); return }
    if (!check.ok) {
      setChild(viewChild.id, entry => ({records: [{id: crypto.randomUUID(), name: shop.name, category: shop.category, amount: -value, date: today, status: 'Declined', reason: check.reason}, ...entry.records]}))
      alertMe(check.code === 'blocked' ? 'Blocked payment' : 'Payment declined', viewChild.name + ' tried ' + money(value) + ' at ' + shop.name + '. ' + check.reason)
      setResult({ok: false, text: check.reason, code: check.code, category: shop.category}); setError(''); setPage('paid'); return
    }
    setChild(viewChild.id, entry => ({balance: entry.balance - value, allowOnce: entry.allowOnce.filter(item => item !== shop.category), records: [{id: crypto.randomUUID(), name: shop.name, category: shop.category, amount: -value, date: today, status: 'Successful'}, ...entry.records]}))
    const dayLimit = viewChild.policy.perDay
    if (dayLimit && spentSince(viewChild.records, today) + value >= dayLimit) alertMe('Daily limit reached', viewChild.name + ' has used the daily limit of ' + money(dayLimit))
    setResult({ok: true, text: money(value) + ' paid to ' + shop.name + '.', code: 'ok', category: shop.category}); setError(''); setPage('paid')
  }
  function sendRequest(event) {
    event.preventDefault()
    const value = penny(amount)
    if (ask.kind === 'Money' && (value < 100 || value > 50000)) { setError('Ask for an amount from RM 1 to RM 500.'); return }
    if (ask.kind === 'Unblock' && !ask.category) { setError('Choose the category you want to use.'); return }
    const req = {id: 'q' + crypto.randomUUID().slice(0, 6), kind: ask.kind, amount: ask.kind === 'Money' ? value : 0, category: ask.kind === 'Unblock' ? ask.category : '', text: ask.text.trim(), date: today, status: 'Pending'}
    setChild(viewChild.id, entry => ({requests: [req, ...entry.requests]}))
    alertMe('New request from ' + viewChild.name, req.kind === 'Money' ? 'Asks for ' + money(value) : 'Asks to use ' + req.category)
    setAsk({kind: 'Money', category: '', text: ''}); setAmount(''); setError(''); setPage('home')
  }
  const startAsk = (kind, category = '') => { setAsk({kind, category, text: ''}); setAmount(''); setError(''); setPage('ask') }

  const switcher = <p className="rw-note">You are using SKEB as a {role === 'student' ? 'student' : 'parent'}. Change this in Profile.</p>

  if (view === 'none') return <div className="module-flow rw fm">{switcher}<div className="module-panel"><h3>No parent linked yet</h3><p>When a parent invites you, the invite appears here. To try the parent side, change your role to Parent in Profile.</p></div></div>

  /* ---------- child view ---------- */
  if (view !== 'parent' && viewChild) {
    if (viewChild.status === 'pending') return <div className="module-flow rw fm">
      {switcher}
      <section className="rw-hero"><small>Family invite</small><strong className="rw-hero-value">Link with your parent</strong><span className="rw-hero-sub">Invite code {viewChild.invite}</span></section>
      <div className="module-panel"><h3>Your parent can see</h3><ul className="fm-list">{sharedWithParent.map(text => <li key={text}>{text}</li>)}</ul></div>
      <div className="module-panel"><h3>Your parent cannot see</h3><ul className="fm-list">{notShared.map(text => <li key={text}>{text}</li>)}</ul></div>
      <p className="rw-note">You can ask your parent for more money or to unblock something. You choose whether to accept.</p>
      <Button onClick={() => respondInvite(true)}>Accept and link</Button>
      <Button kind="secondary" onClick={() => respondInvite(false)}>Decline</Button>
    </div>

    if (page === 'ask') return <FlowStep title="Ask your parent" back={() => setPage('home')} backLabel="Cancel">
      <Choices label="What do you need" options={[['Money', 'More money', 'Ask for an amount.'], ['Unblock', 'Use a blocked category', 'Ask to allow one payment.']]} value={ask.kind} onChange={value => edit(setAsk, {...ask, kind: value})}/>
      <form id="fm-ask" className="module-panel registration-form-card" onSubmit={sendRequest} noValidate>
        {ask.kind === 'Money' ? <label>Amount (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={amount} onChange={event => edit(setAmount, event.target.value)}/></label>
          : <Dropdown label="Category" value={ask.category} options={viewChild.policy.blocked.length ? viewChild.policy.blocked : categories} onChange={value => edit(setAsk, {...ask, category: value})}/>}
        <label>Why <small>Optional</small><input autoComplete="off" maxLength={120} value={ask.text} onChange={event => setAsk({...ask, text: event.target.value})}/></label>
      </form>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button type="submit" form="fm-ask">Send to my parent</Button>
    </FlowStep>

    if (page === 'paid' && result) return <FlowStep title={result.ok ? 'Paid' : 'Payment declined'} back={() => setPage('home')} backLabel="Back to my wallet">
      <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name={result.ok ? 'check' : 'close'} size={28}/></span><h3>{result.ok ? 'Done' : 'Not paid'}</h3><p>{result.text}</p></div>
      {!result.ok && result.code === 'blocked' && <Button onClick={() => startAsk('Unblock', result.category)}>Ask my parent to allow it</Button>}
      {!result.ok && result.code === 'balance' && <Button onClick={() => startAsk('Money')}>Ask my parent for money</Button>}
      <Button kind="secondary" onClick={() => setPage('home')}>Back to my wallet</Button>
    </FlowStep>

    if (page === 'pay') return <FlowStep title="Pay a shop" back={() => setPage('home')} backLabel="Back to my wallet">
      <p className="rw-note">Your wallet has {money(viewChild.balance)}. Your parent’s rules are checked before every payment.</p>
      <form id="fm-pay" className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); pay() }} noValidate>
        <Dropdown label="Pay to" value={shops.find(entry => entry.id === shopId)?.name || ''} options={shops.map(entry => entry.name)} onChange={value => edit(setShopId, shops.find(entry => entry.name === value).id)}/>
        <label>Amount (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={amount} onChange={event => edit(setAmount, event.target.value)}/></label>
      </form>
      {error && <p className="notice passcode-error" role="alert">{error}</p>}
      <Button type="submit" form="fm-pay">Pay</Button>
    </FlowStep>

    const mine = viewChild
    const week = spentSince(mine.records, weekStart(today))
    return <div className="module-flow rw fm">
      {switcher}
      <section className="rw-hero" aria-label="My wallet"><small>{mine.name}’s wallet</small><strong className="rw-hero-value">{money(mine.balance)}</strong>
        <span className="rw-hero-sub">{allowanceText(mine)} · spent {money(week)} this week</span>
        <div className="saving-actions"><Button onClick={() => { setResult(null); setShopId(''); setAmount(''); setError(''); setPage('pay') }}>Pay a shop</Button><Button kind="secondary" onClick={() => startAsk('Money')}>Ask for money</Button></div>
      </section>
      <section className="rw-section"><h2>Your rules</h2>
        <div className="module-panel fm-rules"><strong>{limitText(mine)}</strong>
          <small>{mine.policy.blocked.length ? 'Blocked: ' + mine.policy.blocked.join(', ') : 'No blocked categories'}</small>
          {mine.allowOnce.length > 0 && <small className="fm-in">Allowed once: {mine.allowOnce.join(', ')}</small>}
          <small>Your parent can see your balance and payments.</small></div>
      </section>
      {mine.requests.length > 0 && <section className="rw-section"><h2>Your requests</h2><div className="rw-list">{mine.requests.slice(0, 4).map(req => <div className="rw-item" key={req.id}><span><strong>{req.kind === 'Money' ? 'Money ' + money(req.amount) : 'Use ' + req.category}</strong><small>{fmt(req.date)}{req.text ? ' · ' + req.text : ''}</small></span><span className="mk-chip" data-tone={req.status === 'Approved' ? 'ok' : req.status === 'Pending' ? 'warn' : ''}>{req.status}</span></div>)}</div></section>}
      <section className="rw-section"><h2>Recent payments</h2><div className="rw-list">{mine.records.slice(0, 6).map(entry => <Txn key={entry.id} entry={entry}/>)}</div>{mine.records.length === 0 && <p className="rw-note">No payments yet.</p>}</section>
    </div>
  }

  /* ---------- parent view ---------- */
  if (page === 'add') return <FlowStep title="Add a child" back={() => setPage('home')} backLabel="Back to Family">
    <p className="rw-note">We send your child an invite. Nothing is shared and no control starts until they accept.</p>
    <form id="fm-add" className="module-panel registration-form-card" onSubmit={addChild} noValidate>
      <label>Child’s first name<input autoComplete="off" maxLength={30} value={form.name} onChange={event => edit(setForm, {...form, name: event.target.value})}/></label>
      <label>Age<input inputMode="numeric" autoComplete="off" maxLength={2} value={form.age} onChange={event => edit(setForm, {...form, age: event.target.value.replace(/\D/g, '')})}/></label>
      <Dropdown label="You are their" value={form.relation} options={relations} onChange={value => edit(setForm, {...form, relation: value})}/>
      <label className="check"><input type="checkbox" checked={form.consent} onChange={event => edit(setForm, {...form, consent: event.target.checked})}/> I am the parent or legal guardian of this child</label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="fm-add">Send invite</Button>
  </FlowStep>

  if (page === 'invited' && child) return <FlowStep title="Invite sent">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{child.name} has an invite</h3><p>Ask {child.name} to open SKEB Family and accept. In this prototype, choose {child.name}’s view at the top of Family.</p><strong className="rw-code">{child.invite}</strong></div>
    <Button onClick={() => openChild(child.id)}>View {child.name}</Button>
    <Button kind="secondary" onClick={() => setPage('home')}>Back to Family</Button>
  </FlowStep>

  if (page === 'sent' && child && sent) return <FlowStep title="Money sent">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{money(sent.value)} sent</h3><p>{child.name}’s wallet is now {money(child.balance)}.</p></div>
    <Button kind="secondary" onClick={() => go('/receipts/' + sent.id)}>View receipt</Button>
    <Button onClick={() => setPage('child')}>Back to {child.name}</Button>
  </FlowStep>

  if (page === 'send' && child) return <FlowStep title={'Send to ' + child.name} back={back} backLabel={'Back to ' + child.name}>
    <p className="rw-note">Your current account balance is {money(balance)}. The money reaches {child.name}’s wallet straight away.</p>
    <Presets values={sendPresets} amount={amount} onPick={value => edit(setAmount, value)}/>
    <form id="fm-send" className="module-panel registration-form-card" onSubmit={sendNow} noValidate>
      <label>Amount (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={amount} onChange={event => edit(setAmount, event.target.value)}/></label>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button type="submit" form="fm-send">Send {amount ? money(penny(amount)) : 'money'}</Button>
  </FlowStep>

  if (page === 'allowance' && child) return <FlowStep title="Allowance" back={back} backLabel={'Back to ' + child.name}>
    <p className="rw-note">A steady allowance replaces manual top-ups. It is taken from your current account on each date.</p>
    <Choices label="How often" options={[['Weekly', 'Every week', 'Same weekday each week.'], ['Monthly', 'Every month', 'Same day each month.']]} value={freq} onChange={value => edit(setFreq, value)}/>
    <Presets values={allowancePresets} amount={amount} onPick={value => edit(setAmount, value)}/>
    <form className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); saveAllowance() }} noValidate>
      <label>Amount each time (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={8} value={amount} onChange={event => edit(setAmount, event.target.value)}/></label>
      <label>First date<input type="date" min={today} value={first} onChange={event => edit(setFirst, event.target.value)}/></label>
    </form>
    {penny(amount) > balance && <p className="rw-note">Your balance is {money(balance)}, less than one allowance. A run that cannot be paid is skipped and you get an alert.</p>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button onClick={saveAllowance}>Save allowance</Button>
  </FlowStep>

  if (page === 'limits' && child) return <FlowStep title="Limits and blocks" back={back} backLabel={'Back to ' + child.name}>
    <p className="rw-note">These rules are checked before every payment {child.name} makes. Leave a limit empty for no limit.</p>
    <form className="module-panel registration-form-card" onSubmit={event => { event.preventDefault(); saveLimits() }} noValidate>
      {[['perPayment', 'For one payment (RM)'], ['perDay', 'Per day (RM)'], ['perWeek', 'Per week (RM)']].map(([key, label]) => <label key={key}>{label}<input inputMode="decimal" autoComplete="off" placeholder="No limit" maxLength={8} value={limits[key]} onChange={event => edit(setLimits, {...limits, [key]: event.target.value})}/></label>)}
    </form>
    <section className="rw-section"><h2>Blocked categories</h2>
      <div className="rw-chips" role="group" aria-label="Blocked categories">{categories.map(name => <button type="button" key={name} aria-pressed={limits.blocked.includes(name)} onClick={() => edit(setLimits, {...limits, blocked: limits.blocked.includes(name) ? limits.blocked.filter(item => item !== name) : [...limits.blocked, name]})}>{name}</button>)}</div>
    </section>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
    <Button onClick={saveLimits}>Save rules</Button>
  </FlowStep>

  if (page === 'activity' && child) {
    const since = period === 'This week' ? weekStart(today) : period === 'This month' ? monthStart(today) : '0000-00-00'
    const list = child.records.filter(entry => entry.date >= since)
    return <FlowStep title={child.name + '’s spending'} back={back} backLabel={'Back to ' + child.name}>
      <div className="rw-chips" role="group" aria-label="Period">{['This week', 'This month', 'All'].map(name => <button type="button" key={name} aria-pressed={period === name} onClick={() => setPeriod(name)}>{name}</button>)}</div>
      <section className="rw-section"><h2>By category</h2><Bars rows={categoryTotals(child.records, since)}/></section>
      <section className="rw-section"><h2>Transactions</h2><div className="rw-list">{list.map(entry => <Txn key={entry.id} entry={entry}/>)}</div>{list.length === 0 && <p className="rw-note">Nothing in this period.</p>}</section>
    </FlowStep>
  }

  if (page === 'unlink' && child) return <FlowStep title={'Remove ' + child.name + '?'} back={back} backLabel="Keep the link">
    <div className="module-panel"><p>This stops the allowance and removes your limits and your view of {child.name}’s payments. The money already in {child.name}’s wallet stays with them.</p></div>
    <Button onClick={unlink}>Remove the link</Button>
  </FlowStep>

  if (page === 'requests') return <FlowStep title="Requests" back={() => { setError(''); setPage('home') }} backLabel="Back to Family">
    {store.children.every(entry => entry.requests.length === 0) ? <p className="rw-note">No requests yet. When a child asks for money or an unblock, it shows here.</p>
      : <div className="rw-list">{store.children.flatMap(owner => owner.requests.map(req => ({owner, req}))).sort((a, b) => (a.req.status === 'Pending' ? 0 : 1) - (b.req.status === 'Pending' ? 0 : 1)).map(({owner, req}) => <div className="rw-item fm-request" key={req.id}>
          <span><strong>{owner.name}: {req.kind === 'Money' ? 'asks for ' + money(req.amount) : 'asks to use ' + req.category}</strong><small>{fmt(req.date)}{req.text ? ' · ' + req.text : ''}</small></span>
          {req.status === 'Pending' ? <span className="fm-actions"><Button onClick={() => decide(owner, req, true)}>Approve</Button><Button kind="secondary" onClick={() => decide(owner, req, false)}>Decline</Button></span> : <span className="mk-chip" data-tone={req.status === 'Approved' ? 'ok' : ''}>{req.status}</span>}
        </div>)}</div>}
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
  </FlowStep>

  if (page === 'child' && child) {
    const [, label] = statusChip(child)
    const since = monthStart(today)
    const shared = visibleToParent(readDemo(idKey, idStart))
    return <FlowStep title={child.name} back={() => { setError(''); setPage('home') }} backLabel="Back to Family">
      <section className="rw-hero" aria-label={child.name + ' summary'}><small>{child.relation} · age {child.age}</small><strong className="rw-hero-value">{money(child.balance)}</strong>
        <span className="rw-hero-sub">{child.status === 'pending' ? 'Waiting to accept · code ' + child.invite : allowanceText(child)}</span>
        {child.status === 'active' && <div className="saving-actions"><Button onClick={() => { setAmount(''); setError(''); setPage('send') }}>Send money</Button><Button kind="secondary" onClick={openAllowance}>{child.allowance ? 'Change allowance' : 'Set allowance'}</Button></div>}
      </section>
      {child.status === 'pending' ? <div className="module-panel"><p>{child.name} has not accepted yet. Nothing is shared and no control is active. To try the child’s side, change your role to Student in Profile.</p></div> : <>
        {(child.missedRuns || []).length > 0 && <div className="module-panel mk-escrow mk-escrow-off" role="alert"><strong>Allowance missed</strong><small>Not enough money on {child.missedRuns.map(fmt).join(', ')}. Add money to your account.</small></div>}
        <div className="rw-list">
          <button type="button" className="rw-item rw-item-button" onClick={openLimits}><span><strong>Limits and blocks</strong><small>{limitText(child)}{child.policy.blocked.length ? ' · blocked: ' + child.policy.blocked.join(', ') : ''}</small></span><Icon name="arrow" size={18}/></button>
          <button type="button" className="rw-item rw-item-button" onClick={() => { setPeriod('This month'); setPage('activity') }}><span><strong>Spending and transactions</strong><small>{money(spentSince(child.records, since))} spent this month</small></span><Icon name="arrow" size={18}/></button>
          <button type="button" className="rw-item rw-item-button" onClick={() => { setError(''); setPage('requests') }}><span><strong>Requests</strong><small>{child.requests.filter(req => req.status === 'Pending').length} waiting</small></span><Icon name="arrow" size={18}/></button>
        </div>
        <section className="rw-section"><h2>This month</h2><Bars rows={categoryTotals(child.records, since)}/></section>
        <section className="rw-section"><h2>Recent</h2><div className="rw-list">{child.records.slice(0, 4).map(entry => <Txn key={entry.id} entry={entry}/>)}</div></section>
        {store.children[0] && store.children[0].id === child.id && <section className="rw-section"><h2>Check-ins</h2>{shared.length === 0 ? <p className="rw-note">{child.name} has not shared check-ins. They choose this in SKEB ID.</p> : <div className="rw-list">{shared.slice(0, 6).map(entry => <div className="rw-item" key={entry.id}><span><strong>{entry.text}</strong><small>{new Date(entry.at).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</small></span></div>)}</div>}</section>}
        <FlowDetails rows={[['Status', label], ['Linked since', child.consentAt ? fmt(child.consentAt) : '—'], ['Allowance', allowanceText(child)]]}/>
        {child.allowance && <Button kind="secondary" onClick={toggleAllowance}>{child.allowance.active ? 'Pause the allowance' : 'Resume the allowance'}</Button>}
      </>}
      <button type="button" className="text-button tk-danger" onClick={() => { setError(''); setPage('unlink') }}>Remove {child.name}</button>
    </FlowStep>
  }

  return <div className="module-flow rw fm">
    {switcher}
    <section className="rw-hero" aria-label="SKEB Family"><small>Parent and student money</small><strong className="rw-hero-value">SKEB Family</strong>
      <span className="rw-hero-sub">{store.children.length === 0 ? 'Link a child to start' : store.children.length + (store.children.length === 1 ? ' child linked' : ' children linked')}{pending.length ? ' · ' + pending.length + ' request' + (pending.length === 1 ? '' : 's') + ' waiting' : ''}</span>
      <div className="saving-actions"><Button onClick={() => { setError(''); setPage('add') }}>Add a child</Button>{pending.length > 0 && <Button kind="secondary" onClick={() => { setError(''); setPage('requests') }}>Requests ({pending.length})</Button>}</div>
    </section>
    {store.children.length === 0 ? <p className="rw-note">No children linked yet.</p>
      : <section className="rw-section"><h2>Your children</h2><div className="rw-list">{store.children.map(entry => { const [tone, label] = statusChip(entry); return <button type="button" className="rw-item rw-item-button" key={entry.id} onClick={() => openChild(entry.id)}>
          <span><strong>{entry.name}</strong><small>{entry.status === 'pending' ? 'Invite ' + entry.invite : money(entry.balance) + ' · ' + allowanceText(entry)}</small></span><span className="mk-chip" data-tone={tone}>{label}</span>
        </button> })}</div></section>}
    <section className="rw-section"><h2>How it works</h2>
      <div className="rw-list">
        {[['Link', 'Invite your child. They see what is shared and choose to accept.'], ['Fund', 'Send money now or set a weekly or monthly allowance.'], ['Guide', 'Set limits and block categories. Every payment is checked.'], ['Decide', 'Your child can ask for more. You approve or decline.']].map(([title, text]) => <div className="rw-item" key={title}><span><strong>{title}</strong><small>{text}</small></span></div>)}
      </div>
    </section>
  </div>
}
