import { PayViews } from './PayViews'


import { Button, Icon, Tile } from './ui'
import { ModuleLanding } from './ModuleLanding'
import { Cashback, RewardDelivery, Rewards } from './Rewards'
import { Saving } from './Saving'
import { Islamic } from './modules/islamic/Islamic'
import './modules/ux.css'
import { Takaful } from './modules/takaful/Takaful'
import { Family } from './modules/family/Family'
import { Fund } from './modules/education-fund/Fund'
import { Id } from './modules/id/Id'
import { Campus } from './modules/campus/Campus'
import { SmartMoney } from './modules/smart-money/SmartMoney'
import { Market } from './modules/market/Market'
import { Business } from './modules/business/Business'
import { ApplyAccount, ApplyBusinessCard, ApplyCard } from './Applications'
import { CompanionTool } from './CompanionTools'
import { CompanionPrayerHeader } from './CompanionPrayerHeader'

import { modules, tools, companion } from './routes'
import { visibleModules, canSee } from './roles'
import { useRole } from './useRole'

export function Extras({path,go,balance,newTransfer,onPayment,dark=false,onCompanionSummary,records=[],onCredit,onGive,onSpend}) {
 const [role] = useRole()
 if(path.startsWith('/modules/')&&!canSee(role,path.split('/')[2])) return <div className="stack"><p className="notice">This feature is not available for your role. You can change your role in Profile.</p><Button onClick={()=>go('/modules')}>Back to features</Button></div>
 if(path==='/modules') return <div className="two module-grid">{visibleModules(modules,role).map(([name,description,,slug])=><button className="feature-card" key={slug} onClick={()=>go('/modules/'+slug)}>
   <span className="feature-card-top">
     <img className="module-tile-art" src={'/masrif/module-'+slug+(dark?'-dark':'-light')+'.svg'} width="56" height="56" alt=""/>
     <span className="feature-card-arrow"><Icon name="arrow" size={15}/></span>
   </span>
   <span className="feature-card-copy"><strong>{name}</strong><small>{description}</small></span>
 </button>)}</div>
 if(path===companion) return <div className="stack companion-flow">
   <CompanionPrayerHeader onSummary={onCompanionSummary} onPrayerTimes={()=>go(companion+'/prayer-times')}/>
   {['Reading & Duas','Worship Tools'].map((heading,index)=><section key={heading}><h2>{heading}</h2><div className="two companion-tiles">{tools.slice(index*4,index*4+4).map(([name,icon,slug])=><Tile key={name} icon={icon} label={slug?name:name+' · Coming soon'} disabled={!slug} onClick={()=>go(companion+'/'+slug)}/>)}</div></section>)}
   <button className="module-row companion-reading" onClick={()=>go(companion+'/quran')}><span><strong>Continue reading</strong><small>{localStorage.getItem('masrif-reading') || 'Al-Fatihah'} · Verse 1</small></span><Icon name="arrow" size={18}/></button>
 </div>
 if(path.startsWith(companion+'/')) return <CompanionTool tool={path.split('/').at(-1)}/>
 if(path==='/cashback') return <Cashback go={go} onTransfer={onCredit}/>
 if(path==='/saving') return <Saving go={go}/>
 if(path==='/apply/account') return <ApplyAccount go={go} balance={balance}/>
 if(path==='/apply/card') return <ApplyCard go={go}/>
 if(path==='/apply/business-card') return <ApplyBusinessCard go={go}/>
 if(path.startsWith('/rewards/delivery/')) return <RewardDelivery key={path} id={path.split('/').pop()} go={go} records={records}/>
 if(path==='/rewards'||path==='/rewards/cashback-rewards') return <Rewards go={go} records={records}/>
 if(path==='/modules/islamic') return <Islamic go={go} records={records} balance={balance} onGive={onGive}/>
 if(path==='/modules/education-fund') return <Fund go={go} balance={balance} onSpend={onSpend} onCredit={onCredit} onGive={onGive}/>
 if(path==='/modules/campus') return <Campus go={go} balance={balance} onSpend={onSpend} onCredit={onCredit} role={role}/>
 if(path==='/modules/id') return <Id go={go} balance={balance} onSpend={onSpend}/>
 if(path==='/modules/family') return <Family go={go} balance={balance} onSpend={onSpend} role={role}/>
 if(path==='/modules/market') return <Market go={go} balance={balance} onSpend={onSpend} onCredit={onCredit}/>
 if(path==='/modules/business') return <Business go={go} onCredit={onCredit}/>
 if(path==='/modules/smart-money') return <SmartMoney go={go} records={records}/>
 if(path==='/modules/takaful') return <Takaful go={go} balance={balance} onSpend={onSpend}/>
 const module = modules.find(([, , ,slug])=>path==='/modules/'+slug)
 if(module) return <ModuleLanding slug={module[3]} dark={dark}/>
 if(path==='/pay'||path.startsWith('/pay/')) return <PayViews path={path} dark={dark} go={go} balance={balance} newTransfer={newTransfer} onPayment={onPayment}/>
 return <div className="stack"><p className="notice">This page is unavailable in the demo.</p><Button onClick={()=>go('/home')}>Return home</Button></div>
}

