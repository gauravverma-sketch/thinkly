// Subscription plans. Prices in INR, as set by the owner (GST included).
// Payments are not connected yet (see PlansModal), so plans are activated locally.
export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: '',
    limitPerDay: 10,
    perks: ['10 messages per day', 'Chat history saved on this device'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: '₹2,399',
    period: '/month (GST included)',
    limitPerDay: null,
    perks: ['Unlimited messages', 'Higher usage limits', 'Access to all AI models'],
  },
  max: {
    id: 'max',
    name: 'Max',
    price: '₹11,999',
    period: '/month (GST included)',
    limitPerDay: null,
    perks: ['10x more usage than Pro', 'Best for long, complex tasks', 'Priority access at peak times'],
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
