import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import markUrl from './assets/thinkly-mark.webp'
import AuthModal from './components/AuthModal.jsx'
import Composer from './components/Composer.jsx'
import Message from './components/Message.jsx'
import PlansModal from './components/PlansModal.jsx'
import Sidebar from './components/Sidebar.jsx'
import Splash from './components/Splash.jsx'
import { IconChevron, IconEdit, IconMenu, IconMoon, IconSun } from './components/Icons.jsx'
import {
  createImage,
  fetchMe,
  getToken,
  logoutOnServer,
  sendChat,
  setToken,
} from './lib/api.js'
import { makeTitle, newId, loadConversations, saveConversations } from './lib/store.js'

const MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Balanced', hint: 'Sonnet 5.5' },
  { id: 'claude-opus-5-5', label: 'Most capable', hint: 'Opus 5.5' },
  { id: 'claude-haiku-5-5', label: 'Quick', hint: 'Haiku 5.5' },
]

const THEME_KEY = 'thinkly-theme'

const SUGGESTIONS = [
  { text: 'Plan a business idea in 5 steps' },
  { text: 'Rewrite this text as a professional email' },
  { text: 'Write a simple Python script that reads a CSV' },
  { text: 'A gold lotus on cream paper, soft light', image: true },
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
  // 'checking' while we look for a saved session, 'out' shows the login screen, 'in' shows the app.
  const [authStatus, setAuthStatus] = useState('checking')
  const [authNotice, setAuthNotice] = useState('')
  const [me, setMe] = useState(null) // { user, account }
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [model, setModel] = useState(MODELS[0].id)
  const [input, setInput] = useState('')
  const [imageMode, setImageMode] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(null)
  const [query, setQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [plansOpen, setPlansOpen] = useState(false)
  const scrollRef = useRef(null)

  const user = me?.user
  const account = me?.account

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

  // On open: if a saved session exists, check it with the server. Otherwise show the login screen.
  useEffect(() => {
    let cancelled = false
    async function checkSession() {
      if (!getToken()) {
        setAuthStatus('out')
        return
      }
      try {
        const data = await fetchMe()
        if (cancelled) return
        startSession(data)
      } catch (err) {
        if (cancelled) return
        if (err.status === 401) {
          setToken(null)
          setAuthNotice('Your session has ended. Please log in again.')
        } else {
          setAuthNotice(err.message)
        }
        setAuthStatus('out')
      }
    }
    checkSession()
    return () => {
      cancelled = true
    }
  }, [])

  // Save this user's chats on this device. Chats and user change together, so they never mix.
  useEffect(() => {
    if (me) saveConversations(me.user.id, conversations)
  }, [conversations, me])

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active?.messages.length, sending])

  const onSplashDone = useCallback(() => setShowSplash(false), [])

  function startSession(data) {
    setConversations(loadConversations(data.user.id))
    setActiveId(null)
    setInput('')
    setError('')
    setRetry(null)
    setMe({ user: data.user, account: data.account })
    setAuthStatus('in')
    setAuthNotice('')
  }

  function endSession(notice = '') {
    setMe(null)
    setConversations([])
    setActiveId(null)
    setInput('')
    setError('')
    setRetry(null)
    setPlansOpen(false)
    setSidebarOpen(false)
    setAuthNotice(notice)
    setAuthStatus('out')
  }

  async function handleSignOut() {
    await logoutOnServer().catch(() => {})
    setToken(null)
    endSession()
  }

  function handleApiError(err) {
    if (err.code === 'auth') {
      setToken(null)
      endSession('Your session has ended. Please log in again.')
      return
    }
    setError(err.message)
    if (err.code === 'limit') setPlansOpen(true)
  }

  function newChat() {
    setActiveId(null)
    setInput('')
    setError('')
    setRetry(null)
    setSidebarOpen(false)
  }

  function selectChat(id) {
    setActiveId(id)
    setError('')
    setRetry(null)
    setSidebarOpen(false)
  }

  function deleteChat(id) {
    if (!window.confirm('Delete this chat?')) return
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeId === id) setActiveId(null)
  }

  // Adds a message to a conversation (creating the conversation if needed) and returns its id.
  function appendUserMessage(content, extra = {}) {
    const userMsg = { id: newId(), role: 'user', content, ...extra }
    const existing = activeId ? conversations.find((c) => c.id === activeId) : null
    const conv = existing ?? { id: newId(), title: makeTitle(content), messages: [], model }
    const nextMessages = [...conv.messages, userMsg]
    const updated = { ...conv, messages: nextMessages, updatedAt: Date.now(), model }
    setConversations((prev) => [updated, ...prev.filter((c) => c.id !== conv.id)])
    setActiveId(conv.id)
    setInput('')
    return { convId: conv.id, nextMessages }
  }

  function addAssistantMessage(convId, message) {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, messages: [...c.messages, { id: newId(), role: 'assistant', ...message }], updatedAt: Date.now() }
          : c,
      ),
    )
  }

  // asImage defaults to the composer's image toggle; suggestion chips pass it explicitly.
  async function send(text, asImage = imageMode) {
    const content = (text ?? input).trim()
    if (!content || sending) return
    if (asImage) {
      await runImage(content)
      return
    }
    const { convId, nextMessages } = appendUserMessage(content)
    requestReply(convId, nextMessages)
  }

  // Asks the server for a text reply. Only messages with text are sent to the model.
  async function requestReply(convId, messages) {
    setError('')
    setRetry(null)
    setSending(true)
    try {
      const res = await sendChat(
        model,
        messages.filter((m) => m.content).map(({ role, content }) => ({ role, content })),
      )
      addAssistantMessage(convId, { content: res.text })
      setMe((prev) => (prev ? { ...prev, account: res.account } : prev))
    } catch (err) {
      handleApiError(err)
      if (err.code !== 'auth') setRetry(() => () => requestReply(convId, messages))
    } finally {
      setSending(false)
    }
  }

  async function runImage(prompt) {
    const { convId } = appendUserMessage(prompt, { kind: 'image' })
    await createImageFor(convId, prompt)
  }

  async function createImageFor(convId, prompt) {
    setError('')
    setRetry(null)
    setSending(true)
    try {
      const res = await createImage(prompt)
      addAssistantMessage(convId, { content: '', image: res.url, prompt })
      setMe((prev) => (prev ? { ...prev, account: res.account } : prev))
    } catch (err) {
      handleApiError(err)
      if (err.code !== 'auth' && err.code !== 'limit') setRetry(() => () => createImageFor(convId, prompt))
    } finally {
      setSending(false)
    }
  }

  function useSuggestion(s) {
    if (s.image) setImageMode(true)
    send(s.text, Boolean(s.image))
  }

  function handlePlansChanged(res) {
    setMe((prev) => (prev ? { ...prev, user: res.user, account: res.account } : prev))
  }

  const currentModel = MODELS.find((m) => m.id === model) ?? MODELS[0]
  const firstName = user?.name?.split(' ')[0] ?? ''
  const showApp = authStatus === 'in' && !showSplash

  return (
    <>
      {showSplash && <Splash onDone={onSplashDone} />}

      {showApp && (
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
            account={account}
            onPlans={() => setPlansOpen(true)}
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
                      <button key={s.text} type="button" className="suggestion glass" onClick={() => useSuggestion(s)}>
                        {s.image && <span className="suggestion-tag">Image</span>}
                        {s.text}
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
                      <div className="typing" aria-label={imageMode ? 'Creating image' : 'Thinkly is typing'}>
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
                  {retry && (
                    <button type="button" className="retry" onClick={() => retry()}>
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            <Composer
              value={input}
              onChange={setInput}
              onSend={() => send()}
              disabled={sending}
              imageMode={imageMode}
              onToggleImage={() => setImageMode((v) => !v)}
            />
          </div>
        </div>
      )}

      {authStatus === 'out' && !showSplash && (
        <AuthModal
          notice={authNotice}
          onSignedIn={(data) => {
            setToken(data.token)
            startSession(data)
          }}
        />
      )}

      {plansOpen && user && (
        <PlansModal
          currentPlan={account.plan}
          isGuest={Boolean(user.guest)}
          onChanged={handlePlansChanged}
          onClose={() => setPlansOpen(false)}
        />
      )}
    </>
  )
}
