// Small JSON database on disk (no native packages). It holds hashed login codes and
// hashed session tokens, so keep the data folder private. It is git-ignored.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = process.env.THINKLY_DATA_DIR || path.join(here, '..', 'data')
export const IMAGES_DIR = path.join(DATA_DIR, 'images')
const DB_FILE = path.join(DATA_DIR, 'db.json')

fs.mkdirSync(IMAGES_DIR, { recursive: true })

function load() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
  } catch {
    return {
      secret: crypto.randomBytes(32).toString('hex'),
      users: {},
      otps: {},
      sessions: {},
      usage: {},
    }
  }
}

export const db = load()

export function save() {
  const tmp = `${DB_FILE}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(db))
  fs.renameSync(tmp, DB_FILE)
}

// Removes expired sessions and login codes, and usage from past days.
export function prune(today) {
  const now = Date.now()
  for (const [k, s] of Object.entries(db.sessions)) if (s.expiresAt < now) delete db.sessions[k]
  for (const [k, o] of Object.entries(db.otps)) if (o.expiresAt < now - 60_000) delete db.otps[k]
  for (const k of Object.keys(db.usage)) if (!k.endsWith(`|${today}`)) delete db.usage[k]
}
