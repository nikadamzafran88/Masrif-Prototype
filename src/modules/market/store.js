/* The saved marketplace, shared by SKEB Market (buying) and SKEB Business (selling), so a listing made in one shows in the other. */
import { readDemo } from '../../lib/demoStorage'
import { addDemoAlert } from '../../features/profile/profileDemo'
import { marketKey, marketStart } from './data'

export const loadStore = () => {
  const saved = readDemo(marketKey, marketStart)
  return {...marketStart, ...saved, seller: {...marketStart.seller, ...saved.seller}}
}
export const saveStore = store => localStorage.setItem(marketKey, JSON.stringify(store))
export const alertMe = (title, text) => { if (localStorage.getItem('masrif-demo-programmes') !== 'false') addDemoAlert('Updates', title, text) }
