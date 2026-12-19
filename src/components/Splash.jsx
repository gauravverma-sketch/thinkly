import { useEffect, useState } from 'react'
import markUrl from '../assets/thinkly-mark.webp'
import wordUrl from '../assets/thinkly-wordmark.webp'

// Logo intro shown on every app open (about 1.2 seconds). Tap or press a key to skip.
export default function Splash({ onDone }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hold = reduce ? 200 : 850
    const fade = reduce ? 100 : 300

    let fadeTimer
    let doneTimer
    const finish = () => {
      clearTimeout(fadeTimer)
      clearTimeout(doneTimer)
      onDone()
    }

    fadeTimer = setTimeout(() => setLeaving(true), hold)
    doneTimer = setTimeout(onDone, hold + fade)

    window.addEventListener('pointerdown', finish)
    window.addEventListener('keydown', finish)
    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(doneTimer)
      window.removeEventListener('pointerdown', finish)
      window.removeEventListener('keydown', finish)
    }
  }, [onDone])

  return (
    <div className={`splash ${leaving ? 'is-leaving' : ''}`} role="status" aria-label="Thinkly is loading">
      <div className="splash-inner">
        <div className="splash-mark">
          <img src={markUrl} alt="" draggable="false" />
        </div>
        <div className="splash-word">
          <img src={wordUrl} alt="Thinkly" draggable="false" />
        </div>
      </div>
    </div>
  )
}
