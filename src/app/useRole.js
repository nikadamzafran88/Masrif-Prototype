import {useSyncExternalStore} from 'react'
import {roleKey, defaultRole, isRole} from './roles'

/* The current role, shared by every screen. It is kept in localStorage, so “Reset demo account” clears it. */
const listeners = new Set()
const read = () => {
  try {
    const value = localStorage.getItem(roleKey)
    return isRole(value) ? value : defaultRole
  } catch {
    return defaultRole
  }
}
const subscribe = listener => {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function setRole(id) {
  if (!isRole(id)) return
  try {
    localStorage.setItem(roleKey, id)
  } catch {
    /* storage unavailable: the role stays as it was */
  }
  listeners.forEach(listener => listener())
}
export const useRole = () => [useSyncExternalStore(subscribe, read, () => defaultRole), setRole]
