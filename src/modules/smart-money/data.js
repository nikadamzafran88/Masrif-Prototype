import { lessons, paths } from './content.js'

/* SKEB Smart Money: saved progress, badges, titles and challenges.
   Rewards here are recognition only: badges, a learner title and a certificate. No cash and no points. */

export const smartKey = 'masrif-demo-smart-money'
export const smartStart = {done: {}, halalBest: 0, challenges: {}, badges: {}}
export const passMark = 2

export const badges = [
  {id:'first-lesson', name:'First lesson', how:'Finish any lesson', icon:'book'},
  {id:'budget-path', name:'Budget beginner', how:'Finish the Budgeting basics path', icon:'calculator'},
  {id:'banking-path', name:'Banking basics', how:'Finish the Islamic banking path', icon:'account'},
  {id:'halal-path', name:'Halal and haram', how:'Finish the Halal and haram money path', icon:'shield'},
  {id:'saving-path', name:'Smart saver', how:'Finish the Saving and investing path', icon:'rocket'},
  {id:'sharp-judgment', name:'Sharp judgment', how:'Score 8 of 10 in Halal or haram', icon:'check'},
  {id:'habit-builder', name:'Habit builder', how:'Complete the three-lesson challenge', icon:'history'},
  {id:'generous-heart', name:'Generous heart', how:'Complete the sadaqah challenge', icon:'heart'},
  {id:'on-budget', name:'On budget', how:'Complete the food and drink budget challenge', icon:'cup'},
  {id:'graduate', name:'Smart Money graduate', how:'Finish all four learning paths', icon:'gift'},
]

export const learnerTitle = count => count >= 7 ? 'Champion' : count >= 4 ? 'Achiever' : count >= 2 ? 'Learner' : 'Beginner'

/* ----- dates ----- */
export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const addDays = (iso, days) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days); return isoDay(d) }
export const monthEnd = iso => { const d = new Date(iso + 'T00:00:00'); return isoDay(new Date(d.getFullYear(), d.getMonth() + 1, 0)) }
export const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')
export const daysBetween = (fromIso, toIso) => Math.round((new Date(toIso + 'T00:00:00') - new Date(fromIso + 'T00:00:00')) / 864e5)

/* ----- progress ----- */
export const pathLessons = pathId => lessons.filter(lesson => lesson.path === pathId)
export const pathDoneCount = (store, pathId) => pathLessons(pathId).filter(lesson => store.done[lesson.id]).length
export const pathComplete = (store, pathId) => pathDoneCount(store, pathId) === pathLessons(pathId).length
export const nextLesson = store => lessons.find(lesson => !store.done[lesson.id])

/* Badges that progress alone earns. Challenge badges are collected on the challenge screen. */
export function earnedByProgress(store) {
  const ids = []
  if (Object.keys(store.done).length >= 1) ids.push('first-lesson')
  paths.forEach(path => { if (pathComplete(store, path.id)) ids.push(path.badge) })
  if (store.halalBest >= 8) ids.push('sharp-judgment')
  if (paths.every(path => pathComplete(store, path.id))) ids.push('graduate')
  return ids
}
/* Returns the saved state with any new badges added, and which ones are new. */
export function award(store, day = isoDay()) {
  const fresh = earnedByProgress(store).filter(id => !store.badges[id])
  if (fresh.length === 0) return {store, fresh}
  const next = {...store, badges: {...store.badges}}
  fresh.forEach(id => { next.badges[id] = day })
  return {store: next, fresh}
}

/* The first option in the content is always right, so show the options in a rotated order. */
export function present(question, seed) {
  const shift = seed % question.o.length
  const options = question.o.map((_, i) => question.o[(i + shift) % question.o.length])
  return {text: question.q, why: question.why, options, answer: (question.a - shift + question.o.length) % question.o.length}
}

/* A new order each round, so the cases cannot be answered from memory of their place. */
export function shuffle(list, random = Math.random) {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]] }
  return next
}
/* A quiz or game round. `ids` are the questions in order, `at` is the current one and `missed` collects wrong answers.
   A practice round repeats missed questions and never changes scores or badges. */
export const newRound = (ids, practice = false) => ({ids, at: 0, picked: null, score: 0, missed: [], practice, finished: false})
export const answerRound = (round, choice, right) => round.picked !== null ? round
  : {...round, picked: choice, score: round.score + (right ? 1 : 0), missed: right ? round.missed : [...round.missed, round.ids[round.at]]}

/* ----- challenges ----- */
export const budgetOptions = [5000, 10000, 15000]
export const challenges = [
  {id:'lessons3', name:'Finish three lessons', blurb:'Complete three lessons within 14 days of joining.', badge:'habit-builder', target:3},
  {id:'sadaqah', name:'Give sadaqah this month', blurb:'Make one gift to any cause in SKEB Islamic before the month ends.', badge:'generous-heart', target:1},
  {id:'budget', name:'Stay under your food and drink budget', blurb:'Pick a limit. Keep food and drink spending under it until the month ends.', badge:'on-budget', target:1},
]

const thisMonth = (record, day) => {
  const a = new Date(record.date), b = new Date(day + 'T00:00:00')
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
}
export const spentOn = (records, category, day) => records
  .filter(item => item.category === category && item.amount < 0 && (!item.status || item.status === 'Successful') && thisMonth(item, day))
  .reduce((sum, item) => sum - item.amount, 0)

export const giftsThisMonth = (records, day) => records
  .filter(item => item.category === 'Giving' && item.amount < 0 && (!item.status || item.status === 'Successful') && thisMonth(item, day)).length

/* state: new, open, complete, failed, expired or collected. */
export function challengeStatus(def, entry, {records = [], store, today = isoDay()}) {
  if (!entry) return {state: 'new', progress: 0, target: def.target}
  if (entry.collected) return {state: 'collected', progress: def.target, target: def.target}
  if (def.id === 'lessons3') {
    const progress = Math.max(0, Math.min(def.target, Object.keys(store.done).length - (entry.baseline || 0)))
    const deadline = addDays(entry.joined, 14)
    const state = progress >= def.target ? 'complete' : today > deadline ? 'expired' : 'open'
    return {state, progress, target: def.target, deadline, daysLeft: Math.max(0, daysBetween(today, deadline))}
  }
  const deadline = monthEnd(entry.joined)
  const daysLeft = Math.max(0, daysBetween(today, deadline))
  if (def.id === 'sadaqah') {
    const progress = Math.max(0, Math.min(1, giftsThisMonth(records, entry.joined) - (entry.baseline || 0)))
    return {state: progress >= 1 ? 'complete' : today > deadline ? 'expired' : 'open', progress, target: 1, deadline, daysLeft}
  }
  const spent = spentOn(records, 'Food & drink', entry.joined)
  const state = spent > entry.budget ? 'failed' : today > deadline ? 'complete' : 'open'
  return {state, progress: spent, target: entry.budget, spent, deadline, daysLeft}
}

export const badgeCount = ids => Object.keys(ids).filter(id => badges.some(badge => badge.id === id)).length
