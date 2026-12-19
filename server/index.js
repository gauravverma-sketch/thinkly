// Thinkly server: accounts (login codes), plan limits, chat and image APIs.
// It keeps the API keys on the server side. Run with:  npm run server
import crypto from 'node:crypto'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { HttpError } from './errors.js'
import { generateImage } from './images.js'
import { IMAGES_DIR, db, save } from './store.js'
import { PLANS, accountSummary, bump, usageToday } from './limits.js'
import { describeProviders } from './otp-sender.js'
import { createGuest, publicUser, requestCode, requireAuth, revokeToken, verifyCode } from './auth.js'

const app = express()
// Behind Render's proxy, use the real client address for the guest limit.
app.set('trust proxy', 1)
app.use(express.json({ limit: '1mb' }))

// Allow the Android app (its page is served from the device) to call the API.
app.use(['/api', '/media'], (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization')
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

// Keeps the last messages, merges back-to-back turns, and makes sure the list starts with a user turn.
function cleanMessages(input) {
  if (!Array.isArray(input)) return null
  const cleaned = input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_MESSAGES)
  const merged = []
  for (const m of cleaned) {
    const last = merged[merged.length - 1]
    if (last && last.role === m.role) last.content += `\n\n${m.content}`
    else merged.push({ ...m })
  }
  while (merged.length && merged[0].role !== 'user') merged.shift()
  if (merged.length === 0 || merged[merged.length - 1].role !== 'user') return null
  return merged
}

// ---------- Accounts ----------

app.post('/api/auth/request-code', async (req, res) => {
  res.json(await requestCode(req.body ?? {}))
})

app.post('/api/auth/verify-code', (req, res) => {
  const { token, user } = verifyCode(req.body ?? {})
  const account = accountSummary(db.users[user.id])
  res.json({ token, user, account })
})

app.post('/api/auth/guest', (req, res) => {
  const { token, user } = createGuest(req.ip)
  res.json({ token, user, account: accountSummary(db.users[user.id]) })
})

app.post('/api/auth/logout', requireAuth, (req, res) => {
  revokeToken(req.token)
  res.json({ ok: true })
})

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user), account: accountSummary(req.user) })
})

// DEMO ONLY: switches the plan without payment. Replace with payment verification before launch.
app.post('/api/plan', requireAuth, (req, res) => {
  if (req.user.guest) throw new HttpError(403, 'Log in with your email or phone number to subscribe.', 'login_required')
  const plan = req.body?.plan
  if (!PLANS[plan]) throw new HttpError(400, 'Unknown plan.')
  req.user.plan = plan
  save()
  res.json({ user: publicUser(req.user), account: accountSummary(req.user) })
})

// ---------- Chat ----------

app.post('/api/chat', requireAuth, async (req, res) => {
  const user = req.user
  const limit = PLANS[user.plan].chatsPerDay
  if (limit !== null && usageToday(user.id).chats >= limit) {
    throw new HttpError(
      429,
      `You have used all ${limit} chats for today on the ${PLANS[user.plan].name} plan. Upgrade in Plans to keep chatting.`,
      'limit',
    )
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new HttpError(503, 'The chat service is not set up yet. The app owner needs to add the API key on the server.', 'not_configured')

  const model = ALLOWED_MODELS.has(req.body?.model) ? req.body.model : DEFAULT_MODEL
  const messages = cleanMessages(req.body?.messages)
  if (!messages) throw new HttpError(400, 'Invalid request: messages are missing or in the wrong format.')

  let upstream
  try {
    upstream = await fetch(`${process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'}/v1/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({ model, max_tokens: 2048, system: SYSTEM_PROMPT, messages }),
    })
  } catch {
    throw new HttpError(502, 'Could not connect to the AI service. Check the internet connection.')
  }

  const data = await upstream.json().catch(() => ({}))
  if (!upstream.ok) {
    throw new HttpError(upstream.status, data?.error?.message ?? 'No response from the model.')
  }

  const text = (data.content ?? [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')

  bump(user.id, 'chats')
  res.json({ text, model, account: accountSummary(user) })
})

// ---------- Images ----------

app.post('/api/images', requireAuth, async (req, res) => {
  const user = req.user
  const prompt = String(req.body?.prompt ?? '').trim()
  if (prompt.length < 3 || prompt.length > 1000) {
    throw new HttpError(400, 'Describe the image in 3 to 1000 characters.')
  }
  const limit = PLANS[user.plan].imagesPerDay
  if (usageToday(user.id).images >= limit) {
    throw new HttpError(
      429,
      `You have used all ${limit} image creations for today on the ${PLANS[user.plan].name} plan. Upgrade in Plans for more.`,
      'limit',
    )
  }

  const png = await generateImage(prompt)
  const id = crypto.randomBytes(16).toString('hex')
  fs.writeFileSync(path.join(IMAGES_DIR, `${id}.png`), png)
  bump(user.id, 'images')
  res.json({ url: `/media/${id}.png`, account: accountSummary(user) })
})

// ---------- Errors ----------

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' })
})

// ---------- Web app and media ----------

const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(here, '..', 'dist')
app.use('/media', express.static(IMAGES_DIR))
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get(/^\/(?!api\/|media\/).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

const port = Number(process.env.PORT) || 8787
app.listen(port, () => {
  console.log(`Thinkly server running on http://localhost:${port}`)
  console.log(`Login codes: ${describeProviders()}`)
  if (!process.env.ANTHROPIC_API_KEY) console.log('Warning: ANTHROPIC_API_KEY is not set, so chat will not work.')
  if (!process.env.OPENAI_API_KEY) console.log('Note: OPENAI_API_KEY is not set, so image creation will not work.')
  if ((process.env.EMAIL_PROVIDER || 'console') === 'console') {
    console.log('Login codes are printed in this terminal (console mode). Set EMAIL_PROVIDER and SMS_PROVIDER to send real codes.')
  }
})
