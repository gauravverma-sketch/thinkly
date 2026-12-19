import { useState } from 'react'
import { signIn, signUp } from '../lib/auth.js'
import { IconClose } from './Icons.jsx'

// Optional login. The app never opens this on its own: it is opened only from the sidebar.
export default function AuthModal({ onAuthed, onClose }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function switchMode(next) {
    setMode(next)
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const identity =
        mode === 'login'
          ? await signIn({ contact, password })
          : await signUp({ name, contact, password })
      onAuthed(identity)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal glass auth-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <IconClose width={18} height={18} />
        </button>

        <h2 className="modal-title">{mode === 'login' ? 'Welcome back' : 'Account banayein'}</h2>
        <p className="modal-sub">Email ya phone number se login karein. Login ke bina bhi guest ke roop mein chal sakte hain.</p>

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Sign up
          </button>
        </div>

        <form className="auth-form" onSubmit={submit} key={mode}>
          {mode === 'signup' && (
            <label className="field">
              <span>Naam</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label className="field">
            <span>Email ya phone number</span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="name@email.com ya 9876543210"
              autoComplete="username"
              inputMode="email"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </label>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Ruko…' : mode === 'login' ? 'Log in' : 'Account banayein'}
          </button>
        </form>

        <button type="button" className="btn-ghost" onClick={onClose}>
          Guest ke roop mein jaari rakhein
        </button>
      </div>
    </div>
  )
}
