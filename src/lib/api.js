// Talks to the Thinkly server (server/index.js), which holds the API key.
export async function sendChat(model, messages) {
  const res = await fetch('/api/chat', {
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
