import { useEffect, useRef } from 'react'
import { IconArrowUp, IconImage } from './Icons.jsx'

export default function Composer({ value, onChange, onSend, disabled, imageMode, onToggleImage }) {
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
        <button
          type="button"
          className={`image-toggle ${imageMode ? 'on' : ''}`}
          onClick={onToggleImage}
          aria-pressed={imageMode}
          title={imageMode ? 'Image mode is on' : 'Create an image'}
        >
          <IconImage width={16} height={16} />
          <span>Image</span>
        </button>
        <textarea
          ref={ref}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          placeholder={imageMode ? 'Describe your image...' : 'Ask anything...'}
          aria-label="Message Thinkly"
        />
        <button type="button" className="send-btn" onClick={onSend} disabled={!canSend} aria-label="Send message">
          <IconArrowUp width={18} height={18} />
        </button>
      </div>
      <p className="disclaimer">Thinkly can make mistakes. Please verify important information.</p>
    </div>
  )
}
