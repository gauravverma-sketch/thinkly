// Conversations are stored per account on this device.
const key = (email) => `thinkly-conversations:${email}`

export function loadConversations(email) {
  try {
    const value = JSON.parse(localStorage.getItem(key(email)))
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function saveConversations(email, list) {
  try {
    localStorage.setItem(key(email), JSON.stringify(list))
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

export function newId() {
  return crypto.randomUUID()
}

export function makeTitle(text) {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean
}

// Groups conversations into Today / Yesterday / Previous 7 days / Older.
export function groupByDate(list) {
  const now = new Date()
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const groups = { Today: [], Yesterday: [], 'Previous 7 days': [], Older: [] }
  for (const conv of list) {
    if (conv.updatedAt >= startToday) groups.Today.push(conv)
    else if (conv.updatedAt >= startToday - 86400000) groups.Yesterday.push(conv)
    else if (conv.updatedAt >= startToday - 7 * 86400000) groups['Previous 7 days'].push(conv)
    else groups.Older.push(conv)
  }
  return Object.entries(groups).filter(([, items]) => items.length > 0)
}
