import { money } from '../../lib/demo'
import { addDemoAlert } from '../../features/profile/profileDemo'
import { readDemo } from '../../lib/demoStorage'
import { familyKey, familyStart } from './data'
import { fmt, isoDay, planAllowance } from './service'

/* Sends every allowance that has come due. The app runs it from the parent side, and Family runs it after a new schedule.
   The family record is saved before any money moves, so running twice cannot pay twice. */
export function runDueAllowances({balance, onSpend}) {
  const store = {...familyStart, ...readDemo(familyKey, familyStart)}
  const today = isoDay()
  let left = balance
  const plans = store.children.map(child => {
    const plan = planAllowance(child, today, left, () => crypto.randomUUID())
    left -= plan.transfers.reduce((sum, item) => sum + item.amount, 0)
    return plan
  })
  if (plans.every((plan, index) => plan.child === store.children[index])) return
  localStorage.setItem(familyKey, JSON.stringify({...store, children: plans.map(plan => plan.child)}))
  const alert = (title, text) => { if (localStorage.getItem('masrif-demo-programmes') !== 'false') addDemoAlert('Updates', title, text) }
  plans.forEach(({child, transfers, missed}) => {
    transfers.forEach(item => { onSpend({id: item.id, name: 'Allowance to ' + child.name, category: 'Allowance', amount: item.amount}); alert('Allowance sent', money(item.amount) + ' to ' + child.name) })
    missed.forEach(item => alert('Allowance missed', money(item.amount) + ' for ' + child.name + ' on ' + fmt(item.date) + ' could not be sent. Add money to your account.'))
  })
  window.dispatchEvent(new Event('skeb-family'))
}
