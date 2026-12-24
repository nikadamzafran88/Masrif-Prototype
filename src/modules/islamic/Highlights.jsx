import {useRef, useState} from 'react'

/* Story highlights for the SKEB Islamic header. They only move when the person swipes or taps a dot. */
export function Highlights({slides}) {
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const step = () => track.current.firstElementChild.offsetWidth
  const show = index =>
    track.current.scrollTo({
      left: index * step(),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    })
  return (
    <section className="isl-hl" aria-roledescription="carousel" aria-label="Highlights">
      <div className="isl-hl-track" ref={track} onScroll={() => setAt(Math.round(track.current.scrollLeft / step()))}>
        {slides.map((slide, index) => (
          <button
            type="button"
            className="isl-hl-slide"
            key={slide.id}
            onClick={slide.open}
            onFocus={() => show(index)}>
            <img src={'/banners/' + slide.photo + '.webp'} alt="" />
            <span>
              <strong>{slide.title}</strong>
              <small>{slide.text}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="isl-hl-dots">
        {slides.map((slide, index) => (
          <button
            type="button"
            key={slide.id}
            aria-label={'Show highlight ' + (index + 1) + ': ' + slide.title}
            aria-current={at === index}
            onClick={() => show(index)}
          />
        ))}
      </div>
    </section>
  )
}
