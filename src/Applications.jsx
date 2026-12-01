import { useState } from 'react'
import { Button, Icon } from './ui'
import { Dropdown } from './Dropdown'
import { FlowDetails, FlowStep } from './FeatureFlow'
import { readDemo } from './demoStorage'
import { addDemoAlert } from './profileDemo'
import { money, parseAmount, today } from './demo'
import { states } from './malaysia'
import './Applications.css'

/* Application forms for a new account and a new debit card.
   List and card styles (rw-list, rw-item, rw-bar, rw-done...) come from Rewards.css, which is loaded with the Rewards page. */

const storageKey = 'masrif-demo-applications'
const alertsOn = () => localStorage.getItem('masrif-demo-programmes')!=='false'
const holder = {name:'Adam Zafran',mykad:'••••••-••-0000',mobile:'+60 10 000 0000'}
const registeredAddress = {line1:'Unit 8, Jalan Contoh',line2:'',postcode:'50450',city:'Kuala Lumpur',state:'W.P. Kuala Lumpur'}

const readApplications = () => readDemo(storageKey,[])
function saveApplication(entry) {
  localStorage.setItem(storageKey,JSON.stringify([entry,...readApplications()]))
  if (alertsOn()) addDemoAlert('Updates','Application submitted',entry.title+' · '+entry.reference)
}
const newReference = prefix => prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase()

function Steps({index,labels}) {
  return <div className="ap-steps" aria-label={'Step '+(index+1)+' of '+labels.length}>
    <small>Step {index+1} of {labels.length} · {labels[index]}</small>
    <div className="rw-bar" role="progressbar" aria-valuenow={index+1} aria-valuemin="1" aria-valuemax={labels.length}><i style={{width:((index+1)/labels.length*100)+'%'}}/></div>
  </div>
}

function Choices({label,options,value,onChange}) {
  return <div className="ap-choices" role="radiogroup" aria-label={label}>{options.map(([id,title,text])=>
    <button type="button" key={id} role="radio" aria-checked={value===id} className="ap-choice" onClick={()=>onChange(id)}>
      <span><strong>{title}</strong><small>{text}</small></span><span className="ap-radio" aria-hidden="true"/>
    </button>)}</div>
}

function YourDetails() {
  return <div className="module-panel ap-details">
    <h3>Your details</h3>
    <FlowDetails rows={[['Name',holder.name],['MyKad',holder.mykad],['Mobile',holder.mobile]]}/>
    <small>We use the details on your SKEB profile.</small>
  </div>
}

function PreviousApplications({kind}) {
  const items = readApplications().filter(item=>item.kind===kind)
  if (items.length===0) return null
  return <section className="rw-section"><h2>Your applications</h2>
    <div className="rw-list">{items.map(item=><div className="rw-item" key={item.reference}>
      <span><strong>{item.title}</strong><small>{item.date} · {item.reference}</small></span>
      <span className="rw-code-small rw-used">{item.status}</span>
    </div>)}</div>
  </section>
}

function Done({title,rows,reference,note,go}) {
  return <FlowStep title="Application submitted">
    <div className="module-panel rw-done"><span className="rw-done-icon"><Icon name="check" size={28}/></span><h3>{title}</h3><p>{note}</p><strong className="rw-code">{reference}</strong></div>
    <FlowDetails rows={rows}/>
    <Button onClick={()=>go('/home')}>Back to home</Button>
  </FlowStep>
}

/* ---------- Apply for account ---------- */

const accountTypes = [
  ['savings','Savings Account-i','Earn monthly profit on your balance. No minimum balance.'],
  ['current','Current Account-i','For everyday spending, salary and bills. Comes with a debit card.'],
]
const employment = ['Employed','Self-employed','Student','Retired','Not working']
const incomeRanges = ['Below RM 2,000','RM 2,000 to RM 4,999','RM 5,000 to RM 9,999','RM 10,000 and above']
const sources = ['Salary','Business income','Savings','Allowance','Other']
const purposes = ['Everyday spending','Saving','Receiving salary','Business use']
const accountLabels = ['Account type','About you','Opening deposit','Review']
const minimumDeposit = 2000

export function ApplyAccount({go,balance=0}) {
  const [step,setStep] = useState(0)
  const [form,setForm] = useState({type:'savings',employment:'',income:'',source:'',purpose:'',deposit:'',agree:false,consent:false})
  const [error,setError] = useState('')
  const [done,setDone] = useState(null)
  const edit = (field,value) => { setForm({...form,[field]:value}); setError('') }
  const type = accountTypes.find(([id])=>id===form.type)
  const deposit = parseAmount(form.deposit.trim())

  function check() {
    if (step===1&&!(form.employment&&form.income&&form.source&&form.purpose)) return 'Choose an option for every question.'
    if (step===2) {
      if (deposit<minimumDeposit) return 'The opening deposit must be at least '+money(minimumDeposit)+'.'
      if (deposit>balance) return 'That is more than your current account balance of '+money(balance)+'.'
    }
    if (step===3&&!(form.agree&&form.consent)) return 'Tick both boxes to submit your application.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) { setError(problem); return }
    if (step<accountLabels.length-1) { setStep(step+1); return }
    const entry = {kind:'account',title:'Apply for '+type[1],reference:newReference('ACC'),date:today(),status:'Under review'}
    saveApplication(entry)
    setDone(entry)
  }
  const back = step===0 ? ()=>go('/home') : ()=>{setError('');setStep(step-1)}

  if (done) return <Done go={go} title={type[1]} reference={done.reference} note="Your application is with us. We will tell you the result in the app." rows={[['Account',type[1]],['Opening deposit',money(deposit)],['Status','Under review'],['Decision','Within 1 to 2 working days']]}/>

  return <FlowStep title={step===0?'Choose an account':step===1?'Tell us about you':step===2?'Opening deposit':'Check your application'} back={back} backLabel={step===0?'Cancel':'Back'}>
    <Steps index={step} labels={accountLabels}/>
    {step===0&&<>
      <Choices label="Account type" options={accountTypes} value={form.type} onChange={value=>edit('type',value)}/>
      <PreviousApplications kind="account"/>
    </>}
    {step===1&&<>
      <YourDetails/>
      <div className="module-panel registration-form-card">
        <Dropdown label="Employment status" value={form.employment} options={employment} onChange={value=>edit('employment',value)}/>
        <Dropdown label="Monthly income" value={form.income} options={incomeRanges} onChange={value=>edit('income',value)}/>
        <Dropdown label="Source of funds" value={form.source} options={sources} onChange={value=>edit('source',value)}/>
        <Dropdown label="Purpose of the account" value={form.purpose} options={purposes} onChange={value=>edit('purpose',value)}/>
      </div>
    </>}
    {step===2&&<form id="ap-account-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
      <label>Opening deposit (RM)<input inputMode="decimal" autoComplete="off" placeholder="0.00" maxLength={11} value={form.deposit} onChange={event=>edit('deposit',event.target.value)}/></label>
      <small>Minimum {money(minimumDeposit)}. It is taken from your current account (available {money(balance)}) once your application is approved.</small>
    </form>}
    {step===3&&<>
      <FlowDetails rows={[['Account',type[1]],['Name',holder.name],['Employment',form.employment],['Monthly income',form.income],['Source of funds',form.source],['Purpose',form.purpose],['Opening deposit',money(deposit)]]}/>
      <label className="check"><input type="checkbox" checked={form.agree} onChange={event=>edit('agree',event.target.checked)}/> I accept the account terms and conditions</label>
      <label className="check"><input type="checkbox" checked={form.consent} onChange={event=>edit('consent',event.target.checked)}/> I agree to credit and identity checks for this application</label>
    </>}
    {error&&<p className="notice passcode-error" role="alert">{error}</p>}
    <Button type={step===2?'submit':'button'} form={step===2?'ap-account-form':undefined} onClick={step===2?undefined:next}>{step===3?'Submit application':'Continue'}</Button>
  </FlowStep>
}

/* ---------- Apply for card ---------- */

const cardTypes = [
  ['physical','Physical debit card','A plastic card delivered to you. Works in shops, online and at ATMs. Card fee RM 10.00.'],
  ['virtual','Virtual debit card','Ready in the app straight away. For online and in-app payments. No fee.'],
]
const linkedAccounts = ['Current account •••• 4812','Saving account •••• 7788']
const dailyLimits = ['RM 1,000','RM 3,000','RM 5,000']

export function ApplyCard({go}) {
  const [step,setStep] = useState(0)
  const [form,setForm] = useState({type:'physical',account:linkedAccounts[0],name:holder.name.toUpperCase(),limit:dailyLimits[1],address:registeredAddress,agree:false})
  const [error,setError] = useState('')
  const [done,setDone] = useState(null)
  const physical = form.type==='physical'
  const labels = physical ? ['Card type','Card details','Delivery','Review'] : ['Card type','Card details','Review']
  const stage = labels[step]
  const type = cardTypes.find(([id])=>id===form.type)
  const edit = (field,value) => { setForm({...form,[field]:value}); setError('') }
  const editAddress = (field,value) => { setForm({...form,address:{...form.address,[field]:value}}); setError('') }
  const addressOk = address => Boolean(address.line1.trim()&&/^\d{5}$/.test(address.postcode)&&address.city.trim()&&states.includes(address.state))

  function check() {
    if (stage==='Card details'&&!/^[A-Z][A-Z ]{2,21}$/.test(form.name.trim())) return 'Enter the name for your card, 3 to 22 letters.'
    if (stage==='Delivery'&&!addressOk(form.address)) return 'Enter an address, a five-digit postcode, city or town, and state.'
    if (stage==='Review'&&!form.agree) return 'Tick the box to submit your application.'
    return ''
  }

  function next(event) {
    event?.preventDefault()
    const problem = check()
    if (problem) { setError(problem); return }
    if (step<labels.length-1) { setStep(step+1); return }
    const entry = {kind:'card',title:'Apply for '+type[1].toLowerCase(),reference:newReference('CRD'),date:today(),status:'Under review'}
    saveApplication(entry)
    setDone(entry)
  }
  const back = step===0 ? ()=>go('/home') : ()=>{setError('');setStep(step-1)}
  const feeLabel = physical?'RM 10.00':'Free'
  const addressText = [form.address.line1,form.address.line2].filter(Boolean).join(', ')+', '+form.address.postcode+' '+form.address.city+', '+form.address.state

  if (done) return <Done go={go} title={type[1]} reference={done.reference} note={physical?'Your card will be delivered in 5 to 7 working days after approval.':'Your virtual card will appear in the app once approved.'} rows={[['Card',type[1]],['Linked account',form.account],['Name on card',form.name.trim()],physical?['Delivery to',addressText]:['Delivery','In the app'],['Status','Under review']]}/>

  return <FlowStep title={stage==='Card type'?'Choose a card':stage==='Card details'?'Card details':stage==='Delivery'?'Delivery address':'Check your application'} back={back} backLabel={step===0?'Cancel':'Back'}>
    <Steps index={step} labels={labels}/>
    {stage==='Card type'&&<>
      <Choices label="Card type" options={cardTypes} value={form.type} onChange={value=>edit('type',value)}/>
      <PreviousApplications kind="card"/>
    </>}
    {stage==='Card details'&&<>
      <YourDetails/>
      <form id="ap-card-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
        <Dropdown label="Linked account" value={form.account} options={linkedAccounts} onChange={value=>edit('account',value)}/>
        <label>Name on card<input autoComplete="off" maxLength={22} value={form.name} onChange={event=>edit('name',event.target.value.toUpperCase().replace(/[^A-Z ]/g,''))}/></label>
        <Dropdown label="Daily spending limit" value={form.limit} options={dailyLimits} onChange={value=>edit('limit',value)}/>
      </form>
    </>}
    {stage==='Delivery'&&<form id="ap-card-form" className="module-panel registration-form-card" onSubmit={next} noValidate>
      <small>We will use your registered address. You can change it.</small>
      <label>Address line 1<input autoComplete="address-line1" maxLength={100} value={form.address.line1} onChange={event=>editAddress('line1',event.target.value)}/></label>
      <label>Address line 2 <small>Optional</small><input autoComplete="address-line2" maxLength={100} value={form.address.line2} onChange={event=>editAddress('line2',event.target.value)}/></label>
      <div className="registration-address-locality">
        <label>Postcode<input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={form.address.postcode} onChange={event=>editAddress('postcode',event.target.value.replace(/\D/g,''))}/></label>
        <label>City or town<input autoComplete="address-level2" maxLength={60} value={form.address.city} onChange={event=>editAddress('city',event.target.value)}/></label>
      </div>
      <Dropdown label="State or federal territory" value={form.address.state} options={states} onChange={value=>editAddress('state',value)}/>
    </form>}
    {stage==='Review'&&<>
      <FlowDetails rows={[['Card',type[1]],['Linked account',form.account],['Name on card',form.name.trim()],['Daily limit',form.limit],physical?['Delivery to',addressText]:['Delivery','In the app'],['Card fee',feeLabel]]}/>
      <label className="check"><input type="checkbox" checked={form.agree} onChange={event=>edit('agree',event.target.checked)}/> I accept the card terms and conditions{physical?' and the RM 10.00 card fee':''}</label>
    </>}
    {error&&<p className="notice passcode-error" role="alert">{error}</p>}
    <Button type={(stage==='Card details'||stage==='Delivery')?'submit':'button'} form={(stage==='Card details'||stage==='Delivery')?'ap-card-form':undefined} onClick={(stage==='Card details'||stage==='Delivery')?undefined:next}>{stage==='Review'?'Submit application':'Continue'}</Button>
  </FlowStep>
}
