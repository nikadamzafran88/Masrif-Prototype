import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'

const folder = new URL('../src/i18n/ms/', import.meta.url)
const files = readdirSync(folder).filter(name => name.endsWith('.js'))
const entries = []
for (const name of files) {
  const module = await import(new URL(name, folder))
  for (const [english, malay] of Object.entries(module.default)) entries.push({name, english, malay})
}

test('the Malay dictionary has entries', () => {
  assert.ok(entries.length > 3000)
})

test('no Malay entry is empty or left as a placeholder', () => {
  for (const {name, english, malay} of entries) {
    assert.equal(typeof malay, 'string', `${name}: ${english}`)
    assert.ok(malay.trim().length > 0, `${name}: ${english} is empty`)
    assert.ok(!/\b(TODO|TBD|XXX)\b/.test(malay), `${name}: ${english} has a placeholder`)
  }
})

test('every pattern puts back each captured part', () => {
  for (const {name, english, malay} of entries.filter(entry => entry.english.includes('{}'))) {
    const slots = english.split('{}').length - 1
    const used = new Set([...malay.matchAll(/\{(\d+)\}/g)].map(match => Number(match[1])))
    for (let slot = 1; slot <= slots; slot++) assert.ok(used.has(slot), `${name}: "${english}" loses part ${slot}`)
    for (const slot of used) assert.ok(slot <= slots, `${name}: "${english}" uses part ${slot} that does not exist`)
  }
})

test('the agreed banking terms are used the same way everywhere', () => {
  const lookup = new Map(entries.map(entry => [entry.english, entry.malay]))
  const agreed = {
    'Savings': 'Simpanan',
    'Statement': 'Penyata',
    'Balance': 'Baki',
    'Sign in': 'Log masuk',
    'Sign out': 'Log keluar',
    'Password': 'Kata laluan',
    'Budget': 'Bajet',
  }
  for (const [english, malay] of Object.entries(agreed)) {
    if (lookup.has(english)) assert.equal(lookup.get(english), malay, `"${english}" should be "${malay}"`)
  }
})

test('the Quran text and Arabic are never in the dictionary', () => {
  for (const {name, english} of entries) assert.ok(!/[؀-ۿ]/.test(english), `${name}: Arabic text "${english}"`)
})
