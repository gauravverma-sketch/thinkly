// Accounts are stored on this device (localStorage). Each account signs in with
// an email or a phone number. Without login, the app runs as a Guest.
// Note: accounts that work across devices need a server-side database.
const USERS_KEY = 'thinkly-users-v2'
const SESSION_KEY = 'thinkly-session-v2'
const encoder = new TextEncoder()

export const GUEST = { type: 'guest', key: 'guest', name: 'Guest' }

function b64(bytes) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromB64(str) {
  return Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
}

// Uses PBKDF2 on secure contexts (https, localhost, Android app).
// Plain http on a LAN IP is not secure, so a lighter salted hash is used there.
async function hashPassword(password, salt) {
  if (globalThis.crypto?.subtle) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      key,
      256,
    )
    return b64(new Uint8Array(bits))
  }
  let h = 5381
  const data = [...salt, ...encoder.encode(password)]
  for (let round = 0; round < 2000; round++) {
    for (const b of data) h = ((h << 5) + h + b) >>> 0
  }
  return `fallback-${h.toString(16)}`
}

// Accepts an email or a phone number. Indian 10-digit numbers get the 91 country code.
export function parseContact(raw) {
  const v = raw.trim()
  if (v.includes('@')) {
    const email = v.toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Sahi email likhein.')
    return { kind: 'email', value: email, display: email }
  }
  const digits = v.replace(/[\s()-]/g, '').replace(/^\+/, '')
  if (!/^\d{10,15}$/.test(digits)) throw new Error('Sahi email ya phone number likhein.')
  const value = digits.length === 10 ? `91${digits}` : digits
  return { kind: 'phone', value, display: `+${value}` }
}

function readUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) ?? []
  } catch {
    return []
  }
}

function writeUsers(list) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(list))
  } catch {
    throw new Error('Could not save the account. Please check device storage.')
  }
}

function identityOf(user) {
  return {
    type: 'account',
    key: `${user.kind}:${user.value}`,
    name: user.name,
    contact: user.display,
  }
}

export async function signUp({ name, contact, password }) {
  if (!name.trim()) throw new Error('Please enter your name.')
  const parsed = parseContact(contact)
  if (password.length < 6) throw new Error('Password must be at least 6 characters.')

  const users = readUsers()
  if (users.some((u) => u.kind === parsed.kind && u.value === parsed.value)) {
    throw new Error('An account with this email or phone already exists. Please log in.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const user = {
    name: name.trim(),
    kind: parsed.kind,
    value: parsed.value,
    display: parsed.display,
    salt: b64(salt),
    hash: await hashPassword(password, salt),
  }
  writeUsers([...users, user])
  return identityOf(user)
}

export async function signIn({ contact, password }) {
  const parsed = parseContact(contact)
  const user = readUsers().find((u) => u.kind === parsed.kind && u.value === parsed.value)
  if (!user) throw new Error('No account found. Please sign up first.')

  const hash = await hashPassword(password, fromB64(user.salt))
  if (hash !== user.hash) throw new Error('Incorrect password.')
  return identityOf(user)
}

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY))
    return s?.key ? s : null
  } catch {
    return null
  }
}

export function saveSession(identity) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(identity))
  } catch {
    // Storage blocked: session will only last for this open.
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}
