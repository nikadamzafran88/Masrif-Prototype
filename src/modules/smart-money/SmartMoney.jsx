import {sampleName} from '../../lib/sampleUser.js'
import {alertsOn} from '../../features/profile/alerts'
import {useEffect, useRef, useState} from 'react'
import {Button, Icon} from '../../components/ui'
import {FlowDetails} from '../../components/FeatureFlow'
import {readDemo} from '../../lib/demoStorage'
import {addDemoAlert} from '../../features/profile/profileDemo'
import {money} from '../../lib/demo'
import {lessons, paths, scenarios} from './content'
import {
  award,
  badges,
  giftsThisMonth,
  budgetOptions,
  challengeStatus,
  challenges,
  fmt,
  isoDay,
  learnerTitle,
  nextLesson,
  passMark,
  pathComplete,
  pathDoneCount,
  pathLessons,
  present,
  shuffle,
  newRound,
  answerRound,
  smartKey,
  smartStart
} from './data'
import {badgeCount} from './data'
import {Row, Rows} from '../native'
import {ModuleBanner} from '../banner'
import {Explore} from './explore'
import {lessonIcons} from './lessonIcons'
import bookArt from './art/book.svg'
import budgetArt from './art/budget.svg'
import bankArt from './art/bank.svg'
import scalesArt from './art/scales.svg'
import walletArt from './art/wallet.svg'
import questionArt from './art/question.svg'
import trophyArt from './art/trophy.svg'
import certificateArt from './art/certificate.svg'
import {Garden} from './garden'
import './SmartMoney.css'
import './explore.css'
import './garden.css'

/* SKEB Smart Money: short lessons, quizzes, a halal or haram game and challenges, rewarded with badges.
   Content is sample text for the prototype. List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const badgeById = id => badges.find(badge => badge.id === id)
const tone = state =>
  state === 'complete' || state === 'collected'
    ? 'ok'
    : state === 'failed' || state === 'expired'
      ? 'bad'
      : state === 'open'
        ? 'open'
        : 'idle'

function statusText(def, status, entry) {
  if (status.state === 'new') return 'Not started'
  if (status.state === 'collected') return 'Badge collected'
  if (status.state === 'complete') return 'Done. Collect your badge'
  if (status.state === 'failed') return 'Over your limit this month'
  if (status.state === 'expired') return 'Time ran out'
  const left = status.daysLeft + (status.daysLeft === 1 ? ' day left' : ' days left')
  if (def.id === 'lessons3') return status.progress + ' of ' + status.target + ' lessons · ' + left
  if (def.id === 'sadaqah') return 'Not yet · ' + left
  return money(status.spent) + ' of ' + money(entry.budget) + ' · ' + left
}

function Chip({state, children}) {
  return (
    <span className="sm-chip" data-tone={tone(state)}>
      {children}
    </span>
  )
}

const challengeLook = {
  lessons3: {icon: 'book', goal: '3 lessons in 14 days'},
  sadaqah: {icon: 'heart', goal: '1 gift before the month ends'},
  budget: {icon: 'cup', goal: 'Keep food and drink under your limit'}
}

/* Pictures are decoration only. Six are Icons8 "Bouncy" illustrations; the bank and the scales are our own. */
const pathArt = {budgeting: budgetArt, banking: bankArt, halal: scalesArt, saving: walletArt}
const Art = ({src, className}) => <img className={'sm-art ' + className} src={src} alt="" />

/* Inner pages: the Smart Money colour band with the page name and one back arrow. */
function Page({title, back, go, rootRef, children}) {
  return (
    <div className="module-flow rw sm sm-flat" ref={rootRef}>
      <ModuleBanner slug="smart-money" title={title} go={go} onBack={back} compact />
      {children}
    </div>
  )
}

function Medal({icon, earned = true, large}) {
  return (
    <span className="sm-medal" data-earned={earned ? 'yes' : 'no'} data-large={large ? '' : undefined}>
      <Icon name={icon} size={large ? 36 : 22} />
      {!earned && (
        <b>
          <Icon name="lock" size={11} />
        </b>
      )}
    </span>
  )
}

function BadgeTile({badge, earned}) {
  return (
    <div className="sm-badge">
      <Medal icon={badge.icon} earned={Boolean(earned)} />
      <strong>{badge.name}</strong>
      <small>{earned ? 'Earned ' + fmt(earned) : badge.how}</small>
    </div>
  )
}

/* One answer. After answering, the right one and a wrong pick are marked with a sign and words, not by colour alone. */
function Option({label, locked, right, picked, onClick}) {
  const state = !locked ? '' : right ? 'right' : picked ? 'wrong' : ''
  const note =
    state === 'right'
      ? picked
        ? 'Your answer, correct'
        : 'Correct answer'
      : state === 'wrong'
        ? 'Your answer, not correct'
        : ''
  return (
    <button type="button" className="sm-option" disabled={locked} data-state={state} onClick={onClick}>
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      {state && <Icon name={state === 'right' ? 'check' : 'close'} size={20} />}
    </button>
  )
}

function Steps({total, index}) {
  return (
    <div className="sm-steps" aria-hidden="true">
      {Array.from({length: total}, (_, i) => (
        <i key={i} data-on={i <= index ? '' : undefined} />
      ))}
    </div>
  )
}

export function SmartMoney({go, records = []}) {
  // A Home highlight can open one lesson directly.
  const [page, setPage] = useState(() => (sessionStorage.getItem('sm-lesson') ? 'lesson' : 'home'))
  const [store, setStore] = useState(() => ({...smartStart, ...readDemo(smartKey, smartStart)}))
  const [today] = useState(() => isoDay())
  const [pathId, setPathId] = useState('')
  const [lessonId, setLessonId] = useState(() => sessionStorage.getItem('sm-lesson') || '')
  useEffect(() => {
    const timer = setTimeout(() => sessionStorage.removeItem('sm-lesson'), 500)
    return () => clearTimeout(timer)
  }, [])
  const [quiz, setQuiz] = useState(null)
  const [game, setGame] = useState(null)
  const [challengeId, setChallengeId] = useState('')
  const [budget, setBudget] = useState(budgetOptions[1])
  const [fresh, setFresh] = useState([])
  const [error, setError] = useState('')
  const root = useRef(null),
    shown = useRef(false)
  // Keyboard and screen reader users follow along: focus goes to the new heading, or to the result of an answer.
  const view = [
    page,
    lessonId,
    challengeId,
    quiz?.at,
    quiz?.picked,
    quiz?.finished,
    game?.at,
    game?.picked,
    game?.finished
  ].join('|')
  useEffect(() => {
    if (!shown.current) {
      shown.current = true
      return
    }
    ;(root.current?.querySelector('[data-after]') || root.current?.querySelector('[data-focus]'))?.focus()
  }, [view])
  const save = next => {
    localStorage.setItem(smartKey, JSON.stringify(next))
    setStore(next)
  }
  const doneCount = Object.keys(store.done).length
  const earnedCount = Object.keys(store.badges).length
  const lesson = lessons.find(item => item.id === lessonId)
  const path = paths.find(item => item.id === (page === 'path' ? pathId : (lesson?.path ?? pathId)))
  const home = () => {
    setPage('home')
    setFresh([])
    setError('')
  }
  const notify = ids => {
    if (ids.length && alertsOn()) addDemoAlert('Updates', 'Badge earned', ids.map(id => badgeById(id).name).join(', '))
  }

  function openLesson(id) {
    setLessonId(id)
    setFresh([])
    setPage('lesson')
  }

  /* Unfinished rounds are saved, so leaving the screen or the app does not lose them. */
  const savedQuiz = id => store.resume?.quiz?.[id]
  const savedGame = store.resume?.game
  const withQuiz = (base, id, round) => ({...base, resume: {...base.resume, quiz: {...base.resume?.quiz, [id]: round}}})
  const withGame = (base, round) => ({...base, resume: {...base.resume, game: round}})
  const questionAt = index => present(lesson.quiz[index], lessons.findIndex(item => item.id === lesson.id) + index)

  function startQuiz() {
    setQuiz(savedQuiz(lesson.id) || newRound(lesson.quiz.map((_, i) => i)))
    setFresh([])
    setPage('quiz')
  }
  function practiseQuiz() {
    setQuiz(newRound(quiz.missed, true))
    setFresh([])
  }
  function updateQuiz(next) {
    setQuiz(next)
    if (!next.practice) save(withQuiz(store, lesson.id, next))
  }
  const pick = index => updateQuiz(answerRound(quiz, index, index === questionAt(quiz.ids[quiz.at]).answer))
  function nextQuestion() {
    if (quiz.at < quiz.ids.length - 1) {
      updateQuiz({...quiz, at: quiz.at + 1, picked: null})
      return
    }
    if (!quiz.practice) {
      let base = withQuiz(store, lesson.id, undefined)
      if (quiz.score >= passMark) {
        const best = Math.max(quiz.score, store.done[lesson.id]?.score || 0)
        const result = award(
          {...base, done: {...base.done, [lesson.id]: {score: best, date: base.done[lesson.id]?.date || today}}},
          today
        )
        base = result.store
        setFresh(result.fresh)
        notify(result.fresh)
      }
      save(base)
    }
    setQuiz({...quiz, finished: true})
  }

  const scenarioById = id => scenarios.find(item => item.id === id)
  function startGame() {
    setGame(savedGame || newRound(shuffle(scenarios.map(item => item.id))))
    setFresh([])
    setPage('game')
  }
  function newGame() {
    setGame(newRound(shuffle(scenarios.map(item => item.id))))
    setFresh([])
  }
  function practiseGame() {
    setGame(newRound(game.missed, true))
    setFresh([])
  }
  function updateGame(next) {
    setGame(next)
    if (!next.practice) save(withGame(store, next))
  }
  const answer = choice => updateGame(answerRound(game, choice, choice === scenarioById(game.ids[game.at]).answer))
  function nextScenario() {
    if (game.at < game.ids.length - 1) {
      updateGame({...game, at: game.at + 1, picked: null})
      return
    }
    if (!game.practice) {
      const result = award(withGame({...store, halalBest: Math.max(store.halalBest, game.score)}, undefined), today)
      save(result.store)
      setFresh(result.fresh)
      notify(result.fresh)
    }
    setGame({...game, finished: true})
  }

  const def = challenges.find(item => item.id === challengeId)
  const entryOf = id => store.challenges[id]
  const statusOf = item => challengeStatus(item, entryOf(item.id), {records, store, today})
  function join() {
    save({
      ...store,
      challenges: {
        ...store.challenges,
        [def.id]: {
          joined: today,
          ...(def.id === 'budget' ? {budget} : {}),
          ...(def.id === 'lessons3' ? {baseline: doneCount} : {}),
          ...(def.id === 'sadaqah' ? {baseline: giftsThisMonth(records, today)} : {})
        }
      }
    })
    if (alertsOn()) addDemoAlert('Updates', 'Challenge joined', def.name)
  }
  function collect() {
    const next = {
      ...store,
      challenges: {...store.challenges, [def.id]: {...entryOf(def.id), collected: today}},
      badges: {...store.badges, [def.badge]: store.badges[def.badge] || today}
    }
    save(next)
    setFresh([def.badge])
    notify([def.badge])
  }

  const newBadges = fresh.length > 0 && (
    <div className="sm-fresh" role="status">
      {fresh.map(id => (
        <div key={id}>
          <Medal icon={badgeById(id).icon} large />
          <small>New badge</small>
          <strong>{badgeById(id).name}</strong>
        </div>
      ))}
    </div>
  )

  if (page === 'badges') {
    const graduated = store.badges.graduate
    return (
      <Page title="Badges" back={home} go={go} rootRef={root}>
        <div className="sm-title">
          <small>Your learner title</small>
          <h2 data-focus tabIndex={-1}>
            {learnerTitle(earnedCount)}
          </h2>
          <span>
            {earnedCount} of {badges.length} badges
          </span>
        </div>
        <div className="sm-badges">
          {badges.map(badge => (
            <BadgeTile key={badge.id} badge={badge} earned={store.badges[badge.id]} />
          ))}
        </div>
        <section className="rw-card">
          <Art src={certificateArt} className="sm-art-cert" />
          <strong>Certificate</strong>
          {graduated ? (
            <>
              <small>You finished all four learning paths on {fmt(graduated)}.</small>
              <Button
                onClick={() =>
                  import('./certificate')
                    .then(pdf =>
                      pdf.downloadCertificate({
                        name: sampleName,
                        date: fmt(graduated),
                        earned: badgeCount(store.badges)
                      })
                    )
                    .catch(() => setError('The certificate could not be saved. Try again.'))
                }>
                Save certificate as PDF
              </Button>
            </>
          ) : (
            <small>
              Finish all four learning paths to earn your certificate.{' '}
              {paths.filter(item => pathComplete(store, item.id)).length} of {paths.length} done.
            </small>
          )}
          {error && (
            <p className="notice passcode-error" role="alert">
              {error}
            </p>
          )}
        </section>
      </Page>
    )
  }

  if (page === 'challenge' && def) {
    const entry = entryOf(def.id),
      status = statusOf(def)
    const open = status.state === 'open'
    const used = def.id === 'budget' ? entry && status.spent / entry.budget : status.progress / status.target
    return (
      <Page title="Challenge" back={home} go={go} rootRef={root}>
        <div className="sm-intro">
          <span className="sm-intro-icon">
            <Icon name={challengeLook[def.id].icon} size={28} />
          </span>
          <h2 data-focus tabIndex={-1}>
            {def.name}
          </h2>
          <p>{def.blurb}</p>
          {entry && <Chip state={status.state}>{statusText(def, status, entry)}</Chip>}
        </div>
        {entry && status.state !== 'collected' && (
          <div
            className="rw-bar"
            role="progressbar"
            aria-valuenow={Math.min(100, Math.round(used * 100))}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label={def.id === 'budget' ? 'Share of your limit used' : 'Challenge progress'}>
            <i
              style={{
                width: Math.min(100, used * 100) + '%',
                background: status.state === 'failed' ? 'var(--red)' : undefined
              }}
            />
          </div>
        )}
        {!entry && def.id === 'budget' && (
          <div className="sm-presets" role="group" aria-label="Choose your limit">
            {budgetOptions.map(value => (
              <button type="button" key={value} aria-pressed={budget === value} onClick={() => setBudget(value)}>
                {money(value).replace('.00', '')}
              </button>
            ))}
          </div>
        )}
        {entry ? (
          <FlowDetails
            rows={[
              ['Joined', fmt(entry.joined)],
              ...(status.deadline ? [['Ends', fmt(status.deadline)]] : []),
              ['Badge', badgeById(def.badge).name]
            ]}
          />
        ) : (
          <FlowDetails rows={[['Reward', badgeById(def.badge).name + ' badge']]} />
        )}
        {newBadges}
        {!entry && <Button onClick={join}>Join this challenge</Button>}
        {(status.state === 'expired' || status.state === 'failed') && (
          <Button onClick={() => save({...store, challenges: {...store.challenges, [def.id]: undefined}})}>
            Start again
          </Button>
        )}
        {status.state === 'complete' && <Button onClick={collect}>Collect your badge</Button>}
        {open && def.id === 'lessons3' && (
          <Button
            kind="secondary"
            onClick={() => {
              const next = nextLesson(store)
              if (next) openLesson(next.id)
              else home()
            }}>
            Go to the next lesson
          </Button>
        )}
        {open && def.id === 'sadaqah' && (
          <Button kind="secondary" onClick={() => go('/modules/islamic')}>
            Open SKEB Islamic
          </Button>
        )}
        <p className="rw-note">This challenge reads your real activity in the app. It never moves money.</p>
      </Page>
    )
  }

  const review = (items, retry) => (
    <section className="rw-section">
      <h2>To go over</h2>
      <ul className="sm-review">
        {items.map(item => (
          <li key={item.text}>
            <strong>{item.text}</strong>
            <span>Answer: {item.right}</span>
            <small>{item.why}</small>
          </li>
        ))}
      </ul>
      <Button kind="secondary" onClick={retry}>
        {items.length === 1 ? 'Try this one again' : 'Try these again'}
      </Button>
    </section>
  )

  if (page === 'game') {
    if (game.finished)
      return (
        <Page title={game.practice ? 'Practice done' : 'Round complete'} back={home} go={go} rootRef={root}>
          <div className="sm-result" data-focus tabIndex={-1}>
            {!game.practice && <Art src={trophyArt} className="sm-art-trophy" />}
            <strong>
              {game.score}
              <span> of {game.ids.length}</span>
            </strong>
            <p>
              {game.missed.length === 0
                ? 'All correct. Well done.'
                : game.practice
                  ? 'Go over the ones below once more.'
                  : game.score >= 8
                    ? 'Sharp judgment. Well done.'
                    : 'Good effort. Check the reasons below.'}
            </p>
            <small>
              {game.practice
                ? 'Practice does not change your best score'
                : 'Your best: ' + store.halalBest + ' of ' + scenarios.length}
            </small>
          </div>
          {newBadges}
          <Button onClick={newGame}>Play a new round</Button>
          {game.missed.length > 0 &&
            review(
              game.missed.map(scenarioById).map(item => ({text: item.text, right: item.answer, why: item.why})),
              practiseGame
            )}
          <Button kind="secondary" onClick={home}>
            Done
          </Button>
        </Page>
      )
    const scenario = scenarioById(game.ids[game.at])
    const right = game.picked === scenario.answer
    return (
      <Page title="Halal or haram?" back={home} go={go} rootRef={root}>
        <Steps total={game.ids.length} index={game.at} />
        <small className="sm-count">
          {game.practice ? 'Practice' : 'Case'} {game.at + 1} of {game.ids.length} · score {game.score}
        </small>
        <h2 className="sm-question" data-focus tabIndex={-1}>
          {scenario.text}
        </h2>
        <div className="sm-options" role="group" aria-label="Your answer">
          {['Halal', 'Haram', 'It depends'].map(choice => (
            <Option
              key={scenario.id + choice}
              label={choice}
              locked={game.picked !== null}
              right={choice === scenario.answer}
              picked={choice === game.picked}
              onClick={() => answer(choice)}
            />
          ))}
        </div>
        {game.picked !== null && (
          <div className="sm-why" role="status" data-after tabIndex={-1}>
            <strong>{right ? 'Correct.' : 'Not quite. The answer is ' + scenario.answer + '.'}</strong>
            <p>{scenario.why}</p>
          </div>
        )}
        {game.picked !== null && (
          <Button onClick={nextScenario}>{game.at === game.ids.length - 1 ? 'See my score' : 'Next case'}</Button>
        )}
      </Page>
    )
  }

  if (page === 'quiz' && lesson) {
    const toPath = () => {
      setPathId(lesson.path)
      setPage('path')
    }
    if (quiz.finished) {
      const passed = quiz.score >= passMark
      const following = lessons[lessons.findIndex(item => item.id === lesson.id) + 1]
      const done = Boolean(store.done[lesson.id])
      return (
        <Page
          title={quiz.practice ? 'Practice done' : passed ? 'Lesson complete' : 'Not quite yet'}
          back={toPath}
          go={go}
          rootRef={root}>
          <div className="sm-result" data-focus tabIndex={-1}>
            <strong>
              {quiz.score}
              <span> of {quiz.ids.length}</span>
            </strong>
            <p>
              {quiz.practice
                ? done
                  ? 'Practice does not change your score.'
                  : 'Practice does not pass the lesson. Take the quiz again when ready.'
                : passed
                  ? 'You passed. This lesson is marked as done.'
                  : 'You need ' + passMark + ' correct to pass.'}
            </p>
          </div>
          {newBadges}
          {done ? (
            <>
              {following && <Button onClick={() => openLesson(following.id)}>Next lesson: {following.title}</Button>}
              <Button kind={following ? 'secondary' : 'primary'} onClick={toPath}>
                Back to {path.name}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={startQuiz}>Take the quiz again</Button>
              <Button kind="secondary" onClick={() => setPage('lesson')}>
                Read the lesson again
              </Button>
            </>
          )}
          {quiz.missed.length > 0 &&
            review(
              quiz.missed
                .map(questionAt)
                .map(item => ({text: item.text, right: item.options[item.answer], why: item.why})),
              practiseQuiz
            )}
        </Page>
      )
    }
    const index = quiz.ids[quiz.at],
      question = questionAt(index)
    return (
      <Page title="Quick quiz" back={() => setPage('lesson')} go={go} rootRef={root}>
        <Steps total={quiz.ids.length} index={quiz.at} />
        <small className="sm-count">
          {quiz.practice ? 'Practice' : 'Question'} {quiz.at + 1} of {quiz.ids.length}
        </small>
        <h2 className="sm-question" data-focus tabIndex={-1}>
          {question.text}
        </h2>
        <div className="sm-options" role="group" aria-label="Choose an answer">
          {question.options.map((option, choice) => (
            <Option
              key={index + option}
              label={option}
              locked={quiz.picked !== null}
              right={choice === question.answer}
              picked={choice === quiz.picked}
              onClick={() => pick(choice)}
            />
          ))}
        </div>
        {quiz.picked !== null && (
          <div className="sm-why" role="status" data-after tabIndex={-1}>
            <strong>{quiz.picked === question.answer ? 'Correct.' : 'Not quite.'}</strong>
            <p>{question.why}</p>
          </div>
        )}
        {quiz.picked !== null && (
          <Button onClick={nextQuestion}>{quiz.at === quiz.ids.length - 1 ? 'See my result' : 'Next question'}</Button>
        )}
      </Page>
    )
  }

  if (page === 'lesson' && lesson)
    return (
      <Page
        title={path.name}
        back={() => {
          setPathId(lesson.path)
          setPage('path')
        }}
        go={go}
        rootRef={root}>
        <div className="sm-heading">
          <span className="sm-intro-icon" data-path={path.id}>
            <Icon name={lessonIcons[lesson.id]} size={28} />
          </span>
          <h2 data-focus tabIndex={-1}>
            {lesson.title}
          </h2>
          <small className="sm-count">
            {lesson.minutes} minute read
            {store.done[lesson.id] ? ' · done, best score ' + store.done[lesson.id].score + ' of 3' : ''}
          </small>
        </div>
        <div className="sm-lesson">
          {lesson.body.map(paragraph => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <Explore key={lesson.id} id={lesson.id} />
        <div className="sm-takeaway">
          <small>Remember</small>
          <strong>{lesson.takeaway}</strong>
        </div>
        <Button onClick={startQuiz}>
          {savedQuiz(lesson.id)
            ? 'Resume quiz, question ' + (savedQuiz(lesson.id).at + 1) + ' of 3'
            : store.done[lesson.id]
              ? 'Take the quiz again'
              : 'Take the quiz'}
        </Button>
      </Page>
    )

  if (page === 'path' && path) {
    const items = pathLessons(path.id),
      current = items.find(item => !store.done[item.id])
    return (
      <Page title={path.name} back={home} go={go} rootRef={root}>
        <div className="sm-intro" data-path={path.id}>
          <span className="sm-intro-icon">
            <Icon name={path.icon} size={28} />
          </span>
          <p data-focus tabIndex={-1}>
            {path.blurb}
          </p>
          <small className="sm-count">
            {pathDoneCount(store, path.id)} of {items.length} lessons done
          </small>
        </div>
        <ol className="sm-trail" data-path={path.id}>
          {items.map((item, index) => {
            const done = Boolean(store.done[item.id])
            return (
              <li key={item.id} data-state={done ? 'done' : item === current ? 'next' : 'later'}>
                <button type="button" onClick={() => openLesson(item.id)}>
                  <b aria-hidden="true">{done ? <Icon name="check" size={18} /> : index + 1}</b>
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {item.minutes} minute read{done ? ' · Done' : item === current ? ' · Up next' : ''}
                    </small>
                  </span>
                  <i className="sm-trail-icon" aria-hidden="true">
                    <Icon name={lessonIcons[item.id]} size={20} />
                  </i>
                </button>
              </li>
            )
          })}
        </ol>
      </Page>
    )
  }

  const upNext = nextLesson(store)
  const upPath = upNext && paths.find(item => item.id === upNext.path)
  const earned = badges.filter(badge => store.badges[badge.id])
  const nextBadge = badges.find(badge => !store.badges[badge.id])
  return (
    <div className="module-flow rw sm" ref={root}>
      <ModuleBanner
        slug="smart-money"
        title="SKEB Smart Money"
        go={go}
        picture={
          <Garden
            store={store}
            onOpen={id => {
              setPathId(id)
              setPage('path')
            }}
          />
        }
      />
      <section className="sm-next" aria-label="Your learning">
        <Art src={upNext ? bookArt : trophyArt} className="sm-art-next" />
        <small>{upNext ? (doneCount === 0 ? 'Start here' : 'Next lesson') : 'All lessons done'}</small>
        <h2 data-focus tabIndex={-1}>
          {upNext ? upNext.title : 'You finished all four paths'}
        </h2>
        {upNext && (
          <span>
            {upPath.name} · {upNext.minutes} minute read
          </span>
        )}
        <div className="sm-track" role="img" aria-label={doneCount + ' of ' + lessons.length + ' lessons done'}>
          {paths.map(item => (
            <span key={item.id}>
              {pathLessons(item.id).map(entry => (
                <i key={entry.id} data-on={store.done[entry.id] ? '' : undefined} />
              ))}
            </span>
          ))}
        </div>
        <span>
          {doneCount} of {lessons.length} lessons · {learnerTitle(earnedCount)}
        </span>
        <button type="button" onClick={() => (upNext ? openLesson(upNext.id) : setPage('badges'))}>
          {upNext ? (doneCount === 0 ? 'Start lesson' : 'Continue') : 'Get your certificate'}
        </button>
      </section>

      <section className="rw-section">
        <h2>Learning paths</h2>
        <div className="sm-paths">
          {paths.map(item => {
            const total = pathLessons(item.id).length,
              done = pathDoneCount(store, item.id)
            return (
              <button
                type="button"
                key={item.id}
                className="sm-path"
                data-path={item.id}
                onClick={() => {
                  setPathId(item.id)
                  setPage('path')
                }}>
                <Art src={pathArt[item.id]} className="sm-art-path" />
                <strong>{item.name}</strong>
                <small>{done === total ? 'Completed' : done + ' of ' + total + ' lessons'}</small>
                <span
                  className="rw-bar"
                  role="progressbar"
                  aria-valuenow={Math.round((done / total) * 100)}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-label={item.name + ' progress'}>
                  <i style={{width: (done / total) * 100 + '%'}} />
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="sm-game">
        <Art src={questionArt} className="sm-art-game" />
        <div>
          <h2>Halal or haram?</h2>
          <small>
            {savedGame
              ? 'Case ' + (savedGame.at + 1) + ' of ' + savedGame.ids.length + ' in progress'
              : store.halalBest
                ? 'Your best: ' + store.halalBest + ' of ' + scenarios.length
                : 'Ten everyday cases, with the reason for each'}
          </small>
        </div>
        <button type="button" onClick={startGame}>
          {savedGame ? 'Resume' : 'Play'}
        </button>
      </section>

      <section className="rw-section">
        <h2>Challenges</h2>
        <Rows label="Challenges">
          {challenges.map(item => {
            const status = statusOf(item)
            return (
              <Row
                key={item.id}
                icon={challengeLook[item.id].icon}
                title={item.name}
                sub={status.state === 'new' ? challengeLook[item.id].goal : statusText(item, status, entryOf(item.id))}
                aside={
                  <Chip state={status.state}>
                    {status.state === 'new'
                      ? 'Join'
                      : status.state === 'complete'
                        ? 'Collect'
                        : status.state === 'open'
                          ? 'Active'
                          : status.state === 'collected'
                            ? 'Done'
                            : status.state === 'failed'
                              ? 'Over'
                              : 'Ended'}
                  </Chip>
                }
                onClick={() => {
                  setChallengeId(item.id)
                  setFresh([])
                  setPage('challenge')
                }}
              />
            )
          })}
        </Rows>
      </section>

      <section className="rw-section">
        <h2>Badges</h2>
        <button type="button" className="sm-shelf" onClick={() => setPage('badges')}>
          <span className="sm-medals">
            {earned.slice(-3).map(badge => (
              <Medal key={badge.id} icon={badge.icon} />
            ))}
            {nextBadge && <Medal icon={nextBadge.icon} earned={false} />}
          </span>
          <span>
            <strong>
              {earnedCount} of {badges.length} earned
            </strong>
            <small>{nextBadge ? 'Next: ' + nextBadge.how.toLowerCase() : 'You have every badge'}</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      </section>
      <p className="rw-note">
        Sample lessons for the prototype. Real lessons would be reviewed by Shariah and education advisers. This is
        education, not personal financial advice.
      </p>
    </div>
  )
}
