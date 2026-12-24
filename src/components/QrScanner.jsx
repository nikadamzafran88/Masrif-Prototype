import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {Button, CloseButton, Icon} from './ui'
import {decodeDemoPayment} from '../lib/paymentCodes'
import {saveFile} from '../lib/saveFile'

const samplePath = '/masrif/scan-sample.png'

function readFrame(decoder, context, source, width, height, maxSize) {
  const scale = Math.min(1, maxSize / Math.max(width, height))
  const canvas = context.canvas
  const nextWidth = Math.max(1, Math.round(width * scale))
  const nextHeight = Math.max(1, Math.round(height * scale))
  if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
    canvas.width = nextWidth
    canvas.height = nextHeight
  }
  context.drawImage(source, 0, 0, nextWidth, nextHeight)
  const frame = context.getImageData(0, 0, nextWidth, nextHeight)
  return decoder(frame.data, frame.width, frame.height)?.data
}

async function decodeImage(url) {
  const {default: decode} = await import('jsqr')
  const image = new Image()
  image.src = url
  await image.decode()
  const context = document.createElement('canvas').getContext('2d', {willReadFrequently: true})
  return readFrame(decode, context, image, image.naturalWidth, image.naturalHeight, 1600)
}

/* The frame every scanner shows: four rounded corners and a moving line, with nothing over the code. */
const Corners = ({done}) => (
  <div className={'qr-corners' + (done ? ' done' : '')} aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
    <b />
  </div>
)

/* With onRead, the scanner only hands back the text of the code, for screens other than Pay.
   With full, the camera takes the whole phone screen and footer is shown under it. */
export function QrScanner({onContinue, merchant, onRead, autoStart = false, full = false, footer, onClose}) {
  const [running, setRunning] = useState(() => autoStart && Boolean(navigator.mediaDevices?.getUserMedia))
  const [cameraReady, setCameraReady] = useState(false)
  const [reading, setReading] = useState(false)
  const [result, setResult] = useState('')
  const [notice, setNotice] = useState('')
  const preview = useRef(null)
  const picker = useRef(null)
  const imageRequest = useRef(null)
  const reader = useRef(onRead)
  useEffect(() => {
    reader.current = onRead
  })

  useEffect(() => () => imageRequest.current?.abort(), [])

  // The full screen is placed over the whole app, so it is not boxed in by the scrolling page.
  const anchor = useRef(null)
  const [host, setHost] = useState(null)
  useLayoutEffect(() => {
    if (full) setHost(anchor.current?.closest('.app') ?? null)
  }, [full])

  // Torch: offered only where the browser can switch it.
  const [torchTrack, setTorchTrack] = useState(null)
  const [torch, setTorch] = useState(false)
  const noTorch = 'Light is not available on this phone or browser.'
  function toggleTorch() {
    if (!torchTrack) {
      setNotice(noTorch)
      setTimeout(() => setNotice(now => (now === noTorch ? '' : now)), 3000)
      return
    }
    torchTrack
      .applyConstraints({advanced: [{torch: !torch}]})
      .then(() => setTorch(!torch))
      .catch(() => setTorchTrack(null))
  }

  // On the full screen a code that was read goes straight on, after the corners turn green.
  const payable = full && result && result.kind !== 'cashier' && result.kind !== 'expired'
  const next = useRef(onContinue)
  useEffect(() => {
    next.current = onContinue
  })
  useEffect(() => {
    if (!payable) return
    const timer = setTimeout(() => next.current({name: result.name || merchant, amount: result.amount || 0}), 600)
    return () => clearTimeout(timer)
  }, [payable, result, merchant])

  useEffect(() => {
    const video = preview.current
    if (!running || !video) return
    let active = true
    let stream
    let frameId
    let lastFrame = 0

    function stopWhenHidden() {
      if (document.hidden) setRunning(false)
    }
    async function start() {
      try {
        const {default: decode} = await import('jsqr')
        if (!active) return
        stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}}, audio: false})
        if (!active) {
          stream.getTracks().forEach(track => track.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        if (!active) return
        setCameraReady(true)
        const track = stream.getVideoTracks()[0]
        // Some Android cameras report the torch only a moment after the stream starts.
        const findTorch = () => {
          if (active && track.getCapabilities?.().torch) setTorchTrack(track)
        }
        findTorch()
        setTimeout(findTorch, 700)
        const context = document.createElement('canvas').getContext('2d', {willReadFrequently: true})
        function scan(time) {
          if (!active) return
          if (video.videoWidth && video.readyState >= 2 && time - lastFrame >= 170) {
            lastFrame = time
            const payload = readFrame(decode, context, video, video.videoWidth, video.videoHeight, 720)
            if (typeof payload === 'string') {
              if (reader.current) reader.current(payload)
              else setResult(decodeDemoPayment(payload))
              setRunning(false)
              return
            }
          }
          frameId = requestAnimationFrame(scan)
        }
        frameId = requestAnimationFrame(scan)
      } catch (error) {
        if (!active) return
        setNotice(
          error.name === 'NotAllowedError'
            ? 'Camera access was denied. Allow it in your browser or upload a QR image.'
            : 'The camera could not start. Try uploading a QR image.'
        )
        setRunning(false)
      }
    }
    start()
    document.addEventListener('visibilitychange', stopWhenHidden)
    return () => {
      active = false
      cancelAnimationFrame(frameId)
      stream?.getTracks().forEach(track => track.stop())
      video.srcObject = null
      setTorchTrack(null)
      setTorch(false)
      document.removeEventListener('visibilitychange', stopWhenHidden)
    }
  }, [running, host])

  function startCamera() {
    setNotice('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice('Camera scanning needs a supported browser on HTTPS or localhost. You can still upload an image.')
      return
    }
    setCameraReady(false)
    setRunning(true)
  }

  async function scanImage(file) {
    if (file && (!file.type.startsWith('image/') || file.size > 12 * 1024 * 1024)) {
      setNotice('Choose an image file under 12 MB.')
      return
    }
    const request = new AbortController()
    imageRequest.current?.abort()
    imageRequest.current = request
    setNotice('')
    setReading(true)
    const url = file ? URL.createObjectURL(file) : samplePath
    try {
      const payload = await decodeImage(url)
      if (request.signal.aborted) return
      if (typeof payload === 'string') {
        if (onRead) onRead(payload)
        else setResult(decodeDemoPayment(payload))
      } else setNotice('No QR code found. Try a clearer image with the full code visible.')
    } catch {
      if (!request.signal.aborted) setNotice('This image could not be read. Try another image.')
    } finally {
      if (file) URL.revokeObjectURL(url)
      if (!request.signal.aborted) setReading(false)
    }
  }

  const input = (
    <input
      hidden
      type="file"
      accept="image/*"
      ref={picker}
      onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) scanImage(file)
      }}
    />
  )
  const samples = !onRead && (
    <div className="qr-sample-actions">
      <button type="button" className="text-button" disabled={reading} onClick={() => scanImage()}>
        {reading ? 'Reading image…' : 'Try the sample QR'}
      </button>
      <button
        type="button"
        className="text-button"
        onClick={async () => {
          try {
            const response = await fetch(samplePath)
            await saveFile(new Uint8Array(await response.arrayBuffer()), 'skeb-sample-qr.png', 'image/png')
          } catch {
            setNotice('The sample QR could not be saved.')
          }
        }}>
        Download sample
      </button>
    </div>
  )
  const cashier = result && (result.kind === 'cashier' || result.kind === 'expired')

  if (full) {
    const message = cashier
      ? result.kind === 'expired'
        ? 'This cashier code has expired.'
        : 'This is a cashier code. Show it at the counter instead.'
      : result
        ? 'QR code read'
        : notice
          ? notice
          : running
            ? cameraReady
              ? 'Point at a QR code'
              : 'Opening camera…'
            : 'The camera is off.'
    const view = (
      <div className="qr-full" role="dialog" aria-label="Scan QR">
        <div className="qr-full-stage">
          {running && <video ref={preview} autoPlay playsInline muted />}
          <div className="qr-full-top">
            <CloseButton label="Close scanner" onClick={onClose} />
            <h1>Scan QR</h1>
            <span />
          </div>
          <Corners done={Boolean(result) && !cashier} />
          <p className="qr-full-message" role="status">
            {message}
          </p>
          {cashier && (
            <button
              type="button"
              className="qr-full-retry"
              onClick={() => {
                setResult('')
                startCamera()
              }}>
              Scan another code
            </button>
          )}
          {!result && !running && (
            <button type="button" className="qr-full-retry" onClick={startCamera}>
              Open camera
            </button>
          )}
          <div className="qr-tools">
            <button type="button" disabled={reading} onClick={() => picker.current.click()}>
              <span>
                <Icon name="image" size={22} />
              </span>
              Gallery
            </button>
            <button type="button" aria-pressed={torch} onClick={toggleTorch}>
              <span>
                <Icon name="torch" size={22} />
              </span>
              Light
            </button>
          </div>
          {input}
        </div>
        <div className="qr-full-sheet">
          {footer}
          {samples}
        </div>
      </div>
    )
    return <div ref={anchor}>{host && createPortal(view, host)}</div>
  }

  if (result) {
    return (
      <div className="stack">
        <section className="module-panel" role="status">
          <h2>{result.kind === 'expired' ? 'Cashier code expired' : 'QR code read'}</h2>
          <p>
            {cashier
              ? 'Use Pay at cashier to simulate a cashier checkout.'
              : result.kind === 'sample' || result.kind === 'receive'
                ? result.name || merchant
                : 'This QR code will be used with the demo merchant, ' + merchant + '.'}
          </p>
          <small>Demo payment only. No money will move.</small>
        </section>
        {!cashier && (
          <Button onClick={() => onContinue({name: result.name || merchant, amount: result.amount || 0})}>
            Continue to amount
          </Button>
        )}
        <Button kind="secondary" onClick={() => setResult('')}>
          Scan another code
        </Button>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="scan-frame qr-live-frame" aria-hidden="true">
        {running && <video ref={preview} autoPlay playsInline muted />}
        <Corners />
      </div>
      <p>Point the camera at a QR code or upload an image.</p>
      <small>
        {onRead ? 'Images are read on this device.' : 'Images are read on this device. Payments are simulated.'}
      </small>
      {running ? (
        <>
          <p role="status">{cameraReady ? 'Scanning for a QR code…' : 'Opening camera…'}</p>
          <Button kind="secondary" onClick={() => setRunning(false)}>
            Stop camera
          </Button>
        </>
      ) : (
        <>
          <Button onClick={startCamera} disabled={reading}>
            Open camera
          </Button>
          {input}
          <Button kind="secondary" disabled={reading} onClick={() => picker.current.click()}>
            Upload QR image
          </Button>
          {samples}
        </>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
    </div>
  )
}
