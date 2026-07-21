import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import type { IScannerControls } from '@zxing/browser'
import { DecodeHintType } from '@zxing/library'

interface BarcodeScannerProps {
  onDetected: (code: string) => void
  onClose: () => void
}

const hints = new Map()
hints.set(DecodeHintType.TRY_HARDER, true)

const CONFIRM_DELAY_MS = 700

export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const detectedRef = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [detectedCode, setDetectedCode] = useState<string | null>(null)

  useEffect(() => {
    const reader = new BrowserMultiFormatReader(hints)
    let cancelled = false
    let stopped = false
    let confirmTimeout: number | undefined

    const stop = () => {
      if (stopped) return
      stopped = true
      controlsRef.current?.stop()
    }

    reader
      .decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        },
        videoRef.current!,
        (result, _err, controls) => {
          controlsRef.current = controls
          if (cancelled || !result || detectedRef.current) return
          detectedRef.current = true
          stop()

          const text = result.getText()
          setDetectedCode(text)
          navigator.vibrate?.(200)

          confirmTimeout = window.setTimeout(() => {
            if (!cancelled) onDetected(text)
          }, CONFIRM_DELAY_MS)
        },
      )
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not access the camera')
        }
      })

    return () => {
      cancelled = true
      window.clearTimeout(confirmTimeout)
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : (
        <div className="relative overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
          {detectedCode && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-emerald-950/85">
              <span className="text-4xl">✓</span>
              <span className="rounded bg-emerald-600 px-3 py-1 font-mono text-sm text-white">
                {detectedCode}
              </span>
            </div>
          )}
        </div>
      )}
      <p className="mt-3 text-center text-xs text-slate-400">
        {detectedCode ? 'Barcode detected!' : 'Point the camera at a barcode'}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-3 w-full rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
      >
        Cancel
      </button>
    </div>
  )
}
