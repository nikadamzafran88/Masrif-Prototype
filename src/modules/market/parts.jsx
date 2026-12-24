import {useEffect, useId, useRef, useState} from 'react'
import {Button, CloseButton, Icon} from '../../components/ui'
import {money} from '../../lib/demo'
import {storedDemoPin} from '../../features/auth/demoAuth'
import {CodeScreen} from '../../features/auth/AccessFlow'
import {PaymentProcessing} from '../../components/PaymentProcessing'
import {ModuleBanner} from '../banner'
import {ProductArt} from './Art'
import {applyPromo, halalStatus, percentOff, productRating, promos, unitPrice} from './data'

/* Pieces shared by the buyer and seller screens. */

/* An inner page: one pinned title bar with one back arrow. */
export function Page({title, back, go, action, slug = 'market', className = '', children}) {
  return (
    <div className={'module-flow rw mk mk-flat ' + className}>
      <ModuleBanner slug={slug} title={title} go={go} onBack={back} action={action} compact />
      {children}
    </div>
  )
}

/* A panel that slides up from the bottom, like Pay, and slides back down when it is closed: with the × button, a tap
   outside, Escape, or a pull down on the handle. The native dialog keeps focus inside it. */
export function Sheet({title, close, className = '', children}) {
  const dialog = useRef(null)
  const drag = useRef(null)
  const [closing, setClosing] = useState(false)
  const id = useId()
  useEffect(() => {
    const element = dialog.current,
      previous = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (previous?.isConnected) previous.focus()
    }
  }, [])
  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(close, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240)
    return () => clearTimeout(timer)
  }, [closing, close])
  const leave = () => setClosing(true)
  const pull = {
    onPointerDown: event => {
      if (event.target.closest('button')) return
      drag.current = event.clientY
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: event => {
      if (drag.current !== null)
        dialog.current.style.translate = '0 ' + Math.max(0, event.clientY - drag.current) + 'px'
    },
    onPointerUp: event => {
      if (drag.current === null) return
      const moved = event.clientY - drag.current
      drag.current = null
      if (moved > 90) leave()
      else dialog.current.style.translate = ''
    },
    onPointerCancel: () => {
      drag.current = null
      dialog.current.style.translate = ''
    }
  }
  return (
    <dialog
      ref={dialog}
      className={'sheet mk mk-sheet ' + className}
      data-closing={closing || undefined}
      aria-labelledby={id}
      onCancel={event => {
        if (event.target !== dialog.current) return
        event.preventDefault()
        leave()
      }}
      onClick={event => {
        if (event.target === dialog.current) leave()
      }}>
      <div className="mk-sheet-top" {...pull}>
        <div className="handle" aria-hidden="true" />
        <div className="mk-sheet-head">
          <h2 id={id}>{title}</h2>
          <CloseButton onClick={leave} />
        </div>
      </div>
      <div className="mk-sheet-body">{children}</div>
    </dialog>
  )
}

/* The last step before money leaves. Tapping Pay opens the same PIN screen as sign-in, with the keypad and the Face ID key,
   over a summary of what is being paid. Six digits check themselves; five wrong tries lock it. */
export function PaySheet({shop, total, count, method, balance, close, paid, rows}) {
  const dialog = useRef(null)
  const done = useRef(false)
  const [tries, setTries] = useState(0)
  const locked = tries >= 5
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const element = dialog.current,
      previous = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (previous?.isConnected) previous.focus()
    }
  }, [])
  const finish = () => {
    if (done.current) return
    done.current = true
    setBusy(true)
  }
  const list = rows || [
    ['Items', count],
    ['You get it by', method === 'Delivery' ? 'Delivery' : 'Pickup'],
    ['From', 'Current account, ' + money(balance)]
  ]
  return (
    <dialog
      ref={dialog}
      className="sheet mk mk-pinfull"
      aria-label="Confirm payment"
      onCancel={event => {
        event.preventDefault()
        if (!busy) close()
      }}>
      {busy ? (
        <PaymentProcessing amount={total} name={shop} onDone={({run}) => (run ? paid() : close())} />
      ) : (
        <CodeScreen
          heading="Confirm payment"
          description={'Enter your PIN to pay ' + money(total) + ' to ' + shop + '.'}
          expected={storedDemoPin()}
          locked={locked}
          attemptsLeft={5 - tries}
          onIncorrect={() => setTries(value => value + 1)}
          onSuccess={finish}
          onBiometric={finish}
          onBack={close}
          notice={locked ? 'Too many wrong tries. Go back and try again.' : undefined}
          biometricTitle="Pay with Face ID"
          biometricText={'Preview of confirming ' + money(total) + ' to ' + shop + ' with Face ID.'}
          footer={
            <dl className="details mk-pinrows">
              {list.map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          }
        />
      )}
    </dialog>
  )
}

/* Every voucher with what it saves, or why it cannot be used yet. */
export function VoucherSheet({cart, chosen, choose, close}) {
  return (
    <Sheet title="Vouchers" close={close}>
      <div className="mk-vouchers" role="radiogroup" aria-label="Voucher">
        {promos.map(promo => {
          const result = applyPromo(promo.code, cart)
          return (
            <button
              type="button"
              role="radio"
              aria-checked={chosen === promo.code}
              className="mk-voucher"
              key={promo.code}
              disabled={!result.ok}
              onClick={() => choose(promo.code)}>
              <span className="mk-voucher-value">
                {result.ok ? '−' + money(result.discount) : <Icon name="lock" size={18} />}
              </span>
              <span className="mk-voucher-text">
                <strong>{promo.title}</strong>
                <small>{result.ok ? promo.text : result.reason}</small>
              </span>
            </button>
          )
        })}
        <button type="button" role="radio" aria-checked={!chosen} className="mk-voucher" onClick={() => choose('')}>
          <span className="mk-voucher-value">—</span>
          <span className="mk-voucher-text">
            <strong>No voucher</strong>
          </span>
        </button>
      </div>
    </Sheet>
  )
}

export function Stepper({value, min = 1, max, change, name}) {
  return (
    <span className="mk-qty">
      <button type="button" aria-label={'Fewer ' + name} disabled={value <= min} onClick={() => change(value - 1)}>
        −
      </button>
      <b aria-live="polite">{value}</b>
      <button type="button" aria-label={'More ' + name} disabled={value >= max} onClick={() => change(value + 1)}>
        +
      </button>
    </span>
  )
}

export function Score({avg, count}) {
  if (!count) return null
  return (
    <span
      className="mk-rating"
      aria-label={'Rated ' + avg.toFixed(1) + ' out of 5 from ' + count + (count === 1 ? ' review' : ' reviews')}>
      ★ {avg.toFixed(1)} <small>({count})</small>
    </span>
  )
}

/* The promotions in the header. It moves only when the buyer swipes or taps a dot, so nothing changes while being read. */
export function PromoHero({slides}) {
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const show = index =>
    track.current.scrollTo({
      left: index * track.current.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    })
  return (
    <section className="mk-hero" aria-roledescription="carousel" aria-label="Promotions">
      <div
        className="mk-hero-track"
        ref={track}
        onScroll={event => setAt(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}>
        {slides.map((slide, index) => (
          <button
            type="button"
            className="mk-slide"
            data-tone={slide.id}
            key={slide.id}
            onClick={slide.action}
            onFocus={() => show(index)}>
            <img className="mk-slide-photo" src={'/banners/' + slide.photo + '.webp'} alt="" />
            <span className="mk-slide-text">
              <strong>{slide.title}</strong>
              <small>{slide.text}</small>
              <span className="mk-slide-cta">{slide.cta}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mk-dots">
        {slides.map((slide, index) => (
          <button
            type="button"
            key={slide.id}
            aria-label={'Show offer ' + (index + 1) + ': ' + slide.title}
            aria-current={at === index}
            onClick={() => show(index)}
          />
        ))}
      </div>
    </section>
  )
}

export function ProductCard({store, product, merchant, student, open, inShop = false}) {
  const off = percentOff(product, student)
  return (
    <button type="button" className="mk-card" onClick={open}>
      <span className="mk-card-art">
        <ProductArt product={product} />
        {off > 0 && <span className="mk-off">−{off}%</span>}
        {halalStatus(merchant) === 'valid' && <span className="mk-halal">Halal</span>}
        {product.stock < 1 && <span className="mk-soldout">Sold out</span>}
      </span>
      <span className="mk-card-body">
        <strong>{product.name}</strong>
        <span className="mk-price-line">
          <b>{money(unitPrice(product, student))}</b>
          {off > 0 && <s>{money(product.price)}</s>}
        </span>
        {!student && product.studentPrice && (
          <small className="mk-student-line">Student {money(product.studentPrice)}</small>
        )}
        {!inShop && <small className="mk-card-shop">{merchant.name}</small>}
        <Score {...productRating(store, merchant.id, product.id)} />
      </span>
    </button>
  )
}

export function Chat({thread, quick, send, label}) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const end = useRef(null)
  useEffect(() => {
    if (thread.length) end.current?.scrollIntoView({block: 'nearest'})
  }, [thread.length])
  const submit = value => {
    const clean = value.trim()
    if (clean.length < 2) {
      setError('Write a message first.')
      return
    }
    send(clean)
    setText('')
    setError('')
  }
  return (
    <>
      <div className="mk-chat" aria-live="polite">
        {thread.length === 0 ? (
          <p className="rw-note">{label}</p>
        ) : (
          thread.map(item => (
            <div className="mk-bubble" data-from={item.from} key={item.at + item.from}>
              <span>{item.text}</span>
            </div>
          ))
        )}
        <span ref={end} />
      </div>
      <div className="rw-chips" role="group" aria-label="Quick messages">
        {quick.map(value => (
          <button type="button" key={value} onClick={() => submit(value)}>
            {value}
          </button>
        ))}
      </div>
      <form
        className="mk-promo-row"
        onSubmit={event => {
          event.preventDefault()
          submit(text)
        }}>
        <label>
          Your message
          <input
            autoComplete="off"
            maxLength={200}
            value={text}
            onChange={event => {
              setText(event.target.value)
              setError('')
            }}
          />
        </label>
        <Button type="submit" kind="secondary">
          Send
        </Button>
      </form>
      {error && (
        <p className="notice passcode-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
