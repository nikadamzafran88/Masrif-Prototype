import { Button, Icon } from './ui'

/** Placeholder page for quick actions whose feature is still being built. */
export const comingSoon = {
  '/rewards/cashback': ['Cashback', 'cashback', 'Earn cashback when you pay with SKEB-Pro. Your cashback balance and history will appear here.'],
  '/rewards/cashback-rewards': ['Cashback Rewards', 'gift', 'Use your cashback on rewards and offers from our partners.'],
  '/rewards/go-plus': ['Go+', 'rocket', 'Go+ brings extra benefits to your SKEB-Pro account. Details are coming soon.'],
}

export function ComingSoon({path,go}) {
  const [title,icon,description] = comingSoon[path]
  return <div className="module-flow">
    <div className="module-panel" style={{justifyItems:'center',textAlign:'center'}}>
      <span className="tile-icon"><Icon name={icon} size={30}/></span>
      <h2>{title}</h2>
      <p>{description}</p>
      <p><strong>Coming soon</strong></p>
    </div>
    <Button kind="secondary" onClick={()=>go('/home')}>Back to home</Button>
  </div>
}
