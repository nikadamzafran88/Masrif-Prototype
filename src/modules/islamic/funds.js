/* The record behind each fund. Pure helpers.
   Everything dated below is sample content for the prototype. The only real entries are the gifts made on this device.
   A real record would live on a server that only allows adding entries. */
import {causesFor, giftTypes} from './data.js'

export const causeById = id => giftTypes.flatMap(type => causesFor(type.id)).find(cause => cause.id === id)
export const typeOfCause = id => giftTypes.find(type => causesFor(type.id).some(cause => cause.id === id))
export const causeByName = name => giftTypes.flatMap(type => causesFor(type.id)).find(cause => cause.name === name)

/* Sample money received for funds with no public target, in sen. */
const received = {
  sd1: 1840000,
  sd2: 960000,
  sd3: 1275000,
  sd4: 2210000,
  in1: 640000,
  in2: 1530000,
  in3: 890000,
  qb1: 1260000,
  qb2: 975000,
  qb3: 714000,
  ms1: 1120000,
  ms2: 430000,
  ms3: 780000,
  ms4: 395000
}
/* What each fund pays for. Ramadan funds pay out during Ramadan, so they have nothing yet. */
const spending = {
  sd1: ['School uniforms and supplies', 'Groceries for the home'],
  sd2: ['Dry food stock', 'Cooked meals and delivery'],
  sd3: ['Textbooks for students', 'Monthly allowances'],
  sd4: ['Flood relief kits', 'Cleaning equipment for homes'],
  in1: ['Weekend classes', 'Community hall rental'],
  in2: ['Hospital bills', 'Medicine and equipment'],
  in3: ['First quarterly grants', 'Second quarterly grants'],
  wq1: ['Drilling two wells', 'Pumps and water tanks'],
  wq2: ['Shelves and reading tables', 'First order of books'],
  wq3: ['Site survey and design', 'First set of solar panels'],
  qb1: ['Livestock deposit', 'Care and transport'],
  qb2: ['Livestock deposit', 'Care and transport'],
  qb3: ['Livestock deposit', 'Partner transfer'],
  ms1: ['Roof repair', 'Prayer mats'],
  ms2: ['Water and electricity', 'Fan replacement'],
  ms3: ['Ablution area repair', 'Sound system'],
  ms4: ['Painting works', 'Prayer mats']
}
export const assets = {
  wq1: ['Village water wells', 'Clean water for the villages they serve'],
  wq2: ['A school library and its books', 'A place for pupils to read and study'],
  wq3: ['Solar panels on mosque roofs', 'Lower electricity bills for the mosque']
}

const months = ['31 Aug 2026', '30 Sep 2026', '31 Oct 2026', '30 Nov 2026']
const toRinggit = sen => Math.round(sen / 100) * 100
const code = id => id.toUpperCase()

function sampleEntries(cause) {
  const total = cause.raised || received[cause.id] || 0
  const parts = [0.2, 0.25, 0.25].map(share => toRinggit(total * share))
  parts.push(total - parts.reduce((sum, value) => sum + value, 0))
  const entries = parts.map((amount, index) => ({date: months[index], kind: 'in', title: 'Gifts collected', amount}))
  const purposes = spending[cause.id]
  if (purposes) {
    const payout = (date, purpose, share, proof) => ({
      date,
      kind: 'out',
      title: purpose,
      amount: toRinggit(total * share),
      proof,
      requested: 'Finance officer',
      approved: 'Trustee'
    })
    entries.push(payout('12 Oct 2026', purposes[0], 0.3, 'Sample invoice ' + code(cause.id) + '-A'))
    entries.push(payout('14 Nov 2026', purposes[1], 0.25, ''))
  }
  /* a mistake is never edited: it gets its own entry */
  if (cause.id === 'wq1')
    entries.push({
      date: '20 Oct 2026',
      kind: 'back',
      title: 'Correction: supplier refunded an overcharge',
      amount: 12000
    })
  return entries
}

/* Every entry, oldest first, each with a reference and the balance after it. */
export function ledgerOf(cause, records = []) {
  const gifts = records
    .filter(
      item =>
        item.category === 'Giving' &&
        item.cause === cause.name &&
        item.amount < 0 &&
        (!item.status || item.status === 'Successful')
    )
    .map(item => ({date: item.date, kind: 'in', title: 'Your gift', amount: -item.amount, mine: item.id}))
  let balance = 0
  const entries = [...sampleEntries(cause), ...gifts]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((entry, index) => {
      balance += entry.kind === 'out' ? -entry.amount : entry.amount
      return {...entry, ref: code(cause.id) + '-' + String(index + 1).padStart(3, '0'), balance}
    })
  const sum = kind => entries.filter(entry => entry.kind === kind).reduce((total, entry) => total + entry.amount, 0)
  return {entries, received: sum('in'), paid: sum('out') - sum('back'), held: balance, fees: 0}
}

/* The story: what happened, newest first. */
export function storyOf(cause) {
  const updates = sampleEntries(cause)
    .filter(entry => entry.kind !== 'in')
    .map(entry =>
      entry.kind === 'back'
        ? {
            date: entry.date,
            title: 'We corrected a payment',
            text: 'A supplier charged too much and returned the difference.'
          }
        : {
            date: entry.date,
            title: 'Paid for ' + entry.title.toLowerCase(),
            text: entry.proof
              ? 'Proof is attached to the record.'
              : 'The receipt has not arrived yet, so this shows as awaiting proof.'
          }
    )
  if (cause.id === 'wq1')
    updates.push({
      date: '22 Oct 2026',
      title: 'Heavy rain delayed drilling',
      text: 'Work paused for two weeks and has restarted.'
    })
  if (!spending[cause.id])
    updates.push({
      date: '1 Dec 2026',
      title: 'Nothing spent yet',
      text: 'This money is held until Ramadan, when the work happens.'
    })
  updates.push({date: '1 Aug 2026', title: 'Fund opened', text: cause.note})
  return updates.sort((a, b) => new Date(b.date) - new Date(a.date))
}
