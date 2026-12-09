import { useEffect, useId, useRef, useState } from 'react'
import { Button, Icon } from '../../ui'
import { money } from '../../demo'
import { demoCode, storedDemoPin } from '../../demoAuth'
import { ModuleBanner } from '../banner'
import { ProductArt } from './Art'
import { applyPromo, halalStatus, percentOff, productRating, promos, unitPrice } from './data'

/* Pieces shared by the buyer and seller screens. */

/* An inner page: one pinned title bar with one back arrow. */
export function Page({title, back, go, action, slug = 'market', className = '', children}) {
  return <div className={'module-flow rw mk mk-flat ' + className}>
    <ModuleBanner slug={slug} title={title} go={go} onBack={back} action={action} compact/>
    {children}
  </div>
}

/* A panel that slides up from the bottom, like Pay, and slides back down when it is closed: with the × button, a tap
   outside, Escape, or a pull down on the handle. The native dialog keeps focus inside it. */
export function Sheet({title, close, className = '', children}) {
  const dialog = useRef(null)
  const drag = useRef(null)
  const [closing, setClosing] = useState(false)
  const id = useId()
  useEffect(() => {
    const element = dialog.current, previous = document.activeElement
    element.showModal()
    return () => { element.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(close, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240)
    return () => clearTimeout(timer)
  }, [closing, close])
  const leave = () => setClosing(true)
  const pull = {
    onPointerDown: event => { if (event.target.closest('button')) return; drag.current = event.clientY; event.currentTarget.setPointerCapture(event.pointerId) },
    onPointerMove: event => { if (drag.current !== null) dialog.current.style.translate = '0 ' + Math.max(0, event.clientY - drag.current) + 'px' },
    onPointerUp: event => {
      if (drag.current === null) return
      const moved = event.clientY - drag.current
      drag.current = null
      if (moved > 90) leave(); else dialog.current.style.translate = ''
    },
    onPointerCancel: () => { drag.current = null; dialog.current.style.translate = '' },
  }
  return <dialog ref={dialog} className={'sheet mk mk-sheet ' + className} data-closing={closing || undefined} aria-labelledby={id}
    onCancel={event => { if (event.target !== dialog.current) return; event.preventDefault(); leave() }}
    onClick={event => { if (event.target === dialog.current) leave() }}>
    <div className="mk-sheet-top" {...pull}>
      <div className="handle" aria-hidden="true"/>
      <div className="mk-sheet-head"><h2 id={id}>{title}</h2><button type="button" className="mk-close" aria-label="Close" onClick={leave}>×</button></div>
    </div>
    <div className="mk-sheet-body">{children}</div>
  </dialog>
}

/* The last step before money leaves: what, from where, and the app PIN. */
export function PaySheet({shop, total, count, method, balance, close, paid}) {
  const [digits, setDigits] = useState('')
  const [tries, setTries] = useState(0)
  const done = useRef(false)
  const expected = storedDemoPin()
  const locked = tries >= 5
  function submit(event) {
    event.preventDefault()
    if (done.current || locked) return
    if (digits !== expected) { setTries(tries + 1); setDigits(''); return }
    done.current = true
    paid()
  }
  return <Sheet title="Confirm payment" close={close}>
    <div className="mk-pay-total"><b>{money(total)}</b><span>to {shop}</span></div>
    <dl className="details">
      <div><dt>Items</dt><dd>{count}</dd></div>
      <div><dt>You get it by</dt><dd>{method === 'Delivery' ? 'Delivery' : 'Pickup'}</dd></div>
      <div><dt>From</dt><dd>Current account, {money(balance)}</dd></div>
    </dl>
    <form className="mk-pin" onSubmit={submit}>
      <label>Enter your 6-digit app PIN<input autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={6} disabled={locked} aria-invalid={tries > 0} value={digits} onChange={event => setDigits(event.target.value.replace(/\D/g, ''))}/></label>
      <small>{expected === demoCode ? 'Demo: the fictional PIN is ' + demoCode + '.' : 'Use the PIN you set for this session.'}</small>
      {tries > 0 && <p className="notice passcode-error" role="alert">{locked ? 'Too many wrong tries. Close this and try again.' : 'That PIN is not right. You have ' + (5 - tries) + (5 - tries === 1 ? ' try' : ' tries') + ' left.'}</p>}
      <Button type="submit" disabled={digits.length !== 6 || locked}>Pay {money(total)}</Button>
    </form>
    <p className="rw-note">SKEB holds the money until you confirm you got your order.</p>
  </Sheet>
}

/* Every voucher with what it saves, or why it cannot be used yet. */
export function VoucherSheet({cart, chosen, choose, close}) {
  return <Sheet title="Vouchers" close={close}>
    <div className="mk-vouchers" role="radiogroup" aria-label="Voucher">
      {promos.map(promo => {
        const result = applyPromo(promo.code, cart)
        return <button type="button" role="radio" aria-checked={chosen === promo.code} className="mk-voucher" key={promo.code} disabled={!result.ok} onClick={() => choose(promo.code)}>
          <span className="mk-voucher-value">{result.ok ? '−' + money(result.discount) : <Icon name="lock" size={18}/>}</span>
          <span className="mk-voucher-text"><strong>{promo.title}</strong><small>{result.ok ? promo.text : result.reason}</small></span>
        </button>
      })}
      <button type="button" role="radio" aria-checked={!chosen} className="mk-voucher" onClick={() => choose('')}><span className="mk-voucher-value">—</span><span className="mk-voucher-text"><strong>No voucher</strong></span></button>
    </div>
  </Sheet>
}

export function Stepper({value, min = 1, max, change, name}) {
  return <span className="mk-qty">
    <button type="button" aria-label={'Fewer ' + name} disabled={value <= min} onClick={() => change(value - 1)}>−</button>
    <b aria-live="polite">{value}</b>
    <button type="button" aria-label={'More ' + name} disabled={value >= max} onClick={() => change(value + 1)}>+</button>
  </span>
}

export function Score({avg, count}) {
  if (!count) return null
  return <span className="mk-rating" aria-label={'Rated ' + avg.toFixed(1) + ' out of 5 from ' + count + (count === 1 ? ' review' : ' reviews')}>★ {avg.toFixed(1)} <small>({count})</small></span>
}

/* The promotions in the header. It moves only when the buyer swipes or taps a dot, so nothing changes while being read. */
export function PromoHero({slides}) {
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const show = index => track.current.scrollTo({left: index * track.current.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})
  return <section className="mk-hero" aria-roledescription="carousel" aria-label="Promotions">
    <div className="mk-hero-track" ref={track} onScroll={event => setAt(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}>
      {slides.map((slide, index) => <button type="button" className="mk-slide" data-tone={slide.id} key={slide.id} onClick={slide.action} onFocus={() => show(index)}>
        <span className="mk-slide-text"><strong>{slide.title}</strong><small>{slide.text}</small><span className="mk-slide-cta">{slide.cta}</span></span>
        <span className="mk-slide-scene" aria-hidden="true">{slide.arts.map(art => <ProductArt key={art} product={{id: art, art}} size="hero"/>)}</span>
      </button>)}
    </div>
    <div className="mk-dots">{slides.map((slide, index) => <button type="button" key={slide.id} aria-label={'Show offer ' + (index + 1) + ': ' + slide.title} aria-current={at === index} onClick={() => show(index)}/>)}</div>
  </section>
}

export function ProductCard({store, product, merchant, student, open, inShop = false}) {
  const off = percentOff(product, student)
  return <button type="button" className="mk-card" onClick={open}>
    <span className="mk-card-art"><ProductArt product={product}/>{off > 0 && <span className="mk-off">−{off}%</span>}{halalStatus(merchant) === 'valid' && <span className="mk-halal">Halal</span>}{product.stock < 1 && <span className="mk-soldout">Sold out</span>}</span>
    <span className="mk-card-body">
      <strong>{product.name}</strong>
      <span className="mk-price-line"><b>{money(unitPrice(product, student))}</b>{off > 0 && <s>{money(product.price)}</s>}</span>
      {!student && product.studentPrice && <small className="mk-student-line">Student {money(product.studentPrice)}</small>}
      {!inShop && <small className="mk-card-shop">{merchant.name}</small>}
      <Score {...productRating(store, merchant.id, product.id)}/>
    </span>
  </button>
}

export function Chat({thread, quick, send, label}) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const end = useRef(null)
  useEffect(() => { if (thread.length) end.current?.scrollIntoView({block: 'nearest'}) }, [thread.length])
  const submit = value => {
    const clean = value.trim()
    if (clean.length < 2) { setError('Write a message first.'); return }
    send(clean); setText(''); setError('')
  }
  return <>
    <div className="mk-chat" aria-live="polite">{thread.length === 0 ? <p className="rw-note">{label}</p>
      : thread.map(item => <div className="mk-bubble" data-from={item.from} key={item.at + item.from}><span>{item.text}</span></div>)}<span ref={end}/></div>
    <div className="rw-chips" role="group" aria-label="Quick messages">{quick.map(value => <button type="button" key={value} onClick={() => submit(value)}>{value}</button>)}</div>
    <form className="mk-promo-row" onSubmit={event => { event.preventDefault(); submit(text) }}>
      <label>Your message<input autoComplete="off" maxLength={200} value={text} onChange={event => { setText(event.target.value); setError('') }}/></label>
      <Button type="submit" kind="secondary">Send</Button>
    </form>
    {error && <p className="notice passcode-error" role="alert">{error}</p>}
  </>
}
