import {accountEnding, sampleName} from '../lib/sampleUser.js'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {
  balanceOf,
  money,
  confirmedTransferRecipient,
  matchingPendingTransfer,
  moveMoney,
  ownTransfer,
  resolvePending,
  seed,
  settle,
  today,
  walletOf
} from '../lib/demo'
import {Button, CloseButton, Icon, ModuleIcon, Tile} from '../components/ui'
import {Transfer} from '../features/pay/Transfer'
import {Extras} from './Extras'
import {HomeUpdates, BalanceToggle} from './HomeParts'
import {RecordRows} from '../features/account/RecordRows'
import {Receipt} from '../features/pay/Receipt'
import {StatementView} from '../features/account/StatementView'
import {AddMoney} from '../features/account/AddMoney'
import {Zakat} from '../modules/zakat/Zakat'
import {AddCard, CardViews} from '../features/account/CardViews'
import {AccountSwitcher} from '../features/account/AccountSwitcher'
import {accountKey, accountsFor} from '../features/account/accounts'
import {AccessFlow, RegistrationProgress} from '../features/auth/AccessFlow'
import {
  attemptsKey,
  demoContactKey,
  lockKey,
  nameInitials,
  recoveryNoticeKey,
  signedInKey,
  signedOutKey,
  signupDraftKey
} from '../features/auth/demoAuth'
import {Inbox, ProfileMenu, ProfilePage} from '../features/profile/ProfileViews'
import {CashFlowSummaryView, InsightsView, PlanningView} from '../features/account/AccountViews'
import {monthlyStatement, postedEntries} from '../features/account/accountStatement'
import {insightOffsetForDate, insightRangeLabel, isInsightDate, isSpending} from '../features/account/cashFlowInsights'
import {transferHeading, extraTitles, profileLinks, profileDetailTitles, accessTitles} from './routes'
import {isEmbed, seedDraft} from './embed'
import {StatusBar} from '../components/StatusBar'
import {ScreenSkeleton} from '../components/ScreenSkeleton'
import {PayTabButton} from '../features/pay/QuickPay'
import {readDemo} from '../lib/demoStorage'
import {homeBalances, drawProgress} from '../features/rewards/rewardsData'
import {bus} from './events'
import {useRole} from './useRole'
import {runDueAllowances} from '../modules/family/scheduler'
import {visibleCards} from './roles'
import {PaymentProcessingHost} from '../components/PaymentProcessing'
import {ErrorBoundary} from '../components/ErrorBoundary'
import {setFunds} from '../lib/processPayment'
import '../styles/base.css'
import '../styles/shell.css'
import '../styles/lists.css'
import '../styles/screens.css'
import '../styles/cards-pay.css'
import '../styles/flows.css'
import '../styles/insights.css'
import '../styles/refinements.css'

const tabs = [
  ['Home', 'home'],
  ['Account', 'account'],
  ['Pay', 'scan'],
  ['Features', 'grid', 'modules'],
  ['Rewards', 'gift']
]
const accountServices = [
  {
    label: 'Account documents',
    actions: [
      ['Transaction history', '/account/transactions', 'history'],
      ['View statement', '/account/statement', 'statement'],
      ['View receipts', '/account/receipts', 'receipt']
    ]
  },
  {
    label: 'Account management',
    actions: [
      ['Planning', '/account/planning', 'calculator'],
      ['Card', '/account/card', 'card'],
      ['Profile', '/profile', 'user']
    ]
  }
]
const navIndex = slug => tabs.findIndex(([label, , target = label.toLowerCase()]) => target === slug)
const slideBetween = (from, to) => (to > from ? 'slide-left' : 'slide-right')
const accountTabs = [
  ['Overview', '/account'],
  ['Insights', '/account/insights']
]
const accountTabIndex = path =>
  accountTabs.findIndex(
    ([, target]) =>
      target === path ||
      (target === '/account/insights' &&
        ((path.startsWith('/account/insights/') && path !== insightSummaryPath) ||
          path === '/account/spending' ||
          path === '/account/spending/trends'))
  )
const insightSummaryPath = '/account/insights/summary'
const titles = {
  '/account': 'Account',
  '/account/transactions': 'Transactions',
  '/pay': 'Pay & receive',
  '/modules': 'Features',
  '/profile': 'Profile',
  '/inbox': 'Inbox',
  '/inbox/welcome': 'Welcome to SKEB',
  '/account/add': 'Add money',
  '/account/statement': 'Account statement',
  '/account/receipts': 'Receipts',
  '/account/card': 'Card',
  '/account/card/details': 'Card details',
  '/profile/cards/details': 'Card details',
  '/profile/cards/add': 'Add card',
  ...extraTitles,
  ...Object.fromEntries(profileLinks.map(([label, slug]) => ['/profile/' + slug, label])),
  ...Object.fromEntries(Object.entries(profileDetailTitles).map(([slug, label]) => ['/profile/' + slug, label]))
}
const bankKey = 'masrif-records'
const currentPath = () => location.pathname
function canUseApp() {
  return (
    sessionStorage.getItem(signedInKey) === 'true' &&
    sessionStorage.getItem(signedOutKey) !== 'true' &&
    sessionStorage.getItem(lockKey) !== 'true'
  )
}
function accessRedirect(target, preview) {
  if (preview || (target !== '/login/welcome' && Object.hasOwn(accessTitles, target))) return target
  if (sessionStorage.getItem(lockKey) === 'true') return '/login/locked'
  return canUseApp() ? target : '/login'
}
function insightsScope(search) {
  const params = new URLSearchParams(search)
  const month = params.get('month')
  const category = params.get('category')
  const start = params.get('start')
  const end = params.get('end')
  const income = params.get('direction') === 'in'
  if (!category) return null
  if (isInsightDate(start) && isInsightDate(end) && start <= end) return {start, end, category, income}
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month || '') ? {month, category, income} : null
}
function readRecords() {
  try {
    return JSON.parse(localStorage.getItem(bankKey)) || seed
  } catch {
    return seed
  }
}

export default function App({preview = false}) {
  const isPreview = preview || isEmbed
  const [role] = useRole()
  const [path, setPath] = useState(currentPath)
  const [navigationMotion, setNavigationMotion] = useState()
  const [records, setRecords] = useState(readRecords)
  const [draft, setDraft] = useState(() => (isEmbed || location.search.includes('seed=1') ? seedDraft(path) : {}))
  const [hidden, setHidden] = useState(true)
  const [, setAccountPick] = useState('')
  const accounts = accountsFor()
  const shownAccount = accounts.find(item => item.id === sessionStorage.getItem(accountKey)) || accounts[0]
  const chooseAccount = id => {
    sessionStorage.setItem(accountKey, id)
    setAccountPick(id)
  }
  const [goHidden, setGoHidden] = useState(false)
  const [highlight, setHighlight] = useState(() => sessionStorage.getItem('masrif-highlight') !== 'hidden')
  const [appearance, setAppearance] = useState(() => localStorage.getItem('masrif-appearance') || 'Light')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const dark = appearance === 'Dark' || (appearance === 'System' && systemDark)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = event => setSystemDark(event.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  function applyAppearance(value) {
    localStorage.setItem('masrif-appearance', value)
    setAppearance(value)
  }
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [insightPeriod, setInsightPeriod] = useState('month')
  const [summaryPeriod, setSummaryPeriod] = useState('month')
  const [summaryMode, setSummaryMode] = useState('income')
  const [summaryOffset, setSummaryOffset] = useState(0)
  const [summaryAnchor, setSummaryAnchor] = useState(null)
  const [insightMode, setInsightMode] = useState(() => (path.startsWith('/account/spending') ? 'expenses' : 'income'))
  const [transactionScope, setTransactionScope] = useState(() => insightsScope(location.search))
  const tabIndex = accountTabIndex(path)
  const accountTab = accountTabs[tabIndex]?.[0]
  const sheet = useRef(null)
  const more = useRef(null)
  const submitted = useRef(null)
  const [compactHeader, setCompactHeader] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [companionSummary, setCompanionSummary] = useState(null)
  const companionHome = path === '/modules/companion'
  const viewport = useRef(null)
  const accountViewport = useRef(null)
  const scrollPositions = useRef(new Map())
  const route = useRef(path)
  const historyIndex = useRef(history.state?.masrifIndex ?? 0)
  const nextScroll = useRef(0)
  const balance = balanceOf(records)
  const walletRecords = records.filter(row => walletOf(row) === shownAccount.id)
  const savingsRecords = records.filter(row => walletOf(row) === 'savings')
  // Moving money between your own accounts is not income or spending.
  const everyday = savingsRecords.filter(row => row.category !== ownTransfer)
  // Returns false when there is not enough money. The attempt is still recorded, as failed.
  const spend = ({id, name, category, amount, ...extra}) => {
    const paid = amount <= balanceOf(records)
    if (paid) bus.emit('spend', {id, name, category, amount})
    setRecords(previous =>
      settle(previous, {id, name, category, amount: -amount, date: today(), status: 'Successful', ...extra})
    )
    return paid
  }
  useEffect(() => setFunds(() => balanceOf(records)), [records])
  useEffect(() => {
    if (!isPreview && role === 'parent' && canUseApp()) runDueAllowances({balance, onSpend: spend})
  }, [path, role]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const pop = () => {
      const current = currentPath()
      const target = accessRedirect(current, isPreview)
      if (target !== current) history.replaceState(history.state, '', target)
      const nextIndex = history.state?.masrifIndex ?? 0
      const back = nextIndex < historyIndex.current
      historyIndex.current = nextIndex
      if (target === route.current) return
      if (target === '/account/transactions') setTransactionScope(insightsScope(location.search))
      scrollPositions.current.set(route.current, (accountViewport.current ?? viewport.current).scrollTop)
      nextScroll.current = scrollPositions.current.get(target) ?? 0
      const fromAccount = accountTabIndex(route.current)
      const toAccount = accountTabIndex(target)
      const fromTab = navIndex(route.current.split('/')[1])
      const toTab = navIndex(target.split('/')[1])
      const motion =
        fromAccount >= 0 && toAccount >= 0 && fromAccount !== toAccount
          ? toAccount > fromAccount
            ? 'next'
            : 'previous'
          : fromTab >= 0 && toTab >= 0 && fromTab !== toTab
            ? slideBetween(fromTab, toTab)
            : back
              ? 'slide-right'
              : 'slide-left'
      route.current = target
      setNavigationMotion(motion)
      setPath(target)
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [isPreview])
  useEffect(() => {
    localStorage.setItem(bankKey, JSON.stringify(records))
  }, [records])
  useLayoutEffect(() => {
    const scrollContainer = accountViewport.current ?? viewport.current
    scrollContainer.scrollTop = nextScroll.current
    setScrolled(scrollContainer.scrollTop > 2)
    setCompactHeader((path === '/home' || path === '/modules/companion') && viewport.current.scrollTop >= 52)
  }, [path])
  useLayoutEffect(() => {
    // One short move and fade for the whole screen. Account tabs animate their own panel in CSS.
    if (navigationMotion !== 'slide-left' && navigationMotion !== 'slide-right') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const container = viewport.current
    if (!container.animate) return
    const offset = navigationMotion === 'slide-left' ? '24px' : '-24px'
    const animation = container.animate(
      [
        {opacity: 0.4, transform: 'translateX(' + offset + ')'},
        {opacity: 1, transform: 'translateX(0)'}
      ],
      {duration: 180, easing: 'cubic-bezier(.22,.75,.32,1)'}
    )
    return () => animation.cancel()
  }, [path, navigationMotion])
  function go(target, replace = false, search = '', direction = 'slide-left') {
    const allowed = accessRedirect(target, isPreview)
    if (allowed !== target) {
      target = allowed
      search = ''
    }
    if (target === path) return
    if (target === '/account/transactions') setTransactionScope(insightsScope(search))
    scrollPositions.current.set(path, (accountViewport.current ?? viewport.current).scrollTop)
    nextScroll.current = 0
    if (!replace) historyIndex.current += 1
    history[replace ? 'replaceState' : 'pushState'](
      {
        from: history.state?.from && replace ? history.state.from : path,
        masrifIndex: historyIndex.current
      },
      '',
      target + search
    )
    route.current = target
    setNavigationMotion(direction)
    setPath(target)
  }
  function selectAccountTab(target, index) {
    const direction = index === tabIndex ? null : index > tabIndex ? 'next' : 'previous'
    go(target, false, '', direction)
  }
  function back() {
    if (history.state?.from) history.back()
    else if (path === insightSummaryPath) go('/account/insights', true, '', 'slide-right')
    else
      go(
        Object.hasOwn(accessTitles, path)
          ? '/welcome'
          : path.startsWith('/transfer')
            ? '/transfer/bank'
            : path === '/account/card/details'
              ? '/account/card'
              : path.startsWith('/account/')
                ? '/account'
                : path.startsWith('/profile/')
                  ? path.slice(0, path.lastIndexOf('/'))
                  : path.startsWith('/inbox/')
                    ? '/inbox'
                    : path.startsWith('/pay/')
                      ? '/pay'
                      : path.startsWith('/modules/')
                        ? '/modules'
                        : '/home',
        true,
        '',
        'slide-right'
      )
  }
  function newTransfer(recipient) {
    submitted.current = null
    const prefilled = recipient?.bank ? recipient : {}
    setDraft({
      ...prefilled,
      id: crypto.randomUUID(),
      from: shownAccount.id,
      origin: path.startsWith('/pay') ? '/pay' : '/account'
    })
    go(prefilled.bank ? '/transfer/verify' : '/transfer/bank')
  }
  function submit(details, amount, status) {
    const recipient = confirmedTransferRecipient(details)
    if (!recipient || !Number.isSafeInteger(amount) || amount <= 0) return
    if (matchingPendingTransfer(records, recipient, amount)) {
      go('/transfer/review', true)
      return
    }
    if (submitted.current) {
      go('/transfer/result/' + submitted.current, true)
      return
    }
    const id = details.id || crypto.randomUUID()
    submitted.current = id
    const item = {
      id,
      name: recipient.name,
      category: 'Transfers',
      amount: -amount,
      date: today(),
      bank: details.bank,
      account: details.account.slice(-4),
      recipientAccount: recipient.account,
      reference: details.reference,
      status,
      wallet: details.from || 'savings'
    }
    setRecords(previous => settle(previous, item))
    go('/transfer/result/' + id, true)
  }
  function move(amount, from, to) {
    const id = crypto.randomUUID()
    setRecords(previous => moveMoney(previous, {id, amount, from, to, date: today()}))
    go('/transfer/result/' + id, true)
  }
  const updateDraft = next => setDraft({...next, id: draft.id || crypto.randomUUID()})
  const showRecord = item => go('/account/transactions/' + item.id)
  function showInsightCategory(category, start, end, income) {
    setQuery('')
    setFilter(income ? 'Money in' : 'Money out')
    go(
      '/account/transactions',
      false,
      '?' + new URLSearchParams({category, start, end, direction: income ? 'in' : 'out'})
    )
  }
  const paymentResult = path.startsWith('/pay/result/')
  const result = paymentResult || path.startsWith('/transfer/result/')
  const receipt = path.startsWith('/receipts/')
  const detail = path.startsWith('/account/transactions/')
  const item = (result || receipt || detail) && records.find(row => row.id === path.split('/').at(-1))
  const transfer = path.startsWith('/transfer/') && !result
  const step = path.split('/')[2]
  const access = Object.hasOwn(accessTitles, path)
  const [exitRequested, setExitRequested] = useState(false)
  const profileName = readDemo(demoContactKey, {})?.name || sampleName
  const firstName = profileName.trim().split(/\s+/)[0]
  const home = path === '/home'
  const accountView = tabIndex >= 0
  const top = home || accountView || tabs.some(([label, , slug = label.toLowerCase()]) => path === '/' + slug)
  const profilePath = path.slice('/profile/'.length)
  const profileSection =
    path.startsWith('/profile/') &&
    !profilePath.startsWith('cards') &&
    (Object.hasOwn(profileDetailTitles, profilePath) || profileLinks.some(([, slug]) => slug === profilePath))
      ? profilePath
      : null
  const inbox = path === '/inbox' || path.startsWith('/inbox/')
  const title = result
    ? paymentResult
      ? 'Payment result'
      : 'Transfer result'
    : receipt
      ? 'Receipt'
      : detail
        ? 'Transaction details'
        : transfer
          ? transferHeading(step)
          : accountView
            ? 'Your account'
            : path === insightSummaryPath
              ? 'Summary'
              : accessTitles[path] || titles[path] || (inbox ? 'Notification' : 'SKEB')
  const active =
    paymentResult || ((transfer || result) && draft.origin === '/pay')
      ? 'pay'
      : transfer || result || receipt
        ? 'account'
        : home
          ? 'home'
          : path.split('/')[1]
  function selectNav(slug) {
    const from = navIndex(active)
    const to = navIndex(slug)
    go('/' + slug, false, '', slug === 'pay' ? 'pay-up' : from === to ? 'slide-right' : slideBetween(from, to))
  }
  const posted = walletRecords.filter(row => !row.status || row.status === 'Successful')
  const scope = path === '/account/transactions' ? transactionScope : null
  const legacyStatement = scope?.month ? monthlyStatement(everyday, scope.month) : null
  const scopedLabel = scope && (legacyStatement?.label || insightRangeLabel(scope.start, scope.end))
  const transactionRows = scope
    ? (
        legacyStatement?.transactions ||
        postedEntries(everyday)
          .filter(({date}) => date >= scope.start && date <= scope.end)
          .map(({item}) => item)
      )
        .filter(
          row => (scope.income ? row.amount > 0 : isSpending(row)) && (row.category || 'Other') === scope.category
        )
        .reverse()
    : walletRecords
  const zakat = path === '/modules/zakat'
  return (
    <div className="demo-stage">
      <aside className="demo-intro" aria-labelledby="demo-title">
        <h2 id="demo-title">
          <img className="demo-brand" src="/brand/skeb-white.png" width="130" height="56" alt="SKEB" />
        </h2>
        <p className="demo-intro-note">Interactive prototype · No real money moves</p>
      </aside>
      <div className="phone">
        <div
          className={'app ' + (dark ? 'dark' : '')}
          data-screen={path === '/' ? 'launch' : path.slice(1)}
          data-access={access || undefined}
          data-scrolled={scrolled || undefined}
          data-compact={compactHeader || undefined}
          onScrollCapture={event => {
            const target = event.target
            if (target === viewport.current || target === accountViewport.current) setScrolled(target.scrollTop > 2)
          }}>
          <StatusBar fixed />
          <div
            className={accountView ? 'app-scroll account-shell' : 'app-scroll'}
            data-motion={path === '/pay' && navigationMotion === 'pay-up' ? 'pay-up' : undefined}
            ref={viewport}
            tabIndex={accountView ? undefined : 0}
            role="region"
            aria-label="App content"
            onScroll={
              home || companionHome ? event => setCompactHeader(event.currentTarget.scrollTop >= 52) : undefined
            }>
            <StatusBar spacer />
            {home ? (
              <>
                <header
                  className={'hero-top home-toolbar' + (compactHeader ? ' compact' : '')}
                  aria-label="Home shortcuts">
                  <button
                    className="home-profile"
                    aria-label={firstName + ', open profile'}
                    onClick={() => go('/profile')}>
                    <span className="avatar" aria-hidden="true">
                      {nameInitials(profileName)}
                    </span>
                    <span className="home-profile-gear" aria-hidden="true">
                      <Icon name="settings" size={11} />
                    </span>
                  </button>
                  <img className="home-logo" src="/brand/skeb-white.png" width="93" height="40" alt="SKEB" />
                  <button
                    className="icon-button home-notifications"
                    aria-label="Notifications"
                    onClick={() => go('/inbox')}>
                    <Icon name="bell" size={21} />
                  </button>
                </header>
                <div className="hero">
                  <div className="hero-content">
                    <div className="home-balance">
                      <small>Available balance</small>
                      <span className="balance-number">{hidden ? 'RM ••••••' : money(balance)}</span>
                      <div className="home-account-visibility">
                        <small>{'Account 0000 0000 ' + accountEnding}</small>
                        <BalanceToggle hidden={hidden} toggle={() => setHidden(!hidden)} />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : path === '/' ||
              path === '/welcome' ||
              path === '/login' ||
              path === '/login/password' ||
              path === '/login/welcome' ? null : (
              <header
                className={'page-header ' + (top ? 'hub' : '') + (companionHome && compactHeader ? ' compact' : '')}>
                {!top && (
                  <button className="icon-button" aria-label="Back" onClick={back}>
                    <Icon name="back" />
                  </button>
                )}
                {companionHome && compactHeader && companionSummary ? (
                  <div className="companion-compact-prayer" aria-label="Muslim Companion, next prayer">
                    <span>
                      <b>{companionSummary.name}</b> <strong>{companionSummary.time}</strong>
                    </span>
                    <small>In {companionSummary.countdown}</small>
                    <small className="companion-compact-location">{companionSummary.location}</small>
                  </div>
                ) : (
                  <h1>{title}</h1>
                )}
              </header>
            )}
            <main>
              {access && (
                <>
                  <RegistrationProgress path={path} onExit={() => setExitRequested(true)} />
                  <AccessFlow
                    path={path}
                    go={go}
                    dark={dark}
                    exitRequested={exitRequested}
                    onCancelExit={() => setExitRequested(false)}
                    onSignInBack={() =>
                      Object.hasOwn(accessTitles, history.state?.from)
                        ? back()
                        : go('/welcome', true, '', 'slide-right')
                    }
                  />
                </>
              )}
              {home && (
                <>
                  <section className="home-balances" aria-label="Cashback and Saving balances">
                    {(() => {
                      const b = homeBalances()
                      return [
                        ['Cashback', money(b.cashback), '/cashback', false],
                        ['Saving', goHidden ? 'RM ••••••' : money(b.saving), '/saving', true]
                      ].map(([label, value, target, canHide]) => (
                        <div className="hb-item" key={label} onClick={() => go(target)}>
                          <button
                            className="hb-label"
                            onClick={event => {
                              event.stopPropagation()
                              go(target)
                            }}>
                            {label}
                          </button>
                          <span className="hb-value">
                            <strong>{value}</strong>
                            {canHide && (
                              <button
                                className="hb-eye"
                                aria-label={goHidden ? 'Show Saving balance' : 'Hide Saving balance'}
                                aria-pressed={goHidden}
                                onClick={event => {
                                  event.stopPropagation()
                                  setGoHidden(!goHidden)
                                }}>
                                <Icon name={goHidden ? 'eye' : 'eyeOff'} size={18} />
                              </button>
                            )}
                          </span>
                        </div>
                      ))
                    })()}
                  </section>
                  <section className="home-quick" aria-labelledby="home-quick-title">
                    <h2 id="home-quick-title">Quick actions</h2>
                    <div className="tiles quick-actions">
                      {[
                        ['coinBack', 'Cashback', '/cashback'],
                        ['gift', 'Rewards', '/rewards'],
                        ['savingJar', 'Saving', '/saving'],
                        ['qr', 'Scan QR', '/pay/scan']
                      ].map(([icon, label, target]) => (
                        <Tile key={label} icon={icon} label={label} onClick={() => go(target)} />
                      ))}
                    </div>
                  </section>
                  {highlight && (
                    <aside className="highlight moment">
                      <div>
                        <h3>A moment for your day</h3>
                        <p>Prayer times and your daily companion</p>
                        <button className="moment-action" onClick={() => go('/modules/companion')}>
                          Open Muslim Companion <Icon name="arrow" size={16} />
                        </button>
                      </div>
                      <CloseButton
                        className="dismiss"
                        label="Dismiss highlight"
                        onClick={() => {
                          sessionStorage.setItem('masrif-highlight', 'hidden')
                          setHighlight(false)
                        }}
                      />
                    </aside>
                  )}
                  <section>
                    <h2>Highlights</h2>
                    <div className="explore" aria-label="Highlights" tabIndex={0}>
                      {[
                        {
                          kind: 'Promotion',
                          title: 'Win RM 1,000',
                          text: 'Lucky draw on ' + drawProgress(records).date,
                          action: 'Join the draw',
                          photo: 'hl-lucky-draw',
                          to: '/rewards',
                          jump: ['rw-open', 'draw']
                        },
                        {
                          kind: 'Reward',
                          title: 'RM 5 coffee voucher',
                          text: 'A Bronze level reward',
                          action: 'View reward',
                          photo: 'hl-coffee',
                          to: '/rewards',
                          jump: ['rw-open', 'v1']
                        },
                        {
                          kind: 'Article',
                          title: 'Why budget?',
                          text: 'A 3 minute read in Smart Money',
                          action: 'Read now',
                          photo: 'hl-budget',
                          to: '/modules/smart-money',
                          jump: ['sm-lesson', 'b1']
                        }
                      ].map(item => (
                        <button
                          className="explore-card highlight-slide hl-banner"
                          key={item.kind}
                          style={{backgroundImage: 'url(/banners/' + item.photo + '.webp)'}}
                          onClick={() => {
                            sessionStorage.setItem(...item.jump)
                            go(item.to)
                          }}>
                          <span className="hl-kind">{item.kind}</span>
                          <strong>{item.title}</strong>
                          <small>{item.text}</small>
                          <span className="hl-action">
                            {item.action} <Icon name="arrow" size={14} />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className="home-quick home-apply" aria-labelledby="home-apply-title">
                    <h2 id="home-apply-title">Apply</h2>
                    <div className="tiles quick-actions">
                      {[
                        ['userPlus', 'Account', '/apply/account'],
                        ['card', 'Card', '/apply/card'],
                        ['briefcase', 'Business card', '/apply/business-card']
                      ].map(([icon, label, target]) => (
                        <Tile key={label} icon={icon} label={label} onClick={() => go(target)} />
                      ))}
                    </div>
                  </section>
                  <section>
                    <div className="row">
                      <h2>Explore SKEB</h2>
                      <button className="text-button" onClick={() => go('/modules')}>
                        View all <Icon name="arrow" size={16} />
                      </button>
                    </div>
                    <div className="explore explore-modules">
                      {visibleCards(
                        [
                          ['SKEB Islamic', 'Zakat, giving and more', 'heart', '/modules/islamic'],
                          ['SKEB Takaful', 'Protection and claims', 'shield', '/modules/takaful'],
                          ['SKEB Smart Money', 'Learn and earn badges', 'book', '/modules/smart-money'],
                          ['SKEB Market', 'Student and halal shops', 'bag', '/modules/market'],
                          ['SKEB Business', 'Your business and shop', 'cart', '/modules/business'],
                          ['SKEB Family', 'Allowance and limits', 'user', '/modules/family'],
                          ['SKEB Education Fund', 'Scholarships and fees', 'book', '/modules/education-fund'],
                          ['SKEB ID', 'Student ID and access', 'user', '/modules/id'],
                          ['SKEB Campus', 'Food, bills and campus', 'bag', '/modules/campus'],
                          ['Muslim Companion', 'Prayer and reading tools', 'compass', '/modules/companion']
                        ],
                        role
                      ).map(([label, description, , target]) => (
                        <button className="explore-card" key={label} onClick={() => go(target)}>
                          <span className="ex-art">
                            <ModuleIcon slug={target.split('/').pop()} size={72} />
                          </span>
                          <strong>{label}</strong>
                          <small>{description}</small>
                        </button>
                      ))}
                    </div>
                  </section>
                  <HomeUpdates go={go} />
                  <p className="demo-label">
                    <span />
                    Interactive demo · No real money moves
                  </p>
                </>
              )}
              {accountView && (
                <>
                  <div
                    className="segments account-tabs"
                    style={{'--active-tab': tabIndex}}
                    role="group"
                    aria-label="Account views">
                    {accountTabs.map(([label, target], index) => (
                      <button
                        key={label}
                        aria-pressed={accountTab === label}
                        onClick={() => selectAccountTab(target, index)}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <div
                    className="account-tab-viewport"
                    ref={accountViewport}
                    tabIndex={0}
                    role="region"
                    aria-label={accountTab}>
                    <div
                      className="account-tab-panel"
                      key={accountTab}
                      data-direction={
                        navigationMotion === 'next' || navigationMotion === 'previous' ? navigationMotion : undefined
                      }>
                      {accountTab === 'Overview' && (
                        <>
                          <div className="balance-card">
                            <div className="account-head">
                              <div>
                                <strong>{shownAccount.name}</strong>
                                <p className="account-number">{shownAccount.number}</p>
                              </div>
                              <AccountSwitcher
                                accounts={accounts}
                                selected={shownAccount.id}
                                onSelect={chooseAccount}
                                openNew={() => go('/apply/account')}
                              />
                            </div>
                            <div className="account-balance-row">
                              <div className="account-balance-amount">
                                <small>Available balance</small>
                                <span className="balance-number">
                                  {hidden ? 'RM ••••••' : money(balanceOf(records, shownAccount.id))}
                                </span>
                              </div>
                              <BalanceToggle hidden={hidden} toggle={() => setHidden(!hidden)} />
                            </div>
                          </div>
                          {shownAccount.student && (
                            <p className="notice">
                              Opened with your student card. Scan to pay, cashier payments, zakat and statements still
                              use your Savings account.
                            </p>
                          )}
                          <div className="tiles account-actions">
                            <Tile icon="plus" label="Add money" onClick={() => go('/account/add')} />
                            <Tile icon="transfer" label="Transfer" onClick={newTransfer} />
                            <Tile icon="in" label="Receive" onClick={() => go('/pay/receive')} />
                            <button className="tile" ref={more} onClick={() => sheet.current.showModal()}>
                              <span className="tile-icon">
                                <Icon name="more" />
                              </span>
                              More
                            </button>
                          </div>
                          <dialog
                            ref={sheet}
                            className="sheet account-more-sheet"
                            onClose={() => more.current?.focus()}
                            onClick={event => {
                              if (event.target === sheet.current) sheet.current.close()
                            }}
                            aria-labelledby="services-title">
                            <div className="account-more-body">
                              <header className="account-more-header">
                                <h2 id="services-title">More</h2>
                                <CloseButton label="Close More" autoFocus onClick={() => sheet.current.close()} />
                              </header>
                              <div className="account-more-scroll">
                                {accountServices.map(({label, actions}) => (
                                  <ul key={label} className="account-more-group" aria-label={label}>
                                    {actions.map(([title, target, icon]) => (
                                      <li key={target}>
                                        <button
                                          type="button"
                                          className="account-more-action"
                                          onClick={() => {
                                            sheet.current.close()
                                            go(target)
                                          }}>
                                          <span className="account-more-icon">
                                            <Icon name={icon} size={21} />
                                          </span>
                                          <span>{title}</span>
                                          <Icon name="chevron" size={17} />
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                ))}
                              </div>
                            </div>
                          </dialog>

                          <section>
                            <h2>Recent transactions</h2>
                            {!walletRecords.length ? (
                              <p className="notice">No transactions on this account yet.</p>
                            ) : (
                              <>
                                <button
                                  className="history-link"
                                  onClick={() => {
                                    setQuery('')
                                    setFilter('All')
                                    go('/account/transactions')
                                  }}>
                                  View all transactions <Icon name="arrow" size={16} />
                                </button>
                                <RecordRows items={walletRecords.slice(0, 3)} open={showRecord} />
                              </>
                            )}
                          </section>
                        </>
                      )}
                      {accountTab === 'Insights' && (
                        <InsightsView
                          records={everyday}
                          period={insightPeriod}
                          setPeriod={setInsightPeriod}
                          mode={insightMode}
                          setMode={setInsightMode}
                          onCategory={showInsightCategory}
                          onSummary={() => {
                            setSummaryPeriod(insightPeriod)
                            setSummaryMode(insightMode)
                            setSummaryOffset(0)
                            setSummaryAnchor(null)
                            go(insightSummaryPath)
                          }}
                        />
                      )}
                    </div>
                  </div>
                </>
              )}
              {path === '/account/planning' && (
                <PlanningView records={everyday.filter(row => !row.status || row.status === 'Successful')} />
              )}
              {path === insightSummaryPath && (
                <CashFlowSummaryView
                  records={everyday}
                  period={summaryPeriod}
                  mode={summaryMode}
                  setMode={setSummaryMode}
                  offset={summaryOffset}
                  setOffset={value => {
                    setSummaryOffset(value)
                    setSummaryAnchor(null)
                  }}
                  onCategory={showInsightCategory}
                  onChartDate={setSummaryAnchor}
                  setPeriod={(value, fallbackDate) => {
                    if (value === summaryPeriod) return
                    const date = summaryAnchor ?? fallbackDate
                    setSummaryPeriod(value)
                    setSummaryOffset(insightOffsetForDate(value, date))
                    setSummaryAnchor(date)
                  }}
                />
              )}
              {path === '/account/transactions' && (
                <div className="stack transaction-history">
                  {scope && (
                    <p className="notice">
                      {scope.category} · {scopedLabel}
                    </p>
                  )}
                  <input
                    aria-label="Search transactions"
                    type="search"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="Search transactions"
                  />
                  {!scope && (
                    <div className="segments transaction-filters">
                      {['All', 'Money in', 'Money out'].map(label => (
                        <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    className="text-button"
                    onClick={() => {
                      setQuery('')
                      setFilter('All')
                      setTransactionScope(null)
                      if (scope) history.replaceState(history.state, '', path)
                    }}>
                    Reset filters
                  </button>
                  <RecordRows
                    items={transactionRows.filter(
                      row =>
                        (scope || filter === 'All' || (filter === 'Money in' ? row.amount > 0 : row.amount < 0)) &&
                        [row.name, row.category, row.reference, row.id]
                          .join(' ')
                          .toLowerCase()
                          .includes(query.toLowerCase().trim())
                    )}
                    open={showRecord}
                  />
                </div>
              )}
              {transfer && (
                <Transfer
                  key={step}
                  step={step}
                  draft={draft}
                  setDraft={updateDraft}
                  go={go}
                  accounts={accounts}
                  records={records}
                  submit={submit}
                  move={move}
                />
              )}
              {receipt && item && (!item.status || item.status === 'Successful') && (
                <>
                  <Receipt item={item} />
                  {item.category === 'Giving' && (
                    <Button
                      onClick={() => {
                        sessionStorage.setItem('skeb-track-gift', item.id)
                        go('/modules/islamic')
                      }}>
                      Track this gift
                    </Button>
                  )}
                  <Button kind="secondary" onClick={back}>
                    Done
                  </Button>
                </>
              )}
              {(detail || result || (receipt && (!item || (item.status && item.status !== 'Successful')))) && (
                <div className="stack transaction-detail">
                  {item ? (
                    <>
                      <div className="result-card payment-result-card" data-status={item.status || 'Successful'}>
                        {result && (
                          <div className="payment-result-symbol" aria-hidden="true">
                            {item.status === 'Pending' ? '…' : item.status === 'Failed' ? '!' : '✓'}
                          </div>
                        )}
                        <small>{item.status || 'Successful'} · Demo</small>
                        <h2>
                          {result
                            ? item.status === 'Pending'
                              ? 'Payment is being checked'
                              : item.status === 'Failed'
                                ? 'Payment not completed'
                                : item.category === ownTransfer
                                  ? 'Money moved'
                                  : 'Payment successful'
                            : money(Math.abs(item.amount))}
                        </h2>
                        <p>{result ? money(Math.abs(item.amount)) + ' · ' + item.name : item.name}</p>
                      </div>
                      <dl className="details">
                        <dt>Reference</dt>
                        <dd>{item.reference || item.id}</dd>
                        <dt>Date</dt>
                        <dd>{item.date}</dd>
                        <dt>Category</dt>
                        <dd>{item.category}</dd>
                        {item.bank && (
                          <>
                            <dt>Bank</dt>
                            <dd>{item.bank}</dd>
                            <dt>Account</dt>
                            <dd>•••• {item.account}</dd>
                          </>
                        )}
                      </dl>
                      {item.status === 'Pending' && (
                        <>
                          <div className="module-panel">
                            <h3>What happens next</h3>
                            <p>Wait for the final status before sending the same payment again.</p>
                          </div>
                          <Button onClick={() => go('/account/transactions')}>View transactions</Button>
                          <Button
                            kind="secondary"
                            onClick={() => setRecords(previous => resolvePending(previous, item.id))}>
                            Check demo status
                          </Button>
                        </>
                      )}
                      {item.status === 'Failed' && (
                        <>
                          <div className="module-panel">
                            <h3>What happens next</h3>
                            <p>
                              This demo payment could not be completed. Review the recipient and amount before starting
                              again.
                            </p>
                          </div>
                          <Button onClick={() => go('/pay')}>Return to Pay</Button>
                        </>
                      )}
                      {(!item.status || item.status === 'Successful') && (
                        <>
                          {!receipt && (
                            <Button onClick={() => go('/receipts/' + item.id)}>
                              {result ? 'Share receipt' : 'View receipt'}
                            </Button>
                          )}
                        </>
                      )}
                      {item.status !== 'Failed' && (
                        <Button
                          kind="secondary"
                          onClick={() => go(paymentResult || draft.origin === '/pay' ? '/pay' : '/account')}>
                          {result ? 'Done' : paymentResult ? 'Back to Pay' : 'Back to Account'}
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="notice">This demo transaction could not be found.</p>
                      <Button onClick={() => go('/account')}>Back to Account</Button>
                    </>
                  )}
                </div>
              )}
              {path === '/profile' && <ProfileMenu go={go} dark={dark} applyAppearance={applyAppearance} />}
              {profileSection && (
                <ProfilePage
                  key={profileSection}
                  section={profileSection}
                  go={go}
                  appearance={appearance}
                  applyAppearance={applyAppearance}
                  records={records}
                  reset={() => {
                    setRecords(seed)
                    setHidden(true)
                    setHighlight(true)
                    setAppearance('Light')
                    setQuery('')
                    setFilter('All')
                    submitted.current = null
                    for (const key of ['masrif-highlight', 'masrif-recent', 'masrif-demo-prayer-city'])
                      sessionStorage.removeItem(key)
                    for (const key of [
                      'masrif-plan',
                      'masrif-planning-budgets',
                      'masrif-planning-goals',
                      'masrif-planning-reminders',
                      'masrif-appearance',
                      'masrif-language',
                      'masrif-reading',
                      'masrif-reading-number',
                      'masrif-bookmark',
                      'masrif-demo-biometrics',
                      'masrif-demo-programmes',
                      'masrif-demo-marketing',
                      'masrif-demo-recipients',
                      'masrif-demo-pintar-applications',
                      'masrif-demo-cashback',
                      'masrif-demo-rewards-v2',
                      'masrif-demo-saving',
                      'masrif-demo-islamic',
                      'masrif-demo-takaful',
                      'masrif-demo-smart-money',
                      'masrif-demo-market',
                      'masrif-demo-family',
                      'masrif-demo-fund',
                      'masrif-demo-fund-notified',
                      'masrif-demo-market-notified',
                      'masrif-demo-role',
                      'masrif-demo-id',
                      'masrif-demo-campus',
                      'masrif-demo-applications',
                      'masrif-demo-procurement',
                      'masrif-demo-personal-contact',
                      'masrif-demo-support-tickets',
                      'masrif-demo-alerts',
                      'masrif-demo-marketing-history',
                      'masrif-demo-consent',
                      'masrif-demo-device-removed',
                      'masrif-demo-credentials'
                    ])
                      localStorage.removeItem(key)
                    sessionStorage.removeItem('masrif-session-demo-pin')
                    sessionStorage.removeItem('masrif-session-demo-lock')
                    for (const key of [
                      signupDraftKey,
                      attemptsKey,
                      recoveryNoticeKey,
                      signedOutKey,
                      'masrif-session-trusted-device'
                    ])
                      sessionStorage.removeItem(key)
                    setDraft({})
                    go('/home')
                  }}
                />
              )}
              {inbox && <Inbox key={path} id={path.split('/')[2]} go={go} />}
              {path === '/account/add' && (
                <AddMoney
                  go={go}
                  account={shownAccount}
                  onAdd={(amount, bank) => {
                    const id = crypto.randomUUID()
                    setRecords(previous =>
                      settle(previous, {
                        id,
                        name: 'Top-up from ' + bank,
                        category: 'Top-up',
                        amount,
                        date: today(),
                        bank,
                        account: shownAccount.number.slice(-4),
                        wallet: shownAccount.id,
                        status: 'Successful'
                      })
                    )
                    return id
                  }}
                />
              )}
              {['/account/card', '/account/card/details', '/profile/cards', '/profile/cards/details'].includes(
                path
              ) && (
                <CardViews
                  key={path}
                  details={path.endsWith('/details')}
                  openDetails={() => go(path + '/details')}
                  done={back}
                  addCard={() => go('/profile/cards/add')}
                />
              )}
              {path === '/profile/cards/add' && <AddCard onCancel={back} onDone={() => go('/profile/cards', true)} />}
              {path === '/account/statement' && (
                <StatementView
                  records={savingsRecords}
                  renderRows={rows => <RecordRows items={rows} open={showRecord} />}
                />
              )}
              {path === '/account/receipts' && (
                <section className="stack">
                  <p className="planning-note">Select a completed transaction to view or download its PDF receipt.</p>
                  <RecordRows items={posted} open={row => go('/receipts/' + row.id)} />
                </section>
              )}
              {zakat && (
                <ErrorBoundary>
                  <Zakat
                    records={records}
                    balance={balance}
                    go={go}
                    onPay={({id, institution, type, amount}) => {
                      const date = today()
                      setRecords(previous =>
                        settle(previous, {
                          id,
                          name: institution,
                          category: 'Zakat',
                          zakatType: type,
                          amount: -amount,
                          date,
                          status: 'Successful'
                        })
                      )
                    }}
                  />
                </ErrorBoundary>
              )}
              {!zakat &&
                !access &&
                !home &&
                !transfer &&
                !result &&
                !receipt &&
                !detail &&
                path !== '/account' &&
                path !== '/account/transactions' &&
                path !== '/profile' &&
                !profileSection &&
                !path.startsWith('/inbox') &&
                !path.startsWith('/account/') &&
                path !== '/profile/cards' &&
                !path.startsWith('/profile/cards/') && (
                  <ErrorBoundary key={path}>
                    <Extras
                      path={path}
                      dark={dark}
                      account={shownAccount}
                      records={everyday}
                      onSpend={spend}
                      onGive={({id, name, giftType, cause, amount}) => {
                        bus.emit('give', {id, name, cause, amount})
                        setRecords(previous =>
                          settle(previous, {
                            id,
                            name,
                            category: 'Giving',
                            giftType,
                            cause,
                            amount: -amount,
                            date: today(),
                            status: 'Successful'
                          })
                        )
                      }}
                      onCredit={(amount, name = 'Cashback', category = 'Income') => {
                        bus.emit('credit', {name, category, amount})
                        setRecords(previous =>
                          settle(previous, {
                            id: crypto.randomUUID(),
                            name,
                            category,
                            amount,
                            date: today(),
                            status: 'Successful'
                          })
                        )
                      }}
                      onCompanionSummary={setCompanionSummary}
                      go={go}
                      balance={balance}
                      newTransfer={newTransfer}
                      onPayment={(id, amount, status, name = 'Campus Bookshop') => {
                        setRecords(previous =>
                          settle(previous, {
                            id,
                            name,
                            amount: -amount,
                            category: name === 'Campus Bookshop' ? 'Education' : 'Payments',
                            date: new Date().toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            }),
                            status
                          })
                        )
                        go('/pay/result/' + id, true)
                      }}
                    />
                  </ErrorBoundary>
                )}
            </main>
          </div>
          <PaymentProcessingHost />

          <ScreenSkeleton
            key={path}
            path={path}
            skip={!!access || isEmbed || path === '/' || path.startsWith('/account/insights')}
          />
          {!access && (isPreview || canUseApp()) && (!transfer || step !== 'authorise') && !result && (
            <nav className="footer" aria-label="Main navigation">
              {tabs.map(([label, icon, slug = label.toLowerCase()]) => {
                if (slug === 'pay')
                  return <PayTabButton key={label} selected={active === slug} onTap={() => selectNav(slug)} go={go} />
                return (
                  <button
                    key={label}
                    className={(slug === 'pay' ? 'pay-tab ' : '') + (active === slug ? 'selected' : '')}
                    aria-current={active === slug ? 'page' : undefined}
                    onClick={() => selectNav(slug)}>
                    <span>
                      {slug === 'pay' ? (
                        <img src="/masrif/pay-tab.svg" width="48" height="48" alt="" />
                      ) : (
                        <Icon name={icon} />
                      )}
                    </span>
                    {label}
                  </button>
                )
              })}
            </nav>
          )}
        </div>
        <span className="phone-button action" aria-hidden="true" />
        <span className="phone-button vol-up" aria-hidden="true" />
        <span className="phone-button vol-down" aria-hidden="true" />
        <span className="phone-button power" aria-hidden="true" />
      </div>
    </div>
  )
}
