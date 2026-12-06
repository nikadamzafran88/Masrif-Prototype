/* SKEB Education Fund rules: eligibility matching, application decision, progress over time and the disbursement schedule.
   Pure functions so they can be tested without the screens. Money is in sen. */

export const isoDay = (date = new Date()) => {
  const d = new Date(date)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')
export const addDays = (iso, days) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days); return isoDay(d) }
export const daysLeft = (programme, today) => Math.round((new Date(programme.deadline + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000)

/* Compares a student's profile with a programme's rules and says why not when it does not fit. */
export function matchProgramme(programme, profile, today) {
  const reasons = []
  if (programme.deadline < today) reasons.push('The deadline was ' + fmt(programme.deadline) + '.')
  if (profile) {
    if (!programme.levels.includes(profile.level)) reasons.push('This is for ' + programme.levels.join(' or ').toLowerCase() + ' students.')
    if (Number(profile.cgpa) < programme.minCgpa) reasons.push('A result of ' + programme.minCgpa.toFixed(2) + ' or more is needed.')
    if (programme.maxIncome && profile.income > programme.maxIncome) reasons.push('Household income must be ' + rm(programme.maxIncome) + ' a month or less.')
    if (!profile.citizen) reasons.push('This is for Malaysian citizens.')
  }
  return {ok: reasons.length === 0, known: Boolean(profile), reasons}
}
const rm = sen => 'RM ' + (sen / 100).toLocaleString('en-MY')

/* The outcome is worked out once, when the application is submitted. Competitive programmes only make offers to results well above the minimum. */
export function decide(programme, form) {
  if (programme.competitive && Number(form.cgpa) < programme.minCgpa + 0.3) return {decision: 'Declined', reason: 'Places were very limited this round. Offers went to results above ' + (programme.minCgpa + 0.3).toFixed(2) + '.'}
  return {decision: 'Offer', reason: ''}
}

/* 0 submitted, 1 in review, 2 decision, 3 accepted. A seeded application (placedAt 0) is already at the decision. */
export function stageOf(app, now) {
  if (app.status === 'Accepted') return 3
  if (!app.placedAt) return 2
  const seconds = (now - app.placedAt) / 1000
  return seconds < 40 ? 0 : seconds < 100 ? 1 : 2
}
export const stageNames = ['Submitted', 'In review', 'Decision', 'Accepted']
export const stageLabel = (app, now) => {
  const stage = stageOf(app, now)
  if (stage === 2) return app.status === 'Offer declined' ? 'Offer declined' : app.decision === 'Offer' ? 'Offer made' : 'Not successful'
  return stageNames[stage]
}

/* Splits the award into instalments three months apart. The first one is paid when the offer is accepted. */
export function scheduleFor(programme, today, newId) {
  const base = Math.floor(programme.amount / programme.instalments)
  return Array.from({length: programme.instalments}, (_, index) => ({
    id: newId(), date: addDays(today, index * 90), status: 'Scheduled',
    amount: index === programme.instalments - 1 ? programme.amount - base * (programme.instalments - 1) : base,
  }))
}
export const dueItems = (apps, today) => apps.flatMap(app => (app.schedule || []).filter(item => item.status === 'Scheduled' && item.date <= today).map(item => ({app, item})))
export const awarded = apps => apps.filter(app => app.status === 'Accepted').reduce((sum, app) => sum + app.schedule.reduce((inner, item) => inner + item.amount, 0), 0)
export const received = apps => apps.reduce((sum, app) => sum + (app.schedule || []).filter(item => item.status === 'Paid').reduce((inner, item) => inner + item.amount, 0), 0)
