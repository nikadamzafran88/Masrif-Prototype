/* SKEB Family sample data. The linked child, her wallet and her payments are sample content for the prototype.
   In a real launch each child has their own SKEB account and the link needs the child's own consent. Money is in sen. */

export const familyKey = 'masrif-demo-family'
export const categories = ['Food and drink', 'Books and stationery', 'Transport', 'Entertainment', 'Games', 'Shopping']
export const shops = [
  {id: 'f1', name: 'Campus canteen', category: 'Food and drink'},
  {id: 'f2', name: 'Campus Bookshop', category: 'Books and stationery'},
  {id: 'f3', name: 'Bus card top-up', category: 'Transport'},
  {id: 'f4', name: 'Cinema ticket', category: 'Entertainment'},
  {id: 'f5', name: 'Game credits', category: 'Games'},
  {id: 'f6', name: 'Scarves and accessories', category: 'Shopping'}
]
export const relations = ['Daughter', 'Son', 'Other family']
export const frequencies = ['Weekly', 'Monthly']
export const sharedWithParent = [
  'Your wallet balance',
  'Your payments and what they were for',
  'Your spending limits and blocked categories',
  'Your allowance schedule'
]
export const notShared = ['Your messages and chats', 'Your location', 'Anything outside SKEB']

const spend = (id, name, category, amount, date) => ({id, name, category, amount: -amount, date, status: 'Successful'})

export const familyStart = {
  me: 'ch1',
  children: [
    {
      id: 'ch1',
      name: 'Aisyah',
      age: 16,
      relation: 'Daughter',
      status: 'active',
      invite: 'FAM-AISYA1',
      consentAt: '2026-11-20',
      balance: 4350,
      allowance: {amount: 5000, freq: 'Weekly', first: '2026-11-25', next: '2026-12-09', active: true},
      policy: {perPayment: 2000, perDay: 3000, perWeek: null, blocked: ['Games']},
      allowOnce: [],
      missedRuns: [],
      records: [
        spend('r1', 'Campus canteen', 'Food and drink', 650, '2026-12-05'),
        spend('r2', 'Bus card top-up', 'Transport', 1000, '2026-12-04'),
        spend('r3', 'Campus Bookshop', 'Books and stationery', 1290, '2026-12-03'),
        {
          id: 'r4',
          name: 'Allowance from parent',
          category: 'Allowance',
          amount: 5000,
          date: '2026-12-02',
          status: 'Successful'
        },
        spend('r5', 'Campus canteen', 'Food and drink', 800, '2026-12-01'),
        {
          id: 'r6',
          name: 'Game credits',
          category: 'Games',
          amount: -1500,
          date: '2026-11-30',
          status: 'Declined',
          reason: 'Games is blocked by your parent.'
        }
      ],
      requests: [
        {
          id: 'q1',
          kind: 'Money',
          amount: 2000,
          category: '',
          text: 'Money for a school project',
          date: '2026-12-05',
          status: 'Pending'
        }
      ]
    }
  ]
}
