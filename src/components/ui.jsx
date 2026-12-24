const paths = {
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  store: 'M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 12v8h14v-8M10 20v-4h4v4',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5m8-5v5',
  message: 'M4 5h16v11H10l-5 4v-4H4zM8 10h8',
  share: 'M12 15V3m-4 4 4-4 4 4M6 11H5v10h14V11h-1',
  cap: 'M12 4 2 9l10 5 10-5zM6 11v5c0 4 12 4 12 0v-5M22 9v6',
  medical: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  suitcase: 'M4 8h16v12H4zM9 8V4h6v4M8 8v12m8-12v12',
  alert: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7v6m0 4h.01',
  bed: 'M3 5v14M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M8.5 11a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  wheelchair: 'M11.5 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM10 8v7h6l3 5h2M10 11h5M7 11.5a5.5 5.5 0 1 0 7.5 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  umbrella: 'M3 12a9 9 0 0 1 18 0zM12 3v0M12 12v6a2 2 0 0 0 4 0',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  settings:
    'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z',
  gamepad:
    'M7 7h10a5 5 0 0 1 4.9 6l-.6 3.300a2.500 2.500 0 0 1-4.300 1.200L15 15.500H9L7 17.500a2.500 2.500 0 0 1-4.300-1.200L2.100 13A5 5 0 0 1 7 7ZM8 9.500v4M6 11.500h4M15.500 10.500h.01M17.500 12.800h.01',
  banknote: 'M3 6h18v12H3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 12h.01M18 12h.01',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  cup: 'M5 8h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2M12 3v2',
  cart: 'M3 4h3l2.5 11h9.5l2-8H7M10 20h.01M17 20h.01',
  bus: 'M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1zM4 11h16M8 19v1.5M16 19v1.5M7.5 15h.01M16.5 15h.01',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  cashback:
    'M20 11a8 8 0 0 0-14.3-4M4 4v4h4M4 13a8 8 0 0 0 14.3 4M20 20v-4h-4M12 8.5v7M10.3 10.2h2.4a1.1 1.1 0 0 1 0 2.2h-1.4a1.1 1.1 0 0 0 0 2.2h2.4',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 5.5 8 4s3.5-.5 4 3zm0 0c3 0 5-1.5 4-3s-3.5-.5-4 3z',
  rocket:
    'M12 15l-3-3a22 22 0 0 1 2-4 11 11 0 0 1 9-5c0 3-1 7-5 9a22 22 0 0 1-3 3zM9 12H5s.5-3 2-4c1-.7 3-.5 3-.5M12 15v4s3-.5 4-2c.7-1 .5-3 .5-3M5 19c-1 1-1.5 2-1.5 2s1-.5 2-1.5',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.5 4.5L20 20',
  chevron: 'm9 5 7 7-7 7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2.2m0 3h.01',
  face: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 9v2m8-2v2m-4-2v4h-1m-3 2a5 5 0 0 0 8 0',
  backspace: 'M9 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7zM11 9l6 6m0-6-6 6',
  phone: 'M6 3H3v3a15 15 0 0 0 15 15h3v-3l-5-2-2 2a12 12 0 0 1-8-8l2-2z',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  shield: 'M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6zM9 12l2 2 4-4',
  check: 'm5 12 4 4L19 6',
  trash: 'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
  history: 'M3 12a9 9 0 1 1 2.6 6.4M3 6v6h6m3-5v5l3 2',
  statement: 'M5 3h10l4 4v14H5zM14 3v5h5M8 11h8m-8 4h8m-8 3h5',
  receipt:
    'M5 3l2.3 1.5L9.7 3 12 4.5 14.3 3l2.4 1.5L19 3v18l-2.3-1.5-2.4 1.5-2.3-1.5L9.7 21l-2.4-1.5L5 21zM8 9h8m-8 4h8m-8 4h4',
  card: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M7 15h4',
  calculator: 'M5 3h14v18H5zM8 6h8v3H8zM8 13h1m3 0h1m3 0h1M8 17h1m3 0h1m3 0h1',
  home: 'M3 10l9-7 9 7v11h-6v-6H9v6H3z',
  account: 'M3 8h18v13H3zM3 8l15-5v5M16 14h2',
  scan: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
  bell: 'M5 17h14l-2-3V9A5 5 0 0 0 7 9v5zm5 4h4',
  eyeOff:
    'M3 3l18 18M9.8 6.3A11 11 0 0 1 12 6c6 0 10 6 10 6a18 18 0 0 1-3.1 3.4M6.1 7.7A18 18 0 0 0 2 12s4 6 10 6a10 10 0 0 0 4.2-.9M10 10a2.8 2.8 0 0 0 4 4',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  book: 'M12 5v15M3 4c4 0 6 0 9 2 3-2 5-2 9-2v14c-4 0-6 0-9 2-3-2-5-2-9-2z',
  heart: 'M12 20 4 12C-2 6 6 1 12 7c6-6 14-1 8 5z',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-6-4-2 6-6 2 2-6z',
  pin: 'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  back: 'M20 12H5m6-6-6 6 6 6',
  plus: 'M5 12h14m-7-7v14',
  transfer: 'M4 7h15l-4-4m4 14H4l4 4',
  more: 'M4 12h1m6 0h1m6 0h1',
  in: 'M18 6 6 18m0-9v9h9',
  out: 'M6 18 18 6m-9 0h9v9',
  close: 'm6 6 12 12M18 6 6 18',
  spark: 'M12 2v20M2 12h20M5 5l14 14M19 5 5 19'
}
/* Symbols for the Home actions. */
Object.assign(paths, {
  coinBack: 'M4 12a8 8 0 1 0 2.4-5.7M4 3.5v3.8h3.8M12 8.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6M12 10.4v3.2',
  savingJar:
    'M8 3h8v3H8zM8 6c-1.8 1-3 2.6-3 5v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7c0-2.4-1.2-4-3-5M12 10.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M12 12.5v3',
  qr: 'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7.5 7.5H11V11H7.5zM13 7.5h3.5V11H13zM7.5 13H11v3.5H7.5zM13.5 13.5h.01M16.5 13.5h.01M13.5 16.5h.01M16.5 16.5h.01',
  userPlus: 'M10 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M3 20c0-3.9 3.1-6 7-6c1.4 0 2.7.3 3.8.9M18 14v6M15 17h6',
  briefcase:
    'M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18M12 12v2'
})
paths.image =
  'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8.5 8a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M21 15l-5-5L5 20'
paths.torch = 'M7 3h10v4l-2 3v10a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V10L7 7zM7 7h10M12 12v3'
paths.moon = 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'
paths.myQr = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14h.01M14 20h.01'
paths.info = 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01'
paths.barcode = 'M3 6v12M6.5 6v12M10 6v9M13 6v9M16.5 6v12M21 6v12M10 18h.01M13 18h.01'
export function Icon({name, size = 22}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
/* Inline banner: a tinted fill with an outline of the same colour, an icon and one message.
   kind: error | warning | info | success. Errors are announced at once; the rest politely. */
const bannerIcon = {error: 'alert', warning: 'alert', info: 'info', success: 'check'}
export function Banner({kind = 'info', className = '', children, ...props}) {
  return (
    <div
      className={('banner banner-' + kind + ' ' + className).trim()}
      role={kind === 'error' ? 'alert' : 'status'}
      {...props}>
      <span className="banner-icon">
        <Icon name={bannerIcon[kind]} size={18} />
      </span>
      <p>{children}</p>
    </div>
  )
}

/* The one close button used across SKEB. */
export function CloseButton({label = 'Close', className = '', ...props}) {
  return (
    <button type="button" className={('icon-button close-button ' + className).trim()} aria-label={label} {...props}>
      <Icon name="close" size={20} />
    </button>
  )
}

export function Button({children, kind = 'primary', ...props}) {
  return (
    <button className={'button ' + kind} {...props}>
      {children}
    </button>
  )
}
/* Navy line icon on a small white tile, one per module. */
export function ModuleIcon({slug, size = 80}) {
  return (
    <span className="module-icon" style={{'--size': size + 'px'}}>
      <img src={'/module-icons/' + slug + '.png'} alt="" />
    </span>
  )
}

export function Tile({icon, label, onClick, disabled}) {
  return (
    <button className="tile" onClick={onClick} disabled={disabled}>
      <span className="tile-icon">
        <Icon name={icon} />
      </span>
      <span>{label}</span>
    </button>
  )
}
