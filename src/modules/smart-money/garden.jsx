import {useState} from 'react'
import {pathDoneCount, pathLessons} from './data'
import {paths} from './content'

/* The header garden: one plant for each learning path, which grows a stage with every lesson done.
   Tapping a plant shows that path's progress and a way in. */

const names = {budgeting: 'Budget', banking: 'Banking', halal: 'Halal', saving: 'Saving'}
const stages = ['just planted', 'sprouting', 'growing', 'in bloom']

function Plant({stage}) {
  return (
    <svg viewBox="0 0 60 88" aria-hidden="true" focusable="false">
      <g className="sg-plant">
        {stage === 0 && <path className="sg-leaf" d="M30 62v-7m0 2c0-5 4-7 9-6 0 5-3 8-9 6Z" />}
        {stage > 0 && <path className="sg-stem" d={'M30 62V' + [0, 40, 29, 24][stage]} />}
        {stage > 0 && (
          <path className="sg-leaf" d="M30 52c0-9 7-13 17-12 0 9-6 14-17 12ZM30 56c0-7-6-11-15-10 1 8 6 12 15 10Z" />
        )}
        {stage > 1 && (
          <path className="sg-leaf" d="M30 40c0-8 6-12 15-11 0 8-5 13-15 11ZM30 42c0-7-5-10-13-9 1 7 5 11 13 9Z" />
        )}
        {stage === 2 && <circle className="sg-leaf" cx="30" cy="27" r="5" />}
        {stage === 3 && (
          <>
            <g className="sg-petal">
              {[0, 60, 120, 180, 240, 300].map(turn => (
                <ellipse key={turn} cx="30" cy="7" rx="6" ry="9" transform={'rotate(' + turn + ' 30 20)'} />
              ))}
            </g>
            <circle className="sg-coin" cx="30" cy="20" r="10" />
            <path className="sg-mark" d="M30 14v12M33 17h-4a2.500 2.500 0 0 0 0 5h2a2.500 2.500 0 0 1 0 5" />
          </>
        )}
      </g>
      <path className="sg-pot" d="M13 66h34l-4 20H17Z" />
      <rect className="sg-pot" x="10" y="61" width="40" height="8" rx="3" />
    </svg>
  )
}

export function Garden({store, onOpen}) {
  const [picked, setPicked] = useState('')
  const path = paths.find(item => item.id === picked)
  const doneIn = item => pathDoneCount(store, item.id)
  return (
    <div className="sg">
      <div className="sg-row" role="group" aria-label="Your learning garden">
        {paths.map(item => (
          <button
            type="button"
            key={item.id}
            data-path={item.id}
            aria-pressed={picked === item.id}
            aria-label={
              item.name +
              ', ' +
              doneIn(item) +
              ' of ' +
              pathLessons(item.id).length +
              ' lessons, ' +
              stages[doneIn(item)]
            }
            onClick={() => setPicked(picked === item.id ? '' : item.id)}>
            <Plant stage={doneIn(item)} />
            <span>{names[item.id]}</span>
          </button>
        ))}
      </div>
      <div className="sg-say" aria-live="polite">
        {path ? (
          <>
            <span>
              <strong>{path.name}</strong>
              <small>
                {doneIn(path)} of {pathLessons(path.id).length} lessons, {stages[doneIn(path)]}
              </small>
            </span>
            <button type="button" onClick={() => onOpen(path.id)}>
              Open
            </button>
          </>
        ) : (
          <small>Tap a plant. Each lesson helps it grow.</small>
        )}
      </div>
    </div>
  )
}
