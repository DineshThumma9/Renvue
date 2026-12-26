import { useState, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'

interface Play {
  id: string
  title: string
  description: string
  surface: string
  runsThrough: string
}

const PLAYS: Play[] = [
  {
    id: 'no_contact',
    title: 'Hold the case',
    description: 'Hold the case; do not contact the customer.',
    surface: 'No outbound',
    runsThrough: 'The case stays open for a later policy pass',
  },
  {
    id: 'email_link',
    title: 'Email payment link',
    description: 'Send a PayPal payment link by email.',
    surface: 'Email',
    runsThrough: 'PayPal payment link',
  },
  {
    id: 'sms_link',
    title: 'SMS payment link',
    description: 'Send a PayPal payment link by SMS or WhatsApp.',
    surface: 'SMS / WhatsApp',
    runsThrough: 'PayPal payment link',
  },
  {
    id: 'paypal_invoice_reminder',
    title: 'Invoice reminder',
    description: 'Send a PayPal invoice reminder.',
    surface: 'PayPal Invoicing',
    runsThrough: 'PayPal Invoicing v2',
  },
  {
    id: 'retry_now',
    title: 'Retry now',
    description: 'Retry the payment now.',
    surface: 'PayPal Orders',
    runsThrough: 'PayPal Orders v2',
  },
  {
    id: 'retry_payday',
    title: 'Payday retry',
    description: 'Schedule a retry around a payday signal.',
    surface: 'Scheduled',
    runsThrough: 'Taskiq schedule → PayPal Orders v2',
  },
  {
    id: 'update_method_link',
    title: 'Update method link',
    description: 'Send a PayPal link to update the payment method.',
    surface: 'PayPal Subscriptions',
    runsThrough: 'PayPal Subscriptions v1',
  },
  {
    id: 'discount_link',
    title: 'Bounded concession',
    description: 'Offer a bounded concession with a payment link.',
    surface: '5–30% band',
    runsThrough: 'PayPal Orders v2 with the discounted amount',
  },
  {
    id: 'human_escalation',
    title: 'Human escalation',
    description: 'Stop automation and hand the case to a human.',
    surface: 'Dashboard review',
    runsThrough: 'Merchant review queue',
  },
]

export function Playbook() {
  const [activeId, setActiveId] = useState('retry_payday')
  const active = PLAYS.find((play) => play.id === activeId) ?? PLAYS[0]
  const activeIndex = PLAYS.findIndex((play) => play.id === active.id)

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') {
      return
    }
    event.preventDefault()
    let next = index
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % PLAYS.length
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + PLAYS.length) % PLAYS.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = PLAYS.length - 1
    const nextPlay = PLAYS[next]
    setActiveId(nextPlay.id)
    document.getElementById(`play-tab-${nextPlay.id}`)?.focus()
  }

  return (
    <div className="playbook-layout">
      <div className="play-list" role="tablist" aria-label="Recovery plays" aria-orientation="vertical">
        {PLAYS.map((play, index) => {
          const isActive = play.id === active.id
          return (
            <button
              key={play.id}
              id={`play-tab-${play.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="play-panel"
              tabIndex={isActive ? 0 : -1}
              className={`play-row${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveId(play.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className="play-index mono">{String(index + 1).padStart(2, '0')}</span>
              <span className="play-row-text">
                <span className="play-row-title">{play.title}</span>
                <span className="play-id mono">{play.id}</span>
              </span>
              <ArrowRight className="play-arrow" size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      <div id="play-panel" role="tabpanel" aria-labelledby={`play-tab-${active.id}`} className="play-detail">
        <div key={active.id} className="play-detail-swap">
          <div className="play-detail-top">
            <span className="play-detail-id mono">{String(activeIndex + 1).padStart(2, '0')} / {active.id}</span>
            <span className="play-detail-surface mono">{active.surface}</span>
          </div>
          <h3 className="play-detail-title">{active.title}</h3>
          <p className="play-detail-desc">{active.description}</p>
          <dl className="play-meta">
            <div>
              <dt className="mono">Contract</dt>
              <dd>Locked Play enum in the policy interface</dd>
            </div>
            <div>
              <dt className="mono">Runs through</dt>
              <dd>{active.runsThrough}</dd>
            </div>
            <div>
              <dt className="mono">Chosen by</dt>
              <dd>Policy score over eligible plays, then a guardrail check</dd>
            </div>
            <div>
              <dt className="mono">Logged with</dt>
              <dd>Policy version, alternatives considered and guardrail result</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}
