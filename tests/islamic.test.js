import test from 'node:test'
import assert from 'node:assert/strict'
import {causesFor, giftTypes} from '../src/modules/islamic/data.js'
import {causeById, ledgerOf, storyOf} from '../src/modules/islamic/funds.js'

const all = giftTypes.flatMap(type => causesFor(type.id))

test('every fund record adds up and has a story', () => {
  for (const cause of all) {
    const ledger = ledgerOf(cause)
    assert.equal(ledger.received - ledger.paid - ledger.fees, ledger.held, cause.id)
    assert.ok(ledger.held >= 0 && ledger.entries.every(entry => entry.balance >= 0), cause.id)
    if (cause.raised) assert.equal(ledger.received, cause.raised, cause.id)
    assert.ok(storyOf(cause).length > 0, cause.id)
  }
})

test('a gift made on this device becomes an entry in that fund only', () => {
  const gift = {id: 'g1', category: 'Giving', cause: 'Orphan care fund', amount: -1000, date: '11 Dec 2026'}
  const before = ledgerOf(causeById('sd1'))
  const after = ledgerOf(causeById('sd1'), [gift, {...gift, id: 'g2', status: 'Failed'}])
  assert.equal(after.held, before.held + 1000)
  assert.equal(after.entries.at(-1).mine, 'g1')
  assert.equal(ledgerOf(causeById('sd2'), [gift]).held, ledgerOf(causeById('sd2')).held)
})

test('every fund has an article', async () => {
  const {articleOf} = await import('../src/modules/islamic/articles.js')
  for (const type of giftTypes)
    for (const cause of causesFor(type.id)) {
      const article = articleOf(cause.id, type.id)
      assert.ok(article.title && article.paragraphs.length === 3 && article.paragraphs.every(Boolean), cause.id)
    }
})
