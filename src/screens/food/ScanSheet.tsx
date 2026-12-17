import { useEffect, useRef, useState } from 'react'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { isBarcode } from '../../logic/food'
import { Field, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

type CameraState = 'starting' | 'scanning' | 'denied' | 'unavailable'

const SCAN_EVERY_MS = 200

/**
 * Point the camera at a barcode. The decoder runs on the phone (bundled with
 * the app, works offline); you can also type the number.
 */
export function ScanSheet({ onDetected, onBack }: { onDetected: (barcode: string) => void; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState<CameraState>('starting')
  const [typed, setTyped] = useState('')
  const [typedError, setTypedError] = useState<string | null>(null)

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: number | undefined

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return setCamera('unavailable')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
      } catch (error) {
        return setCamera(error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'unavailable')
      }
      if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop())
      video.current.srcObject = stream
      await video.current.play().catch(() => undefined)

      const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill')
      prepareZXingModule({
        overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
      })
      const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
      if (!stopped) setCamera('scanning')

      const tick = async () => {
        if (stopped || !video.current) return
        try {
          const found = (await detector.detect(video.current)).find((c) => isBarcode(c.rawValue))
          if (found && !stopped) {
            stopped = true
            onDetected(found.rawValue)
            return
          }
        } catch {
          // A frame that can't be read yet; try the next one.
        }
        timer = window.setTimeout(tick, SCAN_EVERY_MS)
      }
      void tick()
    }

    void start()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [onDetected])

  function submitTyped() {
    const code = typed.replace(/\s/g, '')
    if (!isBarcode(code)) return setTypedError('A barcode is 8 to 14 digits.')
    onDetected(code)
  }

  return (
    <Sheet title="Scan barcode" onClose={onBack}>
      <div className="relative mt-1 aspect-[4/3] overflow-hidden rounded-xl bg-black">
        <video ref={video} playsInline muted className="size-full object-cover" aria-label="Camera" />
        {camera === 'scanning' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-chalk/80" />
        )}
        {camera !== 'scanning' && (
          <p className="absolute inset-0 flex items-center justify-center px-8 text-center text-[15px] text-muted">
            {camera === 'starting'
              ? 'Starting the camera…'
              : camera === 'denied'
                ? 'Camera access is off. Allow it in iPhone Settings for this app, or type the barcode below.'
                : 'The camera isn’t available. Type the barcode below.'}
          </p>
        )}
      </div>
      <p className="mt-3 text-[15px] text-muted">
        {camera === 'scanning' ? 'Hold the barcode inside the frame.' : ' '}
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <Field label="Or type the number" error={typedError ?? undefined}>
          <input
            type="text"
            inputMode="numeric"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value)
              setTypedError(null)
            }}
            placeholder="3017620422003"
            className="w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] tabular-nums outline-none placeholder:text-muted/50"
          />
        </Field>
        {typed.trim() !== '' && <PrimaryButton onClick={submitTyped}>Look it up</PrimaryButton>}
      </div>
    </Sheet>
  )
}
