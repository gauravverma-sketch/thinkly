import { useEffect, useState } from 'react'
import logoUrl from '../assets/thinkly-logo.webp'
import { guestLogin, requestCode, verifyCode } from '../lib/api.js'

// The login screen. It cannot be closed: a user must log in or create a free account
// before using the app. Every login needs a one-time code (OTP), sent by email or SMS.
export default function AuthModal({ onSignedIn, notice }) {
  const [mode, setMode] = useState('login')
  const [step, setStep] = useState('contact')
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState(notice ?? '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  function switchMode(next) {
    setMode(next)
    setStep('contact')
    setCode('')
    setError('')
  }

  async function continueAsGuest() {
    setError('')
    setBusy(true)
    try {
      const res = await guestLogin()
      onSignedIn(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function sendCode(e) {
    e?.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await requestCode({ contact, mode, name })
      setSentTo(res.contact)
      setCooldown(res.resendInSeconds)
      setCode('')
      setStep('code')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function verify(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await verifyCode({ contact, mode, code })
      onSignedIn(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const isSignup = mode === 'signup'

  return (
    <div className="modal-backdrop">
      <div className="modal glass auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div className="auth-head">
          <img src={logoUrl} alt="Thinkly" className="auth-logo" draggable="false" />
          <h2 id="auth-title" className="modal-title">
            {isSignup ? 'Create your free account' : 'Log in to Thinkly'}
          </h2>
          <p className="modal-sub">
            {step === 'contact'
              ? 'We will send a 6-digit code to your email or phone. No password needed.'
              : `Enter the 6-digit code sent to ${sentTo}.`}
          </p>
        </div>

        {step === 'contact' && (
          <>
            <div className="guest-cta">
              <button type="button" className="btn-primary" disabled={busy} onClick={continueAsGuest}>
                {busy ? 'Please wait…' : 'Continue as free guest'}
              </button>
              <p>No login needed. Free accounts get 15 chats and 3 image creations per day.</p>
            </div>

            <div className="divider" role="separator">
              <span>or log in with email or phone</span>
            </div>

            <div className="tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={!isSignup}
                className={`tab ${!isSignup ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Log in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignup}
                className={`tab ${isSignup ? 'active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Sign up free
              </button>
            </div>

            <form className="auth-form" onSubmit={sendCode}>
              {isSignup && (
                <label className="field">
                  <span>Name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
                </label>
              )}
              <label className="field">
                <span>Email or phone number</span>
                <input
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="name@email.com or 9876543210"
                  autoComplete="username"
                  inputMode="email"
                  required
                />
              </label>
              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Sending code…' : 'Send code'}
              </button>
            </form>
          </>
        )}

        {step === 'code' && (
          <form className="auth-form" onSubmit={verify}>
            <label className="field">
              <span>6-digit code</span>
              <input
                className="otp-input"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                required
              />
            </label>
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Verify and continue'}
            </button>
            <div className="code-actions">
              <button
                type="button"
                className="link-btn"
                disabled={cooldown > 0 || busy}
                onClick={() => sendCode()}
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </button>
              <button type="button" className="link-btn" onClick={() => switchMode(mode)}>
                Change email or phone
              </button>
            </div>
          </form>
        )}

        <p className="auth-foot">Logging in or signing up with email or phone needs a 6-digit code.</p>
      </div>
    </div>
  )
}
