import { useState } from 'react'
import { IconCheck, IconCopy } from './Icons.jsx'

// Renders inline `code`, **bold** and *italic* as React elements (no raw HTML).
function renderInline(text) {
  const parts = []
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g
  let last = 0
  let match
  let key = 0
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('`')) {
      parts.push(<code key={key++}>{token.slice(1, -1)}</code>)
    } else if (token.startsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    } else {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>)
    }
    last = match.index + token.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

function parseBlocks(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  const isUl = (l) => /^\s*[-*]\s+/.test(l)
  const isOl = (l) => /^\s*\d+[.)]\s+/.test(l)
  const isHead = (l) => /^#{1,3}\s/.test(l)
  const isFence = (l) => l.startsWith('```')
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (isFence(line)) {
      const lang = line.slice(3).trim()
      const code = []
      i++
      while (i < lines.length && !isFence(lines[i])) {
        code.push(lines[i])
        i++
      }
      i++ // closing fence
      blocks.push({ type: 'code', lang, code: code.join('\n') })
      continue
    }

    if (isHead(line)) {
      const level = line.match(/^#+/)[0].length
      blocks.push({ type: 'heading', level, text: line.replace(/^#+\s/, '') })
      i++
      continue
    }

    if (isUl(line) || isOl(line)) {
      const ordered = isOl(line)
      const items = []
      while (i < lines.length && (ordered ? isOl(lines[i]) : isUl(lines[i]))) {
        items.push(lines[i].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/, ''))
        i++
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items })
      continue
    }

    if (line.trim() === '') {
      i++
      continue
    }

    const para = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !isFence(lines[i]) &&
      !isHead(lines[i]) &&
      !isUl(lines[i]) &&
      !isOl(lines[i])
    ) {
      para.push(lines[i])
      i++
    }
    blocks.push({ type: 'p', text: para.join('\n') })
  }
  return blocks
}

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard blocked: ignore.
    }
  }

  return (
    <div className="code-block">
      <div className="code-head">
        <span>{lang || 'code'}</span>
        <button type="button" className="icon-btn small" onClick={copy} aria-label="Copy code">
          {copied ? <IconCheck width={15} height={15} /> : <IconCopy width={15} height={15} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export default function Markdown({ text }) {
  const blocks = parseBlocks(text)
  return (
    <div className="md">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'code':
            return <CodeBlock key={index} lang={block.lang} code={block.code} />
          case 'heading': {
            const Tag = block.level === 1 ? 'h2' : block.level === 2 ? 'h3' : 'h4'
            return <Tag key={index}>{renderInline(block.text)}</Tag>
          }
          case 'ul':
            return (
              <ul key={index}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ul>
            )
          case 'ol':
            return (
              <ol key={index}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ol>
            )
          default:
            return (
              <p key={index}>
                {block.text.split('\n').map((line, j, arr) => (
                  <span key={j}>
                    {renderInline(line)}
                    {j < arr.length - 1 && <br />}
                  </span>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
}
