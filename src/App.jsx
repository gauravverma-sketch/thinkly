import { useEffect, useState } from 'react'

const STORAGE_KEY = 'thinkly-thoughts'
const TAGS = ['Idea', 'Task', 'Question', 'Insight']

function loadThoughts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

export default function App() {
  const [thoughts, setThoughts] = useState(loadThoughts)
  const [text, setText] = useState('')
  const [tag, setTag] = useState(TAGS[0])
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(thoughts))
  }, [thoughts])

  function addThought(e) {
    e.preventDefault()
    const clean = text.trim()
    if (!clean) return
    setThoughts((prev) => [
      { id: crypto.randomUUID(), text: clean, tag, createdAt: Date.now() },
      ...prev,
    ])
    setText('')
  }

  function removeThought(id) {
    setThoughts((prev) => prev.filter((t) => t.id !== id))
  }

  const visible = filter === 'All' ? thoughts : thoughts.filter((t) => t.tag === filter)

  return (
    <div className="app">
      <div className="blob blob-a" />
      <div className="blob blob-b" />
      <div className="blob blob-c" />

      {/* Shared SVG filter that bends the backdrop for the liquid effect (Chromium) */}
      <svg width="0" height="0" className="svg-defs" aria-hidden="true">
        <filter id="thinkly-liquid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.018" numOctaves="2" seed="7" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
          <feDisplacementMap in="SourceGraphic" in2="softNoise" scale="24" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <header className="glass liquid nav">
        <div className="logo">
          Thinkly<span>.</span>
        </div>
        <span className="count">{thoughts.length} saved</span>
      </header>

      <main className="content">
        <section className="hero">
          <h1>
            Think clearly. <span>Capture everything.</span>
          </h1>
          <p>Ideas, tasks and questions, all in one calm place.</p>
        </section>

        <form className="glass liquid composer" onSubmit={addThought}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What's on your mind?"
            rows={3}
            aria-label="New thought"
          />
          <div className="composer-bar">
            <div className="chips" role="radiogroup" aria-label="Tag">
              {TAGS.map((t) => (
                <button
                  type="button"
                  key={t}
                  className={`chip ${tag === t ? 'active' : ''}`}
                  onClick={() => setTag(t)}
                  aria-pressed={tag === t}
                >
                  {t}
                </button>
              ))}
            </div>
            <button type="submit" className="glass-btn primary" disabled={!text.trim()}>
              Save thought
            </button>
          </div>
        </form>

        <div className="filters">
          {['All', ...TAGS].map((f) => (
            <button
              type="button"
              key={f}
              className={`chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <ul className="list">
          {visible.length === 0 && (
            <li className="glass empty">No thoughts here yet. Start by writing one above.</li>
          )}
          {visible.map((t) => (
            <li key={t.id} className="glass card">
              <span className={`tag tag-${t.tag.toLowerCase()}`}>{t.tag}</span>
              <p>{t.text}</p>
              <div className="card-foot">
                <time dateTime={new Date(t.createdAt).toISOString()}>
                  {new Date(t.createdAt).toLocaleString()}
                </time>
                <button type="button" className="glass-btn small" onClick={() => removeThought(t.id)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
