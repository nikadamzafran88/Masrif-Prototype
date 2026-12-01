import { useEffect, useState } from 'react'
import { Button, Icon } from './ui'
import { FlowDetails, FlowStep } from './FeatureFlow'
import { readDemo } from './demoStorage'
import { addDemoAlert } from './profileDemo'
import { money } from './demo'
import { cashbackKey, cashbackStart, drawProgress, loyaltyLevels, luckyDraw, rewardsKey, rewardsStart } from './rewardsData'
import { usePaymentCode } from './paymentCodes'
import './Rewards.css'

const today = () => new Date().toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'})
/* A voucher is Used once a cashier has scanned it, Expired after its last valid day, otherwise Active. */
const voucherStatus = voucher => voucher.used?'Used':Date.parse(voucher.expires)+864e5<=Date.now()?'Expired':'Active'
const mineTabs = ['Active','Used','Expired']
const alertsOn = () => localStorage.getItem('masrif-demo-programmes')!=='false'

/* ---------- Cashback ---------- */

const monthlyCap = 3000
const offers = [
  ['Food & drink','5%','Up to RM 10 a month','cup'],
  ['Groceries','3%','Up to RM 8 a month','cart'],
  ['Transport','3%','Up to RM 6 a month','bus'],
  ['Shopping','2%','Up to RM 6 a month','bag'],
]
const howItWorks = [
  ['Pay with SKEB','Scan to pay or pay a participating merchant to earn cashback.'],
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
    <Button kind="secondary" onClick={()=>go('/rewards')}>See rewards</Button>
  </div>
}

/* ---------- Rewards ---------- */

const catalogue = [
  {id:'r1',title:'Tote bag',brand:'SKEB Rewards',note:'Canvas tote with the SKEB logo',level:'Bronze',category:'Everyday',hot:true,icon:'bag',terms:'Canvas, 38 x 42 cm. Colour may vary.'},
  {id:'r2',title:'Compact umbrella',brand:'SKEB Rewards',note:'Auto-open and windproof',level:'Silver',category:'Everyday',icon:'umbrella',terms:'Foldable 21-inch umbrella. Colour may vary.'},
  {id:'r5',title:'Travel mug',brand:'SKEB Rewards',note:'Keeps drinks hot for 6 hours',level:'Silver',category:'Drinkware',icon:'cup',terms:'350 ml stainless steel with a leak-proof lid.'},
  {id:'r3',title:'Thermos flask',brand:'SKEB Rewards',note:'Stainless steel, 500 ml',level:'Gold',category:'Drinkware',hot:true,icon:'cup',terms:'Double-wall vacuum flask. Keeps drinks hot or cold for 12 hours.'},
  {id:'r4',title:'Lunch box set',brand:'SKEB Rewards',note:'Leak-proof, two compartments',level:'Gold',category:'Everyday',icon:'bag',terms:'Microwave-safe lunch box with cutlery set.'},
  {id:'r7',title:'Weekender bag',brand:'SKEB Rewards',note:'Water-resistant travel bag',level:'Diamond',category:'Gadgets',icon:'bag',terms:'35-litre duffel with shoe compartment. Colour may vary.'},
  {id:'r6',title:'Power bank',brand:'SKEB Rewards',note:'10,000 mAh, fast charging',level:'Platinum',category:'Gadgets',icon:'bolt',terms:'Comes with a charging cable. One-year warranty from the supplier.'},
]
const categories = ['All','Drinkware','Everyday','Gadgets']
const levelRank = name => loyaltyLevels.findIndex(([level])=>level===name)
const plural = (count,word) => count+' '+word+(count===1?'':'s')
const tierColours = {Bronze:['#8a5a2b','#c98b4e'],Silver:['#6c7889','#aab4c3'],Gold:['#a87b0a','#e0b73a'],Platinum:['#3f5f86','#86a6cf'],Diamond:['#1f6fae','#59b8f0']}
function addMonths(iso,count) {
  const date = new Date(iso)
  date.setMonth(date.getMonth()+count)
  return date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).replace('Sept','Sep')
}
function monthsSince(iso) {
  const start = new Date(iso), now = new Date()
  return Math.max(0,(now.getFullYear()-start.getFullYear())*12+now.getMonth()-start.getMonth()-(now.getDate()<start.getDate()?1:0))
}

export function Rewards({go,records=[]}) {
  const [tab,setTab] = useState('Discover')
  const [category,setCategory] = useState('All')
  const [mineTab,setMineTab] = useState('Active')
  const [search,setSearch] = useState('')
  const [sheet,setSheet] = useState(null)
  const [previewTier,setPreviewTier] = useState(null)
  const [data,setData] = useState(()=>readDemo(rewardsKey,rewardsStart))
  const save = next => { localStorage.setItem(rewardsKey,JSON.stringify(next)); setData(next) }
  const months = monthsSince(data.memberSince)
  const levelIndex = loyaltyLevels.reduce((found,[,needed],index)=>months>=needed?index:found,0)
  const level = loyaltyLevels[levelIndex][0]
  const nextLevel = loyaltyLevels[levelIndex+1]
  const levelProgress = nextLevel?Math.round((months-loyaltyLevels[levelIndex][1])/(nextLevel[1]-loyaltyLevels[levelIndex][1])*100):100
  const draw = drawProgress(records)
  const entries = (draw.spend>=luckyDraw.spendTarget?1:0)+(draw.transactions>=luckyDraw.transactionTarget?1:0)
  const entryNumbers = data.draws?.[draw.key]||[]
  const remainingEntries = entries-entryNumbers.length
  const spendLeft = Math.max(0,luckyDraw.spendTarget-draw.spend)
  const transactionsLeft = Math.max(0,luckyDraw.transactionTarget-draw.transactions)
  const active = sheet?.kind==='reward'?catalogue.find(item=>item.id===sheet.id):null
  const voucher = sheet?.kind==='voucher'?data.mine.find(item=>item.id===sheet.id):null
  const voucherReward = voucher?catalogue.find(item=>item.id===voucher.rewardId):null
  const query = search.trim().toLowerCase()
  const shown = catalogue.filter(item=>(category==='All'||item.category===category)&&(!query||(item.title+' '+item.note).toLowerCase().includes(query)))
  const hot = catalogue.filter(item=>item.hot)
  const isLocked = item => levelRank(item.level)>levelIndex
  const isClaimed = item => data.mine.some(entry=>entry.rewardId===item.id&&voucherStatus(entry)!=='Expired')
  const monthsToUnlock = item => Math.max(0,loyaltyLevels[levelRank(item.level)][1]-months)

  function claim() {
    if (!active || isLocked(active) || isClaimed(active)) return
    const code = 'SKEB-'+crypto.randomUUID().slice(0,8).toUpperCase()
    const entry = {id:code,rewardId:active.id,title:active.title,brand:active.brand,code,expires:'31 Mar 2027',redeemed:today()}
    save({...data,mine:[entry,...data.mine],
      history:[{id:'h'+crypto.randomUUID().slice(0,8),title:'Claimed '+active.title,detail:today(),tag:'Claimed'},...data.history]})
    if (alertsOn()) addDemoAlert('Updates','Reward claimed',active.title+' · '+code)
    setSheet({kind:'voucher',id:code,fresh:true})
  }
  function participate() {
    if (remainingEntries<=0) return
    const next = data.drawNext??412
    const number = 'LD-'+String(next).padStart(6,'0')
    save({...data,drawNext:next+1,draws:{...data.draws,[draw.key]:[...entryNumbers,number]},
      history:[{id:'h'+crypto.randomUUID().slice(0,8),title:'Lucky draw entry '+number,detail:draw.name,tag:'Draw entry'},...data.history]})
    if (alertsOn()) addDemoAlert('Updates','Lucky draw entry confirmed',number+' · '+draw.name)
  }
  const openReward = id => setSheet({kind:'reward',id})
  const openVoucher = id => setSheet({kind:'voucher',id})
  const closeSheet = () => setSheet(null)
  const itemTag = item => isClaimed(item)?'Claimed':isLocked(item)?'Needs '+item.level:'Available'

  return <div className="module-flow rw">
    <section className="rw-hero" aria-label="Loyalty level">
      <small>Your loyalty level</small>
      <strong className="rw-hero-value"><span className="rw-level-pill" style={{background:`linear-gradient(135deg,${tierColours[level][0]},${tierColours[level][1]})`}}>{level}</span> <span>member</span></strong>
      <span className="rw-hero-sub">With SKEB for {plural(months,'month')}</span>
      <div className="rw-bar rw-bar-light" role="progressbar" aria-valuenow={levelProgress} aria-valuemin="0" aria-valuemax="100" aria-label="Progress to next level"><i style={{width:levelProgress+'%'}}/></div>
      <span className="rw-hero-sub">{nextLevel?plural(Math.max(0,nextLevel[1]-months),'more month')+' to reach '+nextLevel[0]:'You have reached the top level.'}</span>
      <Button onClick={()=>{setTab('Discover');document.getElementById('rw-catalogue')?.scrollIntoView({behavior:'smooth'})}}>Claim a reward</Button>
    </section>
    <section className="rw-section" aria-label="Loyalty levels"><h2>Your milestones</h2>
      <div className="rw-tiers" role="group" aria-label="Preview a level">{loyaltyLevels.map(([name,needed],index)=>{
        const [from,to] = tierColours[name]
        const state = index<levelIndex?'Reached':index===levelIndex?'Current':'Locked'
        return <button key={name} className="rw-tier" data-state={state} aria-haspopup="dialog" style={{background:`linear-gradient(145deg,${from},${to})`}} onClick={()=>setPreviewTier(index)}>
          <small>{needed===0?'Start':plural(needed,'month')}</small><strong>{name}</strong><span>{state}</span>
        </button>})}</div>
    </section>
    <label className="rw-search"><Icon name="search" size={18}/><input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search rewards" aria-label="Search rewards"/></label>
    <div className="segments" role="group" aria-label="Rewards sections">{['Discover','My rewards','History'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</div>
    {tab==='Discover'&&<>
      {!query&&category==='All'&&<section className="rw-card rw-draw" aria-label="Lucky draw">
        <img className="rw-draw-image" src="/masrif/lucky-draw.svg" width="390" height="150" alt={draw.name+' prizes'}/>
        <div className="rw-draw-head"><strong>Prize reward of the month</strong><small>Draw on {draw.date}</small></div>
        <h3 className="rw-prereq-title">Pre-requirements to participate</h3>
        <small>Reach either target this month. Each target you reach earns one entry.</small>
        {[['Spending',money(Math.min(draw.spend,luckyDraw.spendTarget))+' of '+money(luckyDraw.spendTarget),draw.spend/luckyDraw.spendTarget],
          ['Transactions',Math.min(draw.transactions,luckyDraw.transactionTarget)+' of '+luckyDraw.transactionTarget,draw.transactions/luckyDraw.transactionTarget]].map(([label,text,ratio])=><div className="rw-draw-row" key={label}>
          <div className="rw-row"><span>{label}</span><strong>{text}{ratio>=1?' ✓':''}</strong></div>
          <div className="rw-bar" role="progressbar" aria-valuenow={Math.min(100,Math.round(ratio*100))} aria-valuemin="0" aria-valuemax="100" aria-label={label+' progress'}><i style={{width:Math.min(100,Math.round(ratio*100))+'%'}}/></div>
        </div>)}
        {entryNumbers.length>0&&<p className="rw-entered">You are in the draw · {plural(entryNumbers.length,'entry')} · {entryNumbers.join(', ')}</p>}
        {entries===0&&<p className="rw-note" role="status">Not eligible yet. Spend {money(spendLeft)} more or make {plural(transactionsLeft,'more payment')} or transfer to qualify.</p>}
        {entries>0&&remainingEntries>0&&<p className="rw-note" role="status">You qualify. Tap participate to {entryNumbers.length===0?'enter the draw':'add your extra entry'}.</p>}
        <Button disabled={remainingEntries<=0} onClick={participate}>{entries===0?'Participate in the draw':remainingEntries>0?(entryNumbers.length===0?'Participate in the draw':'Add your extra entry'):'You are in the draw'}</Button>
      </section>}
      {!query&&category==='All'&&<section className="rw-section"><h2>Popular items</h2>
        <div className="rw-hot">{hot.map(item=><button key={item.id} className="rw-hot-card" onClick={()=>openReward(item.id)}><span className="tile-icon"><Icon name={item.icon} size={20}/></span><strong>{item.title}</strong><small>{item.note}</small><b>{itemTag(item)}</b></button>)}</div>
      </section>}
      <section className="rw-section" id="rw-catalogue"><h2>All rewards</h2>
        <div className="rw-chips" role="group" aria-label="Reward categories">{categories.map(name=><button key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}</div>
        {shown.length===0?<p className="rw-note">No rewards match your search.</p>
          :<div className="rw-grid">{shown.map(item=><button key={item.id} className="rw-reward" onClick={()=>openReward(item.id)}>
            <span className="tile-icon"><Icon name={item.icon} size={20}/></span>
            <strong>{item.title}</strong><small>{item.note}</small>
            <b className={isLocked(item)||isClaimed(item)?'rw-low':''}>{itemTag(item)}</b></button>)}</div>}
      </section>
    </>}
    {tab==='My rewards'&&<>
      <div className="rw-chips" role="group" aria-label="Reward status">{mineTabs.map(name=><button key={name} aria-pressed={mineTab===name} onClick={()=>setMineTab(name)}>{name} ({data.mine.filter(item=>voucherStatus(item)===name).length})</button>)}</div>
      {(()=>{
        const items = data.mine.filter(item=>voucherStatus(item)===mineTab)
        if (items.length===0) return data.mine.length===0
          ? <div className="module-panel rw-empty"><h3>No rewards yet</h3><p>Rewards you claim will appear here with their codes.</p><Button onClick={()=>setTab('Discover')}>Browse rewards</Button></div>
          : <div className="module-panel rw-empty"><h3>No {mineTab.toLowerCase()} rewards</h3><p>{mineTab==='Active'?'Rewards you can still collect will appear here.':mineTab==='Used'?'Rewards a cashier has scanned will appear here.':'Rewards past their valid date will appear here.'}</p></div>
        return <div className="rw-list">{items.map(item=>{
          const status = voucherStatus(item)
          return <button className="rw-item rw-item-button" key={item.id} onClick={()=>openVoucher(item.id)}>
            <span><strong>{item.title}</strong><small>{status==='Used'?'Used on '+item.used:status==='Expired'?'Expired on '+item.expires:item.brand+' · Valid until '+item.expires}</small></span>
            <span className={status==='Active'?'rw-code-small':'rw-code-small rw-used'}>{status==='Active'?'View':status}</span>
          </button>})}</div>
      })()}
    </>}
    {tab==='History'&&<div className="rw-list">{data.history.map(item=><div className="rw-item" key={item.id}><span><strong>{item.title}</strong><small>{item.detail}</small></span><span className="rw-code-small rw-used">{item.tag}</span></div>)}</div>}
    <Button kind="secondary" onClick={()=>go('/rewards/cashback')}>See cashback</Button>
    {previewTier!==null&&<TierSheet index={previewTier} levelIndex={levelIndex} months={months} memberSince={data.memberSince} items={catalogue.filter(item=>item.level===loyaltyLevels[previewTier][0])} onClose={()=>setPreviewTier(null)}/>}
    {(active||voucher)&&<RewardSheet reward={active||voucherReward} voucher={voucher} status={voucher?voucherStatus(voucher):'Active'} fresh={sheet.fresh} level={level} locked={active?isLocked(active):false} claimed={active?isClaimed(active):false} monthsToUnlock={active?monthsToUnlock(active):0} onClose={closeSheet} onClaim={claim} onMine={()=>{setTab('My rewards');setMineTab('Active');closeSheet()}}/>}
  </div>
}

const bannerTone = {Drinkware:['#7a3b00','#c76a12'],Everyday:['#0b4a3a','#1b8a6b'],Gadgets:['#0b3a6e','#2a79c4']}

function RewardSheet({reward,voucher,status,fresh,level,locked,claimed,monthsToUnlock,onClose,onClaim,onMine}) {
  const codes = usePaymentCode(voucher?.code||'',voucher?.code||'')
  useEffect(()=>{
    const onKey = event => { if (event.key==='Escape') onClose() }
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  },[onClose])
  if (!reward) return null
  const [from,to] = bannerTone[reward.category]||bannerTone.Everyday
  const terms = [reward.terms,'Collect at the SKEB rewards counter. Valid until '+(voucher?.expires||'31 Mar 2027')+'.','One claim per member for each item, while stocks last.','Cannot be exchanged for cash.']
  return <div className="rw-backdrop" onClick={onClose}>
    <div className="rw-sheet" role="dialog" aria-modal="true" aria-label={reward.title} onClick={event=>event.stopPropagation()}>
      <button className="rw-sheet-close" onClick={onClose} aria-label="Close">×</button>
      <div className="rw-banner" style={{background:`linear-gradient(135deg,${from},${to})`}} role="img" aria-label={reward.title+' promotional image'}>
        <span className="rw-banner-icon"><Icon name={reward.icon} size={34}/></span>
        <strong>{reward.title}</strong>
        <small>{reward.note}</small>
      </div>
      <div className="rw-sheet-body">
        <h2>{reward.title}</h2>
        <p className="rw-note">{reward.category} · {reward.level} level reward</p>
        {voucher
          ? <div className={status==='Active'?'rw-voucher':'rw-voucher rw-voucher-off'}>
              <small>{status==='Used'?'Used on '+voucher.used+'. This voucher can no longer be scanned.':status==='Expired'?'Expired on '+voucher.expires+'. This voucher can no longer be scanned.':fresh?'Reward claimed. Show these codes to the cashier at the SKEB rewards counter.':'Show these codes to the cashier at the SKEB rewards counter.'}</small>
              <div className="rw-codes" aria-label={status==='Active'?'Voucher codes for the cashier to scan':'Voucher codes, no longer valid'}>
                {codes?.image&&<img className="rw-qr" src={codes.image} width="168" height="168" alt={status==='Active'?'QR code for the cashier to scan':'QR code, no longer valid'}/>}
                {codes?.bars&&<img className="rw-barcode" src={codes.bars} alt={status==='Active'?'Barcode for the cashier to scan':'Barcode, no longer valid'}/>}
              </div>
              <strong className="rw-code">{voucher.code}</strong>
              {status!=='Active'&&<span className="rw-status-badge">{status}</span>}
              <small>Valid until {voucher.expires}</small>
            </div>
          : <div className="rw-row"><strong>{reward.level} level</strong><span>You are {level}</span></div>}
        <h3>Terms and conditions</h3>
        <ul className="rw-terms">{terms.map(term=><li key={term}>{term}</li>)}</ul>
        {!voucher&&locked&&<p className="rw-note" role="alert">Keep using SKEB for {plural(monthsToUnlock,'more month')} to reach {reward.level} and unlock this reward.</p>}
        {!voucher&&claimed&&<p className="rw-note">You have already claimed this reward. Find it in My rewards.</p>}
        {!voucher&&<Button disabled={locked||claimed} onClick={onClaim}>{claimed?'Already claimed':locked?'Reach '+reward.level+' to unlock':'Claim this reward'}</Button>}
        {voucher&&fresh&&<Button kind="secondary" onClick={onMine}>View my rewards</Button>}
        {voucher&&!fresh&&<Button kind="secondary" onClick={onClose}>Close</Button>}
      </div>
    </div>
  </div>
}

function TierSheet({index,levelIndex,months,memberSince,items,onClose}) {
  useEffect(()=>{
    const onKey = event => { if (event.key==='Escape') onClose() }
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  },[onClose])
  const [name,needed] = loyaltyLevels[index]
  const [from,to] = tierColours[name]
  const state = index<levelIndex?'Reached':index===levelIndex?'Your level':'Locked'
  const date = addMonths(memberSince,needed)
  return <div className="rw-backdrop" onClick={onClose}>
    <div className="rw-sheet rw-tier-sheet" role="dialog" aria-modal="true" aria-label={name+' level'} onClick={event=>event.stopPropagation()}>
      <button className="rw-sheet-close" onClick={onClose} aria-label="Close">×</button>
      <div className="rw-banner" style={{background:`linear-gradient(135deg,${from},${to})`}}>
        <small>{needed===0?'Starting level':plural(needed,'month')+' with SKEB'}</small>
        <strong>{name}</strong>
        <span className="rw-tier-state">{state}</span>
      </div>
      <div className="rw-sheet-body">
        <p className="rw-note">{index<=levelIndex?(index===levelIndex?'You are here. You reached '+name+' on '+date+'.':'You reached '+name+' on '+date+'.'):plural(needed-months,'more month')+' of using SKEB to unlock, around '+date+'.'}</p>
        <h3>Rewards unlocked</h3>
        <ul className="rw-tier-items">{items.length===0?<li>All rewards from the levels before it.</li>:items.map(item=><li key={item.id}><span className="tile-icon"><Icon name={item.icon} size={16}/></span>{item.title}</li>)}</ul>
        <p className="rw-note">Each level keeps every reward from the levels before it.</p>
        <Button kind="secondary" onClick={onClose}>Close</Button>
      </div>
    </div>
  </div>
}
