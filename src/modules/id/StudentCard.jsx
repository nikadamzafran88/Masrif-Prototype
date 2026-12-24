import {school} from './data'
import './StudentCard.css'

/* The university's logo, used with its permission for this prototype. Save the official file here as umpsa-logo.png or .svg. */
const uniLogo = Object.values(
  import.meta.glob('./umpsa-logo.{png,svg,webp}', {eager: true, query: '?url', import: 'default'})
)[0]

/* The student card: laid out like an identity card (title, photo, labelled details) with a bank card's chip, contactless mark and debit name.
   It carries no government crest and says "Prototype", so it cannot pass for a real card. */

const Face = () => (
  <svg
    className="sc-face"
    viewBox="0 0 100 124"
    preserveAspectRatio="xMidYMax meet"
    role="img"
    aria-label="Animated student picture">
    <g className="sc-head">
      <path d="M12 124c2-24 18-32 38-32s36 8 38 32z" fill="#3a5bb8" />
      <path d="M39 94l11 15 11-15z" fill="#fff" />
      <rect x="41" y="76" width="18" height="20" rx="8" fill="#d69a73" />
      <ellipse cx="50" cy="55" rx="27" ry="31" fill="#e8b08a" />
      <path d="M22 54c-4-31 14-40 30-40 20 0 30 14 26 39-4-13-8-20-12-23-9 7-23 9-36 7-4 4-6 9-8 17z" fill="#2a1d16" />
      <g className="sc-eyes" fill="#2a1d16">
        <circle cx="39" cy="56" r="3.4" />
        <circle cx="61" cy="56" r="3.4" />
      </g>
      <path d="M33 48q6-3 12 0M55 48q6-3 12 0" stroke="#2a1d16" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M50 58v9h-4" stroke="#b97c58" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M40 74q10 8 20 0" stroke="#8a3f35" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  </svg>
)

const titleCase = text => text.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase())

export function StudentCard({credential}) {
  const [year, month] = (credential.validUntil || '').split('-')
  const details = [
    ['No. matrik', school.matric],
    ['Fakulti', titleCase(school.faculty.replace('FAKULTI ', ''))],
    ['Kampus', titleCase(school.campus.replace('KAMPUS ', ''))],
    ['Sah hingga', year ? month + '/' + year : '-']
  ]
  return (
    <div
      className="sc"
      role="group"
      aria-label={'Prototype student card for ' + credential.name + ', matric ' + school.matric}>
      <header className="sc-top">
        {uniLogo ? (
          <img className="sc-uni-logo" src={uniLogo} alt={titleCase(school.cardName)} />
        ) : (
          <b>{titleCase(school.cardName)}</b>
        )}
        <div className="sc-title">
          <img className="sc-brand" src="/brand/skeb-white.png" alt="SKEB" />
          <strong>Kad Pelajar</strong>
          <span>Prototype</span>
        </div>
      </header>
      <div className="sc-body">
        <div className="sc-photo">
          {credential.photo ? (
            <img className="sc-face" src={credential.photo} alt={'Photo of ' + credential.name} />
          ) : (
            <Face />
          )}
        </div>
        <div className="sc-who">
          <strong>{credential.name.toUpperCase()}</strong>
          <dl>
            {details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <footer className="sc-foot">
        <svg className="sc-chip" viewBox="0 0 40 32" aria-hidden="true">
          <rect x="1" y="1" width="38" height="30" rx="6" fill="#d9b86a" />
          <path
            d="M1 11h12v10H1M39 11H27v10h12M13 1v30M27 1v30M13 16h14"
            stroke="#8d6f2c"
            strokeWidth="1.4"
            fill="none"
          />
        </svg>
        <svg className="sc-tap" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 8.5a6 6 0 0 1 0 7M10 6a10 10 0 0 1 0 12M14 3.5a14 14 0 0 1 0 17"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
        <span className="sc-debit">
          <b>SKEB</b>
          <span>Debit</span>
        </span>
      </footer>
    </div>
  )
}
