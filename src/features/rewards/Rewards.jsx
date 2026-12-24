import {accountEnding} from '../../lib/sampleUser.js'
import {alertsOn} from '../profile/alerts'
import {useCallback, useEffect, useState} from 'react'
import {createPortal} from 'react-dom'
import {Dropdown} from '../../components/Dropdown'
import {Button, CloseButton, Icon} from '../../components/ui'
import {FlowDetails, FlowStep} from '../../components/FeatureFlow'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../profile/profileDemo'
import {money} from '../../lib/demo'
import {
  cashbackKey,
  cashbackStart,
  drawProgress,
  loyaltyLevels,
  luckyDraw,
  memberStatus,
  rewardsKey,
  rewardsStart,
  unlockStatus
} from './rewardsData'
import {usePaymentCode} from '../../lib/paymentCodes'
import './Rewards.css'

const today = () => new Date().toLocaleDateString('en-MY', {day: 'numeric', month: 'short', year: 'numeric'})
/* A voucher is Used once a cashier has scanned it, Expired after its last valid day, otherwise Active. */
const voucherStatus = voucher =>
  voucher.used ? 'Used' : Date.parse(voucher.expires) + 864e5 <= Date.now() ? 'Expired' : 'Active'
const mineTabs = ['Active', 'Used', 'Expired']

/* ---------- Cashback ---------- */

/* Category, rate, monthly limit in sen, icon. */
const offers = [
  ['Food & drink', '5%', 1000, 'food'],
  ['Groceries', '3%', 800, 'groceries'],
  ['Transport', '3%', 600, 'transport'],
  ['Shopping', '2%', 600, 'shopping']
]
const howItWorks = [
  ['Pay with SKEB', 'Scan to pay or pay a participating merchant to earn cashback.'],
  ['Cashback is tracked', 'Each qualifying payment shows as pending, then credited the next day.'],
  ['Transfer it to your current account', 'Move your cashback balance into your current account any time.']
]

export function Cashback({onTransfer}) {
  const [page, setPage] = useState('home')
  const [all, setAll] = useState(false)
  const [header, setHeader] = useState(null)
  const anchor = useCallback(node => setHeader(node?.closest('.app')?.querySelector('.page-header') ?? null), [])
  const [data, setData] = useState(() => readDemo(cashbackKey, cashbackStart))
  const save = next => {
    localStorage.setItem(cashbackKey, JSON.stringify(next))
    setData(next)
  }
  const pending = data.activity.filter(item => item.status === 'Pending').reduce((sum, item) => sum + item.amount, 0)
  const month = data.month || cashbackStart.month

  function transfer() {
    const entry = {
      id: 'c' + crypto.randomUUID().slice(0, 8),
      title: 'Transferred to current account',
      detail: today() + ' · Cashback transfer',
      amount: -data.balance,
      status: 'Credited'
    }
    onTransfer?.(data.balance, 'Cashback')
    save({...data, balance: 0, activity: [entry, ...data.activity]})
    if (alertsOn())
      addDemoAlert('Updates', 'Cashback transferred', money(data.balance) + ' added to your current account')
    setPage('done')
  }

  if (page === 'transfer')
    return (
      <FlowStep title="Transfer cashback" back={() => setPage('home')} backLabel="Cancel">
        <FlowDetails
          rows={[
            ['Amount', money(data.balance)],
            ['To', 'Current account •••• ' + accountEnding],
            ['Fee', 'No fee']
          ]}
        />
        <p className="rw-note">Your cashback is added to your current account balance straight away.</p>
        <Button onClick={transfer}>Confirm transfer</Button>
      </FlowStep>
    )

  if (page === 'done')
    return (
      <FlowStep title="Cashback transferred">
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>Transfer complete</h3>
          <p>It has been added to your current account. Your cashback balance is now {money(data.balance)}.</p>
        </div>
        <Button onClick={() => setPage('home')}>Done</Button>
      </FlowStep>
    )

  if (page === 'how')
    return (
      <FlowStep title="How cashback works" back={() => setPage('home')} backLabel="Back to cashback">
        <div className="rw-list">
          {howItWorks.map(([title, text], index) => (
            <div className="rw-item" key={title}>
              <span className="rw-step">{index + 1}</span>
              <span>
                <strong>{title}</strong>
                <small>{text}</small>
              </span>
            </div>
          ))}
        </div>
        <p className="rw-note">Rates, limits, merchants and this month’s figures are samples for this demo.</p>
      </FlowStep>
    )

  return (
    <div className="module-flow rw" ref={anchor}>
      {header &&
        createPortal(
          <button
            type="button"
            className="icon-button cb-info"
            aria-label="How cashback works"
            onClick={() => setPage('how')}>
            <Icon name="help" size={20} />
          </button>,
          header
        )}
      <section className="rw-hero" aria-label="Cashback balance">
        <small>Available to transfer</small>
        <strong className="rw-hero-value">{money(data.balance)}</strong>
        <dl className="cb-stats">
          <div>
            <dt>Pending</dt>
            <dd>{money(pending)}</dd>
          </div>
          <div>
            <dt>Earned so far</dt>
            <dd>{money(data.lifetime)}</dd>
          </div>
        </dl>
        <Button disabled={data.balance <= 0} onClick={() => setPage('transfer')}>
          Transfer to current account
        </Button>
      </section>
      <section className="rw-section">
        <h2>This month</h2>
        <div className="rw-list">
          {offers.map(([name, rate, limit, icon]) => {
            const earned = Math.min(month[name] || 0, limit)
            return (
              <div className="cb-way" key={name}>
                <span className="module-icon" style={{'--size': '44px'}}>
                  <img src={'/cashback-icons/' + icon + '.png'} alt="" />
                </span>
                <div>
                  <strong>
                    {name} · {rate}
                  </strong>
                  <small>
                    {money(earned)} of {money(limit)}
                  </small>
                  <progress aria-label={name + ' cashback used this month'} value={earned} max={limit} />
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <section className="rw-section">
        <div className="row">
          <h2>Recent</h2>
          {data.activity.length > 3 && (
            <button type="button" className="text-button" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Show less' : 'See all'}
            </button>
          )}
        </div>
        <div className="rw-list">
          {data.activity.slice(0, all ? undefined : 3).map(item => (
            <div className="rw-item" key={item.id}>
              <span>
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
              </span>
              <span className="rw-amount">
                <b className={item.amount < 0 ? 'rw-neg' : 'rw-pos'}>
                  {item.amount < 0 ? '-' : '+'}
                  {money(Math.abs(item.amount))}
                </b>
                {item.status !== 'Credited' && <small>{item.status}</small>}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

/* ---------- Rewards ---------- */

const catalogue = [
  {
    id: 'r1',
    art: 'tote',
    title: 'Tote bag',
    brand: 'SKEB Rewards',
    note: 'Canvas tote with the SKEB logo',
    level: 'Bronze',
    category: 'Everyday',
    hot: true,
    icon: 'bag',
    terms: 'Canvas, 38 x 42 cm. Colour may vary.'
  },
  {
    id: 'r2',
    art: 'umbrella',
    title: 'Compact umbrella',
    brand: 'SKEB Rewards',
    note: 'Auto-open and windproof',
    level: 'Silver',
    category: 'Everyday',
    icon: 'umbrella',
    terms: 'Foldable 21-inch umbrella. Colour may vary.'
  },
  {
    id: 'r5',
    art: 'mug',
    title: 'Travel mug',
    brand: 'SKEB Rewards',
    note: 'Keeps drinks hot for 6 hours',
    level: 'Silver',
    category: 'Drinkware',
    icon: 'cup',
    terms: '350 ml stainless steel with a leak-proof lid.'
  },
  {
    id: 'r3',
    art: 'flask',
    title: 'Thermos flask',
    brand: 'SKEB Rewards',
    note: 'Stainless steel, 500 ml',
    level: 'Gold',
    category: 'Drinkware',
    hot: true,
    icon: 'cup',
    terms: 'Double-wall vacuum flask. Keeps drinks hot or cold for 12 hours.'
  },
  {
    id: 'r4',
    art: 'lunchbox',
    title: 'Lunch box set',
    brand: 'SKEB Rewards',
    note: 'Leak-proof, two compartments',
    level: 'Gold',
    category: 'Everyday',
    icon: 'bag',
    terms: 'Microwave-safe lunch box with cutlery set.'
  },
  {
    id: 'r7',
    art: 'weekender',
    title: 'Weekender bag',
    brand: 'SKEB Rewards',
    note: 'Water-resistant travel bag',
    level: 'Diamond',
    category: 'Gadgets',
    icon: 'bag',
    terms: '35-litre duffel with shoe compartment. Colour may vary.'
  },
  {
    id: 'v1',
    art: 'coffee',
    kind: 'voucher',
    title: 'RM 5 coffee voucher',
    brand: 'Kedai Kopi Seri',
    note: 'Any hot or cold drink',
    level: 'Bronze',
    category: 'Voucher',
    hot: true,
    icon: 'cup',
    terms: 'Valid for any hot or cold drink. One voucher per order.'
  },
  {
    id: 'v2',
    art: 'transit',
    kind: 'voucher',
    title: 'RM 5 transit credit',
    brand: 'Rapid KL',
    note: 'Added to your travel card',
    level: 'Bronze',
    category: 'Voucher',
    icon: 'bus',
    terms: 'Credit is added to a linked travel card within 24 hours.'
  },
  {
    id: 'v3',
    art: 'meal',
    kind: 'voucher',
    title: 'RM 10 meal voucher',
    brand: 'Warung Nusantara',
    note: 'Dine-in and takeaway',
    level: 'Silver',
    category: 'Voucher',
    icon: 'cup',
    terms: 'Valid for dine-in and takeaway. Not valid with other offers.'
  },
  {
    id: 'v4',
    art: 'books',
    kind: 'voucher',
    title: 'RM 10 bookshop voucher',
    brand: 'Campus Bookshop',
    note: 'Books and stationery',
    level: 'Silver',
    category: 'Voucher',
    icon: 'book',
    terms: 'Valid on books and stationery in store and online.'
  },
  {
    id: 'v5',
    art: 'streaming',
    kind: 'voucher',
    title: '1 month streaming',
    brand: 'Layar Plus',
    note: 'For new subscribers',
    level: 'Silver',
    category: 'Voucher',
    icon: 'ticket',
    terms: 'For new subscribers only. Renews at the standard price.'
  },
  {
    id: 'v6',
    art: 'grocery',
    kind: 'voucher',
    title: 'RM 15 grocery voucher',
    brand: 'Segar Mart',
    note: 'Minimum spend RM 40',
    level: 'Gold',
    category: 'Voucher',
    icon: 'cart',
    terms: 'Minimum spend RM 40. Not valid on selected items.'
  },
  {
    id: 'v7',
    art: 'cinema',
    kind: 'voucher',
    title: 'Cinema ticket',
    brand: 'Panggung Bintang',
    note: 'One standard ticket',
    level: 'Gold',
    category: 'Voucher',
    icon: 'ticket',
    terms: 'One standard ticket, Monday to Thursday.'
  },
  {
    id: 'v8',
    art: 'fuel',
    kind: 'voucher',
    title: 'RM 20 fuel voucher',
    brand: 'Petro Jaya',
    note: 'At participating stations',
    level: 'Platinum',
    category: 'Voucher',
    icon: 'bolt',
    terms: 'Valid at participating stations. Cannot be exchanged for cash.'
  },
  {
    id: 'r6',
    art: 'powerbank',
    title: 'Power bank',
    brand: 'SKEB Rewards',
    note: '10,000 mAh, fast charging',
    level: 'Platinum',
    category: 'Gadgets',
    icon: 'bolt',
    terms: 'Comes with a charging cable. One-year warranty from the supplier.'
  }
]
const picture = (name, size) => (
  <img
    className="rw-pic"
    src={'/rewards/' + name + (name === 'lock' ? '.png' : '.webp')}
    width={size}
    height={size}
    alt=""
  />
)
const categories = ['All', 'Voucher', 'Drinkware', 'Everyday', 'Gadgets']
const isVoucher = item => item.kind === 'voucher'
const states = [
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Penang',
  'Perak',
  'Perlis',
  'Sabah',
  'Sarawak',
  'Selangor',
  'Terengganu',
  'W.P. Kuala Lumpur',
  'W.P. Labuan',
  'W.P. Putrajaya'
]
const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's')
const tierColours = {
  Bronze: ['#7d4a1e', '#a8662c'],
  Silver: ['#4a5872', '#667594'],
  Gold: ['#765300', '#946c00'],
  Platinum: ['#2f4d78', '#4a6d9e'],
  Diamond: ['#0f5791', '#1a77b5']
}
const rm = sen => 'RM ' + (sen / 100).toLocaleString('en-MY', {maximumFractionDigits: 0})

export function Rewards({go, records = []}) {
  const [tab, setTab] = useState(() => {
    const wanted = sessionStorage.getItem('rw-tab')
    sessionStorage.removeItem('rw-tab')
    return wanted || 'Discover'
  })
  const [category, setCategory] = useState('All')
  const [mineTab, setMineTab] = useState('Active')
  const [search, setSearch] = useState('')
  const [sheet, setSheet] = useState(() => {
    const id = sessionStorage.getItem('rw-open')
    return id && id !== 'draw' ? {kind: 'reward', id} : null
  })
  // A Home highlight can open one reward, or jump to the lucky draw.
  useEffect(() => {
    const wanted = sessionStorage.getItem('rw-open')
    if (!wanted) return
    const timer = setTimeout(() => {
      sessionStorage.removeItem('rw-open')
      if (wanted === 'draw') document.querySelector('.rw-draw')?.scrollIntoView({block: 'center'})
    }, 500)
    return () => clearTimeout(timer)
  }, [])
  const [previewTier, setPreviewTier] = useState(null)
  const [data, setData] = useState(() => readDemo(rewardsKey, rewardsStart))
  const save = next => {
    localStorage.setItem(rewardsKey, JSON.stringify(next))
    setData(next)
  }
  const status = memberStatus(data, records)
  const {months, spend: totalSpend, levelIndex} = status
  const level = loyaltyLevels[levelIndex][0]
  const nextLevel = loyaltyLevels[levelIndex + 1]
  const levelProgress = nextLevel
    ? Math.round(((totalSpend - loyaltyLevels[levelIndex][1]) / (nextLevel[1] - loyaltyLevels[levelIndex][1])) * 100)
    : 100
  const draw = drawProgress(records)
  const entries =
    (draw.spend >= luckyDraw.spendTarget ? 1 : 0) + (draw.transactions >= luckyDraw.transactionTarget ? 1 : 0)
  const entryNumbers = data.draws?.[draw.key] || []
  const remainingEntries = entries - entryNumbers.length
  const spendLeft = Math.max(0, luckyDraw.spendTarget - draw.spend)
  const transactionsLeft = Math.max(0, luckyDraw.transactionTarget - draw.transactions)
  const active = sheet?.kind === 'reward' ? catalogue.find(item => item.id === sheet.id) : null
  const voucher = sheet?.kind === 'voucher' ? data.mine.find(item => item.id === sheet.id) : null
  const voucherReward = voucher ? catalogue.find(item => item.id === voucher.rewardId) : null
  const query = search.trim().toLowerCase()
  const shown = catalogue.filter(
    item =>
      (category === 'All' || item.category === category) &&
      (!query || (item.title + ' ' + item.note).toLowerCase().includes(query))
  )
  const unlock = item => unlockStatus(item.level, status)
  const isLocked = item => unlock(item).locked
  const claimOf = item => data.mine.find(entry => entry.rewardId === item.id)
  const isClaimed = item => Boolean(claimOf(item))
  const isExpired = item => isClaimed(item) && voucherStatus(claimOf(item)) === 'Expired'
  const claimable = item => !isClaimed(item) && !isLocked(item)
  const order = item => (claimable(item) ? 0 : isClaimed(item) ? 3 : unlock(item).levelLocked ? 2 : 1)

  function claim() {
    if (!active || isLocked(active) || isClaimed(active)) return
    const code = 'SKEB-' + crypto.randomUUID().slice(0, 8).toUpperCase()
    const entry = {
      id: code,
      rewardId: active.id,
      title: active.title,
      brand: active.brand,
      code,
      expires: '31 Mar 2027',
      redeemed: today()
    }
    save({
      ...data,
      mine: [entry, ...data.mine],
      history: [
        {id: 'h' + crypto.randomUUID().slice(0, 8), title: 'Claimed ' + active.title, detail: today(), tag: 'Claimed'},
        ...data.history
      ]
    })
    if (alertsOn()) addDemoAlert('Updates', 'Reward claimed', active.title + ' · ' + code)
    setSheet({kind: 'voucher', id: code, fresh: true})
  }
  function participate() {
    if (remainingEntries <= 0) return
    const next = data.drawNext ?? 412
    const number = 'LD-' + String(next).padStart(6, '0')
    save({
      ...data,
      drawNext: next + 1,
      draws: {...data.draws, [draw.key]: [...entryNumbers, number]},
      history: [
        {
          id: 'h' + crypto.randomUUID().slice(0, 8),
          title: 'Lucky draw entry ' + number,
          detail: draw.name,
          tag: 'Draw entry'
        },
        ...data.history
      ]
    })
    if (alertsOn()) addDemoAlert('Updates', 'Lucky draw entry confirmed', number + ' · ' + draw.name)
  }
  const openReward = id => setSheet({kind: 'reward', id})
  const openVoucher = id => setSheet({kind: 'voucher', id})
  const closeSheet = () => setSheet(null)
  const itemTag = item => {
    if (isClaimed(item)) return isExpired(item) ? 'Expired' : 'Claimed'
    const state = unlock(item)
    return state.levelLocked
      ? 'Needs ' + item.level
      : state.waitMonths > 0
        ? 'Claim in ' + plural(state.waitMonths, 'month')
        : 'Available'
  }
  const lockNote = item => {
    const state = unlock(item)
    if (state.levelLocked)
      return (
        'Spend ' +
        rm(state.spendLeft) +
        ' more in transactions to reach ' +
        item.level +
        '.' +
        (state.waitMonths > 0
          ? ' You can claim it after ' + plural(loyaltyLevels[state.rank][2], 'month') + ' as a member.'
          : '')
      )
    return state.waitMonths > 0
      ? item.level +
          ' rewards can be claimed after ' +
          plural(loyaltyLevels[state.rank][2], 'month') +
          ' as a member. ' +
          plural(state.waitMonths, 'more month') +
          ' to go.'
      : ''
  }
  const lockLabel = item => {
    const state = unlock(item)
    return state.levelLocked ? 'Reach ' + item.level + ' to unlock' : 'Claim in ' + plural(state.waitMonths, 'month')
  }

  return (
    <div className="module-flow rw">
      <section className="rw-hero" aria-label="Loyalty level">
        <small>Your loyalty level</small>
        <strong className="rw-hero-value">
          <span
            className="rw-level-pill"
            style={{background: `linear-gradient(135deg,${tierColours[level][0]},${tierColours[level][1]})`}}>
            {level}
          </span>{' '}
          <span>member</span>
        </strong>
        <span className="rw-hero-sub">
          Total transactions {money(totalSpend)} · member for {plural(months, 'month')}
        </span>
        <div
          className="rw-bar rw-bar-light"
          role="progressbar"
          aria-valuenow={levelProgress}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Progress to next level">
          <i style={{width: levelProgress + '%'}} />
        </div>
        <span className="rw-hero-sub">
          {nextLevel
            ? money(Math.max(0, nextLevel[1] - totalSpend)) + ' more in transactions to reach ' + nextLevel[0]
            : 'You have reached the top level.'}
        </span>
        <Button
          onClick={() => {
            setTab('Discover')
            document.getElementById('rw-catalogue')?.scrollIntoView({behavior: 'smooth'})
          }}>
          Claim a reward
        </Button>
      </section>
      <label className="rw-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search rewards"
          aria-label="Search rewards"
        />
      </label>
      <div className="segments" role="group" aria-label="Rewards sections">
        {['Discover', 'My rewards', 'History'].map(name => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 'Discover' && (
        <>
          <section className="rw-section" id="rw-catalogue">
            <h2>Rewards</h2>
            <div className="rw-chips" role="group" aria-label="Reward categories">
              {categories.map(name => (
                <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>
                  {name}
                </button>
              ))}
            </div>
            {shown.length === 0 ? (
              <p className="rw-note">No rewards match your search.</p>
            ) : (
              <div className="rw-grid">
                {[...shown]
                  .sort((a, b) => order(a) - order(b))
                  .map(item => (
                    <button
                      key={item.id}
                      className="rw-reward"
                      data-state={claimable(item) ? 'open' : isClaimed(item) ? 'claimed' : 'locked'}
                      onClick={() => openReward(item.id)}>
                      <span className="rw-art">
                        {picture(item.art, 96)}
                        {!isClaimed(item) && isLocked(item) && <span className="rw-lock">{picture('lock', 22)}</span>}
                      </span>
                      <strong>{item.title}</strong>
                      <small>{item.note}</small>
                      <b className={isLocked(item) || isClaimed(item) ? 'rw-low' : ''}>{itemTag(item)}</b>
                    </button>
                  ))}
              </div>
            )}
          </section>
          {!query && category === 'All' && (
            <section className="rw-card rw-draw" aria-label="Lucky draw">
              <div className="rw-draw-top">
                <img src="/rewards/draw-gift.webp" width="72" height="72" alt="" />
                <div className="rw-draw-head">
                  <strong>Win RM 1,000 this month</strong>
                  <small>Draw on {draw.date}</small>
                  <small role="status">
                    {entryNumbers.length > 0
                      ? 'You are in · ' + entryNumbers.join(', ')
                      : entries > 0
                        ? 'You qualify. Enter now.'
                        : 'Spend ' +
                          money(spendLeft) +
                          ' more, or make ' +
                          transactionsLeft +
                          ' more payments or transfers.'}
                  </small>
                </div>
              </div>
              {remainingEntries > 0 && (
                <Button onClick={participate}>
                  {entryNumbers.length === 0 ? 'Enter the draw' : 'Add your extra entry'}
                </Button>
              )}
              <details className="rw-how">
                <summary>Prizes and how to enter</summary>
                <ul className="rw-prize-list" aria-label="Prizes">
                  {luckyDraw.prizes.map(prize => (
                    <li key={prize}>{prize}</li>
                  ))}
                </ul>
                <small>Reach either target this month. Each target you reach earns one entry.</small>
                {[
                  [
                    'Spending',
                    money(Math.min(draw.spend, luckyDraw.spendTarget)) + ' of ' + money(luckyDraw.spendTarget),
                    draw.spend / luckyDraw.spendTarget
                  ],
                  [
                    'Transactions',
                    Math.min(draw.transactions, luckyDraw.transactionTarget) + ' of ' + luckyDraw.transactionTarget,
                    draw.transactions / luckyDraw.transactionTarget
                  ]
                ].map(([label, text, ratio]) => (
                  <div className="rw-draw-row" key={label}>
                    <div className="rw-row">
                      <span>{label}</span>
                      <strong>
                        {text}
                        {ratio >= 1 ? ' ✓' : ''}
                      </strong>
                    </div>
                    <div
                      className="rw-bar"
                      role="progressbar"
                      aria-valuenow={Math.min(100, Math.round(ratio * 100))}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-label={label + ' progress'}>
                      <i style={{width: Math.min(100, Math.round(ratio * 100)) + '%'}} />
                    </div>
                  </div>
                ))}
              </details>
            </section>
          )}
          {!query && category === 'All' && (
            <section className="rw-section" aria-label="Loyalty levels">
              <h2>Your milestones</h2>
              <div className="rw-tiers" role="group" aria-label="Preview a level">
                {loyaltyLevels.map(([name, minimum, claimMonths], index) => {
                  const state = index < levelIndex ? 'Reached' : index === levelIndex ? 'Current' : 'Locked'
                  return (
                    <button
                      key={name}
                      className="rw-tier"
                      data-state={state}
                      aria-haspopup="dialog"
                      style={{background: `linear-gradient(145deg,${tierColours[name][0]},${tierColours[name][1]})`}}
                      onClick={() => setPreviewTier(index)}>
                      <small>{minimum === 0 ? 'Start' : rm(minimum) + '+'}</small>
                      <strong>{name}</strong>
                      <small>{claimMonths === 0 ? 'No waiting' : plural(claimMonths, 'month') + ' member'}</small>
                      <span className="rw-tier-pill">{state === 'Current' ? 'Your level' : state}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
      {tab === 'My rewards' && (
        <>
          <div className="rw-chips" role="group" aria-label="Reward status">
            {mineTabs.map(name => (
              <button key={name} aria-pressed={mineTab === name} onClick={() => setMineTab(name)}>
                {name} ({data.mine.filter(item => voucherStatus(item) === name).length})
              </button>
            ))}
          </div>
          {(() => {
            const items = data.mine.filter(item => voucherStatus(item) === mineTab)
            if (items.length === 0)
              return data.mine.length === 0 ? (
                <div className="module-panel rw-empty">
                  <img src="/rewards/empty-box.webp" width="160" height="88" alt="" />
                  <h3>No rewards yet</h3>
                  <p>Rewards you claim will appear here with their codes.</p>
                  <Button onClick={() => setTab('Discover')}>Browse rewards</Button>
                </div>
              ) : (
                <div className="module-panel rw-empty">
                  <img src="/rewards/empty-box.webp" width="160" height="88" alt="" />
                  <h3>No {mineTab.toLowerCase()} rewards</h3>
                  <p>
                    {mineTab === 'Active'
                      ? 'Rewards you can still collect will appear here.'
                      : mineTab === 'Used'
                        ? 'Rewards a cashier has scanned will appear here.'
                        : 'Rewards past their valid date will appear here.'}
                  </p>
                </div>
              )
            return (
              <div className="rw-list">
                {items.map(item => {
                  const status = voucherStatus(item)
                  return (
                    <button className="rw-item rw-item-button" key={item.id} onClick={() => openVoucher(item.id)}>
                      <span>
                        <strong>{item.title}</strong>
                        <small>
                          {item.delivery
                            ? 'Delivery to ' + item.delivery.city + ' · Processing'
                            : status === 'Used'
                              ? 'Used on ' + item.used
                              : status === 'Expired'
                                ? 'Expired on ' + item.expires
                                : item.brand + ' · Valid until ' + item.expires}
                        </small>
                      </span>
                      <span className={status === 'Active' ? 'rw-code-small' : 'rw-code-small rw-used'}>
                        {status === 'Active' ? (item.delivery ? 'Delivery' : 'View') : status}
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })()}
        </>
      )}
      {tab === 'History' && (
        <div className="rw-list">
          {data.history.map(item => (
            <div className="rw-item" key={item.id}>
              <span>
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
              </span>
              <span className="rw-code-small rw-used">{item.tag}</span>
            </div>
          ))}
        </div>
      )}
      {previewTier !== null && (
        <TierSheet
          index={previewTier}
          levelIndex={levelIndex}
          spend={totalSpend}
          items={catalogue.filter(item => item.level === loyaltyLevels[previewTier][0])}
          onClose={() => setPreviewTier(null)}
        />
      )}
      {(active || voucher) && (
        <RewardSheet
          reward={active || voucherReward}
          voucher={voucher}
          status={voucher ? voucherStatus(voucher) : 'Active'}
          fresh={sheet.fresh}
          level={level}
          locked={active ? isLocked(active) : false}
          lockNote={active ? lockNote(active) : ''}
          lockLabel={active ? lockLabel(active) : ''}
          claimed={active ? isClaimed(active) : false}
          expired={active ? isExpired(active) : false}
          onClose={closeSheet}
          onClaim={claim}
          onDeliver={() => go('/rewards/delivery/' + active.id)}
          onMine={() => {
            setTab('My rewards')
            setMineTab('Active')
            closeSheet()
          }}
        />
      )}
    </div>
  )
}

function RewardSheet({
  reward,
  voucher,
  status,
  fresh,
  level,
  locked,
  lockNote,
  lockLabel,
  claimed,
  expired,
  onClose,
  onClaim,
  onDeliver,
  onMine
}) {
  const codes = usePaymentCode(
    voucher && !voucher.delivery ? voucher.code : '',
    voucher && !voucher.delivery ? voucher.code : ''
  )
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  if (!reward) return null
  const merchant = isVoucher(reward)
  const terms = merchant
    ? [
        reward.terms,
        'Use at ' + reward.brand + '. Valid until ' + (voucher?.expires || '31 Mar 2027') + '.',
        'One claim per member for each voucher.',
        'Cannot be exchanged for cash.'
      ]
    : [
        reward.terms,
        'Collect at the SKEB rewards counter, or choose delivery to your address.',
        'One claim per member for each item, while stocks last.',
        'Cannot be exchanged for cash.'
      ]
  const where = merchant ? 'at ' + reward.brand : 'at the SKEB rewards counter'
  return (
    <div className="rw-backdrop" onClick={onClose}>
      <div
        className="rw-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={reward.title}
        onClick={event => event.stopPropagation()}>
        <CloseButton className="rw-sheet-close" onClick={onClose} />
        <div className="rw-banner rw-banner-blue">
          <span className="rw-banner-icon">{picture(reward.art, 76)}</span>
          <h2>{reward.title}</h2>
          <small>{reward.note}</small>
        </div>
        <div className="rw-sheet-body">
          <p className="rw-note">
            {reward.category} · {reward.level} level reward
          </p>
          {voucher && voucher.delivery ? (
            <div className="rw-voucher">
              <small>{fresh ? 'Delivery confirmed. We will send it to this address.' : 'Delivery order'}</small>
              <strong className="rw-code">{voucher.code}</strong>
              <span className="rw-status-badge">Processing</span>
              <small>Arrives in 5 to 7 working days</small>
              <div className="rw-address">
                <strong>{voucher.delivery.name}</strong>
                <span>{voucher.delivery.phone}</span>
                <span>{[voucher.delivery.line1, voucher.delivery.line2].filter(Boolean).join(', ')}</span>
                <span>
                  {voucher.delivery.postcode} {voucher.delivery.city}, {voucher.delivery.state}
                </span>
              </div>
            </div>
          ) : voucher ? (
            <div className={status === 'Active' ? 'rw-voucher' : 'rw-voucher rw-voucher-off'}>
              <small>
                {status === 'Used'
                  ? 'Used on ' + voucher.used + '. This voucher can no longer be scanned.'
                  : status === 'Expired'
                    ? 'Expired on ' + voucher.expires + '. This voucher can no longer be scanned.'
                    : fresh
                      ? 'Reward claimed. Show these codes to the cashier ' + where + '.'
                      : 'Show these codes to the cashier ' + where + '.'}
              </small>
              <div
                className="rw-codes"
                aria-label={
                  status === 'Active' ? 'Voucher codes for the cashier to scan' : 'Voucher codes, no longer valid'
                }>
                {codes?.image && (
                  <img
                    className="rw-qr"
                    src={codes.image}
                    width="168"
                    height="168"
                    alt={status === 'Active' ? 'QR code for the cashier to scan' : 'QR code, no longer valid'}
                  />
                )}
                {codes?.bars && (
                  <img
                    className="rw-barcode"
                    src={codes.bars}
                    alt={status === 'Active' ? 'Barcode for the cashier to scan' : 'Barcode, no longer valid'}
                  />
                )}
              </div>
              <strong className="rw-code">{voucher.code}</strong>
              {status !== 'Active' && <span className="rw-status-badge">{status}</span>}
              <small>Valid until {voucher.expires}</small>
            </div>
          ) : (
            <div className="rw-row">
              <strong>{reward.level} level</strong>
              <span>You are {level}</span>
            </div>
          )}
          <h3>Terms and conditions</h3>
          <ul className="rw-terms">
            {terms.map(term => (
              <li key={term}>{term}</li>
            ))}
          </ul>
          {!voucher && locked && (
            <p className="rw-note" role="alert">
              {lockNote}
            </p>
          )}
          {!voucher && claimed && (
            <p className="rw-note">
              {status === 'Expired' || expired
                ? 'Your voucher for this has expired. Each member can claim it once.'
                : 'You have already claimed this reward. Find it in My rewards.'}
            </p>
          )}
          {!voucher && (
            <Button disabled={locked || claimed} onClick={onClaim}>
              {expired
                ? 'Expired'
                : claimed
                  ? 'Already claimed'
                  : locked
                    ? lockLabel
                    : merchant
                      ? 'Claim this voucher'
                      : 'Collect at the counter'}
            </Button>
          )}
          {!voucher && !merchant && (
            <Button kind="secondary" disabled={locked || claimed} onClick={onDeliver}>
              Deliver to my address
            </Button>
          )}
          {voucher && fresh && (
            <Button kind="secondary" onClick={onMine}>
              View my rewards
            </Button>
          )}
          {voucher && !fresh && (
            <Button kind="secondary" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function TierSheet({index, levelIndex, spend, items, onClose}) {
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const [name, minimum, claimMonths] = loyaltyLevels[index]
  const [from, to] = tierColours[name]
  const state = index < levelIndex ? 'Reached' : index === levelIndex ? 'Your level' : 'Locked'
  return (
    <div className="rw-backdrop" onClick={onClose}>
      <div
        className="rw-sheet rw-tier-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={name + ' level'}
        onClick={event => event.stopPropagation()}>
        <CloseButton className="rw-sheet-close" onClick={onClose} />
        <div className="rw-banner" style={{background: `linear-gradient(135deg,${from},${to})`}}>
          <small>{minimum === 0 ? 'Starting level' : rm(minimum) + '+ in total transactions'}</small>
          <strong>{name}</strong>
          <span className="rw-tier-state">{state}</span>
        </div>
        <div className="rw-sheet-body">
          <p className="rw-note">
            {index <= levelIndex
              ? (index === levelIndex ? 'You are here. ' : '') +
                'Your total transactions of ' +
                money(spend) +
                ' have passed ' +
                (minimum === 0 ? 'the starting level.' : rm(minimum) + '.')
              : 'Spend ' + money(minimum - spend) + ' more in transactions to reach ' + name + '.'}
          </p>
          <div className="rw-row rw-tier-duration">
            <span>Membership needed to claim</span>
            <strong>{claimMonths === 0 ? 'None' : plural(claimMonths, 'month')}</strong>
          </div>
          <h3>Rewards unlocked</h3>
          <ul className="rw-tier-items">
            {items.length === 0 ? (
              <li>All rewards from the levels before it.</li>
            ) : (
              items.map(item => (
                <li key={item.id}>
                  {picture(item.art, 30)}
                  {item.title}
                </li>
              ))
            )}
          </ul>
          <p className="rw-note">Each level keeps every reward from the levels before it.</p>
          <Button kind="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}

const blankDelivery = {name: '', phone: '', line1: '', line2: '', postcode: '', city: '', state: ''}
const phoneOk = value => /^\+?60?1\d{8,9}$|^01\d{8,9}$/.test(value.replace(/[\s-]/g, ''))

/* Form shown when a member chooses delivery for a physical reward. */
export function RewardDelivery({id, go, records = []}) {
  const item = catalogue.find(entry => entry.id === id)
  const [form, setForm] = useState(blankDelivery)
  const [attempted, setAttempted] = useState(false)
  const [done, setDone] = useState(null)
  const data = readDemo(rewardsKey, rewardsStart)
  const edit = (field, value) => setForm({...form, [field]: value})
  const valid =
    form.name.trim() &&
    phoneOk(form.phone) &&
    form.line1.trim() &&
    /^\d{5}$/.test(form.postcode) &&
    form.city.trim() &&
    states.includes(form.state)
  const back = () => {
    sessionStorage.setItem('rw-tab', 'Discover')
    go('/rewards')
  }

  if (!item || isVoucher(item))
    return (
      <FlowStep title="Delivery" back={back} backLabel="Back to rewards">
        <p className="rw-note">This reward cannot be delivered.</p>
      </FlowStep>
    )
  const unlockState = unlockStatus(item.level, memberStatus(data, records))
  const locked = unlockState.locked
  const claimedAlready = data.mine.some(entry => entry.rewardId === item.id)
  if (!done && (locked || claimedAlready))
    return (
      <FlowStep title="Delivery" back={back} backLabel="Back to rewards">
        <p className="rw-note" role="alert">
          {locked
            ? unlockState.levelLocked
              ? 'Spend ' + rm(unlockState.spendLeft) + ' more in transactions to reach ' + item.level + '.'
              : item.level + ' rewards can be claimed in ' + plural(unlockState.waitMonths, 'more month') + '.'
            : 'You have already claimed this reward.'}
        </p>
      </FlowStep>
    )

  function submit(event) {
    event.preventDefault()
    setAttempted(true)
    if (!valid) return
    const code = 'SKEB-' + crypto.randomUUID().slice(0, 8).toUpperCase()
    const fresh = readDemo(rewardsKey, rewardsStart)
    const entry = {
      id: code,
      rewardId: item.id,
      title: item.title,
      brand: item.brand,
      code,
      expires: '',
      redeemed: today(),
      delivery: {
        ...form,
        name: form.name.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim()
      }
    }
    localStorage.setItem(
      rewardsKey,
      JSON.stringify({
        ...fresh,
        mine: [entry, ...fresh.mine],
        history: [
          {
            id: 'h' + crypto.randomUUID().slice(0, 8),
            title: 'Claimed ' + item.title + ' for delivery',
            detail: today(),
            tag: 'Delivery'
          },
          ...fresh.history
        ]
      })
    )
    if (alertsOn()) addDemoAlert('Updates', 'Reward delivery confirmed', item.title + ' · ' + code)
    setDone(entry)
  }

  if (done)
    return (
      <FlowStep title="Delivery confirmed">
        <div className="module-panel rw-done">
          <span className="rw-done-icon">
            <Icon name="check" size={28} />
          </span>
          <h3>{item.title}</h3>
          <p>We will deliver it in 5 to 7 working days.</p>
          <strong className="rw-code">{done.code}</strong>
        </div>
        <FlowDetails
          rows={[
            ['Name', done.delivery.name],
            ['Phone', done.delivery.phone],
            [
              'Address',
              [done.delivery.line1, done.delivery.line2].filter(Boolean).join(', ') +
                ', ' +
                done.delivery.postcode +
                ' ' +
                done.delivery.city +
                ', ' +
                done.delivery.state
            ]
          ]}
        />
        <Button
          onClick={() => {
            sessionStorage.setItem('rw-tab', 'My rewards')
            go('/rewards')
          }}>
          View my rewards
        </Button>
      </FlowStep>
    )

  return (
    <FlowStep title="Delivery address" back={back} backLabel="Cancel">
      <div className="module-panel rw-delivery-item">
        {picture(item.art, 44)}
        <span>
          <strong>{item.title}</strong>
          <small>{item.note}</small>
        </span>
      </div>
      <p className="rw-note">Free delivery within Malaysia. It arrives in 5 to 7 working days.</p>
      <form id="rw-delivery" className="module-panel registration-form-card" onSubmit={submit} noValidate>
        <label>
          Full name
          <input
            autoComplete="name"
            maxLength={80}
            value={form.name}
            onChange={event => edit('name', event.target.value)}
          />
        </label>
        <label>
          Mobile number
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={16}
            placeholder="012 345 6789"
            value={form.phone}
            onChange={event => edit('phone', event.target.value)}
          />
        </label>
        <label>
          Address line 1
          <input
            autoComplete="address-line1"
            maxLength={100}
            value={form.line1}
            onChange={event => edit('line1', event.target.value)}
          />
        </label>
        <label>
          Address line 2 <small>Optional</small>
          <input
            autoComplete="address-line2"
            maxLength={100}
            value={form.line2}
            onChange={event => edit('line2', event.target.value)}
          />
        </label>
        <div className="registration-address-locality">
          <label>
            Postcode
            <input
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={form.postcode}
              onChange={event => edit('postcode', event.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label>
            City or town
            <input
              autoComplete="address-level2"
              maxLength={60}
              value={form.city}
              onChange={event => edit('city', event.target.value)}
            />
          </label>
        </div>
        <Dropdown
          label="State or federal territory"
          value={form.state}
          options={states}
          onChange={value => edit('state', value)}
        />
        {attempted && !valid && (
          <p className="notice passcode-error" role="alert">
            Enter your name, a Malaysian mobile number, the address, a five-digit postcode, city or town, and state.
          </p>
        )}
      </form>
      <Button type="submit" form="rw-delivery">
        Confirm delivery
      </Button>
    </FlowStep>
  )
}
