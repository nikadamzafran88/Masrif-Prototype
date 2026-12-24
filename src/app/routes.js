export const steps = ['bank', 'recipient', 'verify', 'amount', 'review', 'authorise']
const headings = ['Transfer', 'Transfer', 'Check recipient', 'Amount', 'Review payment', 'Approve payment']
export function transferHeading(step) {
  return headings[steps.indexOf(step)] || 'Transfer'
}

/* Modules switched off for now. Remove a slug here to show it again (links, cards and page). */
export const hiddenModules = ['pintar', 'e-procurement']
export const modules = [
  ['SKEB Islamic', 'Zakat, giving and Islamic finance', 'heart', 'islamic'],
  ['SKEB Takaful', 'Protection for students and families', 'shield', 'takaful'],
  ['SKEB Smart Money', 'Learn about money, halal and haram', 'book', 'smart-money'],
  ['SKEB Market', 'Student and halal marketplace', 'bag', 'market'],
  ['SKEB Business', 'Register, sign in and sell', 'cart', 'business'],
  ['SKEB Family', 'Allowance, limits and supervision', 'user', 'family'],
  ['SKEB Education Fund', 'Scholarships, bursaries and fees', 'book', 'education-fund'],
  ['SKEB ID', 'Digital student ID and access', 'user', 'id'],
  ['SKEB Campus', 'Food, bills and campus life', 'bag', 'campus'],
  ['Pintar', 'Education services', 'book', 'pintar'],
  ['e-SKEB', 'e-procurement services', 'grid', 'e-procurement'],
  ['Muslim Companion', 'Prayer and reading tools', 'compass', 'companion']
].filter(([, , , slug]) => !hiddenModules.includes(slug))
export const tools = [
  ['Quran', 'book', 'quran'],
  ['Yasin', 'book', 'yasin'],
  ['Tahlil', 'book'],
  ['Duas', 'heart', 'duas'],
  ['99 Names', 'book', 'names'],
  ['Tasbih', 'heart', 'tasbih'],
  ['Qibla', 'compass', 'qibla'],
  ['Mosques', 'pin', 'mosques']
]
export const companion = '/modules/companion'
export const extraTitles = {
  '/modules/islamic': 'SKEB Islamic',
  '/modules/takaful': 'SKEB Takaful',
  '/modules/smart-money': 'SKEB Smart Money',
  '/modules/market': 'SKEB Market',
  '/modules/business': 'SKEB Business',
  '/modules/family': 'SKEB Family',
  '/modules/education-fund': 'SKEB Education Fund',
  '/modules/id': 'SKEB ID',
  '/modules/campus': 'SKEB Campus',
  '/modules/companion/prayer-times': 'Prayer times',
  '/modules/companion/quran': 'Al-Quran',
  '/modules/companion/qibla': 'Qibla direction',
  '/modules/companion/mosques': 'Mosques & Prayer Rooms',
  '/profile/settings/appearance': 'Appearance',
  '/pay/scan': 'Scan QR',
  '/cashback': 'Cashback',
  '/rewards': 'Rewards',
  '/rewards/cashback-rewards': 'Rewards',
  '/saving': 'Saving',
  ...Object.fromEntries(['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map(id => ['/rewards/delivery/' + id, 'Delivery'])),
  '/apply/account': 'Apply for account',
  '/apply/card': 'Apply for card',
  '/apply/business-card': 'Apply for business card',
  '/pay/receive': 'My QR code',
  '/pay/code': 'Pay at cashier',
  '/pay/recipients': 'Saved recipients',
  '/account/planning': 'Planning',
  ...Object.fromEntries(modules.map(([name, , , slug]) => ['/modules/' + slug, name])),
  ...Object.fromEntries(
    tools
      .filter(([, , slug]) => slug)
      .map(([name, , slug]) => [
        companion + '/' + slug,
        {quran: 'Al-Quran', qibla: 'Qibla direction', mosques: 'Mosques & Prayer Rooms'}[slug] || name
      ])
  )
}

export const profileLinks = [
  ['Personal details', 'personal'],
  ['Cards', 'cards'],
  ['Add card', 'cards/add'],
  ['Security', 'security'],
  ['Devices', 'devices'],
  ['Notification settings', 'notifications'],
  ['App settings', 'settings'],
  ['Help and support', 'help'],
  ['Legal', 'legal']
]

export const accessTitles = {
  '/': 'SKEB',
  '/language': 'Choose your language',
  '/welcome': 'Welcome to SKEB',
  '/start': 'SKEB',
  '/register': 'Register',
  '/register/otp': 'Verify',
  '/register/details': 'Your details',
  '/register/mykad': 'Verify identity',
  '/register/selfie': 'Verify identity',
  '/register/verification': 'Verification result',
  '/register/attention': 'Verification needs attention',
  '/register/identity-review': 'Identity review',
  '/register/address': 'Address',
  '/register/guardian': 'Guardian required',
  '/register/consent': 'Terms and consent',
  '/register/credentials': 'Sign-in details',
  '/register/pin': 'Create PIN',
  '/register/biometrics': 'Enable biometrics',
  '/register/funding': 'Activate account',
  '/register/tour': 'Quick tour',
  '/register/complete': 'Registration success',
  '/register/pending': 'Activation pending',
  '/link-atlas': 'Link ATLAS account',
  '/link-atlas/pending': 'Account linking pending',
  '/link-atlas/confirmed': 'Atlas account linked',
  '/link-atlas/already-linked': 'Already linked',
  '/login': 'Sign in',
  '/login/welcome': 'Welcome to SKEB',
  '/login/locked': 'Account locked',
  '/login/identity': 'Verify your identity',
  '/login/recovery': 'Forgot PIN',
  '/login/recovery/code': 'Verify code',
  '/login/recovery/identity': 'Verify identity',
  '/login/recovery/pin': 'Create new PIN',
  '/login/password': 'Sign in with password',
  '/login/password/verify': 'Verify mobile number',
  '/login/password/identity': 'Verify identity',
  '/login/password/reset': 'Reset password',
  '/login/device-pin': 'Set up app PIN'
}

export const profileDetailTitles = {
  'settings/delete-account': 'Delete account',
  'security/pin': 'Change PIN',
  'settings/appearance': 'Appearance',
  'settings/language': 'Language',
  'help/faq': 'FAQ',
  'help/contact': 'Contact support',
  'help/report': 'Report a problem',
  'help/lock': 'Lock my account',
  'legal/terms': 'Terms of Use',
  'legal/privacy': 'Privacy Notice',
  'legal/consent': 'Consent history',
  'legal/licences': 'Open-source licences'
}
