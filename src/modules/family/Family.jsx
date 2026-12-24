import {alertMe} from '../../features/profile/alerts'
import {processPayment} from '../../lib/processPayment'
import {useEffect, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {Dropdown} from '../../components/Dropdown'
import {FlowDetails} from '../../components/FeatureFlow'
import {Choices} from '../../features/apply/Applications'
import {ConfirmDialog} from '../../components/ConfirmDialog'
import {readDemo} from '../../lib/demoStorage'
import {money, parseAmount} from '../../lib/demo'
import {categories, familyKey, familyStart, notShared, relations, sharedWithParent, shops} from './data'
import {
  acceptInvite,
  categoryTotals,
  endLink,
  fmt,
  isoDay,
  monthStart,
  invitePayload,
  myChild,
  newInvite,
  parseLimit,
  payFromChild,
  readInvite,
  resumeAllowance,
  spendable,
  spentSince,
  weekStart
} from './service'
import {runDueAllowances} from './scheduler'
import {ModuleHero, Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import {QrScanner} from '../../components/QrScanner'
import {usePaymentCode} from '../../lib/paymentCodes'
import {saveFile} from '../../lib/saveFile'
import {FamilyWalletArt, ScanArt} from './art'
import './Family.css'

/* SKEB Family: a parent funds a linked child on a schedule, sets limits and blocked categories, and sees where the money goes.
   The child has their own view with their wallet, rules and a way to ask. In this prototype both views are on one device:
   the role in Profile picks the side, and an invite code picks which child this device belongs to.
   List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const loadStore = () => ({...familyStart, ...readDemo(familyKey, familyStart)})
const adultAge = 18
const allowanceText = child =>
  child.allowance?.active
    ? money(child.allowance.amount) + ' ' + child.allowance.freq.toLowerCase() + ' · next ' + fmt(child.allowance.next)
    : child.allowance
      ? 'Allowance paused'
      : 'No allowance yet'
const statusChip = child =>
  child.status === 'pending'
    ? ['warn', 'Invite sent']
    : child.status === 'declined'
      ? ['open', 'Declined']
      : child.allowance && !child.allowance.active
        ? ['warn', 'Paused']
        : ['ok', 'Active']
const requestTitle = req =>
  req.kind === 'Money' ? 'Money ' + money(req.amount) : req.kind === 'End' ? 'End the link' : 'Use ' + req.category
const allowancePresets = [2000, 5000, 10000, 20000]
const sendPresets = [1000, 2000, 5000, 10000]
const categoryIcons = {
  'Food and drink': 'cup',
  'Books and stationery': 'book',
  Transport: 'bus',
  Entertainment: 'ticket',
  Games: 'gamepad',
  Shopping: 'bag',
  Allowance: 'cashback'
}
const requestIcon = req =>
  req.kind === 'Money' ? 'banknote' : req.kind === 'End' ? 'close' : categoryIcons[req.category] || 'bag'
const tabs = ['Overview', 'Activity', 'Rules']
const penny = text => {
  const value = parseAmount(String(text).trim())
  return Number.isFinite(value) ? value : 0
}

/* A page inside Family: one header whose back arrow stays in Family. flat: no card overlaps the band. */
function Page({title, back, go, flat, children}) {
  return (
    <div className={'module-flow rw fm' + (flat ? ' fm-flat' : '')}>
      <ModuleBanner slug="family" title={title} go={go} onBack={back} compact />
      {children}
    </div>
  )
}
function Presets({values, amount, onPick}) {
  return (
    <div className="rw-chips" role="group" aria-label="Quick amounts">
      {values.map(value => (
        <button
          type="button"
          key={value}
          aria-pressed={penny(amount) === value}
          onClick={() => onPick((value / 100).toFixed(2))}>
          {money(value)}
        </button>
      ))}
    </div>
  )
}
function Bars({rows}) {
  const top = Math.max(1, ...rows.map(row => row[1]))
  return (
    <div className="fm-bars">
      {rows.length === 0 ? (
        <p className="rw-note">No spending in this period.</p>
      ) : (
        rows.map(([name, value]) => (
          <div className="fm-bar" key={name}>
            <span>{name}</span>
            <span className="fm-track">
              <i style={{width: Math.max(4, (value / top) * 100) + '%'}} />
            </span>
            <b>{money(value)}</b>
          </div>
        ))
      )}
    </div>
  )
}
function Txn({entry}) {
  const declined = entry.status === 'Declined'
  return (
    <Row
      icon={categoryIcons[entry.category] || 'bag'}
      direction={declined ? 'declined' : entry.amount > 0 ? 'in' : 'out'}
      title={entry.name}
      sub={entry.category + ' · ' + fmt(entry.date) + (declined ? ' · ' + entry.reason : '')}
      {...(declined
        ? {chip: 'Declined', tone: 'warn'}
        : {amount: (entry.amount > 0 ? '+' : '−') + money(Math.abs(entry.amount))})}
    />
  )
}
/* How much of a spending limit is used. */
function Limit({label, used, max}) {
  return (
    <div className="fm-limit">
      <span>
        <strong>{label}</strong>
        <small>
          {money(used)} of {money(max)}
        </small>
      </span>
      <div
        className="fm-meter"
        role="progressbar"
        aria-label={label + ' limit used'}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.min(100, Math.round((used / max) * 100))}>
        <i style={{width: Math.min(100, (used / max) * 100) + '%'}} />
      </div>
    </div>
  )
}
function Limits({child, today}) {
  const p = child.policy
  return (
    <div className="module-panel fm-limits">
      {p.perDay && <Limit label="Today" used={spentSince(child.records, today)} max={p.perDay} />}
      {p.perWeek && <Limit label="This week" used={spentSince(child.records, weekStart(today))} max={p.perWeek} />}
      {p.perPayment && (
        <span className="fm-line">
          <strong>One payment</strong>
          <small>up to {money(p.perPayment)}</small>
        </span>
      )}
      {!p.perDay && !p.perWeek && !p.perPayment && <strong>No spending limits</strong>}
      <span className="fm-line">
        <strong>Blocked</strong>
        <small>{p.blocked.length ? p.blocked.join(', ') : 'Nothing'}</small>
      </span>
    </div>
  )
}
const Problem = ({text}) =>
  text ? (
    <p className="notice passcode-error" role="alert">
      {text}
    </p>
  ) : null

/* The invite a parent shows the child: a QR code to scan, with the same code to type. */
function Invite({child}) {
  const qr = usePaymentCode(invitePayload(child.invite))
  const [problem, setProblem] = useState('')
  async function keep() {
    try {
      setProblem('')
      await saveFile(
        new Uint8Array(await (await fetch(qr.image)).arrayBuffer()),
        'skeb-family-' + child.invite + '.png',
        'image/png'
      )
    } catch {
      setProblem('The QR code could not be saved.')
    }
  }
  return (
    <div className="module-panel fm-invite">
      {qr?.image ? (
        <img src={qr.image} width="200" height="200" alt={'QR code of the invite for ' + child.name} />
      ) : (
        <p role="status">{qr?.error ? 'The QR code could not be drawn. Use the code below.' : 'Drawing the code…'}</p>
      )}
      <strong className="rw-code">{child.invite}</strong>
      {qr?.image && (
        <Button kind="secondary" onClick={keep}>
          Save QR code
        </Button>
      )}
      <Problem text={problem} />
    </div>
  )
}

export function Family({go, balance = 0, onSpend, role = 'parent'}) {
  const [store, setStore] = useState(loadStore)
  const [today] = useState(() => isoDay())
  const [page, setPage] = useState('home')
  const [childId, setChildId] = useState('')
  const [period, setPeriod] = useState('This month')
  const [tab, setTab] = useState('Overview')
  const [amount, setAmount] = useState('')
  const [freq, setFreq] = useState('Weekly')
  const [first, setFirst] = useState('')
  const [limits, setLimits] = useState({perPayment: '', perDay: '', perWeek: '', blocked: []})
  const [form, setForm] = useState({name: '', age: '', relation: '', consent: false})
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [shopId, setShopId] = useState('')
  const [result, setResult] = useState(null)
  const [ask, setAsk] = useState({kind: 'Money', category: '', text: ''})
  const [sent, setSent] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [error, setError] = useState('')
  const save = next => {
    localStorage.setItem(familyKey, JSON.stringify(next))
    setStore(next)
  }
  const child = store.children.find(entry => entry.id === childId && entry.status !== 'unlinked')
  const me = myChild(store)
  const linked = store.children.filter(entry => entry.status !== 'unlinked')
  const pending = linked.flatMap(entry =>
    entry.requests.filter(req => req.status === 'Pending').map(req => ({child: entry, req}))
  )
  const setChild = (id, patch, extra) =>
    save({
      ...store,
      ...extra,
      children: store.children.map(entry =>
        entry.id === id ? {...entry, ...(typeof patch === 'function' ? patch(entry) : patch)} : entry
      )
    })
  const edit = (setter, value) => {
    setter(value)
    setError('')
  }
  const goHome = () => {
    setError('')
    setPage('home')
  }
  const openChild = id => {
    setChildId(id)
    setTab('Overview')
    setPeriod('This month')
    setError('')
    setPage('child')
  }
  const back = () => {
    setError('')
    setPage(child ? 'child' : 'home')
  }
  const dialog = confirm && (
    <ConfirmDialog
      title={confirm.title}
      action={confirm.action}
      destructive={confirm.destructive}
      onCancel={() => setConfirm(null)}
      onConfirm={() => {
        setConfirm(null)
        confirm.run()
      }}>
      <p>{confirm.text}</p>
    </ConfirmDialog>
  )

  /* The allowance scheduler also runs outside this screen, so reload when it has paid. */
  useEffect(() => {
    const reload = () => setStore(loadStore())
    window.addEventListener('skeb-family', reload)
    return () => window.removeEventListener('skeb-family', reload)
  }, [])

  function addChild(event) {
    event.preventDefault()
    const age = Number(form.age)
    if (form.name.trim().length < 2) {
      setError('Enter your child’s first name.')
      return
    }
    if (!/^\d{1,2}$/.test(form.age) || age < 7 || age > 20) {
      setError('Enter an age from 7 to 20.')
      return
    }
    if (!form.relation) {
      setError('Choose your relationship.')
      return
    }
    if (!form.consent) {
      setError('Tick the box to confirm you are the parent or guardian.')
      return
    }
    const entry = {
      id: 'ch' + crypto.randomUUID().slice(0, 6),
      name: form.name.trim(),
      age,
      relation: form.relation,
      status: 'pending',
      invite: newInvite(),
      consentAt: '',
      balance: 0,
      allowance: null,
      policy: {perPayment: null, perDay: null, perWeek: null, blocked: []},
      allowOnce: [],
      missedRuns: [],
      records: [],
      requests: []
    }
    save({...store, children: [...store.children, entry]})
    alertMe('Family invite sent', entry.name + ' · ' + entry.invite)
    setForm({name: '', age: '', relation: '', consent: false})
    setChildId(entry.id)
    setError('')
    setPage('invited')
  }
  function takeInvite(invite) {
    const found = store.children.find(
      entry => entry.invite === invite && (entry.status === 'pending' || entry.status === 'active')
    )
    if (!found) {
      setError('That code does not match an open invite. Check it with your parent.')
      return
    }
    // An unlinked child keeps their wallet: remember it until the new link is accepted.
    const keep = me?.status === 'unlinked' && found.status === 'pending' && found.id !== me.id
    save({...store, me: found.id, ...(keep && {previous: me.id})})
    setCode('')
    setScanning(false)
    goHome()
  }
  function joinWithCode(event) {
    event.preventDefault()
    takeInvite(code.trim().toUpperCase())
  }
  function joinWithScan(payload) {
    const invite = readInvite(payload)
    if (invite) takeInvite(invite)
    else setError('That QR code is not a Family invite. Scan the one on your parent’s screen.')
  }
  function respondInvite(accept) {
    if (accept) save(acceptInvite(store, today))
    else setChild(me.id, {status: 'declined'})
    alertMe(
      accept ? 'Family link accepted' : 'Family invite declined',
      me.name + (accept ? ' accepted your invite.' : ' declined your invite.')
    )
    goHome()
  }

  function saveAllowance() {
    const value = penny(amount)
    if (value < 500 || value > 50000) {
      setError('Enter an allowance from RM 5 to RM 500.')
      return
    }
    if (!first || first < today) {
      setError('Choose a first date that is today or later.')
      return
    }
    setChild(child.id, {allowance: {amount: value, freq, first, next: first, active: true}, missedRuns: []})
    alertMe('Allowance set', child.name + ' · ' + money(value) + ' ' + freq.toLowerCase())
    setError('')
    setPage('child')
    if (first === today) setTimeout(() => runDueAllowances({balance, onSpend}))
  }
  function toggleAllowance() {
    setChild(child.id, entry => ({
      allowance: entry.allowance.active ? {...entry.allowance, active: false} : resumeAllowance(entry.allowance, today)
    }))
    alertMe(child.allowance.active ? 'Allowance paused' : 'Allowance resumed', child.name)
  }
  /* Moves money from the parent to a child's wallet, after the parent has confirmed. */
  function transfer(owner, value, patch = () => ({})) {
    const id = crypto.randomUUID()
    onSpend({id, name: 'Sent to ' + owner.name, category: 'Allowance', amount: value})
    setChild(owner.id, entry => ({
      balance: entry.balance + value,
      records: [
        {id, name: 'Money from parent', category: 'Allowance', amount: value, date: today, status: 'Successful'},
        ...entry.records
      ],
      ...patch(entry)
    }))
    alertMe('Money sent', money(value) + ' to ' + owner.name)
    return id
  }
  function sendNow(event) {
    event.preventDefault()
    const value = penny(amount)
    if (value < 100 || value > 100000) {
      setError('Enter an amount from RM 1 to RM 1,000.')
      return
    }
    const check = canPay({amount: value, balance})
    if (!check.ok) {
      setError(check.reason)
      return
    }
    setConfirm({
      title: 'Send ' + money(value) + ' to ' + child.name + '?',
      text: 'It leaves your current account now.',
      action: 'Send ' + money(value),
      run: () =>
        processPayment({amount: value, name: child.name, kind: 'transfer'}, () => {
          setSent({id: transfer(child, value), value})
          setAmount('')
          setError('')
          setPage('sent')
        })
    })
  }
  function saveLimits() {
    const values = ['perPayment', 'perDay', 'perWeek'].map(key => parseLimit(limits[key]))
    if (values.some(Number.isNaN)) {
      setError('Enter each limit as an amount such as 20.00, or leave it empty for no limit.')
      return
    }
    const [payment, day, week] = values
    if (payment && day && day < payment) {
      setError('The daily limit cannot be lower than the limit for one payment.')
      return
    }
    if (day && week && week < day) {
      setError('The weekly limit cannot be lower than the daily limit.')
      return
    }
    if (payment && week && week < payment) {
      setError('The weekly limit cannot be lower than the limit for one payment.')
      return
    }
    setChild(child.id, {policy: {perPayment: payment, perDay: day, perWeek: week, blocked: limits.blocked}})
    alertMe(
      'Limits updated',
      child.name + ' · ' + (limits.blocked.length ? limits.blocked.length + ' blocked' : 'nothing blocked')
    )
    setError('')
    setPage('child')
  }
  const openLimits = () => {
    const p = child.policy
    setLimits({
      perPayment: p.perPayment ? (p.perPayment / 100).toFixed(2) : '',
      perDay: p.perDay ? (p.perDay / 100).toFixed(2) : '',
      perWeek: p.perWeek ? (p.perWeek / 100).toFixed(2) : '',
      blocked: p.blocked
    })
    setError('')
    setPage('limits')
  }
  const openAllowance = () => {
    setAmount(child.allowance ? (child.allowance.amount / 100).toFixed(2) : '')
    setFreq(child.allowance?.freq || 'Weekly')
    setFirst(child.allowance?.next >= today ? child.allowance.next : today)
    setError('')
    setPage('allowance')
  }
  const openSend = value => {
    setAmount(value)
    setError('')
    setPage('send')
  }

  /* A child who never accepted has no wallet to keep. Otherwise the wallet stays with them. */
  function removeLink(entry) {
    if (entry.status === 'active')
      save({...store, children: store.children.map(item => (item.id === entry.id ? endLink(item) : item))})
    else save({...store, children: store.children.filter(item => item.id !== entry.id)})
    alertMe('Family link removed', entry.name)
    setChildId('')
    goHome()
  }

  function decide(owner, req, approve) {
    const done = status => entry => ({
      requests: entry.requests.map(item => (item.id === req.id ? {...item, status} : item))
    })
    if (!approve) {
      setChild(owner.id, done('Declined'))
      alertMe('Request declined', owner.name + ' · ' + requestTitle(req))
      setError('')
      return
    }
    if (req.kind === 'Money') {
      const check = canPay({amount: req.amount, balance})
      if (!check.ok) {
        setError(check.reason)
        return
      }
      setConfirm({
        title: 'Send ' + money(req.amount) + ' to ' + owner.name + '?',
        text: 'It leaves your current account now.',
        action: 'Send ' + money(req.amount),
        run: () =>
          processPayment({amount: req.amount, name: owner.name, kind: 'transfer'}, () => {
            transfer(owner, req.amount, done('Approved'))
            setError('')
          })
      })
    } else if (req.kind === 'End') {
      setConfirm({
        title: 'End the link with ' + owner.name + '?',
        text: 'Your allowance and rules stop. ' + owner.name + ' keeps the money in their wallet.',
        action: 'End the link',
        destructive: true,
        run: () => removeLink(owner)
      })
    } else {
      setChild(owner.id, entry => ({allowOnce: [...entry.allowOnce, req.category], ...done('Approved')(entry)}))
      alertMe('Request approved', owner.name + ' · ' + req.category + ' allowed once, within the spending limits')
      setError('')
    }
  }

  function pay() {
    const shop = shops.find(entry => entry.id === shopId)
    const value = penny(amount)
    if (!shop) {
      setError('Choose where you are paying.')
      return
    }
    const {check, child: updated} = payFromChild(
      me,
      {id: crypto.randomUUID(), name: shop.name, category: shop.category, amount: value},
      today
    )
    if (check.code === 'amount') {
      setError(check.reason)
      return
    }
    if (!check.ok) {
      setChild(me.id, () => updated)
      alertMe(
        check.code === 'blocked' ? 'Blocked payment' : 'Payment declined',
        me.name + ' tried ' + money(value) + ' at ' + shop.name + '. ' + check.reason
      )
      setResult({ok: false, text: check.reason, code: check.code, category: shop.category})
      setError('')
      setPage('paid')
      return
    }
    processPayment({amount: value, name: shop.name, ownMoney: true}, () => {
      setChild(me.id, () => updated)
      const dayLimit = me.policy.perDay
      if (dayLimit && spentSince(me.records, today) + value >= dayLimit)
        alertMe('Daily limit reached', me.name + ' has used the daily limit of ' + money(dayLimit))
      setResult({ok: true, text: money(value) + ' paid to ' + shop.name + '.', code: 'ok', category: shop.category})
      setError('')
      setPage('paid')
    })
  }
  function addRequest(req) {
    setChild(me.id, entry => ({
      requests: [
        {
          id: 'q' + crypto.randomUUID().slice(0, 6),
          amount: 0,
          category: '',
          text: '',
          date: today,
          status: 'Pending',
          ...req
        },
        ...entry.requests
      ]
    }))
    alertMe('New request from ' + me.name, requestTitle(req))
  }
  function sendRequest(event) {
    event.preventDefault()
    const value = penny(amount)
    if (ask.kind === 'Money' && (value < 100 || value > 50000)) {
      setError('Ask for an amount from RM 1 to RM 500.')
      return
    }
    if (ask.kind === 'Unblock' && !ask.category) {
      setError('Choose the category you want to use.')
      return
    }
    addRequest({
      kind: ask.kind,
      amount: ask.kind === 'Money' ? value : 0,
      category: ask.kind === 'Unblock' ? ask.category : '',
      text: ask.text.trim()
    })
    setAsk({kind: 'Money', category: '', text: ''})
    setAmount('')
    goHome()
  }
  const startAsk = (kind, category = '') => {
    setAsk({kind, category, text: ''})
    setAmount('')
    setError('')
    setPage('ask')
  }
  /* An adult child can leave on their own. A younger child asks, and the parent decides. */
  function endMyLink() {
    if (me.age >= adultAge)
      setConfirm({
        title: 'Leave the link?',
        text: 'Your parent stops seeing your wallet. Your allowance and their rules end. Your money stays with you.',
        action: 'Leave the link',
        destructive: true,
        run: () => {
          setChild(me.id, entry => endLink(entry))
          alertMe('Family link ended', me.name + ' left the link.')
          goHome()
        }
      })
    else
      setConfirm({
        title: 'Ask your parent to end the link?',
        text: 'Because you are under ' + adultAge + ', your parent decides. Nothing changes until they do.',
        action: 'Send request',
        run: () => addRequest({kind: 'End'})
      })
  }

  const requestCard = ({child: owner, req}) => (
    <div className="module-panel fm-req fm-ask" key={req.id}>
      <strong>
        {req.kind === 'Money'
          ? owner.name + ' asks for ' + money(req.amount)
          : req.kind === 'End'
            ? owner.name + ' asks to end the link'
            : owner.name + ' asks to use ' + req.category}
      </strong>
      <small>{req.text || 'Asked ' + fmt(req.date)}</small>
      <div className="fm-two">
        <Button onClick={() => decide(owner, req, true)}>Approve</Button>
        <Button kind="secondary" onClick={() => decide(owner, req, false)}>
          Decline
        </Button>
      </div>
    </div>
  )

  /* ---------- child view ---------- */
  if (role === 'student') {
    const join = (
      <form className="module-panel registration-form-card" onSubmit={joinWithCode} noValidate>
        <label>
          Invite code
          <input
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={12}
            placeholder="FAM-XXXXXX"
            value={code}
            onChange={event => edit(setCode, event.target.value)}
          />
        </label>
        <Problem text={error} />
        <Button type="submit" kind="secondary">
          Use this code
        </Button>
      </form>
    )

    if (page === 'join' || !me)
      return (
        <Page title="Join your family" back={me ? goHome : undefined} go={go} flat>
          <p className="rw-note">
            Scan the QR code on your parent’s screen, or type the code under it. You can read what is shared before you
            accept.
          </p>
          {scanning ? (
            <>
              <QrScanner onRead={joinWithScan} />
              <Problem text={error} />
              <Button
                kind="secondary"
                onClick={() => {
                  setError('')
                  setScanning(false)
                }}>
                Type the code instead
              </Button>
            </>
          ) : (
            <>
              <ScanArt />
              <Button
                onClick={() => {
                  setError('')
                  setScanning(true)
                }}>
                Scan QR code
              </Button>
              {join}
            </>
          )}
        </Page>
      )

    if (me.status === 'pending')
      return (
        <Page title="Family invite" go={go}>
          <ModuleHero label="Family invite" value="Link with your parent" sub={me.name + ' · code ' + me.invite} />
          <div className="module-panel">
            <h3>Your parent can see</h3>
            <ul className="fm-list">
              {sharedWithParent.map(text => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
          <div className="module-panel">
            <h3>Your parent cannot see</h3>
            <ul className="fm-list">
              {notShared.map(text => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
          <p className="rw-note">
            You can ask your parent for more money or to unblock something. You choose whether to accept.
          </p>
          <Button onClick={() => respondInvite(true)}>Accept and link</Button>
          <Button kind="secondary" onClick={() => respondInvite(false)}>
            Decline
          </Button>
        </Page>
      )

    if (page === 'ask')
      return (
        <Page title="Ask your parent" back={goHome} go={go} flat>
          <Choices
            label="What do you need"
            options={[
              ['Money', 'More money', 'Ask for an amount.'],
              ['Unblock', 'Use a blocked category', 'Ask to allow one payment.']
            ]}
            value={ask.kind}
            onChange={value => edit(setAsk, {...ask, kind: value})}
          />
          <form id="fm-ask" className="module-panel registration-form-card" onSubmit={sendRequest} noValidate>
            {ask.kind === 'Money' ? (
              <label>
                Amount (RM)
                <input
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  maxLength={8}
                  value={amount}
                  onChange={event => edit(setAmount, event.target.value)}
                />
              </label>
            ) : (
              <Dropdown
                label="Category"
                value={ask.category}
                options={me.policy.blocked.length ? me.policy.blocked : categories}
                onChange={value => edit(setAsk, {...ask, category: value})}
              />
            )}
            <label>
              Why <small>Optional</small>
              <input
                autoComplete="off"
                maxLength={120}
                value={ask.text}
                onChange={event => setAsk({...ask, text: event.target.value})}
              />
            </label>
          </form>
          <Problem text={error} />
          <Button type="submit" form="fm-ask">
            Send to my parent
          </Button>
        </Page>
      )

    if (page === 'paid' && result)
      return (
        <Page title={result.ok ? 'Paid' : 'Payment declined'} back={goHome} go={go} flat>
          <div className="module-panel rw-done">
            <span className={'rw-done-icon' + (result.ok ? '' : ' fm-no')}>
              <Icon name={result.ok ? 'check' : 'close'} size={28} />
            </span>
            <h3>{result.ok ? 'Done' : 'Not paid'}</h3>
            <p>{result.text}</p>
          </div>
          {!result.ok && result.code === 'blocked' && (
            <Button onClick={() => startAsk('Unblock', result.category)}>Ask my parent to allow it</Button>
          )}
          {!result.ok && result.code === 'balance' && me.status === 'active' && (
            <Button onClick={() => startAsk('Money')}>Ask my parent for money</Button>
          )}
          <Button kind="secondary" onClick={goHome}>
            Back to my wallet
          </Button>
        </Page>
      )

    if (page === 'pay')
      return (
        <Page title="Pay a shop" back={goHome} go={go} flat>
          <p className="rw-note">
            Your wallet has {money(me.balance)}.
            {me.status === 'active' ? ' Your parent’s rules are checked before you pay.' : ''}
          </p>
          <form
            id="fm-pay"
            className="module-panel registration-form-card"
            onSubmit={event => {
              event.preventDefault()
              pay()
            }}
            noValidate>
            <Dropdown
              label="Pay to"
              value={shops.find(entry => entry.id === shopId)?.name || ''}
              options={shops.map(entry => entry.name)}
              onChange={value => edit(setShopId, shops.find(entry => entry.name === value).id)}
            />
            <label>
              Amount (RM)
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                maxLength={8}
                value={amount}
                onChange={event => edit(setAmount, event.target.value)}
              />
            </label>
          </form>
          <Problem text={error} />
          <Button type="submit" form="fm-pay">
            Pay
          </Button>
        </Page>
      )

    const isLinked = me.status === 'active'
    const waitingToEnd = me.requests.some(req => req.kind === 'End' && req.status === 'Pending')
    const can = spendable(me, today)
    const why = {
      wallet: 'That is everything in your wallet.',
      payment: 'The most for one payment.',
      day: 'What is left of today’s limit.',
      week: 'What is left of this week’s limit.'
    }[can.rule]
    return (
      <Page title="SKEB Family" go={go}>
        <div className="balance-card fm-card" role="group" aria-label="My wallet">
          <small>{isLinked ? 'You can spend now' : 'Your wallet'}</small>
          <span className="balance-number">{money(isLinked ? can.amount : me.balance)}</span>
          {isLinked ? (
            <>
              <p>{why}</p>
              <p className="fm-card-foot">
                Wallet {money(me.balance)} · {allowanceText(me)}
              </p>
            </>
          ) : (
            <p>Not linked to a parent</p>
          )}
        </div>
        <div className={isLinked ? 'fm-two' : 'fm-one'}>
          <Button
            onClick={() => {
              setResult(null)
              setShopId('')
              setAmount('')
              setError('')
              setPage('pay')
            }}>
            Pay a shop
          </Button>
          {isLinked && (
            <Button kind="secondary" onClick={() => startAsk('Money')}>
              Ask for money
            </Button>
          )}
          {!isLinked && (
            <Button
              kind="secondary"
              onClick={() => {
                setCode('')
                setError('')
                setScanning(false)
                setPage('join')
              }}>
              Join a family
            </Button>
          )}
        </div>
        {me.requests.length > 0 && (
          <section className="rw-section">
            <h2>Your requests</h2>
            <Rows label="Your requests">
              {me.requests.slice(0, 3).map(req => (
                <Row
                  key={req.id}
                  icon={requestIcon(req)}
                  title={requestTitle(req)}
                  sub={fmt(req.date) + (req.text ? ' · ' + req.text : '')}
                  chip={req.status}
                  tone={req.status === 'Approved' ? 'ok' : req.status === 'Pending' ? 'warn' : 'open'}
                />
              ))}
            </Rows>
          </section>
        )}
        {isLinked && (
          <section className="rw-section">
            <h2>Your rules</h2>
            <Limits child={me} today={today} />
            {me.allowOnce.length > 0 && (
              <p className="rw-note fm-in">Allowed once, within your limits: {me.allowOnce.join(', ')}</p>
            )}
          </section>
        )}
        <section className="rw-section">
          <h2>Recent payments</h2>
          {me.records.length > 0 ? (
            <Rows label="Recent payments">
              {me.records.slice(0, 6).map(entry => (
                <Txn key={entry.id} entry={entry} />
              ))}
            </Rows>
          ) : (
            <p className="rw-note">No payments yet.</p>
          )}
        </section>
        {isLinked && (
          <section className="rw-section">
            <h2>Family link</h2>
            <p className="rw-note">
              {me.consentAt ? 'Linked to a parent since ' + fmt(me.consentAt) + '.' : 'Linked to a parent.'} Your parent
              can see your balance and payments.
            </p>
            {waitingToEnd ? (
              <p className="rw-note">You asked to end the link. Waiting for your parent.</p>
            ) : (
              <button type="button" className="text-button fm-link fm-danger" onClick={endMyLink}>
                {me.age >= adultAge ? 'Leave the link' : 'Ask to end the link'}
              </button>
            )}
          </section>
        )}
        {dialog}
      </Page>
    )
  }

  /* ---------- parent view ---------- */
  if (page === 'add')
    return (
      <Page title="Add a child" back={goHome} go={go} flat>
        <p className="rw-note">
          We send your child an invite. Nothing is shared and no control starts until they accept.
        </p>
        <form id="fm-add" className="module-panel registration-form-card" onSubmit={addChild} noValidate>
          <label>
            Child’s first name
            <input
              autoComplete="off"
              maxLength={30}
              value={form.name}
              onChange={event => edit(setForm, {...form, name: event.target.value})}
            />
          </label>
          <label>
            Age
            <input
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              value={form.age}
              onChange={event => edit(setForm, {...form, age: event.target.value.replace(/\D/g, '')})}
            />
          </label>
          {Number(form.age) >= adultAge && (
            <small>At {adultAge} or over, your child can leave the link at any time.</small>
          )}
          <Dropdown
            label="You are their"
            value={form.relation}
            options={relations}
            onChange={value => edit(setForm, {...form, relation: value})}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={event => edit(setForm, {...form, consent: event.target.checked})}
            />{' '}
            I am the parent or legal guardian of this child
          </label>
        </form>
        <Problem text={error} />
        <Button type="submit" form="fm-add">
          Send invite
        </Button>
      </Page>
    )

  if (page === 'invited' && child)
    return (
      <Page title="Invite sent" back={goHome} go={go} flat>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{child.name} has an invite</h3>
          <p>
            Ask {child.name} to open SKEB Family and scan this code. To try it here, save the QR code, change your role
            to Student in Profile, then upload it.
          </p>
        </div>
        <Invite child={child} />
        <Button onClick={() => openChild(child.id)}>View {child.name}</Button>
        <Button kind="secondary" onClick={goHome}>
          Back to Family
        </Button>
      </Page>
    )

  if (page === 'sent' && child && sent)
    return (
      <Page title="Money sent" back={back} go={go} flat>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{money(sent.value)} sent</h3>
          <p>
            {child.name}’s wallet is now {money(child.balance)}.
          </p>
        </div>
        <Button kind="secondary" onClick={() => go('/receipts/' + sent.id)}>
          View receipt
        </Button>
        <Button onClick={back}>Back to {child.name}</Button>
      </Page>
    )

  if (page === 'send' && child)
    return (
      <Page title={'Send to ' + child.name} back={back} go={go} flat>
        <p className="rw-note">
          Your current account balance is {money(balance)}. The money reaches {child.name}’s wallet straight away.
        </p>
        <Presets values={sendPresets} amount={amount} onPick={value => edit(setAmount, value)} />
        <form id="fm-send" className="module-panel registration-form-card" onSubmit={sendNow} noValidate>
          <label>
            Amount (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={8}
              value={amount}
              onChange={event => edit(setAmount, event.target.value)}
            />
          </label>
        </form>
        <Problem text={error} />
        <Button type="submit" form="fm-send">
          Send {amount ? money(penny(amount)) : 'money'}
        </Button>
        {dialog}
      </Page>
    )

  if (page === 'allowance' && child)
    return (
      <Page title="Allowance" back={back} go={go} flat>
        <p className="rw-note">
          A steady allowance replaces manual top-ups. It is taken from your current account on each date.
        </p>
        <Choices
          label="How often"
          options={[
            ['Weekly', 'Every week', 'Same weekday each week.'],
            ['Monthly', 'Every month', 'Same day each month.']
          ]}
          value={freq}
          onChange={value => edit(setFreq, value)}
        />
        <Presets values={allowancePresets} amount={amount} onPick={value => edit(setAmount, value)} />
        <form
          className="module-panel registration-form-card"
          onSubmit={event => {
            event.preventDefault()
            saveAllowance()
          }}
          noValidate>
          <label>
            Amount each time (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={8}
              value={amount}
              onChange={event => edit(setAmount, event.target.value)}
            />
          </label>
          <label>
            First date
            <input type="date" min={today} value={first} onChange={event => edit(setFirst, event.target.value)} />
          </label>
        </form>
        {penny(amount) > balance ? (
          <p className="rw-note">
            Your balance is {money(balance)}, less than one allowance. A run that cannot be paid is skipped and you get
            an alert.
          </p>
        ) : (
          first === today &&
          penny(amount) > 0 && (
            <p className="rw-note">The first date is today, so {money(penny(amount))} is sent as soon as you save.</p>
          )
        )}
        <Problem text={error} />
        <Button onClick={saveAllowance}>Save allowance</Button>
      </Page>
    )

  if (page === 'limits' && child)
    return (
      <Page title="Limits and blocks" back={back} go={go} flat>
        <p className="rw-note">
          These rules are checked when {child.name} pays from their Family wallet, in SKEB Family and SKEB Campus. Leave
          a limit empty for no limit.
        </p>
        <form
          className="module-panel registration-form-card"
          onSubmit={event => {
            event.preventDefault()
            saveLimits()
          }}
          noValidate>
          {[
            ['perPayment', 'For one payment (RM)'],
            ['perDay', 'Per day (RM)'],
            ['perWeek', 'Per week (RM)']
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="No limit"
                maxLength={8}
                value={limits[key]}
                onChange={event => edit(setLimits, {...limits, [key]: event.target.value})}
              />
            </label>
          ))}
        </form>
        <section className="rw-section">
          <h2>Blocked categories</h2>
          <div className="rw-chips fm-wrap" role="group" aria-label="Blocked categories">
            {categories.map(name => (
              <button
                type="button"
                key={name}
                aria-pressed={limits.blocked.includes(name)}
                onClick={() =>
                  edit(setLimits, {
                    ...limits,
                    blocked: limits.blocked.includes(name)
                      ? limits.blocked.filter(item => item !== name)
                      : [...limits.blocked, name]
                  })
                }>
                {name}
              </button>
            ))}
          </div>
        </section>
        <Problem text={error} />
        <Button onClick={saveLimits}>Save rules</Button>
      </Page>
    )

  if (page === 'unlink' && child)
    return (
      <Page title={'Remove ' + child.name + '?'} back={back} go={go} flat>
        <div className="module-panel">
          <p>
            {child.status === 'active'
              ? 'This stops the allowance and removes your limits and your view of ' +
                child.name +
                '’s payments. The money already in ' +
                child.name +
                '’s wallet stays with them.'
              : 'This removes the invite. Nothing was shared.'}
          </p>
        </div>
        <Button onClick={back}>Keep {child.name}</Button>
        <Button kind="danger" onClick={() => removeLink(child)}>
          Remove {child.name}
        </Button>
      </Page>
    )

  if (page === 'requests') {
    const answered = linked.flatMap(owner =>
      owner.requests.filter(req => req.status !== 'Pending').map(req => ({owner, req}))
    )
    return (
      <Page title="Past requests" back={goHome} go={go} flat>
        <Rows label="Past requests">
          {answered.map(({owner, req}) => (
            <Row
              key={req.id}
              icon={requestIcon(req)}
              title={owner.name + ': ' + requestTitle(req)}
              sub={fmt(req.date)}
              chip={req.status}
              tone={req.status === 'Approved' ? 'ok' : 'open'}
            />
          ))}
        </Rows>
      </Page>
    )
  }

  if (page === 'child' && child) {
    const [, label] = statusChip(child)
    const missed = child.missedRuns || []
    const active = child.status === 'active'
    const since = period === 'This week' ? weekStart(today) : period === 'This month' ? monthStart(today) : '0000-00-00'
    const list = child.records.filter(entry => entry.date >= since)
    const remove = (
      <button
        type="button"
        className="text-button fm-link fm-danger"
        onClick={() => {
          setError('')
          setPage('unlink')
        }}>
        Remove {child.name}
      </button>
    )
    if (!active)
      return (
        <Page title={child.name} back={goHome} go={go} flat>
          <div className="module-panel">
            {child.status === 'declined' ? (
              <p>
                {child.name} declined the invite. Nothing is shared. Remove it, then add {child.name} again to send a
                new one.
              </p>
            ) : (
              <p>{child.name} has not accepted yet. Nothing is shared and no control is active.</p>
            )}
          </div>
          {child.status === 'pending' && <Invite child={child} />}
          {remove}
        </Page>
      )
    return (
      <Page title={child.name} back={goHome} go={go}>
        <div className="balance-card fm-card" role="group" aria-label={child.name + '’s wallet'}>
          <small>Wallet</small>
          <span className="balance-number">{money(child.balance)}</span>
          <p>{allowanceText(child)}</p>
        </div>
        <div className="fm-two">
          <Button onClick={() => openSend('')}>Send money</Button>
          <Button kind="secondary" onClick={openAllowance}>
            {child.allowance ? 'Edit allowance' : 'Set allowance'}
          </Button>
        </div>
        <div className="segments" role="group" aria-label="Sections">
          {tabs.map(name => (
            <button type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>

        {tab === 'Overview' && (
          <>
            {child.requests.filter(req => req.status === 'Pending').map(req => requestCard({child, req}))}
            <Problem text={error} />
            {missed.length > 0 && (
              <div className="module-panel fm-req fm-ask" role="alert">
                <strong>Allowance missed</strong>
                <small>Not enough money on {missed.map(fmt).join(', ')}.</small>
                <div className="fm-two">
                  <Button onClick={() => openSend(((child.allowance?.amount || 0) / 100).toFixed(2))}>
                    Send it now
                  </Button>
                  <Button kind="secondary" onClick={() => setChild(child.id, {missedRuns: []})}>
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
            <section className="rw-section">
              <h2>Spent this month</h2>
              <p className="fm-total">{money(spentSince(child.records, monthStart(today)))}</p>
            </section>
            <section className="rw-section">
              <h2>Latest</h2>
              {child.records.length > 0 ? (
                <Rows label="Latest">
                  {child.records.slice(0, 3).map(entry => (
                    <Txn key={entry.id} entry={entry} />
                  ))}
                </Rows>
              ) : (
                <p className="rw-note">No payments yet.</p>
              )}
            </section>
          </>
        )}

        {tab === 'Activity' && (
          <>
            <div className="rw-chips" role="group" aria-label="Period">
              {['This week', 'This month', 'All'].map(name => (
                <button type="button" key={name} aria-pressed={period === name} onClick={() => setPeriod(name)}>
                  {name}
                </button>
              ))}
            </div>
            <section className="rw-section">
              <h2>By category</h2>
              <Bars rows={categoryTotals(child.records, since)} />
            </section>
            <section className="rw-section">
              <h2>Transactions</h2>
              {list.length > 0 ? (
                <Rows label="Transactions">
                  {list.map(entry => (
                    <Txn key={entry.id} entry={entry} />
                  ))}
                </Rows>
              ) : (
                <p className="rw-note">Nothing in this period.</p>
              )}
            </section>
          </>
        )}

        {tab === 'Rules' && (
          <>
            <Limits child={child} today={today} />
            <Button kind="secondary" onClick={openLimits}>
              Edit rules
            </Button>
            <FlowDetails
              rows={[
                ['Status', label],
                ['Linked since', child.consentAt ? fmt(child.consentAt) : '—']
              ]}
            />
            {child.allowance && (
              <Button kind="secondary" onClick={toggleAllowance}>
                {child.allowance.active ? 'Pause the allowance' : 'Resume the allowance'}
              </Button>
            )}
            {remove}
          </>
        )}
        {dialog}
      </Page>
    )
  }

  const waiting = pending.filter(({req}) => req.status === 'Pending')
  const hasAnswered = linked.some(entry => entry.requests.some(req => req.status !== 'Pending'))
  return (
    <Page title="SKEB Family" go={go} flat>
      {waiting.map(requestCard)}
      <Problem text={error} />
      {linked.map(entry => {
        const [tone, label] = statusChip(entry)
        const active = entry.status === 'active'
        return (
          <button type="button" className="fm-child" key={entry.id} onClick={() => openChild(entry.id)}>
            <span className="fm-child-top">
              <span className="fm-avatar" aria-hidden="true">
                {entry.name.slice(0, 1).toUpperCase()}
              </span>
              <strong>{entry.name}</strong>
              {active ? (
                <b>{money(entry.balance)}</b>
              ) : (
                <span className="fm-chip" data-tone={tone}>
                  {label}
                </span>
              )}
            </span>
            {active ? (
              <>
                {entry.policy.perDay && (
                  <span className="fm-meter" aria-hidden="true">
                    <i
                      style={{
                        width: Math.min(100, (spentSince(entry.records, today) / entry.policy.perDay) * 100) + '%'
                      }}
                    />
                  </span>
                )}
                {entry.policy.perDay && (
                  <small>
                    {money(spentSince(entry.records, today))} of {money(entry.policy.perDay)} spent today
                  </small>
                )}
                <small>{money(spentSince(entry.records, monthStart(today)))} spent this month</small>
                <small>{allowanceText(entry)}</small>
              </>
            ) : (
              <small>Invite code {entry.invite}</small>
            )}
          </button>
        )
      })}
      {linked.length === 0 && <FamilyWalletArt />}
      <Button
        kind={linked.length ? 'secondary' : 'primary'}
        onClick={() => {
          setError('')
          setPage('add')
        }}>
        Add a child
      </Button>
      {hasAnswered && (
        <button
          type="button"
          className="text-button fm-link"
          onClick={() => {
            setError('')
            setPage('requests')
          }}>
          Past requests
        </button>
      )}
      {linked.length === 0 && (
        <section className="rw-section">
          <h2>How it works</h2>
          <Rows label="How it works">
            {[
              ['Link', 'Invite your child. They see what is shared and choose to accept.'],
              ['Fund', 'Send money now or set a weekly or monthly allowance.'],
              ['Guide', 'Set limits and block categories for payments from their wallet.'],
              ['Decide', 'Your child can ask for more. You approve or decline.']
            ].map(([title, text], index) => (
              <Row key={title} icon={['scan', 'cashback', 'shield', 'check'][index]} title={title} sub={text} />
            ))}
          </Rows>
        </section>
      )}
      {dialog}
    </Page>
  )
}
