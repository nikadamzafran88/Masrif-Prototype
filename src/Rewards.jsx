import { useEffect, useState } from 'react'
import { Button, Icon } from './ui'
import { FlowDetails, FlowStep } from './FeatureFlow'
import { readDemo } from './demoStorage'
import { addDemoAlert } from './profileDemo'
import { money } from './demo'
import './Rewards.css'

const cashbackKey = 'masrif-demo-cashback'
const rewardsKey = 'masrif-demo-rewards'
const today = () => new Date().toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'})
const points = value => value.toLocaleString('en-MY')
const alertsOn = () => localStorage.getItem('masrif-demo-programmes')!=='false'

/* ---------- Cashback ---------- */

const monthlyCap = 3000
const cashbackStart = {
  balance: 1280, lifetime: 8640, earnedThisMonth: 1280,
  activity: [
    {id:'c1',title:'Campus Bookshop',detail:'19 Nov 2026 · 2% on shopping',amount:100,status:'Credited'},
    {id:'c2',title:'Kedai Kopi Seri',detail:'17 Nov 2026 · 5% on food & drink',amount:80,status:'Credited'},
    {id:'c3',title:'Rapid KL',detail:'14 Nov 2026 · 3% on transport',amount:40,status:'Pending'},
    {id:'c4',title:'Segar Mart',detail:'12 Nov 2026 · 3% on groceries',amount:210,status:'Credited'},
  ],
}
const offers = [
  ['Food & drink','5%','Up to RM 10 a month','cup'],
  ['Groceries','3%','Up to RM 8 a month','cart'],
  ['Transport','3%','Up to RM 6 a month','bus'],
  ['Shopping','2%','Up to RM 6 a month','bag'],
]
const howItWorks = [
  ['Pay with SKEB-Pro','Scan to pay or pay a participating merchant to earn cashback.'],
  ['Cashback is tracked','Each qualifying payment shows as pending, then credited the next day.'],
  ['Move it to your account','Transfer your cashback balance to your Atlas account any time.'],
]

export function Cashback({go}) {
  const [page,setPage] = useState('home')
  const [tab,setTab] = useState('Activity')
  const [data,setData] = useState(()=>readDemo(cashbackKey,cashbackStart))
  const save = next => { localStorage.setItem(cashbackKey,JSON.stringify(next)); setData(next) }
  const capUsed = Math.min(100,Math.round(data.earnedThisMonth/monthlyCap*100))

  function transfer() {
    const entry = {id:'c'+crypto.randomUUID().slice(0,8),title:'Moved to Atlas account',detail:today()+' · Cashback transfer',amount:-data.balance,status:'Credited'}
    save({...data,balance:0,activity:[entry,...data.activity]})
    if (alertsOn()) addDemoAlert('Updates','Cashback transferred',money(data.balance)+' moved to your account')
    setPage('done')
  }

  if (page==='transfer') return <FlowStep title="Move cashback" back={()=>setPage('home')} backLabel="Cancel">
    <FlowDetails rows={[['Amount',money(data.balance)],['To','ATLAS Savings Account-i'],['Fee','No fee']]}/>
    <p className="rw-note">This is a demo. No money moves.</p>
    <Button onClick={transfer}>Confirm transfer</Button>
  </FlowStep>

  if (page==='done') return <FlowStep title="Cashback moved">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>Transfer complete</h3><p>Your cashback balance is now {money(data.balance)}.</p></div>
    <Button onClick={()=>setPage('home')}>Done</Button>
  </FlowStep>

  return <div className="module-flow rw">
    <section className="rw-hero" aria-label="Cashback balance">
      <small>Cashback balance</small>
      <strong className="rw-hero-value">{money(data.balance)}</strong>
      <span className="rw-hero-sub">Earned so far {money(data.lifetime)}</span>
      <Button disabled={data.balance<=0} onClick={()=>setPage('transfer')}>Move to my account</Button>
    </section>
    <section className="rw-card" aria-label="Monthly cashback limit">
      <div className="rw-row"><strong>This month</strong><span>{money(data.earnedThisMonth)} of {money(monthlyCap)}</span></div>
      <div className="rw-bar" role="progressbar" aria-valuenow={capUsed} aria-valuemin="0" aria-valuemax="100" aria-label="Monthly cashback limit used"><i style={{width:capUsed+'%'}}/></div>
      <small>Your monthly limit resets on the 1st.</small>
    </section>
    <section className="rw-section"><h2>Ways to earn</h2>
      <div className="rw-offers">{offers.map(([name,rate,limit,icon])=><div className="rw-offer" key={name}><span className="tile-icon"><Icon name={icon} size={20}/></span><strong>{rate}</strong><span>{name}</span><small>{limit}</small></div>)}</div>
    </section>
    <div className="segments" role="group" aria-label="Cashback sections">{['Activity','How it works'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</div>
    {tab==='Activity'
      ? <div className="rw-list">{data.activity.map(item=><div className="rw-item" key={item.id}>
          <span><strong>{item.title}</strong><small>{item.detail}</small></span>
          <span className="rw-amount"><b className={item.amount<0?'rw-neg':'rw-pos'}>{item.amount<0?'-':'+'}{money(Math.abs(item.amount))}</b><small>{item.status}</small></span>
        </div>)}</div>
      : <div className="rw-list">{howItWorks.map(([title,text],index)=><div className="rw-item" key={title}><span className="rw-step">{index+1}</span><span><strong>{title}</strong><small>{text}</small></span></div>)}
          <p className="rw-note">Rates, limits and merchants shown here are samples for this demo.</p></div>}
    <Button kind="secondary" onClick={()=>go('/rewards/cashback-rewards')}>See rewards</Button>
  </div>
}

/* ---------- Rewards ---------- */

const catalogue = [
  {id:'r1',title:'RM 5 coffee voucher',brand:'Kedai Kopi Seri',cost:500,category:'Food & drink',hot:true,icon:'cup',terms:'Valid for any hot or cold drink. One voucher per order.'},
  {id:'r2',title:'RM 10 meal voucher',brand:'Warung Nusantara',cost:900,category:'Food & drink',icon:'cup',terms:'Valid for dine-in and takeaway. Not valid with other offers.'},
  {id:'r3',title:'RM 5 transit credit',brand:'Rapid KL',cost:450,category:'Travel',hot:true,icon:'bus',terms:'Credit is added to a linked travel card within 24 hours.'},
  {id:'r4',title:'RM 10 bookshop voucher',brand:'Campus Bookshop',cost:1000,category:'Shopping',icon:'book',terms:'Valid on books and stationery in store and online.'},
  {id:'r5',title:'RM 15 grocery voucher',brand:'Segar Mart',cost:1300,category:'Shopping',icon:'cart',terms:'Minimum spend RM 40. Not valid on selected items.'},
  {id:'r6',title:'Cinema ticket',brand:'Panggung Bintang',cost:1600,category:'Entertainment',icon:'ticket',terms:'One standard ticket, Monday to Thursday.'},
  {id:'r7',title:'RM 20 fuel voucher',brand:'Petro Jaya',cost:1800,category:'Travel',icon:'bus',terms:'Valid at participating stations. Cannot be exchanged for cash.'},
  {id:'r8',title:'1 month streaming',brand:'Layar Plus',cost:1200,category:'Entertainment',icon:'ticket',terms:'For new subscribers only. Renews at the standard price.'},
]
const categories = ['All','Food & drink','Shopping','Travel','Entertainment']
const rewardsStart = {
  balance: 1250,
  expiring: 200,
  mine: [],
  history: [
    {id:'h1',title:'Welcome bonus',detail:'1 Nov 2026',amount:500},
    {id:'h2',title:'Payment to Campus Bookshop',detail:'19 Nov 2026',amount:48},
    {id:'h3',title:'Transfer to Nur Aisyah',detail:'18 Nov 2026',amount:150},
    {id:'h4',title:'Study allowance received',detail:'15 Nov 2026',amount:552},
  ],
}

export function Rewards({go}) {
  const [tab,setTab] = useState('Discover')
  const [category,setCategory] = useState('All')
  const [search,setSearch] = useState('')
  const [sheet,setSheet] = useState(null)
  const [data,setData] = useState(()=>readDemo(rewardsKey,rewardsStart))
  const save = next => { localStorage.setItem(rewardsKey,JSON.stringify(next)); setData(next) }
  const active = sheet?.kind==='reward'?catalogue.find(item=>item.id===sheet.id):null
  const voucher = sheet?.kind==='voucher'?data.mine.find(item=>item.id===sheet.id):null
  const voucherReward = voucher?catalogue.find(item=>item.id===voucher.rewardId):null
  const query = search.trim().toLowerCase()
  const shown = catalogue.filter(item=>(category==='All'||item.category===category)&&(!query||(item.title+' '+item.brand).toLowerCase().includes(query)))
  const hot = catalogue.filter(item=>item.hot)

  function redeem() {
    if (!active || data.balance<active.cost) return
    const code = 'SKEB-'+crypto.randomUUID().slice(0,8).toUpperCase()
    const left = data.balance-active.cost
    const voucher = {id:code,rewardId:active.id,title:active.title,brand:active.brand,code,expires:'31 Mar 2027',redeemed:today()}
    save({...data,balance:left,expiring:Math.min(data.expiring,left),
      mine:[voucher,...data.mine],
      history:[{id:'h'+crypto.randomUUID().slice(0,8),title:'Redeemed '+active.title,detail:today(),amount:-active.cost},...data.history]})
    if (alertsOn()) addDemoAlert('Updates','Reward redeemed',active.title+' · '+code)
    setSheet({kind:'voucher',id:code,fresh:true})
  }
  const openReward = id => setSheet({kind:'reward',id})
  const openVoucher = id => setSheet({kind:'voucher',id})
  const closeSheet = () => setSheet(null)
  function markUsed(id) {
    save({...data,mine:data.mine.map(item=>item.id===id?{...item,used:today()}:item)})
  }

  return <div className="module-flow rw">
    <section className="rw-hero" aria-label="Points balance">
      <small>Your points</small>
      <strong className="rw-hero-value">{points(data.balance)} <span>points</span></strong>
      {data.expiring>0&&<span className="rw-expiry"><Icon name="history" size={16}/>{points(data.expiring)} points expire on 31 Mar 2027</span>}
      <Button onClick={()=>{setTab('Discover');document.getElementById('rw-catalogue')?.scrollIntoView({behavior:'smooth'})}}>Redeem now</Button>
    </section>
    <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search rewards" aria-label="Search rewards"/></label>
    <div className="segments" role="group" aria-label="Rewards sections">{['Discover','My rewards','History'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</div>
    {tab==='Discover'&&<>
      {!query&&category==='All'&&<section className="rw-section"><h2>Hot deals</h2>
        <div className="rw-hot">{hot.map(item=><button key={item.id} className="rw-hot-card" onClick={()=>openReward(item.id)}><span className="tile-icon"><Icon name={item.icon} size={20}/></span><strong>{item.title}</strong><small>{item.brand}</small><b>{points(item.cost)} pts</b></button>)}</div>
      </section>}
      <section className="rw-section" id="rw-catalogue"><h2>All rewards</h2>
        <div className="rw-chips" role="group" aria-label="Reward categories">{categories.map(name=><button key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}</div>
        {shown.length===0?<p className="rw-note">No rewards match your search.</p>
          :<div className="rw-grid">{shown.map(item=><button key={item.id} className="rw-reward" onClick={()=>openReward(item.id)}>
            <span className="tile-icon"><Icon name={item.icon} size={20}/></span>
            <strong>{item.title}</strong><small>{item.brand}</small>
            <b className={data.balance<item.cost?'rw-low':''}>{points(item.cost)} pts</b></button>)}</div>}
      </section>
    </>}
    {tab==='My rewards'&&(data.mine.length===0
      ? <div className="module-panel rw-empty"><h3>No rewards yet</h3><p>Rewards you redeem will appear here with their codes.</p><Button onClick={()=>setTab('Discover')}>Browse rewards</Button></div>
      : <div className="rw-list">{data.mine.map(item=><button className="rw-item rw-item-button" key={item.id} onClick={()=>openVoucher(item.id)}><span><strong>{item.title}</strong><small>{item.used?'Used on '+item.used:item.brand+' · Valid until '+item.expires}</small></span><span className={item.used?'rw-code-small rw-used':'rw-code-small'}>{item.used?'Used':'View'}</span></button>)}</div>)}
    {tab==='History'&&<div className="rw-list">{data.history.map(item=><div className="rw-item" key={item.id}><span><strong>{item.title}</strong><small>{item.detail}</small></span><b className={item.amount<0?'rw-neg':'rw-pos'}>{item.amount<0?'-':'+'}{points(Math.abs(item.amount))} pts</b></div>)}</div>}
    <Button kind="secondary" onClick={()=>go('/rewards/cashback')}>See cashback</Button>
    {(active||voucher)&&<RewardSheet reward={active||voucherReward} voucher={voucher} fresh={sheet.fresh} balance={data.balance} onClose={closeSheet} onRedeem={redeem} onUse={()=>markUsed(voucher.id)} onMine={()=>{setTab('My rewards');closeSheet()}}/>}
  </div>
}

const bannerTone = {'Food & drink':['#7a3b00','#c76a12'],Shopping:['#0b4a3a','#1b8a6b'],Travel:['#0b3a6e','#2a79c4'],Entertainment:['#4a1b6e','#8a4fc4']}

function RewardSheet({reward,voucher,fresh,balance,onClose,onRedeem,onUse,onMine}) {
  useEffect(()=>{
    const onKey = event => { if (event.key==='Escape') onClose() }
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  },[onClose])
  if (!reward) return null
  const [from,to] = bannerTone[reward.category]||bannerTone.Shopping
  const terms = [reward.terms,'Valid until 31 Mar 2027.','Cannot be exchanged for cash or combined with other offers.','One voucher code can be used once only.']
  const enough = balance>=reward.cost
  return <div className="rw-backdrop" onClick={onClose}>
    <div className="rw-sheet" role="dialog" aria-modal="true" aria-label={reward.title} onClick={event=>event.stopPropagation()}>
      <button className="rw-sheet-close" onClick={onClose} aria-label="Close">×</button>
      <div className="rw-banner" style={{background:`linear-gradient(135deg,${from},${to})`}} role="img" aria-label={reward.brand+' promotional image'}>
        <span className="rw-banner-icon"><Icon name={reward.icon} size={34}/></span>
        <strong>{reward.brand}</strong>
        <small>{reward.title}</small>
      </div>
      <div className="rw-sheet-body">
        <h2>{reward.title}</h2>
        <p className="rw-note">{reward.brand} · {reward.category}</p>
        {voucher
          ? <div className={voucher.used?'rw-voucher rw-voucher-used':'rw-voucher'}>
              <small>{fresh?'Reward redeemed. Show this code at '+reward.brand+'.':voucher.used?'Used on '+voucher.used:'Show this code at '+reward.brand+'.'}</small>
              <strong className="rw-code">{voucher.code}</strong>
              <small>Valid until {voucher.expires}</small>
            </div>
          : <div className="rw-row"><strong>{points(reward.cost)} points</strong><span>You have {points(balance)}</span></div>}
        <h3>Terms and conditions</h3>
        <ul className="rw-terms">{terms.map(term=><li key={term}>{term}</li>)}</ul>
        {!voucher&&!enough&&<p className="rw-note" role="alert">You need {points(reward.cost-balance)} more points for this reward.</p>}
        {!voucher&&<Button disabled={!enough} onClick={onRedeem}>Redeem for {points(reward.cost)} points</Button>}
        {voucher&&!voucher.used&&<Button onClick={onUse}>Mark as used</Button>}
        {voucher&&fresh&&<Button kind="secondary" onClick={onMine}>View my rewards</Button>}
        {voucher&&!fresh&&<Button kind="secondary" onClick={onClose}>Close</Button>}
      </div>
    </div>
  </div>
}
