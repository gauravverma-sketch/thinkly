// Image creation. Anthropic does not generate images, so this uses the OpenAI Images API.
// Set OPENAI_API_KEY on the server. Optional: IMAGE_MODEL (default gpt-image-1).
import { HttpError } from './errors.js'

export async function generateImage(prompt) {
  const key = process.env.OPENAI_API_KEY
  if (!key) {
    throw new HttpError(503, 'Image creation is not set up yet. The app owner needs to add an image API key on the server.', 'not_configured')
  }
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  const res = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.IMAGE_MODEL || 'gpt-image-1',
      prompt,
      size: '1024x1024',
      n: 1,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('Image service error:', res.status, data?.error?.message)
    throw new HttpError(502, 'The image service could not create this image. Please try a different description.')
  }
  const b64 = data.data?.[0]?.b64_json
  if (!b64) throw new HttpError(502, 'The image service returned no image. Please try again.')
  return Buffer.from(b64, 'base64')
}
