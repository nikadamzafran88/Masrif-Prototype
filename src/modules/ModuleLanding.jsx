import { Pintar } from './pintar/Pintar'
import { Procurement } from './procurement/Procurement'

export function ModuleLanding({slug,dark}) {
  if (slug === 'pintar') return <Pintar dark={dark}/>
  return <Procurement dark={dark}/>
}
