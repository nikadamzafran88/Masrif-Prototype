/* SKEB Islamic: giving catalogue, saved state and helpers.
   Organisations, campaigns and amounts below are sample content for the prototype. */

export const islamicKey = 'masrif-demo-islamic'
export const islamicStart = {raised: {}, recurring: [], referrals: []}

export const giftTypes = [
  {
    id: 'sadaqah',
    label: 'Sadaqah',
    icon: 'heart',
    blurb: 'Give freely, any amount, any time.',
    fixed: false,
    recurring: true
  },
  {
    id: 'infaq',
    label: 'Infaq',
    icon: 'gift',
    blurb: 'Spend for the community and good causes.',
    fixed: false,
    recurring: true
  },
  {
    id: 'waqf',
    label: 'Waqf',
    icon: 'home',
    blurb: 'Fund a lasting project that keeps giving.',
    fixed: false,
    recurring: true
  },
  {
    id: 'ramadan',
    label: 'Ramadan',
    icon: 'spark',
    blurb: 'Campaigns for the blessed month.',
    fixed: false,
    recurring: false
  },
  {
    id: 'qurban',
    label: 'Qurban',
    icon: 'bag',
    blurb: 'Share in a Qurban without arranging it.',
    fixed: true,
    recurring: false
  },
  {
    id: 'mosque',
    label: 'Mosque and surau',
    icon: 'pin',
    blurb: 'Support a place of worship near you.',
    fixed: false,
    recurring: true
  }
]

/* Money is in sen. goal and raised are for campaigns and projects that show progress. */
const causes = {
  sadaqah: [
    {
      id: 'sd1',
      name: 'Orphan care fund',
      org: 'Rumah Kasih Foundation',
      note: 'Daily needs and schooling for orphans.'
    },
    {id: 'sd2', name: 'Food aid packs', org: 'Dapur Ihsan', note: 'Hot meals and grocery packs for families.'},
    {id: 'sd3', name: 'Student aid', org: 'Yayasan Ilmu Bestari', note: 'Books, fees and allowances for students.'},
    {id: 'sd4', name: 'Disaster relief', org: 'Bantuan Segera Fund', note: 'Rapid help after floods and fires.'}
  ],
  infaq: [
    {
      id: 'in1',
      name: 'Community programmes',
      org: 'Pusat Komuniti Ummah',
      note: 'Classes, talks and neighbourhood events.'
    },
    {id: 'in2', name: 'Medical help for families', org: 'Tabung Sihat', note: 'Treatment costs for families in need.'},
    {id: 'in3', name: 'SKEB community fund', org: 'SKEB Community Fund', note: 'Pooled giving reviewed every quarter.'}
  ],
  waqf: [
    {
      id: 'wq1',
      name: 'Water well programme',
      org: 'Waqaf Air Bersih',
      note: 'Clean water wells for villages.',
      goal: 5000000,
      raised: 3280000
    },
    {
      id: 'wq2',
      name: 'School library waqf',
      org: 'Waqaf Ilmu',
      note: 'Books and reading spaces for schools.',
      goal: 12000000,
      raised: 7410000
    },
    {
      id: 'wq3',
      name: 'Mosque solar panels',
      org: 'Waqaf Tenaga Hijau',
      note: 'Solar power to cut mosque running costs.',
      goal: 8000000,
      raised: 2150000
    }
  ],
  ramadan: [
    {
      id: 'rm1',
      name: 'Iftar for 1,000 families',
      org: 'Dapur Ihsan',
      note: 'Iftar meals across the month.',
      goal: 8000000,
      raised: 5260000,
      ends: '8 Mar 2027'
    },
    {
      id: 'rm2',
      name: 'Ramadan food baskets',
      org: 'Bakul Barakah',
      note: 'Food baskets before the first fast.',
      goal: 6000000,
      raised: 2840000,
      ends: '6 Mar 2027'
    },
    {
      id: 'rm3',
      name: 'Ramadan student bursary',
      org: 'Yayasan Ilmu Bestari',
      note: 'Support for students sitting exams.',
      goal: 4500000,
      raised: 1960000,
      ends: '20 Mar 2027'
    }
  ],
  qurban: [
    {
      id: 'qb1',
      name: 'Goat or sheep (whole), Malaysia',
      org: 'Qurban Nusantara',
      note: 'Distributed to families in Malaysia.',
      price: 90000
    },
    {
      id: 'qb2',
      name: 'Cow share, 1 of 7, Malaysia',
      org: 'Qurban Nusantara',
      note: 'One of seven shares in a cow.',
      price: 75000
    },
    {
      id: 'qb3',
      name: 'Cow share, 1 of 7, overseas',
      org: 'Qurban Global Relief',
      note: 'Shared with communities abroad.',
      price: 42000
    }
  ],
  mosque: [
    {id: 'ms1', name: 'Masjid Al-Hidayah', org: 'Masjid Al-Hidayah', note: 'Shah Alam, Selangor. Mosque.'},
    {id: 'ms2', name: 'Surau An-Nur', org: 'Surau An-Nur', note: 'Kuala Lumpur. Prayer room.'},
    {id: 'ms3', name: 'Masjid Ar-Rahman', org: 'Masjid Ar-Rahman', note: 'Kuantan, Pahang. Mosque.'},
    {id: 'ms4', name: 'Surau Al-Ikhlas', org: 'Surau Al-Ikhlas', note: 'Johor Bahru, Johor. Prayer room.'}
  ]
}
export const causesFor = typeId => causes[typeId] || []
export const featuredCampaign = causes.ramadan[0]
/* Expected first day of Ramadan 2027; the real date depends on the moon sighting. */
export const ramadanStarts = {iso: '2027-02-08', label: '8 Feb 2027'}

export const presets = [1000, 2000, 5000, 10000]

/* Money raised so far: the sample figure plus what this device has given. */
export const raisedOf = (cause, store) => (cause.raised || 0) + (store.raised?.[cause.id] || 0)

/* Zakat and every other gift, successful and outgoing, for one calendar year. */
export function givingSummary(records, year) {
  const items = records
    .filter(
      item =>
        (item.category === 'Zakat' || item.category === 'Giving') &&
        item.amount < 0 &&
        (!item.status || item.status === 'Successful') &&
        new Date(item.date).getFullYear() === Number(year)
    )
    .map(item => ({
      id: item.id,
      date: item.date,
      to: item.name,
      amount: -item.amount,
      type: item.category === 'Zakat' ? 'Zakat' : item.giftType || 'Giving',
      detail: item.category === 'Zakat' ? item.zakatType || '' : item.cause || ''
    }))
  const byType = {}
  items.forEach(item => {
    byType[item.type] = (byType[item.type] || 0) + item.amount
  })
  return {
    items,
    byType,
    count: items.length,
    total: items.reduce((sum, item) => sum + item.amount, 0),
    zakat: byType.Zakat || 0
  }
}

export function nextRun(cadence, from = new Date()) {
  const next = new Date(from)
  if (cadence === 'Weekly') next.setDate(next.getDate() + 7)
  else {
    // Stay in the next month: 31 Jan becomes 28 Feb, not 3 Mar.
    const day = next.getDate()
    next.setDate(1)
    next.setMonth(next.getMonth() + 1)
    next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()))
  }
  return next.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).replace('Sept', 'Sep')
}

/* Indicative only. The zakat authority alone decides who qualifies. */
export const eligibilityOptions = {
  income: ['Below RM 1,500', 'RM 1,500 to RM 2,999', 'RM 3,000 to RM 4,999', 'RM 5,000 and above'],
  household: ['1 person', '2 to 3 people', '4 to 5 people', '6 or more people'],
  situation: ['Student', 'Not working', 'Low-income worker', 'Single parent', 'Senior or disabled', 'Other']
}
export function indicativeResult(answers) {
  const income = eligibilityOptions.income.indexOf(answers.income)
  const household = eligibilityOptions.household.indexOf(answers.household)
  if (income < 0 || household < 0 || !answers.situation) return 'unknown'
  if (income === 0) return 'likely'
  if (income === 1 && household >= 2) return 'likely'
  if (income === 1 || (income === 2 && household >= 3)) return 'possible'
  return 'unlikely'
}
