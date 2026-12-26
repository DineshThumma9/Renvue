import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Menu,
  X,
} from 'lucide-react'
import { CaseFile } from './CaseFile'
import { Playbook } from './Playbook'
import './landing.css'

const GITHUB_URL = 'https://github.com/DineshThumma9/renvue'

const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#plays', label: 'Plays' },
  { href: '#guardrails', label: 'Guardrails' },
  { href: '#quickstart', label: 'Quickstart' },
]

const PIPELINE: { num: string; name: string; desc: ReactNode }[] = [
  {
    num: '01',
    name: 'Ingest',
    desc: (
      <>
        A PayPal webhook arrives at <code>/webhooks/paypal</code>. The signature is verified before
        processing and duplicate deliveries are dropped on <code>event.id</code>.
      </>
    ),
  },
  {
    num: '02',
    name: 'Snapshot',
    desc: 'One case per failed payment, with its history, feature snapshot and the plays that are eligible for it.',
  },
  {
    num: '03',
    name: 'Decide',
    desc: (
      <>
        Policy <code>rules-v0</code> scores only eligible plays and chooses one. Routine outbound
        decisions make 0 LLM calls.
      </>
    ),
  },
  {
    num: '04',
    name: 'Veto',
    desc: 'Deterministic guardrails check bounds, contact window, dispute state and money sanity before anything runs.',
  },
  {
    num: '05',
    name: 'Execute',
    desc: 'Exactly one play runs through PayPal Orders, Subscriptions or Invoicing.',
  },
  {
    num: '06',
    name: 'Record',
    desc: 'Decision, action and outcome land in append-only logs; outcomes feed the next policy pass.',
  },
]

const GUARDRAILS: { num: string; name: string; desc: string; value: string; emphasis?: boolean }[] = [
  {
    num: '01',
    name: 'Touch limit',
    desc: 'Maximum touches per case, across every channel.',
    value: '3 touches',
    emphasis: true,
  },
  {
    num: '02',
    name: 'Concession bounds',
    desc: 'Retention discounts stay inside the band.',
    value: '5–30%',
    emphasis: true,
  },
  {
    num: '03',
    name: 'Grace cap',
    desc: 'Cumulative promise-to-pay grace before dunning resumes.',
    value: '7 days',
    emphasis: true,
  },
  {
    num: '04',
    name: 'Contact window',
    desc: 'Pre-flight TCPA and CAN-SPAM check; cooling-off periods and abusive contacts are suppressed.',
    value: '9:00–21:00',
  },
  {
    num: '05',
    name: 'Dispute freeze',
    desc: 'An open customer dispute freezes dunning automatically.',
    value: 'freeze',
  },
  {
    num: '06',
    name: 'Opt-out / STOP',
    desc: 'Honored before any outbound play runs.',
    value: 'stop',
  },
  {
    num: '07',
    name: 'Money sanity',
    desc: 'Currency and amount checks run before execution.',
    value: 'checked',
  },
  {
    num: '08',
    name: 'Human threshold',
    desc: 'A concession above 30% pauses at a LangGraph interrupt for merchant approval.',
    value: 'review',
  },
]

const API_ENDPOINTS = [
  { method: 'POST', path: '/v1/oauth2/token', note: 'OAuth 2.0 · cached' },
  { method: 'POST', path: '/v2/checkout/orders', note: 'recovery order' },
  { method: 'POST', path: '/v2/checkout/orders/{id}/capture', note: 'idempotent capture' },
  { method: 'GET', path: '/v2/checkout/orders/{id}', note: 'timer recheck' },
  { method: 'GET', path: '/v1/billing/subscriptions/{id}', note: 'agreement state' },
  { method: 'POST', path: '/v2/invoicing/invoices', note: 'draft invoice' },
  { method: 'POST', path: '/v2/invoicing/invoices/{id}/send', note: 'send' },
  { method: 'POST', path: '/v2/invoicing/invoices/{id}/remind', note: 'reminder' },
  { method: 'POST', path: '/v2/invoicing/invoices/{id}/generate-qr-code', note: 'QR code' },
  { method: 'POST', path: '/v1/notifications/verify-webhook-signature', note: 'raw-byte verify' },
]

const WEBHOOK_EVENTS = [
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.DENIED',
  'PAYMENT.CAPTURE.PENDING',
  'BILLING.SUBSCRIPTION.PAYMENT.FAILED',
  'BILLING.SUBSCRIPTION.SUSPENDED',
  'INVOICING.INVOICE.PAID',
  'INVOICING.INVOICE.UPDATED',
  'CHECKOUT.ORDER.CREATED',
  'CUSTOMER.DISPUTE.CREATED',
]

const RETRAIN_GATES = [
  'At least 100 samples',
  'At least 20 recoveries',
  'At least 3 eligible plays',
  'At least 7 days of data',
  'At least 5 samples per play',
]

const CONSOLE_VIEWS: { id: string; title: string; desc: string }[] = [
  {
    id: 'Overview',
    title: 'Triage what is moving and what is stuck',
    desc: 'Stats, escalated queue, active processing flows and resolved previews, live over SSE.',
  },
  {
    id: 'Cases',
    title: 'Filter, sort and export the queue',
    desc: 'AG Grid Community v36 with virtualized rows, multi-sort, semantic filters and CSV export.',
  },
  {
    id: 'Agent lab',
    title: 'Test policy decisions before they ship',
    desc: 'Policy simulator and empirical Bayes panel; run failure scenarios and inspect decisions.',
  },
  {
    id: 'Analytics',
    title: 'Read recovery performance',
    desc: 'AG Charts Community v14: channel ROI, root cause donut, touch cadence velocity and amount tier win rates.',
  },
]

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    </span>
  )
}

function SectionHead({ kicker, title, lede }: { kicker: string; title: ReactNode; lede: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <p className="kicker mono">{kicker}</p>
        <h2 className="section-title">{title}</h2>
      </div>
      <p className="section-lede">{lede}</p>
    </div>
  )
}

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div id="top" className="landing-root">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" className="brand" aria-label="Renvue home">
            <BrandMark />
            <span>Renvue</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <a
              href={GITHUB_URL}
              className="header-github"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a href="#/dashboard" className="btn btn-primary btn-sm header-cta">
              <span className="header-cta-full">Open dashboard</span>
              <span className="header-cta-short">Dashboard</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? (
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-nav" className="mobile-menu" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href={GITHUB_URL}
              className="mobile-link"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              GitHub
            </a>
          </nav>
        )}
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <p className="hero-kicker mono">PayPal recovery operations</p>
              <h1 id="hero-title" className="hero-title">
                Every failed
                <br />
                PayPal payment
                <br />
                gets a next play<span className="title-dot">.</span>
              </h1>
              <p className="hero-lede">
                Renvue turns failed charges, halted subscriptions, abandoned checkouts and overdue
                invoices into cases. A deterministic policy picks one recovery play, guardrails can
                veto it, and PayPal executes it. The LLM only handles the conversation.
              </p>
              <div className="hero-actions">
                <a href="#/dashboard" className="btn btn-primary">
                  Open Recovery Ops
                  <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </a>
                <a href="#how-it-works" className="btn btn-secondary">
                  See how a case runs
                  <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
              <div className="hero-facts">
                <div className="fact">
                  <span className="fact-value">9</span>
                  <span className="fact-label">recovery plays in the locked contract</span>
                </div>
                <div className="fact">
                  <span className="fact-value">3</span>
                  <span className="fact-label">touches maximum per case</span>
                </div>
                <div className="fact">
                  <span className="fact-value">5–30%</span>
                  <span className="fact-label">bounded concession band</span>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <CaseFile />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="section section-bordered" aria-labelledby="how-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="kicker mono">How a case moves</p>
                <h2 id="how-title" className="section-title">
                  One case, one play, every step on the record.
                </h2>
              </div>
              <p className="section-lede">
                Routine outbound decisions make zero LLM calls. The policy scores only plays already
                eligible for the case, then guardrails check the winner before anything leaves the
                building.
              </p>
            </div>

            <div className="pipeline-layout">
              <ol className="pipeline">
                {PIPELINE.map((step) => (
                  <li key={step.num} className="pipeline-item">
                    <span className="pipeline-num mono">{step.num}</span>
                    <div className="pipeline-row">
                      <span className="pipeline-name">{step.name}</span>
                      <p className="pipeline-desc">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <aside className="paths-card" aria-label="Policy and conversation paths">
                <div className="paths-head">
                  <span>Two paths</span>
                  <span className="mono">same guardrails</span>
                </div>
                <div className="path-block">
                  <div className="path-label mono">Outbound decision</div>
                  <div className="path-route">Webhook or timer → policy → PayPal</div>
                  <div className="path-stat">
                    <span className="path-number">0</span>
                    <span>LLM calls on the fast path</span>
                  </div>
                </div>
                <div className="path-block">
                  <div className="path-label mono">Inbound conversation</div>
                  <div className="path-route">Customer reply → LangGraph → tool call</div>
                  <div className="path-stat">
                    <span className="path-number path-number-small">5–30%</span>
                    <span>concession bounds the agent cannot cross</span>
                  </div>
                </div>
                <p className="paths-note">
                  The conversational agent never picks the play and never generates training labels.
                  A pre-flight compliance check runs before any outreach.
                </p>
              </aside>
            </div>
          </div>
        </section>

        <section id="plays" className="section section-bordered" aria-labelledby="plays-title">
          <div className="wrap">
            <SectionHead
              kicker="Recovery plays"
              title={<span id="plays-title">Nine plays. One is chosen per case.</span>}
              lede="The policy only scores plays already eligible for the case. Each play is an enum in the locked contract, and every decision logs the alternatives it did not take."
            />
            <Playbook />
          </div>
        </section>

        <section id="guardrails" className="section section-bordered" aria-labelledby="guardrails-title">
          <div className="wrap">
            <div className="guardrails-layout">
              <div className="guardrails-intro">
                <p className="kicker mono">Guardrails</p>
                <h2 id="guardrails-title" className="section-title">
                  The policy proposes. Guardrails can veto.
                </h2>
                <p className="section-lede section-lede-left">
                  Every limit is enforced in code and covered by tests, not left to prompt wording.
                  If a play breaks a bound, it never leaves Renvue — even when a customer asks for
                  more.
                </p>
                <div className="guardrails-note">
                  <span className="mono">Veto power</span>
                  <p>
                    Guardrails apply after the policy scores eligible plays and before execution.
                    A failed check stops the play rather than softening the limit.
                  </p>
                </div>
              </div>

              <ul className="guardrail-list">
                {GUARDRAILS.map((item) => (
                  <li key={item.num} className="guardrail-item">
                    <span className="guardrail-num mono">{item.num}</span>
                    <div className="guardrail-copy">
                      <div className="guardrail-name">{item.name}</div>
                      <p className="guardrail-desc">{item.desc}</p>
                    </div>
                    <span className={`guardrail-value mono${item.emphasis ? ' is-key' : ''}`}>
                      {item.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="agent" className="section section-bordered" aria-labelledby="agent-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="kicker mono">Agent and audit</p>
                <h2 id="agent-title" className="section-title">
                  The agent writes the reply. Not the policy.
                </h2>
              </div>
              <p className="section-lede">
                LangGraph and Mistral wake up for inbound replies, negotiation, promise-to-pay
                extraction and free-text responses — always inside guardrail bounds.
              </p>
            </div>

            <div className="agent-layout">
              <div className="agent-roles">
                <div className="role-row">
                  <span className="role-name">Policy</span>
                  <p>
                    Scores plays already eligible for the case and returns a decision with its policy
                    version and alternatives. Routine outbound makes <span className="emphasis">0 LLM calls</span>.
                  </p>
                </div>
                <div className="role-row">
                  <span className="role-name">Guardrails</span>
                  <p>
                    Hold veto power over the chosen play. Limits live in code and tests, not in a
                    prompt.
                  </p>
                </div>
                <div className="role-row">
                  <span className="role-name">LangGraph + Mistral</span>
                  <p>
                    Handles inbound conversation, negotiation and promise-to-pay extraction. It
                    never chooses the action and never generates training labels.
                  </p>
                </div>
                <p className="model-note mono">
                  Hot-swappable providers: Groq · Google Gemini · Mistral AI · OpenRouter · Ollama
                </p>
              </div>

              <div className="audit-panel">
                <div className="audit-head mono">
                  <span>Append-only audit</span>
                  <span>case failed_1793526831_992</span>
                </div>
                <div className="audit-rows">
                  <div className="audit-row">
                    <span className="audit-kind mono">decision</span>
                    <div>
                      <div className="audit-title mono">rules-v0 · retry_payday</div>
                      <p className="audit-desc">
                        Alternatives considered: email_link, retry_now. Guardrail result: passed.
                      </p>
                    </div>
                  </div>
                  <div className="audit-row">
                    <span className="audit-kind mono">action</span>
                    <div>
                      <div className="audit-title mono">orders 43F2483513474512X · buyer approved</div>
                      <p className="audit-desc">PayPal Orders v2 · delivery sent</p>
                    </div>
                  </div>
                  <div className="audit-row">
                    <span className="audit-kind mono">outcome</span>
                    <div>
                      <div className="audit-title mono">capture 1TY06259TY549621D · COMPLETED</div>
                      <p className="audit-desc">Case recovered · $125.00 USD · webhooks verified</p>
                    </div>
                  </div>
                </div>
                <div className="audit-fields mono">
                  <span>feature_snapshot_hash</span>
                  <span>policy_version</span>
                  <span>alternatives_considered</span>
                  <span>guardrail_result</span>
                </div>
                <p className="audit-note">
                  Conversation threads are checkpointed to PostgreSQL with AsyncPostgresSaver, so
                  context survives across days of customer dialogue.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="paypal" className="section section-bordered" aria-labelledby="paypal-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="kicker mono">PayPal integration</p>
                <h2 id="paypal-title" className="section-title">
                  Direct to PayPal REST. No vendor SDK in the middle.
                </h2>
              </div>
              <p className="section-lede">
                Orders, subscriptions, invoices, disputes and webhooks are wired straight into the
                PayPal REST API with OAuth 2.0 client credentials and a shared token cache.
              </p>
            </div>

            <div className="paypal-layout">
              <div className="paypal-groups">
                <div className="paypal-group">
                  <h3>Orders</h3>
                  <p>
                    Orders v2 creates one-time recovery orders with the case ID bound to{' '}
                    <code>custom_id</code> and <code>reference_id</code>. Capture is idempotent and
                    marks the case recovered; dynamic concessions are baked into the purchase unit as
                    the discounted amount.
                  </p>
                </div>
                <div className="paypal-group">
                  <h3>Subscriptions and invoices</h3>
                  <p>
                    Subscriptions v1 reads agreement state and failed billing cycles, then issues
                    update-method links. Invoicing v2 creates and sends invoices, generates embeddable
                    QR codes and issues reminders.
                  </p>
                </div>
                <div className="paypal-group">
                  <h3>Abandoned checkout timer</h3>
                  <p>
                    A <code>CHECKOUT.ORDER.CREATED</code> event schedules a 15-minute Taskiq
                    evaluation timer. The worker rechecks order status through the Orders API and,
                    if still uncompleted, sends a Fastlane re-engagement link.
                  </p>
                </div>
                <div className="paypal-group">
                  <h3>Trust boundary</h3>
                  <p>
                    Webhooks verify the raw byte payload through PayPal&apos;s signature endpoint
                    before processing and deduplicate on <code>event.id</code>. Disputes freeze
                    dunning; buyer return and cancel routes update the matching case.
                  </p>
                </div>
              </div>

              <div className="api-panel" aria-label="PayPal API surface used by Renvue">
                <div className="api-head mono">
                  <span>PayPal API surface</span>
                  <span>direct REST calls</span>
                </div>
                <div className="api-rows">
                  {API_ENDPOINTS.map((endpoint) => (
                    <div key={`${endpoint.method}-${endpoint.path}`} className="api-row">
                      <span className="api-method mono">{endpoint.method}</span>
                      <span className="api-path mono">{endpoint.path}</span>
                      <span className="api-note mono">{endpoint.note}</span>
                    </div>
                  ))}
                </div>
                <div className="api-foot">
                  <div className="api-foot-label mono">Buyer redirects</div>
                  <p className="api-foot-paths mono">
                    /api/paypal/return · /api/paypal/cancel
                  </p>
                  <div className="api-foot-label mono api-events-label">Handled webhooks</div>
                  <div className="event-list">
                    {WEBHOOK_EVENTS.map((eventName) => (
                      <span key={eventName} className="event-tag mono">
                        {eventName}
                      </span>
                    ))}
                  </div>
                  <p className="api-foot-note">
                    Related lifecycle events are normalized into the same case model. Unknown events
                    are acknowledged and ignored.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="learning" className="section section-bordered" aria-labelledby="learning-title">
          <div className="wrap">
            <SectionHead
              kicker="Learning loop"
              title={<span id="learning-title">Outcomes tune the odds. Provenance keeps them honest.</span>}
              lede="Online empirical Bayes updates shift traffic toward plays that recover more, while an offline LightGBM prior stays frozen and live outcomes stay separate from sandbox data."
            />

            <div className="learning-layout">
              <div className="learning-copy">
                <p>
                  The recovery policy blends an offline-trained LightGBM prior with play-level
                  Beta-Bernoulli empirical Bayes updates, <code>w = n / (n + s)</code>. Decisions
                  that include an update are tagged <code>+eb</code>. Tree weights remain frozen
                  offline; online learning only updates observational play response rates.
                </p>
                <p>
                  Provenance is strict. Live outcomes from production webhooks are never mixed with
                  simulated cases or sandbox experiments. A failed send is an operational failure,
                  not customer silence: only attempts with verified delivery (
                  <code>sent</code> or <code>captured</code>) can produce an{' '}
                  <code>unresponsive_timeout</code> non-response sample.
                </p>
                <div className="learning-points">
                  <div className="learning-point">
                    <span className="mono">Prior</span>
                    <p>Offline LightGBM policy over 14 transaction and behavioral features.</p>
                  </div>
                  <div className="learning-point">
                    <span className="mono">Updates</span>
                    <p>Beta-Bernoulli empirical Bayes blended by observed play volume; tagged +eb.</p>
                  </div>
                  <div className="learning-point">
                    <span className="mono">Separation</span>
                    <p>provenance=&quot;live&quot; is never mixed with simulated or sandbox cases.</p>
                  </div>
                </div>
              </div>

              <div className="learning-panels">
                <div className="gate-panel">
                  <div className="panel-head">
                    <span>Nightly retrain gates</span>
                    <span className="mono">candidate only</span>
                  </div>
                  <ul className="gate-list">
                    {RETRAIN_GATES.map((gate) => (
                      <li key={gate}>
                        <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>{gate}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="gate-foot">
                    Auto-promotion is off by default · <span className="mono">RETRAIN_ENABLED=false</span>
                  </div>
                </div>

                <div className="measure-panel">
                  <div className="panel-head">
                    <span>Measured difference vs rules</span>
                    <span className="mono">calibrated simulator</span>
                  </div>
                  <div className="measure-value">
                    +$6.75 <span>per 1,000 cases</span>
                  </div>
                  <div className="measure-ci mono">95% CI [−$877.52, +$979.73]</div>
                  <p className="measure-note">
                    Reported as measured. The interval is wide and we do not claim causal lift.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="console" className="section section-bordered" aria-labelledby="console-title">
          <div className="wrap">
            <div className="console-layout">
              <div className="console-copy">
                <p className="kicker mono">Recovery Ops console</p>
                <h2 id="console-title" className="section-title">
                  The desk behind the cases.
                </h2>
                <p className="section-lede section-lede-left">
                  The bundled React 19 console streams cases over SSE. Grid and charts are
                  code-split so the shell loads immediately and data views stream in as they are
                  opened.
                </p>
                <div className="console-actions">
                  <a href="#/dashboard" className="btn btn-primary">
                    Open Recovery Ops
                    <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
                  </a>
                </div>
                <p className="console-stack mono">
                  React 19 · Vite · Tailwind v4 · AG Grid v36 · AG Charts v14 · FastAPI · PostgreSQL · Taskiq · Redis
                </p>
                <p className="console-note">
                  The built-in simulator is a test rig, not evidence about real merchants. Every
                  simulated case is labeled as simulated in the UI and logs.
                </p>
              </div>

              <div className="view-index">
                {CONSOLE_VIEWS.map((view) => (
                  <div key={view.id} className="view-row">
                    <span className="view-id mono">{view.id}</span>
                    <div>
                      <div className="view-title">{view.title}</div>
                      <p className="view-desc">{view.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="quickstart" className="section section-bordered" aria-labelledby="quickstart-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="kicker mono">Quickstart</p>
                <h2 id="quickstart-title" className="section-title">
                  Run the whole desk in one command.
                </h2>
              </div>
              <p className="section-lede">
                Docker Compose starts PostgreSQL, Redis, the API, the Taskiq worker and scheduler,
                and the frontend. You supply PayPal sandbox credentials and an LLM key in{' '}
                <code>.env</code>.
              </p>
            </div>

            <div className="start-layout">
              <div className="terminal-panel" role="group" aria-label="Quickstart commands">
                <div className="terminal-head">
                  <span className="mono">terminal</span>
                  <span className="mono">repo root</span>
                </div>
                <pre className="terminal-body mono">
                  <code>
                    <span className="term-comment"># 1. copy env and add PayPal sandbox credentials + an LLM key</span>{'\n'}
                    <span className="term-prompt">$</span> cp .env.example .env{'\n\n'}
                    <span className="term-comment"># 2. start Postgres, Redis, API, worker, scheduler and frontend</span>{'\n'}
                    <span className="term-prompt">$</span> docker compose up --build{'\n\n'}
                    <span className="term-comment"># 3. optional: seed 34 demo cases (clears existing cases)</span>{'\n'}
                    <span className="term-prompt">$</span> docker compose exec backend uv run python scripts/seed_diverse_cases.py
                  </code>
                </pre>
                <div className="terminal-foot mono">
                  DEMO_MODE=false by default — calls the PayPal sandbox
                </div>
              </div>

              <div className="start-side">
                <div className="endpoint-list">
                  <div className="endpoint">
                    <span className="mono">Frontend</span>
                    <a href="http://localhost:5173" target="_blank" rel="noopener noreferrer">
                      localhost:5173
                      <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  </div>
                  <div className="endpoint">
                    <span className="mono">API docs</span>
                    <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer">
                      localhost:8000/docs
                      <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  </div>
                  <div className="endpoint">
                    <span className="mono">Health</span>
                    <a href="http://localhost:8000/health" target="_blank" rel="noopener noreferrer">
                      localhost:8000/health
                      <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <div className="start-links">
                  <a href={`${GITHUB_URL}#readme`} target="_blank" rel="noopener noreferrer">
                    Read the README
                    <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                  </a>
                  <span className="mono">MIT licensed</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="footer-brand">
            <a href="#top" className="brand" aria-label="Renvue back to top">
              <BrandMark />
              <span>Renvue</span>
            </a>
            <p>Autonomous revenue recovery for PayPal merchants</p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            <a href="#/dashboard">Recovery Ops</a>
            <a href="#how-it-works">How it works</a>
            <a href="#plays">Plays</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub
              <ArrowUpRight size={13} strokeWidth={1.5} aria-hidden="true" />
            </a>
            <a href={`${GITHUB_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">
              MIT License
            </a>
          </nav>
        </div>
        <div className="wrap footer-base mono">
          <span>Renvue</span>
          <span>FastAPI · LangGraph · PayPal REST · React 19</span>
        </div>
      </footer>
    </div>
  )
}
