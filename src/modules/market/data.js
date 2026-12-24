import {isoDay, addDays} from '../../lib/date.js'
export {isoDay, addDays, fmt} from '../../lib/date.js'
/* SKEB Market: shops, products, halal certificate check, prices, promotions and orders.
   Every shop, product, certificate and review below is sample content. A real launch checks certificates
   against the certifying body and vets sellers first. Money is in sen. */

export const marketKey = 'masrif-demo-market'
export const sellerId = 'm-adam'

const cert = (number, expires) => ({number, issuer: 'Sample Halal Authority', expires, checked: '2026-12-01'})
const item = (id, name, price, studentPrice, note, icon, art, options) => ({
  id,
  name,
  price,
  studentPrice,
  note,
  icon,
  art,
  options,
  stock: 20
})
const serving = {label: 'Serving', values: ['Hot', 'Iced']}

export const merchants = [
  {
    id: 'm1',
    name: 'Kedai Kopi Seri',
    kind: 'Campus',
    category: 'Food and drink',
    area: 'Student centre',
    delivery: false,
    halalClaim: true,
    cert: cert('HC-SAMPLE-1001', '2027-06-30'),
    about: 'Coffee, tea and breakfast, made fresh near the lecture halls.'
  },
  {
    id: 'm2',
    name: 'Warung Nusantara',
    kind: 'Campus',
    category: 'Food and drink',
    area: 'Campus canteen',
    delivery: false,
    halalClaim: true,
    cert: cert('HC-SAMPLE-1002', '2027-02-28'),
    about: 'Home-style rice and noodle dishes at student prices.'
  },
  {
    id: 'm3',
    name: 'Campus Bookshop',
    kind: 'Campus',
    category: 'Books and stationery',
    area: 'Library block',
    delivery: true,
    halalClaim: false,
    cert: null,
    about: 'Textbooks, notebooks and exam supplies.'
  },
  {
    id: 'm4',
    name: 'TechNest Gadgets',
    kind: 'SME',
    category: 'Gadgets',
    area: 'Shah Alam',
    delivery: true,
    halalClaim: false,
    cert: null,
    about: 'Everyday gadgets for study and travel, with a one-year warranty.'
  },
  {
    id: 'm5',
    name: 'Madu Hutan Asli',
    kind: 'SME',
    category: 'Food and drink',
    area: 'Raub, Pahang',
    delivery: true,
    halalClaim: true,
    cert: cert('HC-SAMPLE-2001', '2027-03-15'),
    about: 'Honey, dates and nuts from local suppliers.'
  },
  {
    id: 'm6',
    name: 'Azlina Cookies',
    kind: 'Student seller',
    category: 'Food and drink',
    area: 'Hostel block C',
    delivery: true,
    halalClaim: true,
    cert: cert('HC-SAMPLE-3001', '2026-11-30'),
    about: 'Home-baked cookies and kuih by a final-year student.'
  },
  {
    id: 'm7',
    name: 'Hijab by Nadia',
    kind: 'Student seller',
    category: 'Fashion',
    area: 'Kuala Lumpur',
    delivery: true,
    halalClaim: false,
    cert: null,
    about: 'Cotton tudung and scarves, designed and sewn by a student.'
  },
  {
    id: 'm8',
    name: 'Pustaka Ilmu',
    kind: 'SME',
    category: 'Books and stationery',
    area: 'Bangi',
    delivery: true,
    halalClaim: false,
    cert: null,
    about: 'Study guides, journals and reading accessories.'
  }
]

export const products = {
  m1: [
    item('p1', 'Kopi O', 280, 250, 'Freshly brewed', 'cup', 'kopi', serving),
    item('p2', 'Teh tarik', 320, 290, 'Pulled milk tea', 'cup', 'teh', serving),
    item('p3', 'Nasi lemak ayam', 790, 690, 'With fried chicken and sambal', 'cup', 'lemak', {
      label: 'Sambal',
      values: ['Normal', 'Less spicy']
    }),
    item('p4', 'Roti canai (2 pieces)', 350, null, 'With dhal', 'cup', 'roti')
  ],
  m2: [
    item('p5', 'Mee goreng', 650, 590, 'Fried yellow noodles', 'cup', 'mee', {
      label: 'Spice',
      values: ['Spicy', 'Mild']
    }),
    item('p6', 'Nasi ayam', 800, 720, 'Rice, chicken and soup', 'cup', 'ayam', {
      label: 'Chicken',
      values: ['Roasted', 'Fried']
    }),
    item('p7', 'Air sirap', 200, null, 'Cold', 'cup', 'sirap')
  ],
  m3: [
    item('p8', 'A4 notebook (3 pack)', 1290, 1090, '80 sheets each', 'book', 'notebooks'),
    item('p9', 'Highlighter set', 890, 790, 'Six colours', 'book', 'highlighters'),
    item('p10', 'Scientific calculator', 5990, 5490, 'Exam approved model', 'book', 'calculator')
  ],
  m4: [
    item('p11', 'Power bank 10,000 mAh', 6900, 5900, 'Fast charging', 'bolt', 'powerbank', {
      label: 'Colour',
      values: ['Black', 'White']
    }),
    item('p12', 'Wireless earbuds', 8900, 7900, 'Up to 20 hours with the case', 'bolt', 'earbuds', {
      label: 'Colour',
      values: ['Black', 'White']
    }),
    item('p13', 'Laptop sleeve 14 inch', 3900, 3400, 'Water resistant', 'bag', 'sleeve', {
      label: 'Colour',
      values: ['Grey', 'Navy']
    })
  ],
  m5: [
    item('p14', 'Wild honey 500 g', 4500, 4200, 'Raw and unfiltered', 'gift', 'honey'),
    item('p15', 'Ajwa dates 500 g', 5500, null, 'Soft and sweet', 'gift', 'dates'),
    item('p16', 'Mixed nuts 250 g', 2800, 2500, 'Unsalted', 'gift', 'nuts')
  ],
  m6: [
    item('p17', 'Butter cookies jar', 2200, 1900, 'About 30 pieces', 'gift', 'cookies'),
    item('p18', 'Kuih tart box', 2800, null, 'Box of 12', 'gift', 'tart')
  ],
  m7: [
    item('p19', 'Cotton tudung', 3500, 3000, 'Plain cotton', 'bag', 'tudung', {
      label: 'Colour',
      values: ['Navy', 'Black', 'Maroon', 'Cream', 'Sage']
    }),
    item('p20', 'Printed scarf', 4500, 3900, 'Limited prints', 'bag', 'scarf', {
      label: 'Print',
      values: ['Floral', 'Geometric']
    })
  ],
  m8: [
    item('p21', 'Study guide: Accounting', 3900, 3400, 'Second edition', 'book', 'guide'),
    item('p22', 'Quran stand (wood)', 4200, null, 'Folds flat', 'book', 'stand'),
    item('p23', 'Journal notebook', 1800, 1500, 'Dotted pages', 'book', 'journal')
  ]
}

/* Food shops show a menu: each item sits in a section and may have paid extras. */
export const menuSections = ['Meals', 'Drinks', 'Snacks']
export const isFood = merchant => merchant.category === 'Food and drink'
const eggs = [
  {name: 'Fried egg', price: 100},
  {name: 'Extra sambal', price: 50}
]
const menu = {
  p1: ['Drinks'],
  p2: ['Drinks'],
  p3: ['Meals', eggs],
  p4: ['Meals'],
  p5: ['Meals', eggs],
  p6: ['Meals', [{name: 'Extra rice', price: 150}]],
  p7: ['Drinks'],
  p14: ['Snacks'],
  p15: ['Snacks'],
  p16: ['Snacks'],
  p17: ['Snacks'],
  p18: ['Snacks']
}
for (const entry of Object.values(products).flat())
  if (menu[entry.id]) [entry.section, entry.addons = []] = menu[entry.id]
export const extrasPrice = (product, extras = []) =>
  (product.addons || []).filter(addon => extras.includes(addon.name)).reduce((sum, addon) => sum + addon.price, 0)

export const promos = [
  {
    code: 'STUDENT10',
    title: '10% off for students',
    text: 'Up to RM 10 off orders of RM 20 or more. Needs verified student status.',
    rule: 'student'
  },
  {
    code: 'CAMPUS5',
    title: 'RM 5 off on campus',
    text: 'RM 5 off orders of RM 30 or more from campus shops.',
    rule: 'campus'
  },
  {
    code: 'HALAL5',
    title: '5% off halal-certified shops',
    text: 'Up to RM 5 off orders of RM 15 or more from shops with a valid halal certificate.',
    rule: 'halal'
  }
]

/* Who the buyer is dealing with. Sample details; a real launch collects and checks them before a shop goes live. */
const trader = (legalName, registration, address, slug) => ({
  legalName,
  registration,
  address,
  email: slug + '@example.com',
  phone: '+60 3-0000 0000'
})
const traders = {
  m1: trader('Seri Kopi Enterprise', 'SAMPLE-SSM-0001', 'Student centre, UMPSA', 'kopiseri'),
  m2: trader('Nusantara Food Enterprise', 'SAMPLE-SSM-0002', 'Campus canteen, UMPSA', 'nusantara'),
  m3: trader('Campus Bookshop Sdn. Bhd.', 'SAMPLE-SSM-0003', 'Library block, UMPSA', 'bookshop'),
  m4: trader('TechNest Trading', 'SAMPLE-SSM-0004', 'Seksyen 7, Shah Alam, Selangor', 'technest'),
  m5: trader('Madu Hutan Asli Enterprise', 'SAMPLE-SSM-0005', 'Raub, Pahang', 'maduhutan'),
  m6: trader('Azlina (student seller)', 'Student ID checked (sample)', 'Hostel block C, UMPSA', 'azlina'),
  m7: trader('Nadia (student seller)', 'Student ID checked (sample)', 'Kuala Lumpur', 'nadia'),
  m8: trader('Pustaka Ilmu Enterprise', 'SAMPLE-SSM-0008', 'Bandar Baru Bangi, Selangor', 'pustakailmu'),
  [sellerId]: trader('Adam (student seller)', 'Student ID checked (sample)', 'On campus, UMPSA', 'adamcorner')
}
export const traderOf = merchantId => traders[merchantId]

export const reasons = ['Item not received', 'Item not as described', 'Wrong item', 'Quality problem', 'Other']
export const schools = ['UMPSA', 'Sample College', 'Sample Polytechnic']
export const sellerKinds = ['Student seller', 'SME', 'Campus stall']
export const sellerCategories = ['Food and drink', 'Books and stationery', 'Gadgets', 'Fashion', 'Other']
export const deliveryFee = 500
export const freeDeliveryOver = 8000

export const marketStart = {
  student: null,
  halalOnly: false,
  address: null,
  cart: {merchantId: '', items: []},
  orders: [
    {
      id: 'MKT-5C21A9',
      merchantId: 'm3',
      items: [{productId: 'p8', name: 'A4 notebook (3 pack)', qty: 1, price: 1290}],
      subtotal: 1290,
      discount: 0,
      fee: 0,
      total: 1290,
      method: 'Pickup',
      placedAt: 0,
      date: '2026-11-28',
      address: null,
      recordId: '',
      reviewed: false,
      dispute: '',
      promo: '',
      escrow: 'held',
      messages: []
    }
  ],
  reviews: {},
  disputes: [],
  chats: {},
  applications: [],
  seller: {
    approved: true,
    shopName: 'Adam Corner Store',
    paidOut: 0,
    products: [
      {
        id: 's1',
        name: 'Handmade pencil case',
        price: 1800,
        studentPrice: 1500,
        stock: 12,
        note: 'Canvas, with zip',
        icon: 'bag',
        art: 'pencilcase'
      },
      {
        id: 's2',
        name: 'Weekly study planner',
        price: 1500,
        studentPrice: null,
        stock: 25,
        note: 'A5, 52 pages',
        icon: 'book',
        art: 'planner'
      },
      {
        id: 's3',
        name: 'Sticker pack',
        price: 600,
        studentPrice: 500,
        stock: 40,
        note: '20 vinyl stickers',
        icon: 'gift',
        art: 'stickers'
      }
    ],
    orders: [
      {
        id: 'SO-1001',
        buyer: 'Hana R.',
        lines: [{name: 'Handmade pencil case', qty: 2, price: 1800}],
        total: 3600,
        method: 'Pickup',
        status: 'New',
        date: '2026-12-05',
        paid: false
      },
      {
        id: 'SO-1002',
        buyer: 'Irfan S.',
        lines: [
          {name: 'Weekly study planner', qty: 1, price: 1500},
          {name: 'Sticker pack', qty: 3, price: 600}
        ],
        total: 3300,
        method: 'Delivery',
        status: 'Accepted',
        date: '2026-12-04',
        paid: false
      },
      {
        id: 'SO-0999',
        buyer: 'Lina M.',
        lines: [{name: 'Sticker pack', qty: 5, price: 600}],
        total: 3000,
        method: 'Pickup',
        status: 'Completed',
        date: '2026-12-01',
        paid: false
      }
    ]
  }
}

export const sellerStatuses = ['New', 'Accepted', 'Packed', 'Completed']
export const nextSellerAction = status =>
  ({New: 'Accept order', Accepted: 'Mark as packed', Packed: 'Mark as completed'})[status] || ''

/* ----- dates ----- */

/* ----- shops and products ----- */
export const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
/* The shop run in SKEB Business, with defaults for anything the seller has not set yet. */
export function shopOf(seller, now = new Date()) {
  const shop = {
    id: sellerId,
    name: seller.shopName,
    kind: seller.kind || 'Student seller',
    category: seller.category || 'Books and stationery',
    area: seller.area || 'On campus',
    about: seller.about || 'Handmade stationery from a student entrepreneur.',
    delivery: seller.delivery ?? true,
    halalClaim: Boolean(seller.cert),
    cert: seller.cert || null,
    photo: seller.photo || '',
    cover: seller.cover || '',
    closed: Boolean(seller.paused),
    days: seller.days || weekDays.slice(0, 5),
    opensAt: seller.opensAt || '09:00',
    closesAt: seller.closesAt || '17:00',
    prep: seller.prep || '30 minutes',
    busy: Boolean(seller.busy)
  }
  // a food shop also closes itself outside its opening hours
  const afterHours = isFood(shop) && !openAt(shop, now)
  return {...shop, afterHours, closed: shop.closed || afterHours, busy: isFood(shop) && shop.busy}
}
export function openAt({days, opensAt, closesAt}, now) {
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
  return days.includes(weekDays[(now.getDay() + 6) % 7]) && time >= opensAt && time < closesAt
}
/* "Mon to Fri, 09:00 to 17:00": days in a row are written as a range. */
export function hoursText({days, opensAt, closesAt}) {
  const first = weekDays.indexOf(days[0])
  const inRow = days.length > 2 && days.every((day, index) => weekDays[first + index] === day)
  return (
    (days.length === 7 ? 'Every day' : inRow ? days[0] + ' to ' + days[days.length - 1] : days.join(', ')) +
    ', ' +
    opensAt +
    ' to ' +
    closesAt
  )
}
export function allMerchants(store) {
  return [...merchants, shopOf(store.seller)]
}
export const productsOf = (store, merchantId) =>
  merchantId === sellerId
    ? store.seller.products
        .filter(product => !product.hidden)
        .map(product => (product.soldOutOn === isoDay() ? {...product, stock: 0} : product))
    : products[merchantId] || []
export function findProduct(store, merchantId, productId) {
  return productsOf(store, merchantId).find(entry => entry.id === productId)
}

/* valid: show the halal mark. expired: the claim is hidden and the seller must renew. none: no halal claim. */
export function halalStatus(merchant, today = isoDay()) {
  if (!merchant.halalClaim) return 'none'
  if (!merchant.cert) return 'expired'
  return merchant.cert.expires >= today ? 'valid' : 'expired'
}

export const isStudent = (store, today = isoDay()) => Boolean(store.student && store.student.validUntil >= today)
export const unitPrice = (product, student) => (student && product.studentPrice ? product.studentPrice : product.price)

/* Ratings come only from reviews left after an order. With none, the screen says "New". */
const average = reviews => ({
  avg: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0,
  count: reviews.length
})
export const ratingOf = (merchant, store) => average(store.reviews[merchant.id] || [])
export const reviewsOfProduct = (store, merchantId, productId) =>
  (store.reviews[merchantId] || []).filter(review => (review.productIds || []).includes(productId))
export const productRating = (store, merchantId, productId) => average(reviewsOfProduct(store, merchantId, productId))

/* ----- cart and promotions ----- */
export const lineKey = line =>
  line.productId +
  '|' +
  (line.variant || '') +
  (line.extras?.length ? '|' + line.extras.join('+') : '') +
  (line.note ? '|' + line.note : '')
/* Adds to a cart of one shop. All options of a product share its stock. */
export function addLine(items, {productId, variant = '', extras = [], note = '', qty}, stock) {
  const wanted = {productId, variant, ...(extras.length && {extras}), ...(note && {note})}
  const others = items
    .filter(line => line.productId === productId && lineKey(line) !== lineKey(wanted))
    .reduce((sum, line) => sum + line.qty, 0)
  const existing = items.find(line => lineKey(line) === lineKey(wanted))
  const next = Math.min(Math.max(0, stock - others), (existing?.qty || 0) + qty)
  if (next <= 0) return items
  return existing
    ? items.map(line => (line === existing ? {...line, qty: next} : line))
    : [...items, {...wanted, qty: next}]
}
export function cartLines(store, student) {
  const merchant = allMerchants(store).find(entry => entry.id === store.cart.merchantId)
  const lines = store.cart.items
    .map(line => {
      const product = findProduct(store, store.cart.merchantId, line.productId)
      return product
        ? {
            product,
            productId: product.id,
            qty: line.qty,
            variant: line.variant || '',
            extras: line.extras || [],
            note: line.note || '',
            price: unitPrice(product, student) + extrasPrice(product, line.extras)
          }
        : null
    })
    .filter(Boolean)
  return {merchant, lines, subtotal: lines.reduce((sum, line) => sum + line.price * line.qty, 0)}
}

export function applyPromo(code, {subtotal, merchant, student, today = isoDay()}) {
  const promo = promos.find(entry => entry.code === String(code).trim().toUpperCase())
  if (!promo) return {ok: false, reason: 'That code is not valid.'}
  if (promo.rule === 'student') {
    if (!student) return {ok: false, reason: 'This code needs verified student status.'}
    if (subtotal < 2000) return {ok: false, reason: 'Spend RM 20 or more to use this code.'}
    return {ok: true, promo, discount: Math.min(1000, Math.round(subtotal * 0.1))}
  }
  if (promo.rule === 'campus') {
    if (merchant.kind !== 'Campus') return {ok: false, reason: 'This code is for campus shops only.'}
    if (subtotal < 3000) return {ok: false, reason: 'Spend RM 30 or more to use this code.'}
    return {ok: true, promo, discount: 500}
  }
  if (halalStatus(merchant, today) !== 'valid')
    return {ok: false, reason: 'This code is for shops with a valid halal certificate.'}
  if (subtotal < 1500) return {ok: false, reason: 'Spend RM 15 or more to use this code.'}
  return {ok: true, promo, discount: Math.min(500, Math.round(subtotal * 0.05))}
}

/* The voucher that saves the most on this cart, or null when none can be used. */
export function bestVoucher(cart) {
  const usable = promos
    .map(promo => ({code: promo.code, result: applyPromo(promo.code, cart)}))
    .filter(entry => entry.result.ok)
  return usable.sort((a, b) => b.result.discount - a.result.discount)[0]?.code || null
}

export const feeFor = (method, subtotal) => (method === 'Delivery' && subtotal < freeDeliveryOver ? deliveryFee : 0)

/* ----- order progress, worked out from the time since the order was placed ----- */
export const stagesFor = method =>
  method === 'Delivery'
    ? ['Placed', 'Preparing', 'On the way', 'Delivered']
    : ['Placed', 'Preparing', 'Ready for pickup', 'Collected']
export function orderStage(order, now = Date.now()) {
  // An order for a shop run in SKEB Business moves when the seller moves it, not with time.
  if (order.sellerStatus) return {New: 0, Accepted: 1, Packed: 2, Completed: 3}[order.sellerStatus] ?? 0
  if (!order.placedAt) return 3
  const minutes = (now - order.placedAt) / 60000
  return minutes < 1 ? 0 : minutes < 3 ? 1 : minutes < 6 ? 2 : 3
}

/* ----- product display ----- */
const hash = text => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100003, 7)
export const toneOf = id => hash(id) % 6
export const percentOff = (product, student) => {
  const price = unitPrice(product, student)
  return price < product.price ? Math.round((1 - price / product.price) * 100) : 0
}
export const categories = [
  ['Food and drink', 'cup'],
  ['Books and stationery', 'book'],
  ['Gadgets', 'bolt'],
  ['Fashion', 'bag'],
  ['Halal', 'shield'],
  ['Campus', 'user']
]
export const sorts = ['Recommended', 'Top rated', 'Price: low to high', 'Price: high to low']

export function browseProducts(
  store,
  {query = '', category = 'All', sort = 'Recommended', halalOnly = false, student = false, today = isoDay()}
) {
  const text = query.trim().toLowerCase()
  const list = allMerchants(store)
    .flatMap(merchant => productsOf(store, merchant.id).map(product => ({product, merchant})))
    .filter(({product, merchant}) => {
      if (halalOnly && halalStatus(merchant, today) !== 'valid') return false
      if (category === 'Halal' && halalStatus(merchant, today) !== 'valid') return false
      if (category === 'Campus' && merchant.kind !== 'Campus') return false
      if (category !== 'All' && category !== 'Halal' && category !== 'Campus' && merchant.category !== category)
        return false
      return !text || (product.name + ' ' + merchant.name + ' ' + merchant.category).toLowerCase().includes(text)
    })
  const stars = entry => productRating(store, entry.merchant.id, entry.product.id).avg
  const by = {
    Recommended: (a, b) => hash(a.product.id) - hash(b.product.id),
    'Top rated': (a, b) => stars(b) - stars(a),
    'Price: low to high': (a, b) => unitPrice(a.product, student) - unitPrice(b.product, student),
    'Price: high to low': (a, b) => unitPrice(b.product, student) - unitPrice(a.product, student)
  }
  return list.sort(by[sort] || by.Recommended)
}

/* ----- escrow: SKEB holds the payment until the buyer confirms, or until the protection window ends ----- */
export const escrowDays = 15
export const releaseDate = order => addDays(order.date, escrowDays)
export function escrowOf(order, today = isoDay()) {
  if (order.escrow === 'refunded' || order.escrow === 'released') return order.escrow
  // An open refund request keeps the money held, even after the protection window.
  if (order.refund) return 'held'
  return releaseDate(order) < today ? 'released' : 'held'
}
/* Money comes straight back only while the shop has not started. After that the buyer asks for a refund:
   requested -> the shop approves (money returns) or declines -> the buyer may ask SKEB to decide (escalated). */
export const canCancel = (order, now = Date.now(), today = isoDay()) =>
  escrowOf(order, today) === 'held' && !order.refund && orderStage(order, now) === 0
export const refundLabels = {
  requested: 'Waiting for the shop',
  declined: 'The shop said no',
  escalated: 'SKEB is deciding'
}

export const cashbackFor = (order, student) => Math.round(((order.subtotal - order.discount) * (student ? 2 : 1)) / 100)

/* ----- order timeline times and chat ----- */
export const stageOffsets = [0, 1, 3, 6]
export const clock = ms => new Date(ms).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})
export const askMessages = ['Is this available?', 'When can I collect it?', 'Is it halal?']
export function askReply(text, merchant) {
  const lower = text.toLowerCase()
  if (lower.includes('halal'))
    return halalStatus(merchant) === 'valid'
      ? 'Yes. Our certificate is shown on our shop page.'
      : 'We do not show a halal certificate. Please check the details before you buy.'
  if (lower.includes('available') || lower.includes('stock')) return 'The stock shown on the product page is current.'
  if (lower.includes('collect') || lower.includes('when'))
    return 'Order first, then you will get an alert when it is ready.'
  return 'Thanks for your message. We will reply as soon as we can.'
}
export const quickMessages = [
  'Is my order ready?',
  'Can I change the pickup time?',
  'Please add less sugar or spice',
  'Thank you!'
]
export function shopReply(text) {
  const lower = text.toLowerCase()
  if (lower.includes('ready')) return 'We are preparing it now. You will get an alert when it is ready.'
  if (lower.includes('time') || lower.includes('change'))
    return 'Yes, tell us the time you want and we will try to keep it ready.'
  if (lower.includes('thank')) return 'You are welcome!'
  return 'Thanks for your message. We will reply as soon as we can.'
}
