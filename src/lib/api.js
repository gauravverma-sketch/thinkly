// Talks to the Thinkly server (server/index.js).
// In the Android app the page is loaded from the device, so the server needs an absolute URL:
// VITE_API_BASE is set from the GitHub variable API_BASE_URL when the APK is built.
export const API_BASE = import.meta.env.VITE_API_BASE ?? ''
const TOKEN_KEY = 'thinkly-token'
const TIMEOUT_MS = 60000
const AUTH_TIMEOUT_MS = 20000
const IMAGE_TIMEOUT_MS = 150000

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage blocked: the user will simply be asked to log in again next time.
  }
}

export const mediaUrl = (path) => `${API_BASE}${path}`

const isInstalledApp = () => Boolean(window.Capacitor?.isNativePlatform?.())

async function request(path, { method = 'GET', body, auth = true, timeout = TIMEOUT_MS } = {}) {
  if (!API_BASE && isInstalledApp()) {
    throw new Error(
      'The installed app is not connected to the Thinkly server yet. Set API_BASE_URL in GitHub and rebuild the app.',
    )
  }

  const headers = { 'content-type': 'application/json' }
  const token = getToken()
  if (auth && token) headers.authorization = `Bearer ${token}`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The server took too long to reply. Please try again.')
    throw new Error(
      'Could not reach the Thinkly server. Check that the phone is on the same Wi-Fi as the computer, and that Thinkly is running there.',
    )
  } finally {
    clearTimeout(timer)
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `The server returned an error (${res.status}). Please try again.`)
    err.status = res.status
    err.code = data.code
    throw err
  }
  return data
}

export const requestCode = (body) =>
  request('/api/auth/request-code', { method: 'POST', body, auth: false, timeout: AUTH_TIMEOUT_MS })
export const guestLogin = () => request('/api/auth/guest', { method: 'POST', body: {}, auth: false, timeout: AUTH_TIMEOUT_MS })
export const verifyCode = (body) =>
  request('/api/auth/verify-code', { method: 'POST', body, auth: false, timeout: AUTH_TIMEOUT_MS })
export const logoutOnServer = () => request('/api/auth/logout', { method: 'POST' })
export const fetchMe = () => request('/api/me')
export const setPlanOnServer = (plan) => request('/api/plan', { method: 'POST', body: { plan } })
export const sendChat = (model, messages) => request('/api/chat', { method: 'POST', body: { model, messages } })
export const createImage = (prompt) =>
  request('/api/images', { method: 'POST', body: { prompt }, timeout: IMAGE_TIMEOUT_MS })
