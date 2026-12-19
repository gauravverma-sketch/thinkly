// Thinkly API server: keeps the Anthropic API key on the server side.
// Run with:  ANTHROPIC_API_KEY=sk-ant-... npm run server
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
app.use(express.json({ limit: '1mb' }))

// Allow the Android app (its page is served from the device) to call the API.
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'content-type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

const ALLOWED_MODELS = new Set(['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'])
const DEFAULT_MODEL = 'claude-sonnet-5-5'
const MAX_MESSAGES = 40
const MAX_CHARS = 20000

const SYSTEM_PROMPT =
  'You are Thinkly, a helpful, thoughtful assistant. Reply in the same language the user writes in ' +
  '(Hindi, Hinglish, or English). Use Markdown when it helps: short paragraphs, lists, and fenced code blocks.'

function cleanMessages(input) {
  if (!Array.isArray(input)) return null
  const cleaned = input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_MESSAGES)
  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') return null
  return cleaned
}

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return res.status(503).json({
      error: 'ANTHROPIC_API_KEY is not set. Start the server with your API key.',
    })
  }

  const model = ALLOWED_MODELS.has(req.body?.model) ? req.body.model : DEFAULT_MODEL
  const messages = cleanMessages(req.body?.messages)
  if (!messages) {
    return res.status(400).json({ error: 'Invalid request: messages are missing or in the wrong format.' })
  }

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: SYSTEM_PROMPT,
        messages,
      }),
    })

    const data = await upstream.json().catch(() => ({}))
    if (!upstream.ok) {
      return res
        .status(upstream.status)
        .json({ error: data?.error?.message ?? 'No response from the model.' })
    }

    const text = (data.content ?? [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')

    res.json({ text, model })
  } catch {
    res.status(502).json({ error: 'Could not connect to the AI server. Check the internet connection.' })
  }
})

// In production, one server serves both the built app (dist/) and the API,
// so a single hosted URL works for browsers and the installed app.
const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(here, '..', 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

const port = Number(process.env.PORT) || 8787
app.listen(port, () => {
  console.log(`Thinkly API running on http://localhost:${port}`)
})
