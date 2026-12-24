import {useEffect, useState} from 'react'
import {Button} from '../../components/ui'
import {ExternalLink} from '../../components/ExternalLink'

/* The names come from the Al Adhan service; none of the wording is written in this app. */
const source = 'https://api.aladhan.com/v1/asmaAlHusna'

export function AsmaulHusna() {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  useEffect(() => {
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort('timeout'), 12000)
    fetch(source, {signal: abort.signal})
      .then(response => (response.ok ? response.json() : Promise.reject(new Error('Names unavailable'))))
      .then(body => {
        if (!Array.isArray(body.data) || !body.data.length) throw new Error('No names')
        setResult({names: body.data})
      })
      .catch(() => {
        if (!abort.signal.aborted || abort.signal.reason === 'timeout') setResult({error: true})
      })
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [attempt])
  const names = (result?.names || []).filter(item =>
    [item.number, item.transliteration, item.en?.meaning, item.name]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  )
  return (
    <div className="stack">
      <input
        type="search"
        aria-label="Search names or meanings"
        placeholder="Search names or meanings"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      {!result && <p role="status">Loading names…</p>}
      {result?.error && (
        <>
          <p className="notice" role="status">
            The names could not be loaded.
          </p>
          <Button
            kind="secondary"
            onClick={() => {
              setResult(null)
              setAttempt(value => value + 1)
            }}>
            Try again
          </Button>
        </>
      )}
      {names.map(item => (
        <article className="module-row quran-row" key={item.number}>
          <span className="tile-icon">{item.number}</span>
          <span>
            <strong>{item.transliteration}</strong>
            <small>{item.en?.meaning}</small>
          </span>
          <span lang="ar" dir="rtl">
            {item.name}
          </span>
        </article>
      ))}
      {result?.names && !names.length && <p role="status">No names match your search.</p>}
      <ExternalLink href="https://aladhan.com/asma-al-husna-api">Source: Al Adhan</ExternalLink>
    </div>
  )
}
