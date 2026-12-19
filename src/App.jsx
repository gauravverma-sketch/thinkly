import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import markUrl from './assets/thinkly-mark.webp'
import AuthScreen from './components/AuthScreen.jsx'
import Composer from './components/Composer.jsx'
import Message from './components/Message.jsx'
import Sidebar from './components/Sidebar.jsx'
import Splash from './components/Splash.jsx'
import { IconChevron, IconEdit, IconMenu } from './components/Icons.jsx'
import { sendChat } from './lib/api.js'
import { loadConversations, makeTitle, newId, saveConversations } from './lib/store.js'

const MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Balanced', hint: 'Sonnet 5.5' },
  { id: 'claude-opus-5-5', label: 'Most capable', hint: 'Opus 5.5' },
  { id: 'claude-haiku-5-5', label: 'Quick', hint: 'Haiku 5.5' },
]

const SUGGESTIONS = [
  'Ek business idea ko 5 steps mein plan karo',
  'Is text ko professional email mein likho',
  'Ek simple Python script likho jo CSV padhe',
  'Blockchain ko 5 saal ke bachche ko samjhao',
]

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  // Session lives in memory only: the login screen shows on every app open.
  const [user, setUser] = useState(null)
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [model, setModel] = useState(MODELS[0].id)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const scrollRef = useRef(null)

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  )

  // Save per account, only while someone is logged in.
  useEffect(() => {
    if (user) saveConversations(user.email, conversations)
  }, [conversations, user])

  // Jump to the newest message (instant, to keep scrolling light on phones).
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active?.messages.length, sending])

  const onSplashDone = useCallback(() => setShowSplash(false), [])

  function handleAuthed(account) {
    setConversations(loadConversations(account.email))
    setActiveId(null)
    setError('')
    setUser(account)
  }

  function handleSignOut() {
    setUser(null)
    setConversations([])
    setActiveId(null)
    setInput('')
    setError('')
    setSidebarOpen(false)
  }

  function newChat() {
    setActiveId(null)
    setInput('')
    setError('')
    setSidebarOpen(false)
  }

  function selectChat(id) {
    setActiveId(id)
    setError('')
    setSidebarOpen(false)
  }

  function deleteChat(id) {
    if (!window.confirm('Ye chat delete karni hai?')) return
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeId === id) setActiveId(null)
  }

  async function send(text) {
    const content = (text ?? input).trim()
    if (!content || sending) return

    const userMsg = { id: newId(), role: 'user', content }
    let convId = activeId
    const base = conversations
    let conv = convId ? base.find((c) => c.id === convId) : null

    if (!conv) {
      conv = { id: newId(), title: makeTitle(content), updatedAt: Date.now(), model, messages: [] }
      convId = conv.id
    }

    const nextMessages = [...conv.messages, userMsg]
    const updated = { ...conv, messages: nextMessages, updatedAt: Date.now(), model }
    setConversations([updated, ...base.filter((c) => c.id !== convId)])
    setActiveId(convId)
    setInput('')
    requestReply(convId, nextMessages)
  }

  // Asks the server for a reply and appends it to the conversation.
  async function requestReply(convId, messages) {
    setError('')
    setSending(true)
    try {
      const reply = await sendChat(
        model,
        messages.map(({ role, content }) => ({ role, content })),
      )
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: [...c.messages, { id: newId(), role: 'assistant', content: reply }],
                updatedAt: Date.now(),
              }
            : c,
        ),
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const currentModel = MODELS.find((m) => m.id === model) ?? MODELS[0]

  return (
    <>
      {showSplash && <Splash onDone={onSplashDone} />}

      {!user ? (
        <AuthScreen onAuthed={handleAuthed} />
      ) : (
        <div className="shell">
          <Sidebar
            conversations={conversations}
            activeId={activeId}
            query={query}
            onQuery={setQuery}
            onNew={newChat}
            onSelect={selectChat}
            onDelete={deleteChat}
            user={user}
            onSignOut={handleSignOut}
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />

          <div className="main">
            <header className="topbar glass">
              <div className="topbar-left">
                <button
                  type="button"
                  className="icon-btn menu-toggle"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open sidebar"
                >
                  <IconMenu />
                </button>
                <label className="model-picker">
                  <select value={model} onChange={(e) => setModel(e.target.value)} aria-label="Choose model">
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} · {m.hint}
                      </option>
                    ))}
                  </select>
                  <span className="model-label">
                    {currentModel.label}
                    <IconChevron />
                  </span>
                </label>
              </div>
              <button type="button" className="icon-btn" onClick={newChat} aria-label="New chat">
                <IconEdit />
              </button>
            </header>

            <div className="scroll" ref={scrollRef}>
              {!active || active.messages.length === 0 ? (
                <div className="empty-state">
                  <div className="hero-orb glass">
                    <img src={markUrl} alt="" className="hero-mark" draggable="false" />
                  </div>
                  <h1>
                    {greeting()}, {user.name.split(' ')[0]}
                  </h1>
                  <p>Aaj main aapki kis tarah madad kar sakta hoon?</p>
                  <div className="suggestions">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" className="suggestion glass" onClick={() => send(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="thread">
                  {active.messages.map((m) => (
                    <Message key={m.id} message={m} />
                  ))}
                  {sending && (
                    <div className="msg msg-assistant">
                      <img src={markUrl} alt="" className="avatar" draggable="false" />
                      <div className="typing" aria-label="Thinkly is typing">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="error" role="alert">
                  <span>{error}</span>
                  <button
                    type="button"
                    className="retry"
                    onClick={() => active && requestReply(active.id, active.messages)}
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>

            <Composer value={input} onChange={setInput} onSend={() => send()} disabled={sending} />
          </div>
        </div>
      )}
    </>
  )
}
