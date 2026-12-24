import {Button, Icon} from '../../components/ui'
import {FlowDetails} from '../../components/FeatureFlow'
import {money} from '../../lib/demo'
import {Row, Rows} from '../native'
import {GiveArt} from './art'
import {assets} from './funds'

const sample = (
  <p className="rw-note">
    Sample record for this prototype. It is saved on this device, so it is not a real audit record.
  </p>
)

/* A fund: who runs it, where the money stands and what has happened. */
export function FundPage({cause, ledger, story, article, read, give, openRecord, children}) {
  return (
    <>
      <Cover cause={cause} />
      <div className="isl-fund-head">
        <span>
          <strong>{cause.name}</strong>
          <small>{cause.org}</small>
        </span>
      </div>
      {children}
      <div className="module-panel isl-money">
        <div>
          <small>Received</small>
          <strong>{money(ledger.received)}</strong>
        </div>
        <div>
          <small>Paid out</small>
          <strong>{money(ledger.paid)}</strong>
        </div>
        <div>
          <small>Still held</small>
          <strong>{money(ledger.held)}</strong>
        </div>
      </div>
      <Button onClick={give}>{cause.price ? 'Give ' + money(cause.price) : 'Give to this fund'}</Button>
      <FlowDetails
        rows={[
          ['Run by', cause.org],
          ['Approval to collect', 'Sample only, no real permit'],
          ['Fees taken', money(ledger.fees)]
        ]}
      />
      <button type="button" className="isl-read" onClick={read}>
        <span>
          <strong>{article.title}</strong>
          <small>Read, {article.minutes} min</small>
        </span>
        <Icon name="chevron" size={16} />
      </button>
      {assets[cause.id] && (
        <section className="rw-section">
          <h2>Waqf asset</h2>
          <FlowDetails
            rows={[
              ['Kept for good', assets[cause.id][0]],
              ['Benefit it gives', assets[cause.id][1]]
            ]}
          />
        </section>
      )}
      <section className="rw-section">
        <h2>The story so far</h2>
        <ol className="isl-story">
          {story.map(update => (
            <li key={update.date + update.title}>
              <small>{update.date}</small>
              <strong>{update.title}</strong>
              <span>{update.text}</span>
            </li>
          ))}
        </ol>
      </section>
      <Button kind="secondary" onClick={openRecord}>
        See every ringgit
      </Button>
      {sample}
    </>
  )
}

/* Every entry in and out, newest first. */
export function FundRecord({cause, ledger, save, error}) {
  return (
    <>
      <p className="rw-note">{cause.name}. Entries are only added, never changed.</p>
      <ul className="isl-ledger">
        {[...ledger.entries].reverse().map(entry => (
          <li key={entry.ref} data-kind={entry.kind}>
            <span>
              <strong>{entry.title}</strong>
              <small>
                {entry.date} · {entry.ref}
              </small>
              {entry.kind === 'out' && (
                <small>
                  Requested by {entry.requested}, approved by {entry.approved}
                </small>
              )}
              {entry.kind === 'out' && (
                <small className={entry.proof ? '' : 'isl-waiting'}>{entry.proof || 'Awaiting proof'}</small>
              )}
            </span>
            <span>
              <b>{(entry.kind === 'out' ? '−' : '+') + money(entry.amount)}</b>
              <small>Balance {money(entry.balance)}</small>
            </span>
          </li>
        ))}
      </ul>
      <Button onClick={save}>Save record as PDF</Button>
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
      {sample}
    </>
  )
}

/* Where one gift has got to. */
export function GiftTrail({gift, openFund}) {
  const steps = [
    ['Received', money(gift.amount) + ' on ' + gift.date, true],
    ['Held in the fund', 'With the rest of the money for this cause', true],
    ['Paid to the organisation', 'Not yet'],
    ['Spent', 'Not yet'],
    ['Result reported', 'Not yet']
  ]
  return (
    <>
      {gift.cause && (
        <div className="isl-fund-head">
          <GiveArt cause={gift.cause.id} />
          <span>
            <strong>{gift.cause.name}</strong>
            <small>{gift.cause.org}</small>
          </span>
        </div>
      )}
      <ol className="isl-trail">
        {steps.map(([title, text, done]) => (
          <li key={title} data-done={done ? '' : undefined}>
            <i aria-hidden="true">{done && <Icon name="check" size={14} />}</i>
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </li>
        ))}
      </ol>
      <p className="rw-note">In this prototype the later steps do not move on by themselves.</p>
      <Button onClick={openFund}>See the fund</Button>
    </>
  )
}

export const GiftsList = ({gifts, track}) => (
  <Rows label="Your gifts">
    {gifts.map(gift => (
      <Row
        key={gift.id}
        media={gift.cause && <GiveArt cause={gift.cause.id} />}
        title={gift.name}
        sub={gift.date + ' · ' + money(gift.amount)}
        aside={<Icon name="chevron" size={16} />}
        onClick={() => track(gift.id)}
      />
    ))}
  </Rows>
)

/* the fund's picture, drawn large */
const Cover = ({cause}) => (
  <div className="isl-cover">
    <GiveArt cause={cause.id} />
  </div>
)

export function FundArticle({cause, article, give}) {
  return (
    <article className="isl-article">
      <Cover cause={cause} />
      <h2>{article.title}</h2>
      <small>
        {cause.name} · {article.minutes} min read
      </small>
      {article.paragraphs.map(text => (
        <p key={text}>{text}</p>
      ))}
      <Button onClick={give}>{cause.price ? 'Give ' + money(cause.price) : 'Give to this fund'}</Button>
      <p className="rw-note">Sample article for this prototype.</p>
    </article>
  )
}
