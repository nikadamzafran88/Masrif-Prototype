/* SKEB Education Fund sample content: programmes, sponsors and fee invoices are sample data.
   A real launch uses live programmes from sponsors and invoices from the school finance system. Money is in sen. */

export const fundKey = 'masrif-demo-fund'
export const levels = ['Secondary', 'Diploma', 'Degree', 'Postgraduate']
export const institutions = ['UMPSA', 'Sample College', 'Sample Polytechnic', 'Sample Secondary School']
export const types = ['Scholarship', 'Bursary', 'Zakat-funded']
export const documentsFor = programme => [
  'Identity card',
  'Result slip',
  ...(programme.maxIncome ? ['Income proof'] : [])
]

const p = (
  id,
  name,
  sponsor,
  type,
  levelsList,
  amount,
  instalments,
  minCgpa,
  maxIncome,
  deadline,
  need,
  about,
  covers,
  competitive = false
) => ({
  id,
  name,
  sponsor,
  type,
  levels: levelsList,
  amount,
  instalments,
  minCgpa,
  maxIncome,
  deadline,
  need,
  about,
  covers,
  competitive
})

export const programmes = [
  p(
    'p1',
    'Cahaya Merit Scholarship',
    'Yayasan Cahaya',
    'Scholarship',
    ['Degree'],
    1200000,
    2,
    3.5,
    null,
    '2027-01-31',
    'Merit',
    'Yearly award for degree students with excellent results, whatever the family income.',
    ['Tuition support', 'Book allowance'],
    true
  ),
  p(
    'p2',
    'Anak Bangsa Bursary',
    'Anak Bangsa Foundation',
    'Bursary',
    ['Diploma', 'Degree'],
    300000,
    2,
    2.5,
    400000,
    '2026-12-31',
    'Need',
    'Help with study costs for students from households with a monthly income up to RM 4,000.',
    ['Study costs', 'Living costs']
  ),
  p(
    'p3',
    'Zakat Education Assistance Grant',
    'State Zakat Authority',
    'Zakat-funded',
    ['Secondary', 'Diploma', 'Degree'],
    240000,
    1,
    2.0,
    200000,
    '2027-02-28',
    'Need',
    'Zakat-funded help for students from low-income households. Paid by the authority under its own rules.',
    ['Fees', 'Learning materials']
  ),
  p(
    'p4',
    'STEM Women Scholarship',
    'TechNest Gadgets Fund',
    'Scholarship',
    ['Degree', 'Postgraduate'],
    800000,
    2,
    3.2,
    800000,
    '2027-03-15',
    'Both',
    'Supports women studying science, technology, engineering or mathematics.',
    ['Tuition support', 'Laptop allowance']
  ),
  p(
    'p5',
    'Secondary Excellence Award',
    'Sample Education Trust',
    'Scholarship',
    ['Secondary'],
    100000,
    1,
    3.0,
    null,
    '2027-03-31',
    'Merit',
    'A one-time award for secondary school students with strong results.',
    ['School supplies']
  ),
  p(
    'p6',
    'Postgraduate Research Grant',
    'Yayasan Cahaya',
    'Scholarship',
    ['Postgraduate'],
    1500000,
    3,
    3.7,
    null,
    '2027-03-31',
    'Merit',
    'Research funding for master’s and doctoral students.',
    ['Research costs', 'Conference travel'],
    true
  ),
  p(
    'p7',
    'Community Hardship Bursary',
    'Bina Ilmu Foundation',
    'Bursary',
    ['Secondary', 'Diploma', 'Degree'],
    150000,
    1,
    2.0,
    300000,
    '2026-12-20',
    'Need',
    'Quick help for students whose family has faced a hardship, such as job loss or illness.',
    ['Fees', 'Living costs']
  ),
  p(
    'p8',
    'Early Bird Merit Award',
    'Sample Education Trust',
    'Scholarship',
    ['Degree'],
    500000,
    1,
    3.4,
    null,
    '2026-11-30',
    'Merit',
    'This round has closed. Watch for the next one.',
    ['Tuition support']
  )
]

export const sponsors = [
  {id: 's1', name: 'Yayasan Cahaya', about: 'Funds merit scholarships for degree and postgraduate students.'},
  {id: 's2', name: 'Anak Bangsa Foundation', about: 'Funds bursaries for students from households in need.'},
  {id: 's3', name: 'Bina Ilmu Foundation', about: 'Funds quick help for families facing a hardship.'}
]
export const pools = [
  'General student pool',
  'Anak Bangsa Bursary',
  'Community Hardship Bursary',
  'STEM Women Scholarship'
]
export const sponsorPresets = [5000, 10000, 20000, 50000]

export const fundStart = {
  profile: null,
  drafts: {},
  applications: [
    {
      id: 'a-seed',
      ref: 'EDU-7K2A9Q',
      programmeId: 'p7',
      placedAt: 0,
      date: '2026-11-25',
      level: 'Degree',
      institution: 'UMPSA',
      course: 'Diploma in Business',
      cgpa: 3.1,
      income: 280000,
      documents: {
        'Identity card': 'skeb-sample-identity-card.pdf',
        'Result slip': 'skeb-sample-result-slip.pdf',
        'Income proof': 'skeb-sample-income-proof.pdf'
      },
      decision: 'Offer',
      reason: '',
      status: 'Active',
      schedule: []
    }
  ],
  requests: [],
  sponsorships: [],
  invoices: [
    {id: 'INV-2041', school: 'UMPSA', title: 'Semester 2 tuition', amount: 185000, due: '2026-12-20', paid: false},
    {id: 'INV-2042', school: 'UMPSA', title: 'Hostel fee, December', amount: 32000, due: '2026-12-15', paid: false},
    {
      id: 'INV-2018',
      school: 'UMPSA',
      title: 'Exam fee',
      amount: 12000,
      due: '2026-11-10',
      paid: true,
      paidOn: '2026-11-08',
      recordId: ''
    }
  ]
}
