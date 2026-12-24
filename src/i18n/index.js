// App-wide language. English is the source text; Malay comes from the dictionary in ./ms/*.js.
// A small translator watches the screen and swaps English text for Malay (and back), so every
// page follows the BM / EN setting without each screen needing its own copy.
import {useSyncExternalStore} from 'react'

const storageKey = 'masrif-language'
const listeners = new Set()
let language = readLanguage()
let dictionary = null
let loading = null
let exact = new Map()
let patterns = []
const cache = new Map()

function readLanguage() {
  try {
    return localStorage.getItem(storageKey) === 'ms' ? 'ms' : 'en'
  } catch {
    return 'en'
  }
}

export const getLanguage = () => language
export function useLanguage() {
  return useSyncExternalStore(
    callback => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    getLanguage,
    () => 'en'
  )
}

export function setLanguage(value) {
  const next = value === 'ms' ? 'ms' : 'en'
  if (next === language) return
  language = next
  try {
    localStorage.setItem(storageKey, next)
  } catch {
    /* private mode */
  }
  listeners.forEach(callback => callback())
  applyLanguage()
}

/* Malay dictionary: loaded only when Malay is used, so English users never download it. */
function buildDictionary(source) {
  dictionary = source
  exact = new Map()
  patterns = []
  for (const [english, malay] of Object.entries(source)) {
    if (english.includes('{}')) {
      const body = english
        .split('{}')
        .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('(.+?)')
      patterns.push([new RegExp('^' + body + '$'), malay])
    } else exact.set(english, malay)
  }
  patterns.sort((a, b) => b[0].source.length - a[0].source.length)
  cache.clear()
}
function loadDictionary() {
  if (dictionary) return Promise.resolve(dictionary)
  loading ||= import('./dictionary.js').then(module => {
    buildDictionary(module.default)
    return dictionary
  })
  return loading
}
// While developing: pick up dictionary edits without reloading the page.
if (import.meta.hot)
  import.meta.hot.accept('./dictionary.js', module => {
    if (!module) return
    buildDictionary(module.default)
    if (language === 'ms') run(() => sweep(document.body))
  })

const months = {
  Jan: 'Jan',
  Feb: 'Feb',
  Mar: 'Mac',
  Apr: 'Apr',
  May: 'Mei',
  Jun: 'Jun',
  Jul: 'Jul',
  Aug: 'Ogos',
  Sep: 'Sep',
  Oct: 'Okt',
  Nov: 'Nov',
  Dec: 'Dis',
  January: 'Januari',
  February: 'Februari',
  March: 'Mac',
  April: 'April',
  June: 'Jun',
  July: 'Julai',
  August: 'Ogos',
  September: 'September',
  October: 'Oktober',
  November: 'November',
  December: 'Disember'
}
const monthPattern = Object.keys(months)
  .sort((a, b) => b.length - a.length)
  .join('|')
const dateAfter = new RegExp('(\\b\\d{1,2}(?:st|nd|rd|th)? )(' + monthPattern + ')\\b', 'g')
const dateBefore = new RegExp('\\b(' + monthPattern + ')( \\d{1,4}\\b)', 'g')
const weekdays = {
  Mon: 'Isn',
  Tue: 'Sel',
  Wed: 'Rab',
  Thu: 'Kha',
  Fri: 'Jum',
  Sat: 'Sab',
  Sun: 'Ahd',
  Monday: 'Isnin',
  Tuesday: 'Selasa',
  Wednesday: 'Rabu',
  Thursday: 'Khamis',
  Friday: 'Jumaat',
  Saturday: 'Sabtu',
  Sunday: 'Ahad'
}
const weekdayDate = new RegExp(
  '\\b(' +
    Object.keys(weekdays)
      .sort((a, b) => b.length - a.length)
      .join('|') +
    ')(,? \\d{1,2} )',
  'g'
)

const units = {month: 'bulan', day: 'hari', week: 'minggu', year: 'tahun', hour: 'jam', minute: 'minit', min: 'min'}

function lookup(text) {
  const direct = exact.get(text)
  if (direct !== undefined) return direct
  for (const [pattern, malay] of patterns) {
    const match = pattern.exec(text)
    if (match && !match.slice(1).some(part => /[.!?]\s/.test(part)))
      return malay.replace(/\{(\d)\}/g, (_, index) => translate(match[index]) ?? match[index])
  }
  // A message made of several sentences: translate each sentence on its own.
  const sentences = text.split(/(?<=[.!?])\s+/)
  if (sentences.length > 1) {
    const parts = sentences.map(sentence => translate(sentence))
    if (parts.some((part, index) => part !== sentences[index])) return parts.join(' ')
  }
  return undefined
}

/* Dates and times follow Malay forms even when the sentence around them is not in the dictionary. */
function localise(text) {
  return text
    .replace(dateAfter, (_, day, month) => day + months[month])
    .replace(dateBefore, (_, month, rest) => months[month] + rest)
    .replace(weekdayDate, (_, day, rest) => weekdays[day] + rest)
    .replace(/\b(\d{1,2}:\d{2}) ?(AM|am)\b/g, '$1 PG')
    .replace(/\b(\d{1,2}:\d{2}) ?(PM|pm)\b/g, '$1 PTG')
    .replace(/\b(\d+) (month|day|week|year|hour|minute|min)s?\b/g, (_, count, unit) => count + ' ' + units[unit])
}

/* Returns the Malay for a piece of English text, or the text itself when there is none. */
export function translate(text) {
  if (language !== 'ms' || !text) return text
  const core = text.trim()
  if (!core) return text
  let result = cache.get(core)
  if (result === undefined) {
    const found = lookup(core)
    result = localise(found ?? core)
    cache.set(core, result)
  }
  return result === core ? text : text.replace(core, () => result)
}
/* For strings built in code (PDF files, messages): t('English') gives the current language. */
export const t = translate

/* ---- Screen translator ---- */
const textRecord = new WeakMap()
const attributeRecord = new WeakMap()
const attributes = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description']
const skip = 'script,style,textarea,[translate="no"],[lang="en"],[lang="ar"],[data-original]'
let observer = null
let busy = false

const skipped = node => {
  const element = node.nodeType === 1 ? node : node.parentElement
  return !element || element.closest(skip)
}

function updateText(node) {
  const record = textRecord.get(node)
  const value = node.nodeValue
  if (record && value === record.shown) return
  if (language === 'ms' && !skipped(node)) {
    const shown = translate(value)
    if (shown !== value) {
      textRecord.set(node, {original: value, shown})
      node.nodeValue = shown
      return
    }
  }
  textRecord.delete(node)
}

function updateAttributes(element) {
  if (skipped(element)) return
  let records = attributeRecord.get(element)
  for (const name of attributes) {
    const value = element.getAttribute(name)
    if (value == null) continue
    const record = records?.[name]
    if (record && value === record.shown) continue
    const shown = language === 'ms' ? translate(value) : value
    if (shown !== value) {
      records ||= {}
      records[name] = {original: value, shown}
      attributeRecord.set(element, records)
      element.setAttribute(name, shown)
    } else if (records) delete records[name]
  }
}

function sweep(root) {
  if (root.nodeType === 3) {
    updateText(root)
    return
  }
  if (root.nodeType !== 1 && root.nodeType !== 11) return
  if (root.nodeType === 1) updateAttributes(root)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === 3) updateText(node)
    else updateAttributes(node)
  }
}

/* Put English back everywhere the translator changed. */
function restore(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  for (let node = walker.currentNode; node; node = walker.nextNode()) {
    if (node.nodeType === 3) {
      const record = textRecord.get(node)
      if (record && node.nodeValue === record.shown) node.nodeValue = record.original
      textRecord.delete(node)
    } else if (node.nodeType === 1) {
      const records = attributeRecord.get(node)
      if (records)
        for (const [name, record] of Object.entries(records))
          if (node.getAttribute(name) === record.shown) node.setAttribute(name, record.original)
      attributeRecord.delete(node)
    }
  }
}

function applyLanguage() {
  document.documentElement.lang = language === 'ms' ? 'ms' : 'en'
  if (language === 'ms') {
    loadDictionary().then(() => {
      if (language === 'ms') run(() => sweep(document.body))
    })
  } else run(() => restore(document.body))
}

function run(work) {
  busy = true
  try {
    work()
  } finally {
    observer?.takeRecords()
    busy = false
  }
}

export function startTranslator() {
  if (observer || typeof document === 'undefined') return
  observer = new MutationObserver(records => {
    if (busy || language !== 'ms' || !dictionary) return
    run(() => {
      for (const record of records) {
        if (record.type === 'childList') record.addedNodes.forEach(sweep)
        else if (record.type === 'characterData') updateText(record.target)
        else if (record.type === 'attributes') updateAttributes(record.target)
      }
    })
  })
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes
  })
  applyLanguage()
}
