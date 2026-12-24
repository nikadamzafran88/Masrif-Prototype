import {useEffect, useState} from 'react'
import './ScreenSkeleton.css'

/* A placeholder in the shape of the screen, shown the first time it opens. It covers the draw and the
   pictures arriving, then fades. Later visits open straight away. */
const shortest = 250
const longest = 700
const seen = new Set()

const shapeOf = path =>
  path === '/home'
    ? 'home'
    : path === '/account'
      ? 'account'
      : path === '/rewards' ||
          path === '/modules' ||
          path.startsWith('/modules/') ||
          path === '/cashback' ||
          path === '/saving'
        ? 'cards'
        : 'list'

const Bone = ({kind}) => <span className={'skeleton sk-' + kind} />
const many = (count, kind) => Array.from({length: count}, (_, index) => <Bone key={index} kind={kind} />)

const shapes = {
  home: (
    <>
      <Bone kind="hero" />
      <Bone kind="title" />
      <div className="sk-four">{many(4, 'tile')}</div>
      <Bone kind="banner" />
      <Bone kind="title" />
      <Bone kind="banner" />
    </>
  ),
  account: (
    <>
      <Bone kind="bar" />
      <Bone kind="hero" />
      <div className="sk-four">{many(4, 'tile')}</div>
      <Bone kind="title" />
      {many(3, 'row')}
    </>
  ),
  cards: (
    <>
      <Bone kind="banner" />
      <Bone kind="title" />
      <div className="sk-two">{many(4, 'card')}</div>
    </>
  ),
  list: (
    <>
      <Bone kind="title" />
      {many(6, 'row')}
    </>
  )
}

// pictures that are on their way in; lazy ones further down may never start, so they are left out
const pictures = () =>
  [...document.querySelectorAll('.app-scroll img:not([loading="lazy"])')]
    .filter(image => !image.complete)
    .map(
      image =>
        new Promise(done => {
          image.addEventListener('load', done, {once: true})
          image.addEventListener('error', done, {once: true})
        })
    )
const wait = ms => new Promise(done => setTimeout(done, ms))

export function ScreenSkeleton({path, skip}) {
  const [state, setState] = useState(() => (skip || seen.has(path) ? 'gone' : 'on'))

  useEffect(() => {
    if (state !== 'on') return
    let live = true
    Promise.all([wait(shortest), Promise.race([Promise.all(pictures()), wait(longest)])]).then(() => {
      if (!live) return
      seen.add(path)
      setState('leaving')
    })
    return () => {
      live = false
    }
  }, [state, path])

  useEffect(() => {
    if (state !== 'leaving') return
    const timer = setTimeout(() => setState('gone'), 160)
    return () => clearTimeout(timer)
  }, [state])

  if (state === 'gone') return null
  return (
    <div className="screen-skeleton" data-state={state} aria-hidden="true">
      {shapes[shapeOf(path)]}
    </div>
  )
}
