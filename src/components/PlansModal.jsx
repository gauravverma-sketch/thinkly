import { useState } from 'react'
import { PLANS, setPlan } from '../lib/plans.js'
import { IconCheck, IconClose } from './Icons.jsx'

export default function PlansModal({ identity, currentPlan, onPlanChanged, onLogin, onClose }) {
  const [notice, setNotice] = useState('')
  const isGuest = identity.type === 'guest'

  function choose(planId) {
    if (isGuest) return
    setPlan(identity.key, planId)
    onPlanChanged(planId)
    setNotice(
      planId === 'free'
        ? 'Free plan is active.'
        : `${PLANS[planId].name} plan is active. (Demo: the payment gateway is not connected yet.)`,
    )
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal glass plans-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <IconClose width={18} height={18} />
        </button>

        <h2 className="modal-title">Plans</h2>
        <p className="modal-sub">Choose the plan that fits your needs.</p>

        {isGuest && (
          <div className="guest-note">
            <span>Log in to your account to subscribe.</span>
            <button type="button" className="btn-primary small" onClick={onLogin}>
              Log in
            </button>
          </div>
        )}

        <div className="plan-grid">
          {Object.values(PLANS).map((plan) => {
            const isCurrent = plan.id === currentPlan
            return (
              <article key={plan.id} className={`plan-card glass ${isCurrent ? 'current' : ''}`}>
                <header>
                  <h3>{plan.name}</h3>
                  {isCurrent && <span className="badge">Current</span>}
                </header>
                <p className="price">
                  {plan.price}
                  <span>{plan.period}</span>
                </p>
                <ul>
                  {plan.perks.map((perk) => (
                    <li key={perk}>
                      <IconCheck width={15} height={15} />
                      {perk}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={isCurrent ? 'btn-ghost' : 'btn-primary'}
                  disabled={isCurrent || isGuest}
                  onClick={() => choose(plan.id)}
                >
                  {isCurrent ? 'Current plan' : plan.id === 'free' ? 'Choose Free' : 'Subscribe'}
                </button>
              </article>
            )
          })}
        </div>

        {notice && (
          <p className="plan-notice" role="status">
            {notice}
          </p>
        )}
      </div>
    </div>
  )
}
