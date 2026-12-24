import test from 'node:test'
import assert from 'node:assert/strict'
import {englishDate, hijriText} from '../src/modules/companion/prayerDates.js'

test('Malay month names from e-Solat match the English ones', () => {
  assert.equal(englishDate('11-Dis-2026'), '11-Dec-2026')
  assert.deepEqual(
    ['Mac', 'Mei', 'Ogos', 'Okt', 'Dis'].map(month => englishDate('01-' + month + '-2027').slice(3, 6)),
    ['Mar', 'May', 'Aug', 'Oct', 'Dec']
  )
  assert.equal(englishDate('01-Jan-2027'), '01-Jan-2027')
})

test("the Hijri date follows JAKIM's value", () => {
  assert.equal(hijriText('1448-07-01'), '1 Rajab 1448 AH')
  assert.equal(hijriText(''), '')
  assert.equal(hijriText('1448-13-01'), '')
})
