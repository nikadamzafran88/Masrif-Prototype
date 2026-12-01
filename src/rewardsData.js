import { readDemo } from './demoStorage'

export const cashbackKey = 'masrif-demo-cashback'
export const rewardsKey = 'masrif-demo-rewards'
export const cashbackStart = {
  balance: 1280, lifetime: 8640, earnedThisMonth: 1280,
  activity: [
    {id:'c1',title:'Campus Bookshop',detail:'19 Nov 2026 · 2% on shopping',amount:100,status:'Credited'},
    {id:'c2',title:'Kedai Kopi Seri',detail:'17 Nov 2026 · 5% on food & drink',amount:80,status:'Credited'},
    {id:'c3',title:'Rapid KL',detail:'14 Nov 2026 · 3% on transport',amount:40,status:'Pending'},
    {id:'c4',title:'Segar Mart',detail:'12 Nov 2026 · 3% on groceries',amount:210,status:'Credited'},
  ],
}
export const rewardsStart = {
  balance: 1250,
  expiring: 200,
  mine: [
    {id:'SKEB-4F2K9D1A',rewardId:'r2',title:'RM 10 meal voucher',brand:'Warung Nusantara',code:'SKEB-4F2K9D1A',expires:'31 Mar 2027',redeemed:'12 Nov 2026',used:'20 Nov 2026'},
    {id:'SKEB-8B7C3E6F',rewardId:'r1',title:'RM 5 coffee voucher',brand:'Kedai Kopi Seri',code:'SKEB-8B7C3E6F',expires:'31 Oct 2026',redeemed:'5 Sep 2026'},
  ],
  history: [
    {id:'h1',title:'Welcome bonus',detail:'1 Nov 2026',amount:500},
    {id:'h2',title:'Payment to Campus Bookshop',detail:'19 Nov 2026',amount:48},
    {id:'h3',title:'Transfer to Nur Aisyah',detail:'18 Nov 2026',amount:150},
    {id:'h4',title:'Study allowance received',detail:'15 Nov 2026',amount:552},
  ],
}

/* Balances shown in the home header card. Saving is a sample figure for now (RM 13,250.00). */
export function homeBalances() {
  return {
    cashback: readDemo(cashbackKey, cashbackStart).balance,
    goPlus: 1325000,
  }
}
