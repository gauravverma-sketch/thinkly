import { useEffect, useRef } from 'react'
import { IconArrowUp } from './Icons.jsx'

export default function Composer({ value, onChange, onSend, disabled }) {
  const ref = useRef(null)

  // Grow the textarea with its content, up to a limit.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`
  }, [value])

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (value.trim() && !disabled) onSend()
    }
  }

  const canSend = value.trim().length > 0 && !disabled

  return (
    <div className="composer">
      <div className="composer-box glass">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Kuch bhi poochhein..."
          aria-label="Message Thinkly"
        />
        <button
          type="button"
          className="send-btn"
          onClick={onSend}
          disabled={!canSend}
          aria-label="Send message"
        >
          <IconArrowUp width={18} height={18} />
        </button>
      </div>
      <p className="disclaimer">Thinkly galat jawab bhi de sakta hai. Important cheezein verify karein.</p>
    </div>
  )
}
