/* The saved marketplace, shared by SKEB Market (buying) and SKEB Business (selling), so a listing made in one shows in the other. */
import { alertMe } from '../../features/profile/alerts'
import { readDemo } from '../../lib/demoStorage'
import { marketKey, marketStart } from './data'

export const loadStore = () => {
  const saved = readDemo(marketKey, marketStart)
  return {...marketStart, ...saved, seller: {...marketStart.seller, ...saved.seller}}
}
export const saveStore = store => localStorage.setItem(marketKey, JSON.stringify(store))
export { alertMe }
