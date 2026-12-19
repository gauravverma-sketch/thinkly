// Plan limits, enforced on the server. Change the numbers here.
// null means unlimited.
import { db, prune, save } from './store.js'

export const PLANS = {
  free: { name: 'Free', chatsPerDay: 15, imagesPerDay: 3 },
  pro: { name: 'Pro', chatsPerDay: null, imagesPerDay: 30 },
  max: { name: 'Max', chatsPerDay: null, imagesPerDay: 100 },
}

// The day resets at midnight India time.
export function todayKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function usageToday(userId) {
  return db.usage[`${userId}|${todayKey()}`] ?? { chats: 0, images: 0 }
}

export function bump(userId, field) {
  const today = todayKey()
  prune(today)
  const key = `${userId}|${today}`
  const usage = (db.usage[key] ??= { chats: 0, images: 0 })
  usage[field] += 1
  save()
}

export function accountSummary(user) {
  const plan = PLANS[user.plan] ?? PLANS.free
  const usage = usageToday(user.id)
  return {
    plan: user.plan,
    planName: plan.name,
    limits: { chatsPerDay: plan.chatsPerDay, imagesPerDay: plan.imagesPerDay },
    usage: { chats: usage.chats, images: usage.images },
  }
}
