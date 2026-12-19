// Local accounts stored on this device. A session lives in memory only,
// so the login screen appears every time the app is opened.
// Note: real cloud accounts (log in from any device) need a server-side database.
const USERS_KEY = 'thinkly-users-v1'
const encoder = new TextEncoder()

function b64(bytes) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromB64(str) {
  return Uint8Array.from(atob(str), (c) => c.charCodeAt(0))
}

// Uses PBKDF2 when available (secure contexts: https or localhost).
// Plain http on a LAN IP is not a secure context, so a lighter salted hash is used there.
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
    throw new Error('Device par account save nahi ho paya. Storage check karein.')
  }
}

export async function signUp({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase()
  if (!name.trim()) throw new Error('Apna naam likhein.')
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new Error('Sahi email likhein.')
  if (password.length < 6) throw new Error('Password kam se kam 6 characters ka ho.')

  const users = readUsers()
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Is email se account pehle se hai. Log in karein.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const user = {
    name: name.trim(),
    email: cleanEmail,
    salt: b64(salt),
    hash: await hashPassword(password, salt),
  }
  writeUsers([...users, user])
  return { name: user.name, email: user.email }
}

export async function signIn({ email, password }) {
  const cleanEmail = email.trim().toLowerCase()
  const user = readUsers().find((u) => u.email === cleanEmail)
  if (!user) throw new Error('Account nahi mila. Pehle sign up karein.')

  const hash = await hashPassword(password, fromB64(user.salt))
  if (hash !== user.hash) throw new Error('Password galat hai.')
  return { name: user.name, email: user.email }
}
