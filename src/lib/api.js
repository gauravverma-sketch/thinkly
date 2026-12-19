// Talks to the Thinkly server (server/index.js), which holds the API key.
// In the Android app the page is loaded from the device, so the API needs an absolute base URL.
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

export async function sendChat(model, messages) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'Kuch galat ho gaya. Dobara try karein.')
  }
  return data.text
}
