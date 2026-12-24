import {alertsOn} from '../../features/profile/alerts'
import {processPayment} from '../../lib/processPayment'
import {useEffect, useState} from 'react'
import {canPay} from '../../lib/payments'
import {Button, Icon} from '../../components/ui'
import {FlowDetails} from '../../components/FeatureFlow'
import {Page} from '../market/parts'
import {GiveArt} from './art'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../../features/profile/profileDemo'
import {money, parseAmount} from '../../lib/demo'
import {
  causesFor,
  featuredCampaign,
  giftTypes,
  givingSummary,
  islamicKey,
  islamicStart,
  nextRun,
  presets,
  raisedOf,
  ramadanStarts
} from './data'
import {Eligibility} from './Eligibility'
/* The PDF library is large, so it loads only when a PDF is asked for. */
const downloadFundRecord = (cause, ledger) => import('./statement').then(pdf => pdf.downloadFundRecord(cause, ledger))
const downloadGivingStatement = (summary, year) =>
  import('./statement').then(pdf => pdf.downloadGivingStatement(summary, year))
import {causeById, causeByName, ledgerOf, storyOf, typeOfCause} from './funds'
import {FundArticle, FundPage, FundRecord, GiftTrail, GiftsList} from './FundViews'
import {articleOf} from './articles'
import {Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import '../market/Market.css'
import './Islamic.css'
import {Highlights} from './Highlights'

/* SKEB Islamic: every kind of giving in one place. Zakat keeps its own screens; this module links to them.
   List, progress and card styles (rw-*) come from Rewards.css, which loads with the app. */

/* a receipt can ask this screen to open on one gift's trail */
const trackKey = 'skeb-track-gift'
const percent = (raised, goal) => Math.min(100, Math.round((raised / goal) * 100))

function Progress({cause, store}) {
  if (!cause.goal) return null
  const raised = raisedOf(cause, store)
  return (
    <div className="isl-progress">
      <div
        className="rw-bar"
        role="progressbar"
        aria-valuenow={percent(raised, cause.goal)}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label={cause.name + ' progress'}>
        <i style={{width: percent(raised, cause.goal) + '%'}} />
      </div>
      <small>
        {money(raised)} of {money(cause.goal)}
        {cause.ends ? ' · ends ' + cause.ends : ''}
      </small>
    </div>
  )
}

export function Islamic({go, records = [], balance = 0, onGive}) {
  const [tracked, setTracked] = useState(() => sessionStorage.getItem(trackKey) || '')
  const [fromReceipt] = useState(() => Boolean(sessionStorage.getItem(trackKey)))
  useEffect(() => sessionStorage.removeItem(trackKey), [])
  const [page, setPage] = useState(() => (sessionStorage.getItem(trackKey) ? 'track' : 'home'))
  const [fundFrom, setFundFrom] = useState('pick')
  const [type, setType] = useState(null)
  const [cause, setCause] = useState(null)
  const [text, setText] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [cadence, setCadence] = useState('Monthly')
  const [error, setError] = useState('')
  const [gift, setGift] = useState(null)
  const [store, setStore] = useState(() => ({...islamicStart, ...readDemo(islamicKey, islamicStart)}))
  const [year] = useState(() => new Date().getFullYear())
  const [upcoming] = useState(() => new Date() < new Date(ramadanStarts.iso))
  const [direct, setDirect] = useState(false)
  const [query, setQuery] = useState('')
  const summary = givingSummary(records, year)
  const save = next => {
    localStorage.setItem(islamicKey, JSON.stringify(next))
    setStore(next)
  }
  const amount = cause?.price ?? parseAmount(text.trim())
  const home = () => {
    setPage('home')
    setType(null)
    setCause(null)
    setText('')
    setRecurring(false)
    setError('')
  }

  function openType(next) {
    setDirect(false)
    setQuery('')
    setType(next)
    setCause(null)
    setText('')
    setRecurring(false)
    setCadence('Monthly')
    setError('')
    setPage('pick')
  }
  function openFund(next, from) {
    setType(typeOfCause(next.id))
    setCause(next)
    setFundFrom(from)
    setDirect(false)
    setText('')
    setRecurring(false)
    setCadence('Monthly')
    setError('')
    setPage('fund')
  }
  function track(id) {
    setTracked(id)
    setError('')
    setPage('track')
  }
  const gifts = summary.items
    .concat(givingSummary(records, year - 1).items)
    .filter(item => item.type !== 'Zakat')
    .map(item => ({...item, name: item.detail || item.to, cause: causeByName(item.detail)}))
  function review(event) {
    event?.preventDefault()
    if (amount <= 0) {
      setError('Enter an amount to continue.')
      return
    }
    setError('')
    setPage('review')
  }
  function confirm() {
    {
      const check = canPay({amount, balance})
      if (!check.ok) {
        setError(check.reason)
        return
      }
    }
    const id = crypto.randomUUID()
    const entry = {id, name: cause.org, category: 'Giving', giftType: type.label, cause: cause.name, amount}
    processPayment({amount, name: cause.org}, () => {
      onGive(entry)
      const plan =
        recurring && type.recurring
          ? [
              {
                id: 'p' + crypto.randomUUID().slice(0, 8),
                type: type.label,
                cause: cause.name,
                org: cause.org,
                amount,
                cadence,
                next: nextRun(cadence),
                status: 'Active'
              }
            ]
          : []
      save({
        ...store,
        raised: {...store.raised, [cause.id]: (store.raised[cause.id] || 0) + amount},
        recurring: [...plan, ...store.recurring]
      })
      if (alertsOn()) addDemoAlert('Updates', type.label + ' received', money(amount) + ' · ' + cause.name)
      setGift({...entry, recurring: plan.length > 0, cadence})
      setPage('done')
    })
  }
  const togglePlan = id =>
    save({
      ...store,
      recurring: store.recurring.map(plan =>
        plan.id === id ? {...plan, status: plan.status === 'Active' ? 'Paused' : 'Active'} : plan
      )
    })
  const removePlan = id => save({...store, recurring: store.recurring.filter(plan => plan.id !== id)})
  const saveReferral = entry => {
    save({...store, referrals: [entry, ...store.referrals]})
    if (alertsOn()) addDemoAlert('Updates', 'Zakat referral sent', entry.reference + ' · ' + entry.state)
  }

  if (page === 'eligibility') return <Eligibility go={go} back={home} store={store} saveReferral={saveReferral} />
  const screen = (title, back, children) => (
    <Page slug="islamic" className="isl" go={go} title={title} back={back}>
      {children}
    </Page>
  )

  if (page === 'statement')
    return screen(
      'Giving statement',
      home,
      <>
        <div className="module-panel isl-total">
          <small>Total given in {year}</small>
          <strong>{money(summary.total)}</strong>
          <span>
            {summary.count} {summary.count === 1 ? 'gift' : 'gifts'}
          </span>
        </div>
        {Object.keys(summary.byType).length > 0 && (
          <FlowDetails rows={Object.entries(summary.byType).map(([label, value]) => [label, money(value)])} />
        )}
        {summary.items.length === 0 ? (
          <p className="rw-note">No gifts recorded yet this year. Your zakat and gifts will appear here.</p>
        ) : (
          <Rows label="Gifts">
            {summary.items.map(item => (
              <Row
                key={item.id}
                icon="gift"
                direction="out"
                title={item.to}
                sub={item.date + ' · ' + item.type + (item.detail ? ' · ' + item.detail : '')}
                amount={money(item.amount)}
                onClick={() => go('/receipts/' + item.id)}
              />
            ))}
          </Rows>
        )}
        <Button
          onClick={() =>
            downloadGivingStatement(summary, year).catch(() => setError('The statement could not be saved. Try again.'))
          }>
          Save as PDF
        </Button>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
      </>
    )

  const found = type
    ? causesFor(type.id).filter(item =>
        (item.name + ' ' + item.org + ' ' + item.note).toLowerCase().includes(query.trim().toLowerCase())
      )
    : []
  if (page === 'pick')
    return screen(
      type.label,
      home,
      <>
        <label className="isl-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            aria-label={'Search ' + type.label}
            placeholder="Search by name or place"
            autoComplete="off"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </label>
        <p className="rw-note">{type.blurb} The organisations shown are samples for this prototype.</p>
        <Rows label="Choose where to give">
          {found.map(item => (
            <Row
              key={item.id}
              media={<GiveArt cause={item.id} />}
              aside={<Icon name="chevron" size={16} />}
              title={item.name}
              sub={
                <>
                  {item.org}
                  <br />
                  {item.note}
                  <Progress cause={item} store={store} />
                </>
              }
              amount={item.price ? money(item.price) : ''}
              onClick={() => openFund(item, 'pick')}
            />
          ))}
        </Rows>
        {found.length === 0 && (
          <p className="rw-note" role="status">
            Nothing matches “{query.trim()}”. Try another word.
          </p>
        )}
      </>
    )

  const give = () => {
    setError('')
    setPage(type.fixed ? 'review' : 'amount')
  }
  if (page === 'article')
    return screen(
      'Read',
      () => setPage('fund'),
      <FundArticle cause={cause} article={articleOf(cause.id, type.id)} give={give} />
    )

  if (page === 'fund') {
    return screen(
      type.label,
      fundFrom === 'home' ? home : () => setPage(fundFrom),
      <FundPage
        cause={cause}
        ledger={ledgerOf(cause, records)}
        story={storyOf(cause)}
        article={articleOf(cause.id, type.id)}
        read={() => setPage('article')}
        give={give}
        openRecord={() => {
          setError('')
          setPage('record')
        }}>
        <Progress cause={cause} store={store} />
      </FundPage>
    )
  }

  if (page === 'record')
    return screen(
      'Fund record',
      () => setPage('fund'),
      <FundRecord
        cause={cause}
        ledger={ledgerOf(cause, records)}
        error={error}
        save={() =>
          downloadFundRecord(cause, ledgerOf(cause, records)).catch(() =>
            setError('The record could not be saved. Try again.')
          )
        }
      />
    )

  if (page === 'track') {
    const gift = gifts.find(item => item.id === tracked)
    return screen(
      'Your gift trail',
      fromReceipt ? () => history.back() : home,
      gift?.cause ? (
        <GiftTrail gift={gift} openFund={() => openFund(gift.cause, 'track')} />
      ) : (
        <p className="rw-note">This gift could not be found.</p>
      )
    )
  }

  if (page === 'amount')
    return screen(
      'Your gift',
      direct ? home : () => setPage('fund'),
      <>
        <h2 className="isl-ask">How much would you like to give?</h2>
        <div className="module-panel rw-delivery-item">
          <GiveArt cause={cause.id} />
          <span>
            <strong>{cause.name}</strong>
            <small>{cause.org}</small>
          </span>
        </div>
        <div className="isl-presets" role="group" aria-label="Quick amounts">
          {presets.map(value => (
            <button
              type="button"
              key={value}
              aria-pressed={amount === value}
              onClick={() => {
                setText((value / 100).toFixed(2))
                setError('')
              }}>
              {money(value).replace('.00', '')}
            </button>
          ))}
        </div>
        <form id="isl-amount" className="module-panel registration-form-card" onSubmit={review} noValidate>
          <label>
            Amount (RM)
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              maxLength={11}
              value={text}
              onChange={event => {
                setText(event.target.value)
                setError('')
              }}
            />
          </label>
          {type.recurring && (
            <>
              <label className="check">
                <input type="checkbox" checked={recurring} onChange={event => setRecurring(event.target.checked)} />{' '}
                Repeat this gift
              </label>
              {recurring && (
                <div className="isl-presets" role="group" aria-label="How often">
                  {['Weekly', 'Monthly'].map(value => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={cadence === value}
                      onClick={() => setCadence(value)}>
                      {value}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </form>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" form="isl-amount">
          Review
        </Button>
      </>
    )

  if (page === 'review')
    return screen(
      'Check your gift',
      () => setPage(type.fixed ? 'fund' : 'amount'),
      <>
        <FlowDetails
          rows={[
            ['Type', type.label],
            [type.fixed ? 'Option' : 'Cause', cause.name],
            ['Recipient', cause.org],
            ['Amount', money(amount)],
            ['Fee', 'No fee'],
            ...(recurring && type.recurring ? [['Repeats', cadence]] : []),
            ['From', 'Current account']
          ]}
        />
        <p className="rw-note">
          Your current account balance is {money(balance)}. You will get a receipt straight away.
        </p>
        {error && (
          <p className="notice passcode-error" role="alert">
            {error}
          </p>
        )}
        <Button onClick={confirm}>Confirm and give</Button>
      </>
    )

  if (page === 'done')
    return screen(
      'Thank you',
      home,
      <>
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{money(gift.amount)} given</h3>
          <p>
            {gift.giftType} to {gift.name}. May it be accepted.
          </p>
        </div>
        {gift.recurring && (
          <p className="rw-note">
            We saved this as a {gift.cadence.toLowerCase()} gift. You can pause it any time on the SKEB Islamic page.
          </p>
        )}
        <Button onClick={() => track(gift.id)}>Track this gift</Button>
        <Button kind="secondary" onClick={() => go('/receipts/' + gift.id)}>
          View receipt
        </Button>
        <Button kind="secondary" onClick={home}>
          Back to SKEB Islamic
        </Button>
      </>
    )
  const zakatPaid = records.find(item => item.category === 'Zakat')
  /* Stories at the top of the page: where money went, what is coming, what is close to its goal, and zakat. */
  const orphan = causeById('sd1'),
    library = causeById('wq2')
  const highlights = [
    {
      id: 'sd1',
      photo: 'isl-orphan',
      title: 'Where your money went',
      text: orphan.name + ': ' + money(ledgerOf(orphan, records).paid) + ' paid out',
      open: () => {
        openFund(orphan, 'home')
        setPage('record')
      }
    },
    {
      id: featuredCampaign.id,
      photo: 'isl-ramadan',
      title: upcoming ? 'Coming up: Ramadan' : 'Ramadan',
      text: featuredCampaign.name + (upcoming ? ' · from ' + ramadanStarts.label : ''),
      open: () => openFund(featuredCampaign, 'home')
    },
    {
      id: 'wq2',
      photo: 'isl-library',
      title: 'Help finish it',
      text:
        library.name +
        ': ' +
        money(raisedOf(library, store)).replace('.00', '') +
        ' of ' +
        money(library.goal).replace('.00', ''),
      open: () => openFund(library, 'home')
    }
  ]
  return (
    <div className="module-flow rw isl">
      <ModuleBanner slug="islamic" title="SKEB Islamic" go={go} picture={<Highlights slides={highlights} />} />
      <section className="isl-zakat" aria-labelledby="isl-zakat-title">
        <div className="isl-zakat-top">
          <div>
            <h2 id="isl-zakat-title">Zakat {year}</h2>
            <p className="isl-zakat-status">{summary.zakat > 0 ? money(summary.zakat) + ' paid' : 'Not paid yet'}</p>
            <p>{summary.zakat > 0 ? 'May it be accepted.' : 'Work out what is due.'}</p>
          </div>
          <span className="isl-icon isl-icon-zakat" aria-hidden="true">
            <img src="/islamic-icons/zakat.png" alt="" />
          </span>
        </div>
        {zakatPaid && summary.zakat > 0 ? (
          <>
            <button type="button" className="isl-zakat-main" onClick={() => go('/receipts/' + zakatPaid.id)}>
              View receipt
            </button>
            <button type="button" className="isl-zakat-more" onClick={() => go('/modules/zakat')}>
              Pay more zakat
            </button>
          </>
        ) : (
          <button type="button" className="isl-zakat-main" onClick={() => go('/modules/zakat')}>
            Work out my zakat
          </button>
        )}
      </section>

      <section className="rw-section">
        <h2>Ways to give</h2>
        <div className="isl-tiles">
          {giftTypes.map(item => (
            <button type="button" className="isl-tile" key={item.id} onClick={() => openType(item)}>
              <GiveArt type={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rw-section">
        <h2>My giving</h2>
        {gifts.some(item => item.cause) && (
          <GiftsList gifts={gifts.filter(item => item.cause).slice(0, 3)} track={track} />
        )}
        <Rows label="Statement">
          <Row
            icon="statement"
            title="Giving statement"
            sub={
              summary.count === 0
                ? 'Your gifts and zakat for ' + year
                : money(summary.total) +
                  ' · ' +
                  summary.count +
                  (summary.count === 1 ? ' gift' : ' gifts') +
                  ' in ' +
                  year
            }
            aside={<Icon name="chevron" size={16} />}
            onClick={() => setPage('statement')}
          />
        </Rows>
        {store.recurring.length === 0 ? (
          <p className="rw-note">To give regularly, choose Repeat this gift when you give.</p>
        ) : (
          <Rows label="Recurring gifts">
            {store.recurring.map(plan => (
              <Row
                key={plan.id}
                icon="history"
                direction="out"
                title={money(plan.amount) + ' ' + plan.cadence.toLowerCase()}
                sub={plan.type + ' · ' + plan.cause + (plan.status === 'Active' ? ' · next ' + plan.next : ' · paused')}
                aside={
                  <span className="isl-plan-actions">
                    <button type="button" className="text-button" onClick={() => togglePlan(plan.id)}>
                      {plan.status === 'Active' ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => removePlan(plan.id)}
                      aria-label={'Remove ' + plan.cause}>
                      Remove
                    </button>
                  </span>
                }
              />
            ))}
          </Rows>
        )}
        {store.recurring.length > 0 && (
          <p className="rw-note">In this prototype a saved plan does not charge your account on its own.</p>
        )}
      </section>

      <section className="rw-card isl-help">
        <strong>Need help with zakat?</strong>
        <small>Check if you may be eligible for zakat assistance, and ask the authority to contact you.</small>
        <Button kind="secondary" onClick={() => setPage('eligibility')}>
          Check eligibility
        </Button>
      </section>
    </div>
  )
}
