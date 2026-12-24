/* Password rules for creating or resetting a SKEB password.
   Follows NIST SP 800-63B and OWASP ASVS: length first, no forced symbols,
   and common, guessable or personal passwords are refused. */
export const minLength = 10
export const maxLength = 128

// Most-used passwords (lower case, letters and digits only). Longer ones are listed whole;
// shorter ones are caught because a password is checked with its ending digits removed.
const common = new Set(
  `password passw0rd p4ssword password1 password12 password123 password1234 password12345 qwerty qwerty123 qwertyuiop qwertyuiop123 qwertyuiopasdfghjkl asdfghjkl asdfghjkl123 zxcvbnm zxcvbnm123 1qaz2wsx 1qaz2wsx3edc qazwsxedc qazwsx123 iloveyou iloveyou123 iloveyou2 letmein letmein123 welcome welcome1 welcome123 welcome12345 admin admin123 admin1234 administrator adminadmin abc123 abcd1234 abcdefg abcdefgh abcdefghij abc123456 monkey monkey123 dragon dragon123 football football123 baseball master master123 sunshine sunshine123 princess princess123 superman batman trustno1 shadow shadow123 michael jordan jordan23 liverpool arsenal chelsea manchester manutd freedom whatever whatever123 starwars hello hello123 hello1234 helloworld secret secret123 login login123 changeme changeme123 default guest guest123 test test123 testing testing123 testtest test1234 user user123 root root123 toor computer computer1 internet internet1 service google google123 facebook facebook1 instagram whatsapp telegram tiktok youtube snapchat samsung iphone android windows ninja hunter hunter123 killer soccer cookie cheese pepper ginger summer summer123 winter winter123 spring autumn flower flower123 orange banana apple apple123 cherry lemon purple silver golden diamond bailey buster tigger charlie charlie123 maggie jessica jennifer ashley amanda nicole daniel daniel123 andrew thomas robert joshua matthew hannah lauren samantha 12345678 123456789 1234567890 12345678910 0123456789 987654321 9876543210 111111 11111111 1111111111 000000 00000000 0000000000 121212 123123 123123123 112233 11223344 1122334455 123321 123454321 147258369 159753 159753456 741852963 789456123 987654123 654321 7654321 87654321 qweasdzxc qweasd123 qwe123 qwe12345 qwer1234 qwerty12345 asd123 asd12345 zaq12wsx zaq1zaq1 1q2w3e4r 1q2w3e4r5t 1q2w3e 1qazxsw2 q1w2e3r4 q1w2e3r4t5 a1b2c3d4 a1b2c3 aa123456 aaaa1111 aaaaaaaa abcabc123 pass pass123 pass1234 passcode passkey pa55word pa55w0rd p455w0rd passpass password! mypassword mypass mypassword1 mypassword123 yourpassword newpassword newpass123 thepassword userpassword adminpassword rahsia rahsia123 rahsiaku kataluaran katalaluan katalaluan123 katalaluanku sayacintakamu sayasayangkamu sayasayangawak ayamgoreng nasilemak bismillah bismillah123 alhamdulillah allahuakbar allah123 muhammad muhammad123 ahmad ahmad123 abdullah abdullah123 aisyah aisyah123 malaysia malaysia123 malaysia2020 malaysia2024 malaysia2025 malaysia2026 kualalumpur johorbahru penang selangor sabah sarawak harimaumalaya harimau sayang sayang123 cintaku cinta123 kekasih kekasih123 anakku anakku123 keluarga keluarga123 abangku kakakku mamapapa bolasepak bolasepak123 skeb skeb123 skeb1234 skebdemo skebdemo123 skebpassword demo demo123 demo1234 demopassword atlas atlas123 muamalat muamalat123 masrif masrif123 student student123 pelajar pelajar123 universiti universiti123 umpsa umpsa123 pahang pahang123 kuantan kuantan123 gebang gebang123`.split(
    /\s+/
  )
)

const leet = {0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i'}
const keyboardRows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedcrfvtgbyhnujmikolp']
const unleet = text => text.replace(/[013457@$!]/g, char => leet[char] ?? char)
const lettersOnly = text => text.toLowerCase().replace(/[^a-z0-9]/g, '')

function isCommon(password) {
  const plain = lettersOnly(password)
  const base = plain.replace(/\d+$/, '')
  const swapped = lettersOnly(unleet(password.toLowerCase()))
  const swappedBase = swapped.replace(/\d+$/, '')
  return [plain, base, swapped, swappedBase].some(item => item && common.has(item))
}

function runShare(text, rows) {
  // Share of characters that sit in a run of 4 or more neighbours on a keyboard row, or in order (abcd, 4321).
  const value = text.toLowerCase()
  const marked = new Array(value.length).fill(false)
  const sources = [
    ...rows,
    ...rows.map(row => [...row].reverse().join('')),
    'abcdefghijklmnopqrstuvwxyz',
    'zyxwvutsrqponmlkjihgfedcba'
  ]
  for (const source of sources) {
    for (let start = 0; start + 4 <= value.length; start++) {
      const index = source.indexOf(value.slice(start, start + 4))
      if (index < 0) continue
      let end = start + 4
      while (end < value.length && source[index + end - start] === value[end]) end++
      for (let at = start; at < end; at++) marked[at] = true
    }
  }
  return value.length ? marked.filter(Boolean).length / value.length : 0
}

function personalParts({username, name, mobile}) {
  const parts = new Set()
  const add = value => {
    const clean = lettersOnly(String(value || ''))
    if (clean.length >= 4) parts.add(clean)
  }
  add(username)
  for (const piece of String(username || '').split(/[._-]/)) add(piece)
  add(name)
  for (const piece of String(name || '').split(/\s+/)) add(piece)
  const digits = String(mobile || '').replace(/\D/g, '')
  if (digits.length >= 6) parts.add(digits.slice(-8)).add(digits.slice(-6))
  return [...parts]
}

const leetText = value => lettersOnly(unleet(value.toLowerCase()))

/* The checklist shown while a password is typed. Each rule has a short label for the list and a sentence for errors. */
export const passwordRules = [
  {
    id: 'length',
    label: minLength + '+ characters',
    problem: 'Use at least ' + minLength + ' characters.',
    met: value => value.length >= minLength && value.length <= maxLength && value.trim().length > 0
  },
  {
    id: 'mix',
    label: 'Letters + numbers',
    problem: 'Use both letters and numbers.',
    met: value => /\p{L}/u.test(value) && /\d/.test(value)
  },
  {
    id: 'symbol',
    label: 'Special character',
    problem: 'Add a special character, such as @ # $ % & !',
    met: value => /[^\p{L}\d\s]/u.test(value)
  },
  {
    id: 'common',
    hidden: true,
    label: 'Not a common password',
    problem: 'This password is too easy to guess. Choose a different one.',
    met: value => !isCommon(value) && !/skeb|katalaluan|password/i.test(leetText(value))
  },
  {
    id: 'personal',
    hidden: true,
    label: 'No personal details',
    problem: 'Your password can’t include your name, username or phone number.',
    met: (value, person) =>
      !personalParts(person).some(part => lettersOnly(value).includes(part) || leetText(value).includes(part))
  },
  {
    id: 'pattern',
    label: 'No patterns',
    problem: 'This password is too easy to guess. Choose a different one.',
    met: value => new Set(value.toLowerCase()).size > 3 && runShare(value, keyboardRows) <= 0.6
  }
]

/* For each rule: true when kept, false when broken. Rules about the content stay false until something is typed. */
export function evaluatePassword(password, person = {}) {
  const value = String(password || '')
  return passwordRules.map(rule => ({
    id: rule.id,
    label: rule.label,
    problem: rule.problem,
    hidden: !!rule.hidden,
    met: value ? rule.met(value, person) : false
  }))
}

/* Returns {ok, problem, strength}. `problem` is a plain sentence for the user. */
export function checkPassword(password, person = {}) {
  const value = String(password || '')
  if (!value) return {ok: false, problem: '', strength: 0}
  if (value.length > maxLength) return {ok: false, problem: 'Use ' + maxLength + ' characters or fewer.', strength: 0}
  const broken = evaluatePassword(value, person).find(rule => !rule.met)
  if (broken) return {ok: false, problem: broken.problem, strength: 0}
  const words = value.split(/[\s._-]+/).filter(word => word.length >= 3).length
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(test => test.test(value)).length
  const strong = value.length >= 16 || (value.length >= 13 && (words >= 3 || kinds >= 3))
  return {ok: true, problem: '', strength: strong ? 2 : 1}
}
