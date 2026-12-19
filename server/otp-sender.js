// Sends login codes. Providers are chosen with environment variables:
//   EMAIL_PROVIDER = console (default) | resend
//   SMS_PROVIDER   = console (default) | twilio
// "console" does not send anything: the code is printed in the server terminal (for testing).

export function describeProviders() {
  return `email=${process.env.EMAIL_PROVIDER || 'console'}, sms=${process.env.SMS_PROVIDER || 'console'}`
}

export async function sendCode(contact, code) {
  if (contact.type === 'email') return sendEmail(contact.value, code)
  return sendSms(contact.value, code)
}

function logCode(channel, to, code) {
  console.log(`[Thinkly] ${channel} login code for ${to}: ${code}  (console mode: not sent to the user)`)
}

async function sendEmail(to, code) {
  const provider = process.env.EMAIL_PROVIDER || 'console'
  if (provider === 'console') return logCode('email', to, code)
  if (provider === 'resend') {
    const key = process.env.RESEND_API_KEY
    const from = process.env.EMAIL_FROM
    if (!key || !from) throw new Error('Email provider is missing RESEND_API_KEY or EMAIL_FROM.')
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Your Thinkly login code',
        text: `Your Thinkly login code is ${code}. It expires in 5 minutes. If you did not ask for this, you can ignore this email.`,
      }),
    })
    if (!res.ok) throw new Error(`Resend returned ${res.status}`)
    return
  }
  throw new Error(`Unknown EMAIL_PROVIDER "${provider}"`)
}

async function sendSms(to, code) {
  const provider = process.env.SMS_PROVIDER || 'console'
  if (provider === 'console') return logCode('sms', to, code)
  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID
    const token = process.env.TWILIO_AUTH_TOKEN
    const from = process.env.TWILIO_FROM
    if (!sid || !token || !from) throw new Error('SMS provider is missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN or TWILIO_FROM.')
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: to,
        From: from,
        Body: `${code} is your Thinkly login code. It expires in 5 minutes.`,
      }),
    })
    if (!res.ok) throw new Error(`Twilio returned ${res.status}`)
    return
  }
  throw new Error(`Unknown SMS_PROVIDER "${provider}"`)
}
