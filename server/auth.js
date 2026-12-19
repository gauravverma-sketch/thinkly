// Accounts use login codes (OTP) only: no passwords. Codes are hashed, expire,
// and have attempt and resend limits. Sessions are random tokens stored as hashes.
import crypto from 'node:crypto'
import { HttpError } from './errors.js'
import { sendCode } from './otp-sender.js'
import { db, save, prune } from './store.js'
import { todayKey } from './limits.js'

const CODE_TTL_MS = 5 * 60 * 1000
const RESEND_MS = 30 * 1000
const SEND_WINDOW_MS = 15 * 60 * 1000
const MAX_SENDS_PER_WINDOW = 5
const MAX_ATTEMPTS = 5
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')

// Accepts an email or a phone number. A 10-digit number is treated as India (+91).
export function normalizeContact(raw) {
  const value = String(raw ?? '').trim()
  if (value.includes('@')) {
    const email = value.toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
    return { type: 'email', value: email }
  }
  let digits = value.replace(/[\s()-]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  if (!/^\d+$/.test(digits)) return null
  if (digits.length === 10) digits = `91${digits}`
  if (digits.length < 8 || digits.length > 15) return null
  return { type: 'phone', value: `+${digits}` }
}

function maskContact(c) {
  if (c.type === 'email') {
    const [name, domain] = c.value.split('@')
    return `${name.slice(0, 2)}***@${domain}`
  }
  return `****${c.value.slice(-4)}`
}

const findUser = (value) => Object.values(db.users).find((u) => u.contact?.value === value)

const hashCode = (contactValue, code) =>
  crypto.createHmac('sha256', db.secret).update(`${contactValue}:${code}`).digest('hex')

export function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    guest: Boolean(u.guest),
    contact: u.contact?.value ?? null,
    contactType: u.contact?.type ?? null,
    plan: u.plan,
  }
}

// Free guest account: no OTP, just a device account with the free limits.
// One network can create only a few guest accounts per day, so the limits cannot be bypassed easily.
const GUEST_PER_IP_PER_DAY = 10

export function createGuest(ip) {
  const key = `guest|${ip}|${todayKey()}`
  db.usage[key] ??= { chats: 0, images: 0 }
  const used = db.usage[key].chats
  if (used >= GUEST_PER_IP_PER_DAY) {
    throw new HttpError(429, 'Too many guest accounts were created from this network today. Log in with your email or phone instead.', 'too_many')
  }
  db.usage[key].chats = used + 1
  const user = {
    id: crypto.randomUUID(),
    name: 'Guest',
    guest: true,
    contact: null,
    plan: 'free',
    createdAt: new Date().toISOString(),
  }
  db.users[user.id] = user
  const token = crypto.randomBytes(32).toString('base64url')
  db.sessions[sha256(token)] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS }
  save()
  return { token, user: publicUser(user) }
}

export async function requestCode({ contact: raw, mode, name }) {
  const contact = normalizeContact(raw)
  if (!contact) throw new HttpError(400, 'Enter a valid email address or phone number.', 'invalid_contact')
  if (mode !== 'login' && mode !== 'signup') throw new HttpError(400, 'Invalid request.')

  const existing = findUser(contact.value)
  let cleanName = ''
  if (mode === 'login' && !existing) {
    throw new HttpError(404, 'No account found for this email or phone. Create a free account first.', 'no_account')
  }
  if (mode === 'signup') {
    if (existing) throw new HttpError(409, 'An account already exists for this contact. Log in instead.', 'exists')
    cleanName = String(name ?? '').trim()
    if (cleanName.length < 2 || cleanName.length > 60) throw new HttpError(400, 'Enter your name (2 to 60 characters).')
  }

  const now = Date.now()
  prune(todayKey())
  const prev = db.otps[contact.value]
  if (prev && now - prev.sentAt < RESEND_MS) {
    const wait = Math.ceil((RESEND_MS - (now - prev.sentAt)) / 1000)
    throw new HttpError(429, `Please wait ${wait} seconds before asking for a new code.`, 'cooldown')
  }
  const inWindow = prev && now - prev.windowStart < SEND_WINDOW_MS
  const windowStart = inWindow ? prev.windowStart : now
  const sends = inWindow ? prev.sends : 0
  if (sends >= MAX_SENDS_PER_WINDOW) {
    throw new HttpError(429, 'Too many codes requested. Try again after 15 minutes.', 'too_many')
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
  db.otps[contact.value] = {
    hash: hashCode(contact.value, code),
    mode,
    name: cleanName,
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    sentAt: now,
    windowStart,
    sends: sends + 1,
  }
  save()

  try {
    await sendCode(contact, code)
  } catch (err) {
    console.error('Could not send login code:', err.message)
    throw new HttpError(502, 'We could not send the code right now. Please try again in a minute.', 'send_failed')
  }
  return { sent: true, contact: maskContact(contact), resendInSeconds: RESEND_MS / 1000, expiresInSeconds: CODE_TTL_MS / 1000 }
}

export function verifyCode({ contact: raw, code, mode }) {
  const contact = normalizeContact(raw)
  if (!contact) throw new HttpError(400, 'Enter a valid email address or phone number.', 'invalid_contact')
  const rec = db.otps[contact.value]
  if (!rec || rec.mode !== mode) throw new HttpError(400, 'Request a new code first.', 'no_code')
  if (Date.now() > rec.expiresAt) {
    delete db.otps[contact.value]
    save()
    throw new HttpError(400, 'This code has expired. Request a new one.', 'expired')
  }
  if (rec.attempts >= MAX_ATTEMPTS) {
    delete db.otps[contact.value]
    save()
    throw new HttpError(429, 'Too many wrong attempts. Request a new code.', 'too_many_attempts')
  }

  const given = Buffer.from(hashCode(contact.value, String(code ?? '').trim()), 'hex')
  const expected = Buffer.from(rec.hash, 'hex')
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    rec.attempts += 1
    save()
    const left = MAX_ATTEMPTS - rec.attempts
    throw new HttpError(400, `Wrong code. ${left} attempt${left === 1 ? '' : 's'} left.`, 'wrong_code')
  }

  delete db.otps[contact.value]
  let user = findUser(contact.value)
  if (mode === 'signup') {
    if (user) throw new HttpError(409, 'An account already exists for this contact. Log in instead.', 'exists')
    user = {
      id: crypto.randomUUID(),
      name: rec.name,
      contact,
      plan: 'free',
      createdAt: new Date().toISOString(),
    }
    db.users[user.id] = user
  }
  if (!user) throw new HttpError(404, 'No account found for this email or phone.', 'no_account')

  const token = crypto.randomBytes(32).toString('base64url')
  db.sessions[sha256(token)] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS }
  save()
  return { token, user: publicUser(user) }
}

export function userFromToken(token) {
  if (!token) return null
  const key = sha256(token)
  const session = db.sessions[key]
  if (!session) return null
  if (session.expiresAt < Date.now()) {
    delete db.sessions[key]
    save()
    return null
  }
  return db.users[session.userId] ?? null
}

export function revokeToken(token) {
  if (!token) return
  delete db.sessions[sha256(token)]
  save()
}

export function requireAuth(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  const user = userFromToken(token)
  if (!user) return res.status(401).json({ error: 'Please log in to continue.', code: 'auth' })
  req.user = user
  req.token = token
  next()
}
