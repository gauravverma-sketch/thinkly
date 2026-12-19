import { memo, useState } from 'react'
import markUrl from '../assets/thinkly-mark.webp'
import Markdown from './Markdown.jsx'
import { IconCheck, IconCopy } from './Icons.jsx'

function Message({ message }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard blocked: ignore.
    }
  }

  if (message.role === 'user') {
    return (
      <div className="msg msg-user">
        <div className="bubble">{message.content}</div>
      </div>
    )
  }

  return (
    <div className="msg msg-assistant">
      <img src={markUrl} alt="" className="avatar" draggable="false" />
      <div className="assistant-body">
        <Markdown text={message.content} />
        <div className="msg-actions">
          <button type="button" className="icon-btn small" onClick={copy} aria-label="Copy response">
            {copied ? <IconCheck width={15} height={15} /> : <IconCopy width={15} height={15} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default memo(Message)
