// Plan details for the Plans screen. The limits are enforced on the server (server/limits.js),
// so keep these perks in line with those numbers.
export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: '',
    perks: ['15 chats per day', '3 image creations per day', 'Chat history saved on this device'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: '₹2,399',
    period: '/month (GST included)',
    perks: ['Unlimited chats', '30 image creations per day', 'Higher usage limits'],
  },
  max: {
    id: 'max',
    name: 'Max',
    price: '₹11,999',
    period: '/month (GST included)',
    perks: ['Unlimited chats', '100 image creations per day', '10x more usage than Pro', 'Priority access at peak times'],
  },
}
