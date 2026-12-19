// Subscription plans. Prices in INR, as set by the owner (GST included).
// Payments are not connected yet (see PlansModal), so plans are activated locally.
export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: '',
    limitPerDay: 10,
    perks: ['Roz 10 messages', 'Chat history is device par'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: '₹2,399',
    period: '/mahina (GST included)',
    limitPerDay: null,
    perks: ['Unlimited messages', 'Zyada usage limits', 'Sabhi AI models'],
  },
  max: {
    id: 'max',
    name: 'Max',
    price: '₹11,999',
    period: '/mahina (GST included)',
    limitPerDay: null,
    perks: ['Pro se 10x zyada usage', 'Lambe kaam ke liye best', 'Peak time par priority'],
  },
}

const planKey = (identityKey) => `thinkly-plan:${identityKey}`
const usageKey = (identityKey) => `thinkly-usage:${identityKey}`

export function getPlan(identityKey) {
  const id = localStorage.getItem(planKey(identityKey))
  return PLANS[id] ? id : 'free'
}

export function setPlan(identityKey, planId) {
  localStorage.setItem(planKey(identityKey), planId)
}

export function getUsageToday(identityKey) {
  try {
    const u = JSON.parse(localStorage.getItem(usageKey(identityKey)))
    return u?.day === new Date().toDateString() ? u.count : 0
  } catch {
    return 0
  }
}

export function canSendMessage(identityKey) {
  const plan = PLANS[getPlan(identityKey)]
  return plan.limitPerDay === null || getUsageToday(identityKey) < plan.limitPerDay
}

export function countMessage(identityKey) {
  const count = getUsageToday(identityKey) + 1
  localStorage.setItem(
    usageKey(identityKey),
    JSON.stringify({ day: new Date().toDateString(), count }),
  )
}
