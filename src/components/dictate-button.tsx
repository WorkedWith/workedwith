'use client'

import { useEffect, useRef, useState } from 'react'

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: RecognitionEvent) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/**
 * Tap to talk: the browser turns speech into text and it is added to the field. Uses the phone's own speech
 * recognition, so nothing is recorded or stored by WorkedWith. Hidden where the browser can't do it.
 */
export function DictateButton({ onText, className = '' }: { onText: (text: string) => void; className?: string }) {
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)

  useEffect(() => { setSupported(!!recognitionCtor()) }, [])
  useEffect(() => () => rec.current?.abort(), [])

  if (!supported) return null

  function start() {
    const Ctor = recognitionCtor()
    if (!Ctor) return
    setError(null)
    // A fresh recogniser every time: iPhones won't restart one that has already finished
    rec.current?.abort()
    const r = new Ctor()
    r.lang = 'en-GB'
    // One phrase per tap. Continuous listening is unreliable on iPhones and repeats words.
    r.continuous = false
    r.interimResults = false
    let said = ''
    r.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said += e.results[i][0].transcript
    }
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('Allow the microphone to talk instead of typing.')
      setListening(false)
    }
    r.onend = () => {
      setListening(false)
      const clean = said.trim()
      if (clean) onText(clean.charAt(0).toUpperCase() + clean.slice(1))
      if (rec.current === r) rec.current = null
    }
    rec.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }

  return (
    <span className={className}>
      <button
        type="button"
        onClick={() => (listening ? rec.current?.stop() : start())}
        aria-pressed={listening}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${listening ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-300 text-brand-navy'}`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
          <path d="M10 13a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a.75.75 0 0 1 1.5 0 6.5 6.5 0 0 1-5.75 6.46V18.5a.75.75 0 0 1-1.5 0v-2.04A6.5 6.5 0 0 1 3.5 10 .75.75 0 0 1 5 10a5 5 0 0 0 10 0Z" />
        </svg>
        {listening ? 'Stop' : 'Talk'}
      </button>
      {error && <span className="ml-2 text-xs text-red-600">{error}</span>}
    </span>
  )
}
