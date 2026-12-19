import { memo, useState } from 'react'
import markUrl from '../assets/thinkly-mark.webp'
import { mediaUrl } from '../lib/api.js'
import Markdown from './Markdown.jsx'
import { IconCheck, IconCopy, IconDownload } from './Icons.jsx'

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

  if (message.image) {
    const src = mediaUrl(message.image)
    return (
      <div className="msg msg-assistant">
        <img src={markUrl} alt="" className="avatar" draggable="false" />
        <figure className="image-result">
          <img src={src} alt={message.prompt} />
          <figcaption>
            <span>{message.prompt}</span>
            <a href={src} download="thinkly-image.png" className="icon-btn small">
              <IconDownload width={15} height={15} />
              <span>Download</span>
            </a>
          </figcaption>
        </figure>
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
