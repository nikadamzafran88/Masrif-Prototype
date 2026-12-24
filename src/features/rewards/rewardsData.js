import {accountEnding} from '../../lib/sampleUser.js'
import {readDemo} from '../../lib/demoStorage'

export const cashbackKey = 'masrif-demo-cashback'
export const rewardsKey = 'masrif-demo-rewards-v2'
export const savingKey = 'masrif-demo-saving'
export const cashbackStart = {
  balance: 1280,
  lifetime: 8640,
  earnedThisMonth: 1280,
  // Sample cashback earned this month in each category, in sen, shown against the monthly limits.
  month: {'Food & drink': 600, Groceries: 420, Transport: 120, Shopping: 100},
  activity: [
    {id: 'c1', title: 'Campus Bookshop', detail: '19 Nov 2026 · 2% on shopping', amount: 100, status: 'Credited'},
    {id: 'c2', title: 'Kedai Kopi Seri', detail: '17 Nov 2026 · 5% on food & drink', amount: 80, status: 'Credited'},
    {id: 'c3', title: 'Rapid KL', detail: '14 Nov 2026 · 3% on transport', amount: 40, status: 'Pending'},
    {id: 'c4', title: 'Segar Mart', detail: '12 Nov 2026 · 3% on groceries', amount: 210, status: 'Credited'}
  ]
}
/* Loyalty rewards: levels come from how long the member has used SKEB. */
/* A level is [name, total transaction amount in sen needed to reach it, months as a member before its rewards can be claimed]. */
export const loyaltyLevels = [
  ['Bronze', 0, 0],
  ['Silver', 200000, 3],
  ['Gold', 1000000, 6],
  ['Platinum', 5000000, 12],
  ['Diamond', 10000000, 24]
]
export const luckyDraw = {
  spendTarget: 50000,
  transactionTarget: 10,
  prizes: ['Grand prize: RM 1,000 cash', '2 winners: RM 200 shopping voucher each', '10 winners: SKEB tote bag set']
}
export const rewardsStart = {
  memberSince: '2026-04-01',
  baselineSpend: 622500,
  drawNext: 412,
  draws: {},
  mine: [
    {
      id: 'SKEB-4F2K9D1A',
      rewardId: 'r1',
      title: 'Tote bag',
      brand: 'SKEB Rewards',
      code: 'SKEB-4F2K9D1A',
      expires: '31 Mar 2027',
      redeemed: '12 Nov 2026',
      used: '20 Nov 2026'
    },
    {
      id: 'SKEB-8B7C3E6F',
      rewardId: 'r2',
      title: 'Compact umbrella',
      brand: 'SKEB Rewards',
      code: 'SKEB-8B7C3E6F',
      expires: '31 Oct 2026',
      redeemed: '5 Sep 2026'
    }
  ],
  history: [
    {id: 'h1', title: 'Joined SKEB', detail: '1 Apr 2026', tag: 'Member'},
    {id: 'h2', title: 'Reached Silver level', detail: '1 Jul 2026', tag: 'Level up'},
    {id: 'h3', title: 'Claimed Compact umbrella', detail: '5 Sep 2026', tag: 'Claimed'},
    {id: 'h5', title: 'Claimed Tote bag', detail: '12 Nov 2026', tag: 'Claimed'}
  ]
}

export const savingStart = {
  balance: 1325000,
  activity: [
    {id: 's1', title: 'Monthly profit credited', detail: '30 Nov 2026 · Saving account', amount: 2850},
    {
      id: 's2',
      title: 'Deposit from current account',
      detail: '15 Nov 2026 · Current account •••• ' + accountEnding,
      amount: 200000
    },
    {
      id: 's3',
      title: 'Withdrawal to bank account',
      detail: '2 Nov 2026 · Linked bank account •••• 3345',
      amount: -50000
    },
    {id: 's4', title: 'Monthly profit credited', detail: '31 Oct 2026 · Saving account', amount: 2640},
    {
      id: 's5',
      title: 'Deposit from current account',
      detail: '10 Oct 2026 · Current account •••• ' + accountEnding,
      amount: 300000
    }
  ]
}

/* Balances shown in the home header card. Saving is a sample figure for now (RM 13,250.00). */
export function homeBalances() {
  return {
    cashback: readDemo(cashbackKey, cashbackStart).balance,
    saving: readDemo(savingKey, savingStart).balance
  }
}

/* Lucky draw progress for the current month, counted from the account's real transactions:
   successful payments and transfers out. Money coming in does not count. */
export function drawProgress(records, now = new Date()) {
  let spend = 0,
    transactions = 0
  for (const item of records) {
    if (item.amount >= 0 || (item.status && item.status !== 'Successful')) continue
    const when = new Date(item.date)
    if (Number.isNaN(when.getTime()) || when.getFullYear() !== now.getFullYear() || when.getMonth() !== now.getMonth())
      continue
    spend += -item.amount
    transactions += 1
  }
  const month = now.toLocaleDateString('en-GB', {month: 'long'})
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  return {
    spend,
    transactions,
    key: now.getFullYear() + '-' + (now.getMonth() + 1),
    name: month + ' lucky draw',
    date: lastDay + ' ' + month.slice(0, 3) + ' ' + now.getFullYear(),
    month
  }
}

export function monthsSince(iso, now = new Date()) {
  const start = new Date(iso)
  return Math.max(
    0,
    (now.getFullYear() - start.getFullYear()) * 12 +
      now.getMonth() -
      start.getMonth() -
      (now.getDate() < start.getDate() ? 1 : 0)
  )
}

/* Every successful payment or transfer out, any month. Money coming in does not count. */
export function outgoingTotal(records) {
  let total = 0
  for (const item of records) {
    if (item.amount >= 0 || (item.status && item.status !== 'Successful')) continue
    total += -item.amount
  }
  return total
}

/* Level comes from the total transaction amount. Months only decide when rewards can be claimed. */
export function memberStatus(data, records) {
  const months = monthsSince(data.memberSince)
  const spend = (data.baselineSpend ?? 0) + outgoingTotal(records)
  const levelIndex = loyaltyLevels.reduce((found, [, minimum], index) => (spend >= minimum ? index : found), 0)
  return {months, spend, levelIndex}
}

export function unlockStatus(levelName, status) {
  const rank = loyaltyLevels.findIndex(([name]) => name === levelName)
  const levelLocked = rank > status.levelIndex
  const waitMonths = Math.max(0, loyaltyLevels[rank][2] - status.months)
  return {
    rank,
    levelLocked,
    waitMonths,
    spendLeft: levelLocked ? loyaltyLevels[rank][1] - status.spend : 0,
    locked: levelLocked || waitMonths > 0
  }
}
