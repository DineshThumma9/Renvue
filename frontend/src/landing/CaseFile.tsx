import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'

type TabId = 'decline' | 'checkout' | 'invoice'

interface Scenario {
  id: TabId
  tab: string
  caseId: string
  amount: string
  attempt: string
  provenance: string
  policy: string
  policyTitle: ReactNode
  policyDesc: string
  checks: string[]
  executeTitle: string
  executeDesc: string
  outcomeTitle: string
  outcomeDesc: string
  footerLeft: string
  footerRight: string
}

const SCENARIOS: Scenario[] = [
  {
    id: 'decline',
    tab: 'Card decline',
    caseId: 'failed_1793526831_992',
    amount: '$125.00 USD',
    attempt: '1 of 3',
    provenance: 'sandbox',
    policy: 'rules-v0',
    policyTitle: (
      <>
        Chose <code className="code-accent">retry_payday</code> in <span className="mono">rules-v0</span>
      </>
    ),
    policyDesc: 'Routine failed payment. The policy scored eligible plays and chose a payday retry with no LLM call.',
    checks: ['Touches 1 of 3', 'Contact window 9–21', 'Amount sanity $125.00', 'Dispute freeze clear'],
    executeTitle: 'Order 43F2483513474512X → capture 1TY06259TY549621D',
    executeDesc: 'Buyer approved, then PayPal Orders v2 captured the payment with status COMPLETED.',
    outcomeTitle: 'Case marked recovered · $125.00 USD',
    outcomeDesc: 'Verified webhooks: CHECKOUT.ORDER.APPROVED and PAYMENT.CAPTURE.COMPLETED.',
    footerLeft: 'Sandbox verified · 2026-11-01',
    footerRight: 'rules-v0 · 0 LLM calls',
  },
  {
    id: 'checkout',
    tab: 'Checkout',
    caseId: 'case_chk_4c19',
    amount: '$480.00 USD',
    attempt: '2 of 3',
    provenance: 'example',
    policy: 'rules-v0',
    policyTitle: (
      <>
        Chose <code className="code-accent">sms_link</code>, then <code className="code-accent">discount_link</code> after the reply
      </>
    ),
    policyDesc:
      'A 15-minute Taskiq timer confirmed the checkout was still uncompleted. The buyer asked for an offer; the agent presented a 10% concession inside the 5–30% band.',
    checks: ['Touches 2 of 3', '10% concession · 30% cap', 'Contact window 9–21', 'Order still uncompleted'],
    executeTitle: 'Fastlane link opened · discounted order captured',
    executeDesc: 'The 10% concession was baked into the PayPal Orders v2 purchase unit as $432.00 USD.',
    outcomeTitle: 'Recovered $432.00 USD · $48.00 concession',
    outcomeDesc: 'Conversation ran through LangGraph; the accepted offer stayed inside guardrail bounds.',
    footerLeft: 'Example scenario',
    footerRight: 'rules-v0 · conversation path',
  },
  {
    id: 'invoice',
    tab: 'Invoice',
    caseId: 'case_inv_7d03',
    amount: '$2,400.00 USD',
    attempt: '1 of 3',
    provenance: 'example',
    policy: 'rules-v0',
    policyTitle: (
      <>
        Chose <code className="code-accent">paypal_invoice_reminder</code> in <span className="mono">rules-v0</span>
      </>
    ),
    policyDesc:
      'An overdue invoice crossed its due date without payment. PayPal Invoicing sends the reminder; the outbound path makes no LLM call.',
    checks: ['Touches 1 of 3', 'Contact window 9–21', 'Currency USD', 'Dispute freeze clear'],
    executeTitle: 'Invoice reminder sent through Invoicing v2',
    executeDesc:
      'Buyer replies with a clearing date. LangGraph extracts the promise-to-pay and pauses reminders until that date.',
    outcomeTitle: 'Invoice paid · $2,400.00 USD',
    outcomeDesc: 'Promise-to-pay kept, case closed and the full decision trail stays on record.',
    footerLeft: 'Example scenario',
    footerRight: 'rules-v0 · 0 LLM calls outbound',
  },
]

export function CaseFile() {
  const [activeId, setActiveId] = useState<TabId>('decline')
  const active = SCENARIOS.find((scenario) => scenario.id === activeId) ?? SCENARIOS[0]

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') {
      return
    }
    event.preventDefault()
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % SCENARIOS.length
    if (event.key === 'ArrowLeft') next = (index - 1 + SCENARIOS.length) % SCENARIOS.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = SCENARIOS.length - 1
    const nextId = SCENARIOS[next].id
    setActiveId(nextId)
    document.getElementById(`case-tab-${nextId}`)?.focus()
  }

  return (
    <div className="case-file">
      <div className="case-head">
        <div>
          <div className="case-overline mono">Recovery file</div>
          <div className="case-id mono">{active.caseId}</div>
        </div>
        <div className="case-status">
          <span className="status-dot" aria-hidden="true" />
          <span>Recovered</span>
        </div>
      </div>

      <div className="case-tabs" role="tablist" aria-label="Recovery file scenarios">
        {SCENARIOS.map((scenario, index) => {
          const isActive = scenario.id === activeId
          return (
            <button
              key={scenario.id}
              id={`case-tab-${scenario.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="case-panel"
              tabIndex={isActive ? 0 : -1}
              className={`case-tab${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveId(scenario.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {scenario.tab}
            </button>
          )
        })}
      </div>

      <div id="case-panel" role="tabpanel" aria-labelledby={`case-tab-${active.id}`}>
        <div className="case-summary">
          <div className="case-summary-item">
            <span className="meta-label mono">Amount</span>
            <span className="case-amount">{active.amount}</span>
          </div>
          <div className="case-summary-item">
            <span className="meta-label mono">Attempt</span>
            <span className="meta-value mono">{active.attempt}</span>
          </div>
          <div className="case-summary-item">
            <span className="meta-label mono">Provenance</span>
            <span className="meta-value mono">{active.provenance}</span>
          </div>
          <div className="case-summary-item">
            <span className="meta-label mono">Policy</span>
            <span className="meta-value mono">{active.policy}</span>
          </div>
        </div>

        <div key={active.id} className="case-swap">
          <div className="case-body">
            <div className="trace-row">
              <div className="trace-label mono">
                <span>01</span>
                <span>Policy</span>
              </div>
              <div>
                <div className="trace-title">{active.policyTitle}</div>
                <p className="trace-desc">{active.policyDesc}</p>
              </div>
            </div>

            <div className="trace-row">
              <div className="trace-label mono">
                <span>02</span>
                <span>Guardrails</span>
              </div>
              <ul className="guardrail-checks">
                {active.checks.map((check) => (
                  <li key={check}>
                    <Check size={13} strokeWidth={1.5} aria-hidden="true" />
                    <span>{check}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="trace-row">
              <div className="trace-label mono">
                <span>03</span>
                <span>Execute</span>
              </div>
              <div>
                <div className="trace-title mono trace-mono-title">{active.executeTitle}</div>
                <p className="trace-desc">{active.executeDesc}</p>
              </div>
            </div>

            <div className="trace-row">
              <div className="trace-label mono">
                <span>04</span>
                <span>Outcome</span>
              </div>
              <div>
                <div className="trace-title">{active.outcomeTitle}</div>
                <p className="trace-desc">{active.outcomeDesc}</p>
              </div>
            </div>
          </div>

          <div className="case-foot mono">
            <span>{active.footerLeft}</span>
            <span>{active.footerRight}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
