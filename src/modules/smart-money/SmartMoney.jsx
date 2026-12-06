import { useState } from 'react'
import { Button, Icon } from '../../ui'
import { FlowDetails, FlowStep } from '../../FeatureFlow'
import { readDemo } from '../../demoStorage'
import { addDemoAlert } from '../../profileDemo'
import { money } from '../../demo'
import { lessons, paths, scenarios } from './content'
import { award, badges, giftsThisMonth, budgetOptions, challengeStatus, challenges, fmt, isoDay, learnerTitle, nextLesson, passMark, pathComplete, pathDoneCount, pathLessons, present, smartKey, smartStart } from './data'
import { badgeCount, downloadCertificate } from './certificate'
import './SmartMoney.css'

/* SKEB Smart Money: short lessons, quizzes, a halal or haram game and challenges, rewarded with badges.
   Content is sample text for the prototype. List and card styles (rw-*) come from Rewards.css, which loads with the app. */

const alertsOn = () => localStorage.getItem('masrif-demo-programmes') !== 'false'
const badgeById = id => badges.find(badge => badge.id === id)
const tone = state => state === 'complete' || state === 'collected' ? 'ok' : state === 'failed' || state === 'expired' ? 'bad' : state === 'open' ? 'open' : 'idle'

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

function Chip({state, children}) { return <span className="sm-chip" data-tone={tone(state)}>{children}</span> }

function BadgeTile({badge, earned}) {
  return <div className="sm-badge" data-earned={earned ? 'yes' : 'no'}>
    <span className="sm-badge-icon"><Icon name={badge.icon} size={22}/></span>
    <strong>{badge.name}</strong>
    <small>{earned ? 'Earned ' + fmt(earned) : badge.how}</small>
  </div>
}

export function SmartMoney({go, records = []}) {
  const [page, setPage] = useState('home')
  const [store, setStore] = useState(() => ({...smartStart, ...readDemo(smartKey, smartStart)}))
  const [today] = useState(() => isoDay())
  const [pathId, setPathId] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [quiz, setQuiz] = useState(null)
  const [game, setGame] = useState(null)
  const [challengeId, setChallengeId] = useState('')
  const [budget, setBudget] = useState(budgetOptions[1])
  const [fresh, setFresh] = useState([])
  const [error, setError] = useState('')
  const save = next => { localStorage.setItem(smartKey, JSON.stringify(next)); setStore(next) }
  const doneCount = Object.keys(store.done).length
  const earnedCount = Object.keys(store.badges).length
  const lesson = lessons.find(item => item.id === lessonId)
  const path = paths.find(item => item.id === (page === 'path' ? pathId : (lesson?.path ?? pathId)))
  const home = () => { setPage('home'); setFresh([]); setError('') }
  const notify = ids => { if (ids.length && alertsOn()) addDemoAlert('Updates', 'Badge earned', ids.map(id => badgeById(id).name).join(', ')) }

  function openLesson(id) { setLessonId(id); setFresh([]); setPage('lesson') }
  function startQuiz() {
    const base = lessons.findIndex(item => item.id === lesson.id)
    setQuiz({questions: lesson.quiz.map((q, i) => present(q, base + i)), index: 0, picked: null, correct: 0, finished: false})
    setFresh([])
    setPage('quiz')
  }
  function pick(index) {
    if (quiz.picked !== null) return
    setQuiz({...quiz, picked: index, correct: quiz.correct + (index === quiz.questions[quiz.index].answer ? 1 : 0)})
  }
  function nextQuestion() {
    if (quiz.index < quiz.questions.length - 1) { setQuiz({...quiz, index: quiz.index + 1, picked: null}); return }
    if (quiz.correct >= passMark) {
      const best = Math.max(quiz.correct, store.done[lesson.id]?.score || 0)
      const result = award({...store, done: {...store.done, [lesson.id]: {score: best, date: store.done[lesson.id]?.date || today}}}, today)
      save(result.store); setFresh(result.fresh); notify(result.fresh)
    }
    setQuiz({...quiz, finished: true})
  }

  function startGame() { setGame({index: 0, picked: null, score: 0, finished: false}); setFresh([]); setPage('game') }
  function answer(choice) {
    if (game.picked) return
    setGame({...game, picked: choice, score: game.score + (choice === scenarios[game.index].answer ? 1 : 0)})
  }
  function nextScenario() {
    if (game.index < scenarios.length - 1) { setGame({...game, index: game.index + 1, picked: null}); return }
    const result = award({...store, halalBest: Math.max(store.halalBest, game.score)}, today)
    save(result.store); setFresh(result.fresh); notify(result.fresh)
    setGame({...game, finished: true})
  }

  const def = challenges.find(item => item.id === challengeId)
  const entryOf = id => store.challenges[id]
  const statusOf = item => challengeStatus(item, entryOf(item.id), {records, store, today})
  function join() {
    save({...store, challenges: {...store.challenges, [def.id]: {joined: today, ...(def.id === 'budget' ? {budget} : {}), ...(def.id === 'lessons3' ? {baseline: doneCount} : {}), ...(def.id === 'sadaqah' ? {baseline: giftsThisMonth(records, today)} : {})}}})
    if (alertsOn()) addDemoAlert('Updates', 'Challenge joined', def.name)
  }
  function collect() {
    const next = {...store, challenges: {...store.challenges, [def.id]: {...entryOf(def.id), collected: today}}, badges: {...store.badges, [def.badge]: store.badges[def.badge] || today}}
    save(next); setFresh([def.badge]); notify([def.badge])
  }

  const newBadges = fresh.length > 0 && <div className="module-panel sm-fresh" role="status"><strong>{fresh.length === 1 ? 'New badge' : 'New badges'}</strong>{fresh.map(id => <span key={id}><Icon name={badgeById(id).icon} size={16}/> {badgeById(id).name}</span>)}</div>

  if (page === 'badges') {
    const graduated = store.badges.graduate
    return <FlowStep title="Badges and recognition" back={home} backLabel="Back to SKEB Smart Money">
      <div className="module-panel sm-title"><small>Your learner title</small><strong>{learnerTitle(earnedCount)}</strong><span>{earnedCount} of {badges.length} badges</span></div>
      <div className="sm-badges">{badges.map(badge => <BadgeTile key={badge.id} badge={badge} earned={store.badges[badge.id]}/>)}</div>
      <section className="rw-card"><strong>Certificate</strong>
        {graduated
          ? <><small>You finished all four learning paths on {fmt(graduated)}.</small><Button onClick={() => downloadCertificate({name: 'Adam Zafran', date: fmt(graduated), earned: badgeCount(store.badges)}).catch(() => setError('The certificate could not be saved. Try again.'))}>Save certificate as PDF</Button></>
          : <small>Finish all four learning paths to earn your certificate. {paths.filter(item => pathComplete(store, item.id)).length} of {paths.length} done.</small>}
        {error && <p className="notice passcode-error" role="alert">{error}</p>}
      </section>
    </FlowStep>
  }

  if (page === 'challenge' && def) {
    const entry = entryOf(def.id), status = statusOf(def)
    const open = status.state === 'open'
    return <FlowStep title={def.name} back={home} backLabel="Back to SKEB Smart Money">
      <div className="module-panel"><p>{def.blurb}</p><Chip state={status.state}>{statusText(def, status, entry)}</Chip></div>
      {entry && status.state !== 'new' && status.state !== 'collected' && def.id !== 'budget' && <div className="rw-bar" role="progressbar" aria-valuenow={Math.round(status.progress / status.target * 100)} aria-valuemin="0" aria-valuemax="100" aria-label="Challenge progress"><i style={{width: Math.min(100, status.progress / status.target * 100) + '%'}}/></div>}
      {entry && def.id === 'budget' && status.state !== 'collected' && <div className="rw-bar" role="progressbar" aria-valuenow={Math.min(100, Math.round(status.spent / entry.budget * 100))} aria-valuemin="0" aria-valuemax="100" aria-label="Share of your limit used"><i style={{width: Math.min(100, status.spent / entry.budget * 100) + '%', background: status.state === 'failed' ? 'var(--red)' : undefined}}/></div>}
      {!entry && def.id === 'budget' && <div className="sm-presets" role="group" aria-label="Choose your limit">{budgetOptions.map(value => <button type="button" key={value} aria-pressed={budget === value} onClick={() => setBudget(value)}>{money(value).replace('.00', '')}</button>)}</div>}
      {entry && <FlowDetails rows={[['Joined', fmt(entry.joined)], ...(status.deadline ? [['Ends', fmt(status.deadline)]] : []), ['Badge', badgeById(def.badge).name]]}/>}
      {newBadges}
      {!entry && <Button onClick={join}>Join this challenge</Button>}
      {(status.state === 'expired' || status.state === 'failed') && <Button onClick={() => save({...store, challenges: {...store.challenges, [def.id]: undefined}})}>Start again</Button>}
      {status.state === 'complete' && <Button onClick={collect}>Collect your badge</Button>}
      {open && def.id === 'lessons3' && <Button kind="secondary" onClick={() => { const next = nextLesson(store); if (next) openLesson(next.id); else home() }}>Go to the next lesson</Button>}
      {open && def.id === 'sadaqah' && <Button kind="secondary" onClick={() => go('/modules/islamic')}>Open SKEB Islamic</Button>}
      <p className="rw-note">This challenge reads your real activity in the app. It never moves money.</p>
    </FlowStep>
  }

  if (page === 'game') {
    if (game.finished) return <FlowStep title="Round complete">
      <div className="module-panel rw-done"><h3>{game.score} of {scenarios.length}</h3><p>{game.score >= 8 ? 'Sharp judgment. Well done.' : 'Good effort. Read the lessons on riba, gharar and maysir, then try again.'}</p></div>
      {newBadges}
      <FlowDetails rows={[['This round', game.score + ' of ' + scenarios.length], ['Your best', store.halalBest + ' of ' + scenarios.length]]}/>
      <Button onClick={startGame}>Play again</Button>
      <Button kind="secondary" onClick={home}>Back to SKEB Smart Money</Button>
    </FlowStep>
    const scenario = scenarios[game.index]
    const right = game.picked === scenario.answer
    return <FlowStep title="Halal or haram?" back={home} backLabel="Stop">
      <small className="sm-count">Case {game.index + 1} of {scenarios.length} · score {game.score}</small>
      <div className="module-panel sm-case"><p>{scenario.text}</p></div>
      <div className="sm-options" role="group" aria-label="Your answer">{['Halal', 'Haram', 'It depends'].map(choice => <button type="button" key={choice} className="sm-option" disabled={Boolean(game.picked)}
        data-state={!game.picked ? '' : choice === scenario.answer ? 'right' : choice === game.picked ? 'wrong' : ''} onClick={() => answer(choice)}>{choice}</button>)}</div>
      {game.picked && <div className="module-panel" role="status"><strong>{right ? 'Correct.' : 'Not quite. The answer is ' + scenario.answer + '.'}</strong><p>{scenario.why}</p></div>}
      {game.picked && <Button onClick={nextScenario}>{game.index === scenarios.length - 1 ? 'See my score' : 'Next case'}</Button>}
    </FlowStep>
  }

  if (page === 'quiz' && lesson) {
    if (quiz.finished) {
      const passed = quiz.correct >= passMark
      const following = lessons[lessons.findIndex(item => item.id === lesson.id) + 1]
      return <FlowStep title={passed ? 'Lesson complete' : 'Not quite yet'}>
        <div className="module-panel rw-done"><h3>{quiz.correct} of {quiz.questions.length} correct</h3><p>{passed ? 'You passed. This lesson is marked as done.' : 'You need ' + passMark + ' correct to pass. Read the lesson again and try once more.'}</p></div>
        {newBadges}
        {passed
          ? <>{following && <Button onClick={() => openLesson(following.id)}>Next lesson: {following.title}</Button>}<Button kind={following ? 'secondary' : 'primary'} onClick={() => { setPathId(lesson.path); setPage('path') }}>Back to {path.name}</Button></>
          : <><Button onClick={startQuiz}>Try the quiz again</Button><Button kind="secondary" onClick={() => setPage('lesson')}>Read the lesson again</Button></>}
      </FlowStep>
    }
    const question = quiz.questions[quiz.index]
    return <FlowStep title="Quick quiz" back={() => setPage('lesson')} backLabel="Back to the lesson">
      <small className="sm-count">Question {quiz.index + 1} of {quiz.questions.length}</small>
      <div className="module-panel sm-case"><p>{question.text}</p></div>
      <div className="sm-options" role="group" aria-label="Choose an answer">{question.options.map((option, index) => <button type="button" key={option} className="sm-option" disabled={quiz.picked !== null}
        data-state={quiz.picked === null ? '' : index === question.answer ? 'right' : index === quiz.picked ? 'wrong' : ''} onClick={() => pick(index)}>{option}</button>)}</div>
      {quiz.picked !== null && <p className="rw-note" role="status">{quiz.picked === question.answer ? 'Correct.' : 'Not quite. The right answer is highlighted.'}</p>}
      {quiz.picked !== null && <Button onClick={nextQuestion}>{quiz.index === quiz.questions.length - 1 ? 'See my result' : 'Next question'}</Button>}
    </FlowStep>
  }

  if (page === 'lesson' && lesson) return <FlowStep title={lesson.title} back={() => { setPathId(lesson.path); setPage('path') }} backLabel={'Back to ' + path.name}>
    <small className="sm-count">{path.name} · {lesson.minutes} minute read{store.done[lesson.id] ? ' · done, best score ' + store.done[lesson.id].score + ' of 3' : ''}</small>
    <div className="sm-lesson">{lesson.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
    <div className="module-panel sm-takeaway"><small>Remember</small><strong>{lesson.takeaway}</strong></div>
    <Button onClick={startQuiz}>{store.done[lesson.id] ? 'Take the quiz again' : 'Take the quiz'}</Button>
  </FlowStep>

  if (page === 'path' && path) return <FlowStep title={path.name} back={home} backLabel="Back to SKEB Smart Money">
    <p className="rw-note">{path.blurb} {pathDoneCount(store, path.id)} of {pathLessons(path.id).length} lessons done.</p>
    <div className="rw-list">{pathLessons(path.id).map((item, index) => <button type="button" className="rw-item rw-item-button" key={item.id} onClick={() => openLesson(item.id)}>
      <span><strong>{index + 1}. {item.title}</strong><small>{item.minutes} minute read</small></span>
      <span className={store.done[item.id] ? 'rw-code-small' : 'rw-code-small rw-used'}>{store.done[item.id] ? 'Done ✓' : 'Start'}</span>
    </button>)}</div>
  </FlowStep>

  const upNext = nextLesson(store)
  return <div className="module-flow rw sm">
    <section className="rw-hero" aria-label="Your learning">
      <small>Your learning</small>
      <strong className="rw-hero-value">{learnerTitle(earnedCount)}</strong>
      <span className="rw-hero-sub">{doneCount} of {lessons.length} lessons · {earnedCount} of {badges.length} badges</span>
      <div className="saving-actions">
        <Button onClick={() => upNext ? openLesson(upNext.id) : setPage('badges')}>{upNext ? (doneCount === 0 ? 'Start learning' : 'Continue: ' + upNext.title) : 'See your badges'}</Button>
        {upNext && <Button kind="secondary" onClick={() => setPage('badges')}>Badges and certificate</Button>}
      </div>
    </section>

    <section className="rw-section"><h2>Learning paths</h2>
      <div className="rw-list">{paths.map(item => {
        const total = pathLessons(item.id).length, done = pathDoneCount(store, item.id)
        return <button type="button" className="rw-item rw-item-button sm-path" key={item.id} onClick={() => { setPathId(item.id); setPage('path') }}>
          <span className="sm-path-main"><strong>{item.name}</strong><small>{item.blurb}</small>
            <span className="rw-bar" role="progressbar" aria-valuenow={Math.round(done / total * 100)} aria-valuemin="0" aria-valuemax="100" aria-label={item.name + ' progress'}><i style={{width: (done / total * 100) + '%'}}/></span></span>
          <span className="rw-code-small">{done} of {total}</span>
        </button>
      })}</div>
    </section>

    <section className="rw-card sm-game"><strong>Halal or haram?</strong>
      <small>Ten everyday cases. Decide, then see why. Your best: {store.halalBest} of {scenarios.length}.</small>
      <Button kind="secondary" onClick={startGame}>Play</Button>
    </section>

    <section className="rw-section"><h2>Challenges</h2>
      <div className="rw-list">{challenges.map(item => {
        const status = statusOf(item)
        return <button type="button" className="rw-item rw-item-button" key={item.id} onClick={() => { setChallengeId(item.id); setFresh([]); setPage('challenge') }}>
          <span><strong>{item.name}</strong><small>{statusText(item, status, entryOf(item.id))}</small></span>
          <Chip state={status.state}>{status.state === 'new' ? 'Join' : status.state === 'complete' ? 'Collect' : status.state === 'open' ? 'Active' : status.state === 'collected' ? 'Done' : status.state === 'failed' ? 'Over' : 'Ended'}</Chip>
        </button>
      })}</div>
    </section>

    <section className="rw-section"><h2>Your badges</h2>
      <div className="sm-badges sm-badges-row">{badges.filter(badge => store.badges[badge.id]).slice(0, 4).map(badge => <BadgeTile key={badge.id} badge={badge} earned={store.badges[badge.id]}/>)}</div>
      {earnedCount === 0 && <p className="rw-note">Finish a lesson to earn your first badge.</p>}
    </section>
    <p className="rw-note">Sample lessons for the prototype. Real lessons would be reviewed by Shariah and education advisers. This is education, not personal financial advice.</p>
  </div>
}
