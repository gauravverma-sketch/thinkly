// Talks to the Thinkly server (server/index.js), which holds the API key.
// In the Android app the page is loaded from the device, so the API needs an absolute base URL.
const API_BASE = import.meta.env.VITE_API_BASE ?? ''
const TIMEOUT_MS = 60000

const isInstalledApp = () => Boolean(window.Capacitor?.isNativePlatform?.())

export async function sendChat(model, messages) {
  if (!API_BASE && isInstalledApp()) {
    throw new Error(
      'The installed app is not connected to the Thinkly server yet. Set API_BASE_URL in GitHub and rebuild the app.',
    )
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let res
  try {
    res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, messages }),
      signal: controller.signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The server took too long to reply. Please try again.')
    }
    throw new Error('Could not reach the Thinkly server. Check your internet connection.')
  } finally {
    clearTimeout(timer)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `The server returned an error (${res.status}). Please try again.`)
  }
  return data.text
}
