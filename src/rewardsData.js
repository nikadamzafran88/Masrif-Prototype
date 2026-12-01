import { readDemo } from './demoStorage'

export const cashbackKey = 'masrif-demo-cashback'
export const rewardsKey = 'masrif-demo-rewards-v2'
export const cashbackStart = {
  balance: 1280, lifetime: 8640, earnedThisMonth: 1280,
  activity: [
    {id:'c1',title:'Campus Bookshop',detail:'19 Nov 2026 · 2% on shopping',amount:100,status:'Credited'},
    {id:'c2',title:'Kedai Kopi Seri',detail:'17 Nov 2026 · 5% on food & drink',amount:80,status:'Credited'},
    {id:'c3',title:'Rapid KL',detail:'14 Nov 2026 · 3% on transport',amount:40,status:'Pending'},
    {id:'c4',title:'Segar Mart',detail:'12 Nov 2026 · 3% on groceries',amount:210,status:'Credited'},
  ],
}
/* Loyalty rewards: levels come from how long the member has used SKEB. */
export const loyaltyLevels = [['Starter',0],['Silver',3],['Gold',6],['Platinum',12]]
export const luckyDraw = {name:'December lucky draw',date:'31 Dec 2026',spendTarget:50000,transactionTarget:10,
  prizes:['Grand prize: RM 1,000 cash','2 winners: RM 200 shopping voucher each','10 winners: SKEB tote bag set']}
export const rewardsStart = {
  memberSince: '2026-04-01',
  spend: 52000,
  transactions: 9,
  drawBase: 412,
  mine: [
    {id:'SKEB-4F2K9D1A',rewardId:'r1',title:'Tote bag',brand:'SKEB Rewards',code:'SKEB-4F2K9D1A',expires:'31 Mar 2027',redeemed:'12 Nov 2026',used:'20 Nov 2026'},
    {id:'SKEB-8B7C3E6F',rewardId:'r2',title:'Compact umbrella',brand:'SKEB Rewards',code:'SKEB-8B7C3E6F',expires:'31 Oct 2026',redeemed:'5 Sep 2026'},
  ],
  history: [
    {id:'h1',title:'Joined SKEB',detail:'1 Apr 2026',tag:'Member'},
    {id:'h2',title:'Reached Silver level',detail:'1 Jul 2026',tag:'Level up'},
    {id:'h3',title:'Claimed Compact umbrella',detail:'5 Sep 2026',tag:'Claimed'},
    {id:'h4',title:'Reached Gold level',detail:'1 Oct 2026',tag:'Level up'},
    {id:'h5',title:'Claimed Tote bag',detail:'12 Nov 2026',tag:'Claimed'},
    {id:'h6',title:'Lucky draw entry LD-000412',detail:'Spent RM 500 · December draw',tag:'Draw entry'},
  ],
}

/* Balances shown in the home header card. Saving is a sample figure for now (RM 13,250.00). */
export function homeBalances() {
  return {
    cashback: readDemo(cashbackKey, cashbackStart).balance,
    goPlus: 1325000,
  }
}
