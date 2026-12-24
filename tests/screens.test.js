// Renders each screen once, to catch a missing import or a crash before anyone opens it.
import test, {after, before} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToString} from 'react-dom/server'

const memory = () => {
  const map = new Map()
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    clear: () => map.clear()
  }
}
globalThis.localStorage = memory()
globalThis.sessionStorage = memory()
globalThis.location = {origin: 'http://localhost', pathname: '/', search: '', hash: ''}
globalThis.history = {state: null, pushState() {}, replaceState() {}, back() {}}
globalThis.window = Object.assign(new EventTarget(), {
  location: globalThis.location,
  history: globalThis.history,
  matchMedia: () => ({matches: false, addEventListener() {}, removeEventListener() {}})
})
globalThis.matchMedia = window.matchMedia

let vite
before(async () => {
  vite = await createServer({
    cacheDir: 'node_modules/.vite-test',
    server: {middlewareMode: true, hmr: false, ws: false},
    appType: 'custom',
    logLevel: 'silent',
    optimizeDeps: {noDiscovery: true}
  })
})
after(async () => {
  await vite.close()
})

const load = async (file, name) => (await vite.ssrLoadModule('/src/' + file))[name]
const render = async (file, name, props = {}) =>
  renderToString(createElement(await load(file, name), {go() {}, ...props}))

const screens = [
  ['modules/islamic/Islamic.jsx', 'Islamic', {balance: 100000, records: []}],
  ['modules/takaful/Takaful.jsx', 'Takaful', {balance: 100000}],
  ['modules/smart-money/SmartMoney.jsx', 'SmartMoney', {records: []}],
  ['modules/market/Market.jsx', 'Market', {balance: 100000}],
  ['modules/business/Business.jsx', 'Business'],
  ['modules/family/Family.jsx', 'Family', {balance: 100000, role: 'parent'}],
  ['modules/family/Family.jsx', 'Family', {balance: 100000, role: 'student'}],
  ['modules/education-fund/Fund.jsx', 'Fund', {balance: 100000}],
  ['modules/id/Id.jsx', 'Id', {balance: 100000}],
  ['modules/campus/Campus.jsx', 'Campus', {balance: 100000, role: 'student'}],
  ['modules/zakat/Zakat.jsx', 'Zakat', {records: [], balance: 100000}],
  ['features/rewards/Rewards.jsx', 'Rewards', {records: []}],
  ['features/rewards/Rewards.jsx', 'Cashback'],
  ['features/rewards/Saving.jsx', 'Saving'],
  ['features/account/CardViews.jsx', 'CardViews', {details: false}],
  ['features/account/AddMoney.jsx', 'AddMoney', {account: {id: 'savings', name: 'Savings', number: '0000 0000 0001'}}],
  ['features/apply/Applications.jsx', 'ApplyAccount', {balance: 100000}],
  ['features/apply/Applications.jsx', 'ApplyCard'],
  ['features/pay/PayViews.jsx', 'PayViews', {path: '/pay', balance: 100000}],
  ['features/pay/PayViews.jsx', 'PayViews', {path: '/pay/receive', balance: 100000}],
  ['features/pay/PayViews.jsx', 'PayViews', {path: '/pay/code', balance: 100000}]
]

for (const [file, name, props] of screens) {
  test(
    name + ' renders' + (props?.role ? ' for a ' + props.role : '') + (props?.path ? ' at ' + props.path : ''),
    async () => {
      assert.ok((await render(file, name, props)).length > 50)
    }
  )
}

test('the payment screen shows the amount and payee while processing', async () => {
  const html = await render('components/PaymentProcessing.jsx', 'PaymentProcessing', {
    amount: 1250,
    name: 'Campus Bookshop',
    onDone() {}
  })
  assert.match(html, /Processing payment/)
  assert.match(html, /RM 12\.50/)
  assert.match(html, /Campus Bookshop/)
})

test('a crashed screen offers a restart', async () => {
  const ErrorBoundary = await load('components/ErrorBoundary.jsx', 'ErrorBoundary')
  const boundary = new ErrorBoundary({children: 'x'})
  boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('boom'))
  assert.match(renderToString(boundary.render()), /Something went wrong/)
})
