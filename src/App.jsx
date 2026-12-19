import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import markUrl from './assets/thinkly-mark.webp'
import AuthModal from './components/AuthModal.jsx'
import Composer from './components/Composer.jsx'
import Message from './components/Message.jsx'
import PlansModal from './components/PlansModal.jsx'
import Sidebar from './components/Sidebar.jsx'
import Splash from './components/Splash.jsx'
import { IconChevron, IconEdit, IconMenu, IconMoon, IconSun } from './components/Icons.jsx'
import { sendChat } from './lib/api.js'
import { GUEST, clearSession, getSession, saveSession } from './lib/auth.js'
import { PLANS, canSendMessage, countMessage, getPlan } from './lib/plans.js'
import { loadConversations, makeTitle, newId, saveConversations } from './lib/store.js'

const MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Balanced', hint: 'Sonnet 5.5' },
  { id: 'claude-opus-5-5', label: 'Most capable', hint: 'Opus 5.5' },
  { id: 'claude-haiku-5-5', label: 'Quick', hint: 'Haiku 5.5' },
]

const THEME_KEY = 'thinkly-theme'

const SUGGESTIONS = [
  'Plan a business idea in 5 steps',
  'Rewrite this text as a professional email',
  'Write a simple Python script that reads a CSV',
  'Explain blockchain to a 5-year-old',
]

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  // The theme is already set on <html> by the script in index.html (no flash on open).
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  // No login popup on open: the app starts as a guest (or the last account used).
  const [identity, setIdentity] = useState(() => getSession() ?? GUEST)
  const [plan, setPlanState] = useState(() => getPlan((getSession() ?? GUEST).key))
  const [conversations, setConversations] = useState(() => loadConversations((getSession() ?? GUEST).key))
  const [activeId, setActiveId] = useState(null)
  const [model, setModel] = useState(MODELS[0].id)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [plansOpen, setPlansOpen] = useState(false)
  const scrollRef = useRef(null)

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Storage blocked: the theme still works for this session.
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#14130f' : '#f5efe3',
    )
  }, [theme])

  // Save conversations per identity (guest or account) on this device.
  useEffect(() => {
    saveConversations(identity.key, conversations)
  }, [conversations, identity])

  useEffect(() => {
    saveSession(identity)
  }, [identity])

  // Keep the newest message in view (instant scroll keeps the app light).
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active?.messages.length, sending])

  const onSplashDone = useCallback(() => setShowSplash(false), [])

  // Switch to another identity: load its own chats and plan.
  function switchIdentity(next) {
    setConversations(loadConversations(next.key))
    setPlanState(getPlan(next.key))
    setIdentity(next)
    setActiveId(null)
    setInput('')
    setError('')
    setSidebarOpen(false)
  }

  function handleAuthed(account) {
    setAuthOpen(false)
    switchIdentity(account)
  }

  function handleSignOut() {
    clearSession()
    switchIdentity(GUEST)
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
    if (!window.confirm('Delete this chat?')) return
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeId === id) setActiveId(null)
  }

  async function send(text) {
    const content = (text ?? input).trim()
    if (!content || sending) return

    if (!canSendMessage(identity.key)) {
      setError(`You have reached today's limit on the ${PLANS[plan].name} plan. Upgrade in Plans.`)
      setPlansOpen(true)
      return
    }
    countMessage(identity.key)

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
  const firstName = identity.name.split(' ')[0]

  return (
    <>
      {showSplash && <Splash onDone={onSplashDone} />}

      <div className="shell">
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          query={query}
          onQuery={setQuery}
          onNew={newChat}
          onSelect={selectChat}
          onDelete={deleteChat}
          identity={identity}
          plan={plan}
          onLogin={() => setAuthOpen(true)}
          onSignOut={handleSignOut}
          onPlans={() => setPlansOpen(true)}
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
            <div className="topbar-right">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              >
                {theme === 'dark' ? <IconSun /> : <IconMoon />}
              </button>
              <button type="button" className="icon-btn" onClick={newChat} aria-label="New chat">
                <IconEdit />
              </button>
            </div>
          </header>

          <div className="scroll" ref={scrollRef}>
            {!active || active.messages.length === 0 ? (
              <div className="empty-state">
                <div className="hero-orb glass">
                  <img src={markUrl} alt="" className="hero-mark" draggable="false" />
                </div>
                <h1>
                  {greeting()}, {firstName}
                </h1>
                <p>How can I help you today?</p>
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
                {!error.includes('limit') && (
                  <button
                    type="button"
                    className="retry"
                    onClick={() => active && requestReply(active.id, active.messages)}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          <Composer value={input} onChange={setInput} onSend={() => send()} disabled={sending} />
        </div>
      </div>

      {authOpen && <AuthModal onAuthed={handleAuthed} onClose={() => setAuthOpen(false)} />}

      {plansOpen && (
        <PlansModal
          identity={identity}
          currentPlan={plan}
          onPlanChanged={setPlanState}
          onLogin={() => {
            setPlansOpen(false)
            setAuthOpen(true)
          }}
          onClose={() => setPlansOpen(false)}
        />
      )}
    </>
  )
}
