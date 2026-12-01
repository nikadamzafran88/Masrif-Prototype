import { Button, Icon } from './ui'

/** Placeholder page for quick actions whose feature is still being built. */
export const comingSoon = {
  '/apply/business-card': ['Apply for business card', 'bag', 'Applying for a business card will be available here soon.'],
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
