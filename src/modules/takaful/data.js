import {sampleName} from '../../lib/sampleUser.js'
import {isoDay} from '../../lib/date.js'
export {isoDay, addDays, fmt} from '../../lib/date.js'
/* SKEB Takaful: plans, quote, eligibility and sample policies.
   The operator name, plans, prices and rules are sample content. A real launch uses a licensed takaful
   operator's products, prices and wording through its own service. Money is in sen. */

export const takafulKey = 'masrif-demo-takaful'
export const operator = {
  name: 'Sample Takaful Berhad',
  phone: '+60 3-0000 0000',
  email: 'claims@sample-takaful.example',
  hours: 'Mon to Fri, 9am to 5pm'
}

export const plans = [
  {
    id: 'student',
    name: 'Student accident protection',
    tag: 'For students',
    cover: 2000000,
    annual: 14400,
    minAge: 6,
    maxAge: 30,
    studentOnly: true,
    forChild: true,
    blurb: 'Cover for accidental death or disability, plus medical costs from an accident.',
    covers: [
      'RM 20,000 for accidental death or total disability',
      'Up to RM 1,000 for medical costs after an accident',
      'Covers you on and off campus'
    ],
    claims: ['Accident injury', 'Hospital stay', 'Disability'],
    docs: ['Incident report or statement', 'Medical report or receipts']
  },
  {
    id: 'personal',
    name: 'Personal accident takaful',
    tag: 'For adults',
    cover: 5000000,
    annual: 31200,
    minAge: 18,
    maxAge: 65,
    studentOnly: false,
    forChild: false,
    blurb: 'Higher cover for accidents at home, at work and on the road.',
    covers: [
      'RM 50,000 for accidental death or total disability',
      'Daily hospital income during a stay',
      'Worldwide cover'
    ],
    claims: ['Accident injury', 'Hospital stay', 'Disability'],
    docs: ['Incident report or statement', 'Medical report or receipts']
  },
  {
    id: 'education',
    name: 'Education protection',
    tag: 'For parents',
    cover: 3000000,
    annual: 48000,
    minAge: 18,
    maxAge: 60,
    studentOnly: false,
    forChild: true,
    blurb: 'Keeps a child’s education funded if the parent can no longer provide.',
    covers: [
      'RM 30,000 education fund for the child',
      'Paid in yearly amounts toward school or university fees',
      'Applies if the parent dies or is totally disabled'
    ],
    claims: ['Parent passed away', 'Parent totally disabled'],
    docs: ['Incident report or statement', 'Medical report or receipts']
  },
  {
    id: 'travel',
    name: 'Travel protection',
    tag: 'Per trip',
    cover: 10000000,
    annual: 0,
    minAge: 1,
    maxAge: 75,
    studentOnly: false,
    forChild: true,
    trip: true,
    blurb: 'Medical and trip cover for one journey.',
    covers: [
      'RM 100,000 for emergency medical costs abroad',
      'Trip cancellation and lost baggage',
      'Help line while you are travelling'
    ],
    claims: ['Medical emergency abroad', 'Trip cancellation', 'Lost baggage'],
    docs: ['Incident report or statement', 'Medical report or receipts', 'Travel itinerary']
  },
  {
    id: 'family',
    name: 'Affordable family protection',
    tag: 'For families',
    cover: 2500000,
    annual: 36000,
    minAge: 18,
    maxAge: 60,
    studentOnly: false,
    forChild: false,
    blurb: 'Simple cover for you and up to three family members.',
    covers: ['RM 25,000 for each covered member', 'Up to four members on one certificate', 'Low yearly contribution'],
    claims: ['Accident injury', 'Hospital stay'],
    docs: ['Incident report or statement', 'Medical report or receipts']
  }
]
export const planById = id => plans.find(plan => plan.id === id)

export const tripPrices = [
  ['Up to 7 days', 2500, 7],
  ['8 to 14 days', 3800, 14],
  ['15 to 30 days', 6500, 30]
]
export const relationships = ['Parent', 'Spouse', 'Sibling', 'Child', 'Guardian', 'Other']

const ageFactor = age => (age <= 25 ? 1 : age <= 40 ? 1.15 : age <= 60 ? 1.4 : 1.8)

/* Contribution for one year (or one trip). */
export function quote(plan, age, tripIndex = 0) {
  if (plan.trip) return tripPrices[tripIndex][1]
  return Math.round((plan.annual * ageFactor(age)) / 100) * 100
}
export const monthlyOf = annual => Math.ceil(annual / 12 / 100) * 100

/* Returns a reason when the person cannot take the plan, or '' when they can. */
export function ineligible(plan, {age, student, forChild}) {
  if (!Number.isFinite(age) || age <= 0) return 'Enter an age.'
  if (forChild && !plan.forChild) return plan.name + ' is for adults. For a child, choose a plan marked for children.'
  if (age < plan.minAge || age > plan.maxAge)
    return plan.name + ' is for ages ' + plan.minAge + ' to ' + plan.maxAge + '.'
  if (plan.studentOnly && !student)
    return plan.name + ' is for students. Choose another plan, or confirm the student is enrolled.'
  return ''
}

/* ----- dates: stored as YYYY-MM-DD, shown as 25 Jan 2027 ----- */
export function addYear(iso) {
  const d = new Date(iso + 'T00:00:00')
  const day = d.getDate()
  d.setDate(1)
  d.setFullYear(d.getFullYear() + 1)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  d.setDate(d.getDate() - 1)
  return isoDay(d)
}
export const daysUntil = (iso, from = new Date()) =>
  Math.round((new Date(iso + 'T00:00:00') - new Date(isoDay(from) + 'T00:00:00')) / 864e5)

export function policyStatus(policy, now = new Date()) {
  if (policy.cancelled) return 'Cancelled'
  if (policy.validUntil < isoDay(now)) return 'Expired'
  if (policy.validFrom > isoDay(now)) return 'Starts soon'
  return 'Active'
}

/* Sample data so the screens are not empty on first open. */
export const takafulStart = {
  policies: [
    {
      id: 'TKF-2026-0001',
      planId: 'student',
      holder: sampleName,
      forWhom: 'Myself',
      age: 21,
      validFrom: '2026-01-26',
      validUntil: '2027-01-25',
      frequency: 'Yearly',
      contribution: 14400,
      nominee: {name: 'Siti Zafran', relationship: 'Parent'},
      cancelled: false,
      bought: '2026-01-25'
    }
  ],
  claims: [
    {
      id: 'CLM-3A91C204',
      policyId: 'TKF-2026-0001',
      kind: 'Accident injury',
      date: '2026-09-14',
      place: 'Campus sports hall',
      description: 'Sprained ankle during a football match. Visited the campus clinic.',
      claimed: 35000,
      status: 'Paid',
      paid: 35000,
      note: 'Paid on 2 Oct 2026 to your current account.',
      submitted: '2026-09-16',
      documents: ['skeb-sample-incident-report-or-statement.pdf', 'skeb-sample-medical-report-or-receipts.pdf'],
      request: ''
    },
    {
      id: 'CLM-7E40B1D8',
      policyId: 'TKF-2026-0001',
      kind: 'Hospital stay',
      date: '2026-11-20',
      place: 'Hospital Sample, Kuala Lumpur',
      description: 'Overnight stay for a fractured wrist after a fall.',
      claimed: 80000,
      status: 'More information needed',
      paid: 0,
      note: '',
      submitted: '2026-11-24',
      documents: ['skeb-sample-incident-report-or-statement.pdf'],
      request: 'Please upload the hospital discharge summary.'
    }
  ]
}

export const claimStages = ['Submitted', 'In review', 'Decision', 'Paid']
export function stageIndex(status) {
  if (status === 'Submitted') return 0
  if (status === 'In review' || status === 'More information needed') return 1
  if (status === 'Declined') return 2
  if (status === 'Approved') return 2
  return 3
}

/* Icons used on the benefit rows. */
export const benefitIcons = ['shield', 'receipt', 'home', 'phone']
