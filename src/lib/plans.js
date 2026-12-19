// Subscription plans. Prices are placeholders: set real prices here.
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
  plus: {
    id: 'plus',
    name: 'Plus',
    price: '₹199',
    period: '/mahina',
    limitPerDay: null,
    perks: ['Unlimited messages', 'Sabhi AI models', 'Priority jawab'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: '₹499',
    period: '/mahina',
    limitPerDay: null,
    perks: ['Plus ke sabhi features', 'Lambi files aur documents', 'Early features'],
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
