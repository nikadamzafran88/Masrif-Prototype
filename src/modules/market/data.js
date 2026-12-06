/* SKEB Market: shops, products, halal certificate check, prices, promotions and orders.
   Every shop, product, certificate and review below is sample content. A real launch checks certificates
   against the certifying body and vets sellers first. Money is in sen. */

export const marketKey = 'masrif-demo-market'
export const sellerId = 'm-adam'

const cert = (number, expires) => ({number, issuer: 'Sample Halal Authority', expires, checked: '2026-12-01'})
const item = (id, name, price, studentPrice, note, icon) => ({id, name, price, studentPrice, note, icon, stock: 20})

export const merchants = [
  {id:'m1', name:'Kedai Kopi Seri', kind:'Campus', category:'Food and drink', area:'Student centre', delivery:false, halalClaim:true, cert:cert('HC-SAMPLE-1001', '2027-06-30'), rating:[4.6, 128],
   about:'Coffee, tea and breakfast, made fresh near the lecture halls.'},
  {id:'m2', name:'Warung Nusantara', kind:'Campus', category:'Food and drink', area:'Campus canteen', delivery:false, halalClaim:true, cert:cert('HC-SAMPLE-1002', '2027-02-28'), rating:[4.4, 96],
   about:'Home-style rice and noodle dishes at student prices.'},
  {id:'m3', name:'Campus Bookshop', kind:'Campus', category:'Books and stationery', area:'Library block', delivery:true, halalClaim:false, cert:null, rating:[4.5, 211],
   about:'Textbooks, notebooks and exam supplies.'},
  {id:'m4', name:'TechNest Gadgets', kind:'SME', category:'Gadgets', area:'Shah Alam', delivery:true, halalClaim:false, cert:null, rating:[4.3, 74],
   about:'Everyday gadgets for study and travel, with a one-year warranty.'},
  {id:'m5', name:'Madu Hutan Asli', kind:'SME', category:'Food and drink', area:'Raub, Pahang', delivery:true, halalClaim:true, cert:cert('HC-SAMPLE-2001', '2027-03-15'), rating:[4.8, 58],
   about:'Honey, dates and nuts from local suppliers.'},
  {id:'m6', name:'Azlina Cookies', kind:'Student seller', category:'Food and drink', area:'Hostel block C', delivery:true, halalClaim:true, cert:cert('HC-SAMPLE-3001', '2026-11-30'), rating:[4.7, 31],
   about:'Home-baked cookies and kuih by a final-year student.'},
  {id:'m7', name:'Hijab by Nadia', kind:'Student seller', category:'Fashion', area:'Kuala Lumpur', delivery:true, halalClaim:false, cert:null, rating:[4.6, 44],
   about:'Cotton tudung and scarves, designed and sewn by a student.'},
  {id:'m8', name:'Pustaka Ilmu', kind:'SME', category:'Books and stationery', area:'Bangi', delivery:true, halalClaim:false, cert:null, rating:[4.5, 67],
   about:'Study guides, journals and reading accessories.'},
]

export const products = {
  m1: [item('p1', 'Kopi O', 280, 250, 'Hot or iced', 'cup'), item('p2', 'Teh tarik', 320, 290, 'Hot or iced', 'cup'), item('p3', 'Nasi lemak ayam', 790, 690, 'With fried chicken and sambal', 'cup'), item('p4', 'Roti canai (2 pieces)', 350, null, 'With dhal', 'cup')],
  m2: [item('p5', 'Mee goreng', 650, 590, 'Spicy or mild', 'cup'), item('p6', 'Nasi ayam', 800, 720, 'Rice, chicken and soup', 'cup'), item('p7', 'Air sirap', 200, null, 'Cold', 'cup')],
  m3: [item('p8', 'A4 notebook (3 pack)', 1290, 1090, '80 sheets each', 'book'), item('p9', 'Highlighter set', 890, 790, 'Six colours', 'book'), item('p10', 'Scientific calculator', 5990, 5490, 'Exam approved model', 'book')],
  m4: [item('p11', 'Power bank 10,000 mAh', 6900, 5900, 'Fast charging', 'bolt'), item('p12', 'Wireless earbuds', 8900, 7900, 'Up to 20 hours with the case', 'bolt'), item('p13', 'Laptop sleeve 14 inch', 3900, 3400, 'Water resistant', 'bag')],
  m5: [item('p14', 'Wild honey 500 g', 4500, 4200, 'Raw and unfiltered', 'gift'), item('p15', 'Ajwa dates 500 g', 5500, null, 'Soft and sweet', 'gift'), item('p16', 'Mixed nuts 250 g', 2800, 2500, 'Unsalted', 'gift')],
  m6: [item('p17', 'Butter cookies jar', 2200, 1900, 'About 30 pieces', 'gift'), item('p18', 'Kuih tart box', 2800, null, 'Box of 12', 'gift')],
  m7: [item('p19', 'Cotton tudung', 3500, 3000, 'Plain, five colours', 'bag'), item('p20', 'Printed scarf', 4500, 3900, 'Limited prints', 'bag')],
  m8: [item('p21', 'Study guide: Accounting', 3900, 3400, 'Second edition', 'book'), item('p22', 'Quran stand (wood)', 4200, null, 'Folds flat', 'book'), item('p23', 'Journal notebook', 1800, 1500, 'Dotted pages', 'book')],
}

export const promos = [
  {code:'STUDENT10', title:'10% off for students', text:'Up to RM 10 off orders of RM 20 or more. Needs verified student status.', rule:'student'},
  {code:'CAMPUS5', title:'RM 5 off on campus', text:'RM 5 off orders of RM 30 or more from campus shops.', rule:'campus'},
  {code:'HALAL5', title:'5% off halal-certified shops', text:'Up to RM 5 off orders of RM 15 or more from shops with a valid halal certificate.', rule:'halal'},
]

export const reasons = ['Item not received', 'Item not as described', 'Wrong item', 'Quality problem', 'Other']
export const schools = ['University of Sample', 'Sample College', 'Sample Polytechnic']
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
    {id:'MKT-5C21A9', merchantId:'m3', items:[{productId:'p8', name:'A4 notebook (3 pack)', qty:1, price:1290}], subtotal:1290, discount:0, fee:0, total:1290, method:'Pickup',
     placedAt: 0, date:'2026-11-28', address:null, recordId:'', reviewed:false, dispute:'', promo:'', escrow:'held', messages:[]},
  ],
  reviews: {},
  disputes: [],
  applications: [],
  seller: {
    approved: true, shopName: 'Adam Corner Store', paidOut: 0,
    products: [
      {id:'s1', name:'Handmade pencil case', price:1800, studentPrice:1500, stock:12, note:'Canvas, with zip', icon:'bag'},
      {id:'s2', name:'Weekly study planner', price:1500, studentPrice:null, stock:25, note:'A5, 52 pages', icon:'book'},
      {id:'s3', name:'Sticker pack', price:600, studentPrice:500, stock:40, note:'20 vinyl stickers', icon:'gift'},
    ],
    orders: [
      {id:'SO-1001', buyer:'Hana R.', lines:[{name:'Handmade pencil case', qty:2, price:1800}], total:3600, method:'Pickup', status:'New', date:'2026-12-05', paid:false},
      {id:'SO-1002', buyer:'Irfan S.', lines:[{name:'Weekly study planner', qty:1, price:1500}, {name:'Sticker pack', qty:3, price:600}], total:3300, method:'Delivery', status:'Accepted', date:'2026-12-04', paid:false},
      {id:'SO-0999', buyer:'Lina M.', lines:[{name:'Sticker pack', qty:5, price:600}], total:3000, method:'Pickup', status:'Completed', date:'2026-12-01', paid:false},
    ],
  },
}

export const sellerStatuses = ['New', 'Accepted', 'Packed', 'Completed']
export const nextSellerAction = status => ({New: 'Accept order', Accepted: 'Mark as packed', Packed: 'Mark as completed'})[status] || ''

/* ----- dates ----- */
export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')

/* ----- shops and products ----- */
export function allMerchants(store) {
  return [...merchants, {id: sellerId, name: store.seller.shopName, kind: 'Student seller', category: 'Books and stationery', area: 'On campus', delivery: true, halalClaim: false, cert: null, rating: [4.9, 12],
    about: 'Handmade stationery from a student entrepreneur.'}]
}
export const productsOf = (store, merchantId) => merchantId === sellerId ? store.seller.products : (products[merchantId] || [])
export function findProduct(store, merchantId, productId) { return productsOf(store, merchantId).find(entry => entry.id === productId) }

/* valid: show the halal mark. expired: the claim is hidden and the seller must renew. none: no halal claim. */
export function halalStatus(merchant, today = isoDay()) {
  if (!merchant.halalClaim) return 'none'
  if (!merchant.cert) return 'expired'
  return merchant.cert.expires >= today ? 'valid' : 'expired'
}

export const isStudent = (store, today = isoDay()) => Boolean(store.student && store.student.validUntil >= today)
export const unitPrice = (product, student) => student && product.studentPrice ? product.studentPrice : product.price

export function ratingOf(merchant, store) {
  const mine = store.reviews[merchant.id] || []
  const [avg, count] = merchant.rating
  const total = avg * count + mine.reduce((sum, review) => sum + review.rating, 0)
  return {avg: total / (count + mine.length), count: count + mine.length}
}

/* ----- cart and promotions ----- */
export function cartLines(store, student) {
  const merchant = allMerchants(store).find(entry => entry.id === store.cart.merchantId)
  const lines = store.cart.items.map(line => {
    const product = findProduct(store, store.cart.merchantId, line.productId)
    return product ? {product, qty: line.qty, price: unitPrice(product, student)} : null
  }).filter(Boolean)
  return {merchant, lines, subtotal: lines.reduce((sum, line) => sum + line.price * line.qty, 0)}
}

export function applyPromo(code, {subtotal, merchant, student, today = isoDay()}) {
  const promo = promos.find(entry => entry.code === String(code).trim().toUpperCase())
  if (!promo) return {ok: false, reason: 'That code is not valid.'}
  if (promo.rule === 'student') {
    if (!student) return {ok: false, reason: 'This code needs verified student status.'}
    if (subtotal < 2000) return {ok: false, reason: 'Spend RM 20 or more to use this code.'}
    return {ok: true, promo, discount: Math.min(1000, Math.round(subtotal * .1))}
  }
  if (promo.rule === 'campus') {
    if (merchant.kind !== 'Campus') return {ok: false, reason: 'This code is for campus shops only.'}
    if (subtotal < 3000) return {ok: false, reason: 'Spend RM 30 or more to use this code.'}
    return {ok: true, promo, discount: 500}
  }
  if (halalStatus(merchant, today) !== 'valid') return {ok: false, reason: 'This code is for shops with a valid halal certificate.'}
  if (subtotal < 1500) return {ok: false, reason: 'Spend RM 15 or more to use this code.'}
  return {ok: true, promo, discount: Math.min(500, Math.round(subtotal * .05))}
}

export const feeFor = (method, subtotal) => method === 'Delivery' && subtotal < freeDeliveryOver ? deliveryFee : 0

/* ----- order progress, worked out from the time since the order was placed ----- */
export const stagesFor = method => method === 'Delivery' ? ['Placed', 'Preparing', 'On the way', 'Delivered'] : ['Placed', 'Preparing', 'Ready for pickup', 'Collected']
export function orderStage(order, now = Date.now()) {
  if (!order.placedAt) return 3
  const minutes = (now - order.placedAt) / 60000
  return minutes < 1 ? 0 : minutes < 3 ? 1 : minutes < 6 ? 2 : 3
}

/* ----- product display: sample ratings, sales and colours so the grid looks like a real marketplace ----- */
const hash = text => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100003, 7)
export const toneOf = id => hash(id) % 6
export const soldOf = id => 20 + hash(id + 's') % 880
export const productRating = (product, merchant) => Math.min(5, Math.max(3.8, merchant.rating[0] + ((hash(product.id) % 5) - 2) / 10))
export const percentOff = (product, student) => { const price = unitPrice(product, student); return price < product.price ? Math.round((1 - price / product.price) * 100) : 0 }
export const categories = [['Food and drink', 'cup'], ['Books and stationery', 'book'], ['Gadgets', 'bolt'], ['Fashion', 'bag'], ['Halal', 'shield'], ['Campus', 'user']]
export const sorts = ['Best selling', 'Top rated', 'Price: low to high', 'Price: high to low']

export function browseProducts(store, {query = '', category = 'All', sort = 'Best selling', halalOnly = false, student = false, today = isoDay()}) {
  const text = query.trim().toLowerCase()
  const list = allMerchants(store).flatMap(merchant => productsOf(store, merchant.id).map(product => ({product, merchant}))).filter(({product, merchant}) => {
    if (halalOnly && halalStatus(merchant, today) !== 'valid') return false
    if (category === 'Halal' && halalStatus(merchant, today) !== 'valid') return false
    if (category === 'Campus' && merchant.kind !== 'Campus') return false
    if (category !== 'All' && category !== 'Halal' && category !== 'Campus' && merchant.category !== category) return false
    return !text || (product.name + ' ' + merchant.name + ' ' + merchant.category).toLowerCase().includes(text)
  })
  const by = {
    'Best selling': (a, b) => soldOf(b.product.id) - soldOf(a.product.id),
    'Top rated': (a, b) => productRating(b.product, b.merchant) - productRating(a.product, a.merchant),
    'Price: low to high': (a, b) => unitPrice(a.product, student) - unitPrice(b.product, student),
    'Price: high to low': (a, b) => unitPrice(b.product, student) - unitPrice(a.product, student),
  }
  return list.sort(by[sort] || by['Best selling'])
}

/* ----- escrow: SKEB holds the payment until the buyer confirms, or until the protection window ends ----- */
export const escrowDays = 15
export const addDays = (iso, days) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days); return isoDay(d) }
export const releaseDate = order => addDays(order.date, escrowDays)
export function escrowOf(order, today = isoDay()) {
  if (order.escrow === 'refunded' || order.escrow === 'released') return order.escrow
  return releaseDate(order) < today ? 'released' : 'held'
}
export const cashbackFor = (order, student) => Math.round((order.subtotal - order.discount) * (student ? 2 : 1) / 100)

/* ----- order timeline times and chat ----- */
export const stageOffsets = [0, 1, 3, 6]
export const clock = ms => new Date(ms).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})
export const quickMessages = ['Is my order ready?', 'Can I change the pickup time?', 'Please add less sugar or spice', 'Thank you!']
export function shopReply(text) {
  const lower = text.toLowerCase()
  if (lower.includes('ready')) return 'We are preparing it now. You will get an alert when it is ready.'
  if (lower.includes('time') || lower.includes('change')) return 'Yes, tell us the time you want and we will try to keep it ready.'
  if (lower.includes('thank')) return 'You are welcome!'
  return 'Thanks for your message. We will reply as soon as we can.'
}
