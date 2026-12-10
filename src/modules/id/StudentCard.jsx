import { school } from './data'
import './StudentCard.css'

/* The university's logo, used with its permission for this prototype. Save the official file here as umpsa-logo.png or .svg. */
const uniLogo = Object.values(import.meta.glob('./umpsa-logo.{png,svg,webp}', {eager: true, query: '?url', import: 'default'}))[0]

/* The student card: a landscape matric card on the home header's navy, in three bands (issuer, holder, study details).
   It carries no government crest and says "Prototype", so it cannot pass for a real card. */

const Face = () => <svg className="sc-face" viewBox="0 0 100 124" role="img" aria-label="Animated student picture">
  <rect width="100" height="124" fill="#f4efe6"/>
  <g className="sc-head">
    <path d="M12 124c2-24 18-32 38-32s36 8 38 32z" fill="#22335c"/>
    <path d="M39 94l11 15 11-15z" fill="#fff"/>
    <rect x="41" y="76" width="18" height="20" rx="8" fill="#d69a73"/>
    <ellipse cx="50" cy="55" rx="27" ry="31" fill="#e8b08a"/>
    <path d="M22 54c-4-31 14-40 30-40 20 0 30 14 26 39-4-13-8-20-12-23-9 7-23 9-36 7-4 4-6 9-8 17z" fill="#2a1d16"/>
    <g className="sc-eyes" fill="#2a1d16"><circle cx="39" cy="56" r="3.4"/><circle cx="61" cy="56" r="3.4"/></g>
    <path d="M33 48q6-3 12 0M55 48q6-3 12 0" stroke="#2a1d16" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
    <path d="M50 58v9h-4" stroke="#b97c58" strokeWidth="2" fill="none" strokeLinecap="round"/>
    <path d="M40 74q10 8 20 0" stroke="#8a3f35" strokeWidth="3" fill="none" strokeLinecap="round"/>
  </g>
</svg>

export function StudentCard({credential}) {
  return <div className="sc" role="group" aria-label={'Prototype student card for ' + credential.name + ', matric ' + school.matric}>
    <header className="sc-head-band">
      <img className="sc-brand" src="/brand/skeb-white.png" alt="SKEB"/>
      <span className="sc-issuer"><b>KEMENTERIAN PENGAJIAN TINGGI</b><span>{school.cardName}</span></span>
    </header>
    <div className="sc-body">
      <div className="sc-photo">{credential.photo ? <img className="sc-face" src={credential.photo} alt={'Photo of ' + credential.name}/> : <Face/>}</div>
      <div className="sc-who">
        <strong>{credential.name.toUpperCase()}</strong>
        <span>{school.faculty}</span>
        <span className="sc-matric">{school.matric}</span>
      </div>
      <div className="sc-mark">{uniLogo && <img className="sc-uni-logo" src={uniLogo} alt="UMPSA"/>}<b><span>SKEB</span>STUDENT</b><i>ISLAMIC</i></div>
    </div>
    <footer className="sc-foot">
      <svg className="sc-chip" viewBox="0 0 40 32" aria-hidden="true"><rect x="1" y="1" width="38" height="30" rx="6" fill="#d9b86a"/><path d="M1 11h12v10H1M39 11H27v10h12M13 1v30M27 1v30M13 16h14" stroke="#8d6f2c" strokeWidth="1.4" fill="none"/></svg>
      <dl>
        <div><dt>KAMPUS</dt><dd>{school.campus}</dd></div>
        <div><dt>KEMASUKAN</dt><dd>{school.intakeMonth}</dd></div>
        <div><dt>PERINGKAT</dt><dd>{school.level}</dd></div>
      </dl>
      <span className="sc-debit"><b>SKEB</b><span>Debit</span></span>
    </footer>
    <span className="sc-proto">PROTOTYPE</span>
  </div>
}
