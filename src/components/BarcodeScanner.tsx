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

export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const reader = new BrowserMultiFormatReader(hints)
    let cancelled = false
    let stopped = false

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
          if (cancelled || !result) return
          stop()
          onDetected(result.getText())
        },
      )
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not access the camera')
        }
      })

    return () => {
      cancelled = true
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
        </div>
      )}
      <p className="mt-3 text-center text-xs text-slate-400">Point the camera at a barcode</p>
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
