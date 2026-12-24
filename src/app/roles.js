/* Roles: who is using the app. Pure functions, no imports, so they can be tested on their own.
   In the prototype the role is a switch in Profile. In production it comes from the signed-in account. */

export const roleKey = 'masrif-demo-role'
export const defaultRole = 'student'

/* Only the roles that have screens today. School admin, Sponsor and SKEB admin arrive with the web portals. */
export const roles = [
  {id: 'student', name: 'Student', detail: 'Pay, learn, apply and shop'},
  {id: 'parent', name: 'Parent', detail: 'Supervise a child and pay for family'},
  {id: 'merchant', name: 'Merchant', detail: 'Run a shop in SKEB Business and manage orders'}
]

/* Which roles see which module. A slug that is not listed is visible to everyone. */
export const moduleRoles = {
  islamic: ['student', 'parent', 'merchant'],
  takaful: ['student', 'parent'],
  'smart-money': ['student', 'parent'],
  market: ['student', 'parent', 'merchant'],
  business: ['student', 'parent', 'merchant'],
  family: ['student', 'parent'],
  'education-fund': ['student', 'parent'],
  id: ['student'],
  campus: ['student', 'parent', 'merchant'],
  companion: ['student', 'parent', 'merchant']
}

export const isRole = value => roles.some(role => role.id === value)
export const roleName = id => (roles.find(role => role.id === id) || roles[0]).name
export const canSee = (role, slug) => !moduleRoles[slug] || moduleRoles[slug].includes(role)

/* Works on the registry rows [name, description, icon, slug]. */
export const visibleModules = (list, role) => list.filter(row => canSee(role, row[3]))
/* Works on the Explore cards [name, description, icon, path]; paths that are not modules always show. */
export const visibleCards = (cards, role) =>
  cards.filter(card => {
    const match = /^\/modules\/([^/]+)/.exec(card[3])
    return !match || canSee(role, match[1])
  })
