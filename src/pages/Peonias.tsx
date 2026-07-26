import { useEffect, useState } from 'react'
import './Peonias.css'

type Stage = 'intro' | 'drawing' | 'letter'

const OUTER = { count: 10, length: 38, width: 24, color: '#cf5f7c', angleOffset: 0 }
const MID = { count: 9, length: 29, width: 20, color: '#ea93a8', angleOffset: 18 }
const INNER = { count: 8, length: 20, width: 15, color: '#f8c9d4', angleOffset: 9 }
const CENTER = { count: 6, length: 11, width: 10, color: '#fdeaef', angleOffset: 30 }
const RINGS = [OUTER, MID, INNER, CENTER]

function petalPath(length: number, width: number) {
  const halfW = width / 2
  const rx = length * 0.58
  return `M0,0 A${rx},${halfW} 0 0 1 0,-${length} A${rx},${halfW} 0 0 1 0,0 Z`
}

function Peony({ cx, cy, scale = 1, delay = 0 }: { cx: number; cy: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {RINGS.map((ring, ringIdx) => {
        const d = petalPath(ring.length, ring.width)
        const offset = ring.angleOffset
        return Array.from({ length: ring.count }).map((_, i) => {
          const jitter = 5 * Math.sin(i * 2.3 + ringIdx)
          const angle = (360 / ring.count) * i + offset + jitter
          const petalDelay = delay + ringIdx * 0.12 + i * 0.025
          return (
            <g key={`${ringIdx}-${i}`} transform={`rotate(${angle})`}>
              <g className="peonias-petal" style={{ animationDelay: `${petalDelay}s` }}>
                <path d={d} fill={ring.color} stroke="rgba(150,60,80,0.18)" strokeWidth={0.6} />
              </g>
            </g>
          )
        })
      })}
      <circle r="6" fill="#f6c969" />
      {Array.from({ length: 6 }).map((_, i) => (
        <circle
          key={`stamen-${i}`}
          cx={7 * Math.cos((i * Math.PI) / 3)}
          cy={7 * Math.sin((i * Math.PI) / 3)}
          r="1.6"
          fill="#e0a53c"
          className="peonias-petal"
          style={{ animationDelay: `${delay + RINGS.length * 0.12 + 0.15}s` }}
        />
      ))}
    </g>
  )
}

function Leaf({ x, y, angle, delay, flip }: { x: number; y: number; angle: number; delay: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${flip ? -1 : 1},1)`}>
      <g className="peonias-leaf" style={{ animationDelay: `${delay}s` }}>
        <path
          d="M0,0 C10,-12 26,-12 38,0 C26,12 10,12 0,0 Z"
          fill="#8aa377"
          stroke="#6f8a5e"
          strokeWidth={1}
        />
      </g>
    </g>
  )
}

const STEMS = [
  {
    id: 'left',
    path: 'M160,392 C145,330 110,260 96,165',
    stemDelay: 0,
    flower: { cx: 96, cy: 150, scale: 0.85, delay: 1.0 },
    leaves: [
      { x: 128, y: 302, angle: -140, delay: 0.7, flip: false },
      { x: 106, y: 224, angle: -160, delay: 0.9, flip: true },
    ],
  },
  {
    id: 'center',
    path: 'M160,392 C160,300 168,190 168,95',
    stemDelay: 0.25,
    flower: { cx: 168, cy: 80, scale: 1, delay: 1.35 },
    leaves: [
      { x: 162, y: 250, angle: -160, delay: 0.95, flip: true },
      { x: 167, y: 165, angle: -20, delay: 1.1, flip: false },
    ],
  },
  {
    id: 'right',
    path: 'M160,392 C178,330 212,260 228,170',
    stemDelay: 0.5,
    flower: { cx: 228, cy: 155, scale: 0.8, delay: 1.7 },
    leaves: [
      { x: 196, y: 305, angle: -20, delay: 1.2, flip: true },
      { x: 220, y: 228, angle: 0, delay: 1.4, flip: false },
    ],
  },
]

const ENVELOPE_APPEAR_MS = 4400

function Bouquet({ showEnvelope, onOpenEnvelope }: { showEnvelope: boolean; onOpenEnvelope: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 320 420" className="h-[62vh] max-h-[440px] w-auto drop-shadow-sm">
        <path
          d="M160,392 C150,388 130,388 118,394 C132,400 148,400 160,392 Z"
          fill="#c65b78"
          className="peonias-envelope-in"
          style={{ animationDelay: '0s' }}
        />
        <path
          d="M160,392 C170,388 190,388 202,394 C188,400 172,400 160,392 Z"
          fill="#b34a63"
          className="peonias-envelope-in"
          style={{ animationDelay: '0s' }}
        />

        {STEMS.map((stem) => (
          <path
            key={stem.id}
            d={stem.path}
            pathLength={1}
            fill="none"
            stroke="#7f9d6f"
            strokeWidth={4}
            strokeLinecap="round"
            className="peonias-stem"
            style={{ animationDelay: `${stem.stemDelay}s` }}
          />
        ))}

        {STEMS.flatMap((stem) =>
          stem.leaves.map((leaf, i) => <Leaf key={`${stem.id}-leaf-${i}`} {...leaf} />),
        )}

        {STEMS.map((stem) => (
          <Peony key={`${stem.id}-flower`} {...stem.flower} />
        ))}
      </svg>

      <button
        type="button"
        onClick={onOpenEnvelope}
        disabled={!showEnvelope}
        aria-label="Abrir la carta"
        className={`mt-2 flex flex-col items-center gap-2 transition-opacity duration-700 ${
          showEnvelope ? 'peonias-envelope-in opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <svg viewBox="0 0 220 150" className="peonias-pulse h-20 w-auto sm:h-24">
          <rect x="5" y="25" width="210" height="115" rx="8" fill="#fff8f3" stroke="#e3a9b8" strokeWidth="2" />
          <path d="M5,32 L110,100 L215,32" fill="none" stroke="#e3a9b8" strokeWidth="2" />
          <path d="M5,25 L110,92 L215,25 Z" fill="#f6c9d6" stroke="#e3a9b8" strokeWidth="2" />
          <circle cx="110" cy="96" r="17" fill="#c65b78" />
          <path
            d="M110,89 c-4,-6 -14,-4 -14,4 c0,7 14,14 14,14 c0,0 14,-7 14,-14 c0,-8 -10,-10 -14,-4 Z"
            fill="#fff"
            opacity="0.92"
          />
        </svg>
        <span className="peonias-hint peonias-script text-lg text-rose-800/80">Toca el sobre para abrir tu carta</span>
      </button>
    </div>
  )
}

function Letter({ onClose }: { onClose: () => void }) {
  return (
    <div className="peonias-overlay-in fixed inset-0 z-20 flex items-center justify-center bg-rose-950/40 p-4 backdrop-blur-sm">
      <div className="peonias-letter-in relative w-full max-w-md rounded-lg border border-rose-200 bg-[#fffaf6] px-6 py-8 shadow-2xl sm:px-10 sm:py-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar la carta"
          className="absolute right-3 top-3 text-2xl leading-none text-rose-300 hover:text-rose-500"
        >
          ×
        </button>
        <p className="peonias-script text-center text-4xl text-rose-700">Para Pequeña</p>
        <div className="mt-6 space-y-4 text-lg leading-relaxed text-rose-950/90">
          <p>
            Sé que ya te di flores hoy, pero no bastan solo esas — te mereces mucho más, enserio.
          </p>
          <p>
            Eres mi persona favorita de este mundo y quiero estar contigo siempre, enserio te amo
            mucho.
          </p>
          <p>
            No hay palabras suficientes para decirte lo mucho que te amo y lo importante que eres
            para mí.
          </p>
        </div>
        <p className="mt-6 text-center text-2xl text-rose-500">❀</p>
      </div>
    </div>
  )
}

export function Peonias() {
  const [stage, setStage] = useState<Stage>('intro')
  const [showEnvelope, setShowEnvelope] = useState(false)

  useEffect(() => {
    document.title = 'Para Pequeña'
  }, [])

  useEffect(() => {
    if (stage !== 'drawing') return
    const timer = setTimeout(() => setShowEnvelope(true), ENVELOPE_APPEAR_MS)
    return () => clearTimeout(timer)
  }, [stage])

  return (
    <div className="peonias-page min-h-screen w-full bg-gradient-to-b from-[#fdf6f1] via-[#fbeaef] to-[#f7dde6]">
      {stage === 'intro' && (
        <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
          <span className="peonias-drift text-5xl">🌸</span>
          <h1 className="peonias-fade-up peonias-script text-5xl text-rose-800 sm:text-6xl" style={{ animationDelay: '0.1s' }}>
            Para Pequeña
          </h1>
          <p
            className="peonias-fade-up max-w-sm text-lg text-rose-900/70"
            style={{ animationDelay: '0.4s' }}
          >
            Ya te di flores hoy, pero quería darte algo más. Mira lo que te preparé.
          </p>
          <button
            type="button"
            onClick={() => setStage('drawing')}
            className="peonias-fade-up rounded-full bg-rose-600 px-8 py-3 text-lg text-rose-50 shadow-lg shadow-rose-900/10 transition hover:bg-rose-700"
            style={{ animationDelay: '0.7s' }}
          >
            Ver tu ramo
          </button>
        </div>
      )}

      {stage !== 'intro' && (
        <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
          <Bouquet showEnvelope={showEnvelope} onOpenEnvelope={() => setStage('letter')} />
        </div>
      )}

      {stage === 'letter' && <Letter onClose={() => setStage('drawing')} />}
    </div>
  )
}
