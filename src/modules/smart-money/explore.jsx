import {useState} from 'react'
import {Icon} from '../../components/ui'
import {lessonIcons} from './lessonIcons'

/* "Try it" panels: one small picture you can play with for each lesson, showing that lesson's own idea.
   All figures are made-up examples. Every change is also written in words, not shown by shape or colour alone. */

const rm = value => 'RM ' + Math.round(value).toLocaleString('en-MY')

function Slider({label, value, min, max, step = 1, onChange, show}) {
  return (
    <label className="sx-slider">
      <span>
        {label}
        <strong>{show}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={show}
        onChange={event => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function Choice({label, options, value, onChange}) {
  return (
    <div className="sx-choice" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}

function Bars({rows, total}) {
  return (
    <ul className="sx-bars">
      {rows.map(([label, value, tone]) => (
        <li key={label}>
          <span>
            {label}
            <strong>{rm(value)}</strong>
          </span>
          <i aria-hidden="true">
            <b data-tone={tone} style={{width: Math.max(0, Math.min(100, (value / total) * 100)) + '%'}} />
          </i>
        </li>
      ))}
    </ul>
  )
}

/* Cards that open to show a verdict and the reason. */
function Reveal({items}) {
  const [open, setOpen] = useState([])
  return (
    <>
      <ul className="sx-reveal">
        {items.map(([title, icon, verdict, tone, why]) => {
          const shown = open.includes(title)
          return (
            <li key={title}>
              <button
                type="button"
                aria-expanded={shown}
                onClick={() =>
                  setOpen(list => (list.includes(title) ? list.filter(item => item !== title) : [...list, title]))
                }>
                <span className="sx-icon">
                  <Icon name={icon} size={20} />
                </span>
                <span>
                  <strong>{title}</strong>
                  {shown && (
                    <>
                      <em data-tone={tone}>{verdict}</em>
                      <small>{why}</small>
                    </>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <small className="sx-note">
        {open.length} of {items.length} opened
      </small>
    </>
  )
}

/* A story told one step at a time: who has what, and what moves. */
function Story({parties, steps}) {
  const [at, setAt] = useState(0)
  const step = steps[at]
  return (
    <>
      <div className="sx-scene" aria-hidden="true">
        {parties.map(([name, icon], index) => (
          <div key={name} data-on={step.who.includes(index) ? '' : undefined}>
            <span>
              <Icon name={icon} size={26} />
            </span>
            <small>{name}</small>
          </div>
        ))}
      </div>
      <p className="sx-say" aria-live="polite">
        <b>{at + 1}</b>
        {step.text}
      </p>
      <button type="button" className="sx-next" onClick={() => setAt((at + 1) % steps.length)}>
        {at === steps.length - 1 ? 'Watch again' : 'Next step'}
      </button>
    </>
  )
}

function Budget() {
  const [income, setIncome] = useState(600)
  const [spend, setSpend] = useState(500)
  const left = income - spend
  return (
    <>
      <Slider
        label="Money in each month"
        value={income}
        min={200}
        max={1500}
        step={50}
        onChange={setIncome}
        show={rm(income)}
      />
      <Slider
        label="Money out each month"
        value={spend}
        min={100}
        max={1500}
        step={50}
        onChange={setSpend}
        show={rm(spend)}
      />
      <p className="sx-result" data-tone={left < 0 ? 'bad' : 'ok'} aria-live="polite">
        {left < 0
          ? rm(-left) + ' short. This would become debt.'
          : left === 0
            ? 'Nothing left over for surprises.'
            : rm(left) + ' left to save.'}
      </p>
    </>
  )
}

function Split() {
  const [income, setIncome] = useState(800)
  return (
    <>
      <Slider
        label="Your monthly income"
        value={income}
        min={200}
        max={3000}
        step={100}
        onChange={setIncome}
        show={rm(income)}
      />
      <Bars
        total={income}
        rows={[
          ['Needs, 50%', income * 0.5, 'a'],
          ['Wants, 30%', income * 0.3, 'b'],
          ['Saving or debts, 20%', income * 0.2, 'c']
        ]}
      />
    </>
  )
}

function Emergency() {
  const [cost, setCost] = useState(500)
  const [months, setMonths] = useState(3)
  return (
    <>
      <Slider
        label="Basic costs each month"
        value={cost}
        min={200}
        max={2000}
        step={100}
        onChange={setCost}
        show={rm(cost)}
      />
      <Slider
        label="Months you want to cover"
        value={months}
        min={1}
        max={6}
        onChange={setMonths}
        show={months + (months === 1 ? ' month' : ' months')}
      />
      <div className="sx-jar" aria-hidden="true">
        {[6, 5, 4, 3, 2, 1].map(n => (
          <i key={n} data-on={n <= months ? '' : undefined} />
        ))}
      </div>
      <p className="sx-result" aria-live="polite">
        Your target: <strong>{rm(cost * months)}</strong>
      </p>
    </>
  )
}

function BankDiffers() {
  const [kind, setKind] = useState('loan')
  return (
    <>
      <Choice
        label="Compare"
        value={kind}
        onChange={setKind}
        options={[
          ['loan', 'Interest loan'],
          ['sale', 'Islamic sale']
        ]}
      />
      {kind === 'loan' ? (
        <Story
          key="loan"
          parties={[
            ['Bank', 'account'],
            ['You', 'user'],
            ['Shop', 'cart']
          ]}
          steps={[
            {who: [0, 1], text: 'The bank lends you money.'},
            {who: [1, 2], text: 'You buy the laptop yourself.'},
            {who: [1, 0], text: 'You repay the loan plus interest. This is riba.'}
          ]}
        />
      ) : (
        <Story
          key="sale"
          parties={[
            ['Bank', 'account'],
            ['You', 'user'],
            ['Shop', 'cart']
          ]}
          steps={[
            {who: [0, 2], text: 'The bank buys the laptop from the shop and owns it.'},
            {who: [0, 1], text: 'The bank sells it to you at a price both agree.'},
            {who: [1, 0], text: 'You pay that price, often in instalments. It is a sale, not a loan.'}
          ]}
        />
      )}
    </>
  )
}

function Contracts() {
  const [kind, setKind] = useState('murabahah')
  const [outcome, setOutcome] = useState('profit')
  return (
    <>
      <Choice
        label="Contract"
        value={kind}
        onChange={setKind}
        options={[
          ['murabahah', 'Murabahah'],
          ['ijarah', 'Ijarah'],
          ['musharakah', 'Musharakah']
        ]}
      />
      {kind === 'murabahah' && (
        <Story
          key={kind}
          parties={[
            ['Bank', 'account'],
            ['You', 'user']
          ]}
          steps={[
            {who: [0], text: 'The bank buys a laptop for RM 2,000.'},
            {who: [0, 1], text: 'It tells you the cost and its RM 200 profit.'},
            {who: [1], text: 'You buy it for RM 2,200, paid over time.'}
          ]}
        />
      )}
      {kind === 'ijarah' && (
        <Story
          key={kind}
          parties={[
            ['Owner', 'home'],
            ['You', 'user']
          ]}
          steps={[
            {who: [0], text: 'The owner has a shop lot and keeps owning it.'},
            {who: [0, 1], text: 'You pay rent to use it.'},
            {who: [0], text: 'Duties of ownership, such as the building, stay with the owner.'}
          ]}
        />
      )}
      {kind === 'musharakah' && (
        <>
          <p className="sx-note">Aina puts in RM 6,000 and Ben RM 4,000. They agree to share profit equally.</p>
          <Choice
            label="What happens"
            value={outcome}
            onChange={setOutcome}
            options={[
              ['profit', 'RM 1,000 profit'],
              ['loss', 'RM 1,000 loss']
            ]}
          />
          <Bars
            total={1000}
            rows={
              outcome === 'profit'
                ? [
                    ['Aina gets, agreed ratio', 500, 'c'],
                    ['Ben gets, agreed ratio', 500, 'c']
                  ]
                : [
                    ['Aina loses, 60% of capital', 600, 'bad'],
                    ['Ben loses, 40% of capital', 400, 'bad']
                  ]
            }
          />
        </>
      )}
    </>
  )
}

const sheet = [
  ['Which contract?', 'receipt', 'Check first', 'ok', 'It tells you whether this is a sale, a lease or a partnership.'],
  ['Total price', 'banknote', 'Add it up', 'ok', 'Profit and fees together, not only the item price.'],
  [
    'Late or early payment',
    'history',
    'Read the terms',
    'ok',
    'Know what is charged if late, and what changes if you settle early.'
  ],
  ['Shariah adviser', 'shield', 'Ask who', 'ok', 'A committee should have reviewed the product.']
]

function Riba() {
  const [years, setYears] = useState(1)
  return (
    <>
      <Slider
        label="Time taken to repay RM 1,000"
        value={years}
        min={1}
        max={5}
        onChange={setYears}
        show={years + (years === 1 ? ' year' : ' years')}
      />
      <Bars
        total={1500}
        rows={[
          ['Loan at 10% a year: you repay', 1000 + 100 * years, 'bad'],
          ['Interest-free loan: you repay', 1000, 'c']
        ]}
      />
      <p className="sx-result" data-tone="bad" aria-live="polite">
        {rm(100 * years)} extra, only because time passed.
      </p>
    </>
  )
}

const deals = [
  ['A sealed box, contents unknown', 'help', 'Gharar', 'bad', 'You cannot know what you are paying for.'],
  [
    'A phone with its model and condition stated',
    'phone',
    'Clear sale',
    'ok',
    'Both sides know the item and the price.'
  ],
  ['Pay RM 10 for a chance to win RM 500', 'ticket', 'Maysir', 'bad', 'One wins only because others lose, by chance.'],
  ['A stall that may or may not make profit', 'cart', 'Normal risk', 'ok', 'Business risk is allowed.']
]

const incomes = [
  ['Pay from tutoring', 'book', 'Halal', 'ok', 'Honest work.'],
  ['Winnings from a bet', 'ticket', 'Not halal', 'bad', 'It is gambling.'],
  ['Selling clothes you describe honestly', 'bag', 'Halal', 'ok', 'Lawful business.'],
  ['Money from a source you doubt', 'help', 'Ask first', 'warn', 'Ask a trusted scholar. Do not guess.']
]

function Goal() {
  const [target, setTarget] = useState(600)
  const [months, setMonths] = useState(6)
  return (
    <>
      <Slider label="Your goal" value={target} min={100} max={3000} step={100} onChange={setTarget} show={rm(target)} />
      <Slider
        label="Months to get there"
        value={months}
        min={1}
        max={12}
        onChange={setMonths}
        show={months + (months === 1 ? ' month' : ' months')}
      />
      <div className="sx-coins" aria-hidden="true">
        {Array.from({length: months}, (_, i) => (
          <i key={i}>
            <Icon name="check" size={12} />
          </i>
        ))}
      </div>
      <p className="sx-result" aria-live="polite">
        Save <strong>RM {(Math.ceil((target / months) * 100) / 100).toFixed(2)}</strong> a month.
      </p>
    </>
  )
}

const companies = [
  [
    'A food maker using halal ingredients',
    'cup',
    'Passes',
    'ok',
    'Its main business is allowed. Financial limits are still checked.'
  ],
  ['A brewery', 'close', 'Excluded', 'bad', 'It mainly earns from a prohibited product.'],
  ['A lender earning from interest', 'account', 'Excluded', 'bad', 'Its main income is riba.'],
  [
    'A tech firm with large interest debts',
    'phone',
    'May be excluded',
    'warn',
    'There are limits on debt and interest income.'
  ]
]

function Spread() {
  const [way, setWay] = useState('one')
  const [fallen, setFallen] = useState(false)
  const parts = way === 'one' ? 1 : 4
  const value = fallen ? 1000 - (1000 / parts) * 0.4 : 1000
  return (
    <>
      <Choice
        label="Where is your RM 1,000"
        value={way}
        onChange={setWay}
        options={[
          ['one', 'All in one'],
          ['four', 'In four places']
        ]}
      />
      <div className="sx-baskets" aria-hidden="true">
        {Array.from({length: parts}, (_, i) => (
          <div key={i} data-down={fallen && i === 0 ? '' : undefined}>
            <Icon name="bag" size={22} />
            <small>{rm((1000 / parts) * (fallen && i === 0 ? 0.6 : 1))}</small>
          </div>
        ))}
      </div>
      <button type="button" className="sx-next" aria-pressed={fallen} onClick={() => setFallen(!fallen)}>
        {fallen ? 'Undo the fall' : 'One falls by 40%'}
      </button>
      <p className="sx-result" data-tone={fallen ? 'bad' : undefined} aria-live="polite">
        You have <strong>{rm(value)}</strong>.
      </p>
    </>
  )
}

const panels = {
  b1: ['Balance a month', () => <Budget />],
  b2: ['Split your income', () => <Split />],
  b3: ['Size your emergency fund', () => <Emergency />],
  k1: ['Follow the money', () => <BankDiffers />],
  k2: ['See each contract work', () => <Contracts />],
  k3: ['Tap what to check before signing', () => <Reveal items={sheet} />],
  h1: ['Watch a debt grow', () => <Riba />],
  h2: ['Tap each deal', () => <Reveal items={deals} />],
  h3: ['Tap each income', () => <Reveal items={incomes} />],
  s1: ['Plan a goal', () => <Goal />],
  s2: ['Screen these companies', () => <Reveal items={companies} />],
  s3: ['Test spreading your money', () => <Spread />]
}

export function Explore({id}) {
  const panel = panels[id]
  if (!panel) return null
  return (
    <section className="sx" aria-labelledby={'sx-' + id}>
      <header>
        <span className="sx-icon">
          <Icon name={lessonIcons[id]} size={20} />
        </span>
        <h3 id={'sx-' + id}>{panel[0]}</h3>
      </header>
      {panel[1]()}
      <small className="sx-note">Example figures only.</small>
    </section>
  )
}
