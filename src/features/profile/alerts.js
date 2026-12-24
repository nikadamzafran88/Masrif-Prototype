import {addDemoAlert} from './profileDemo'

export const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
export const alertMe = (title, text) => {
  if (alertsOn()) addDemoAlert('Updates', title, text)
}
