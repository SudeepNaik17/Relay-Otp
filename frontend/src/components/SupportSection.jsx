import { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Info,
  LifeBuoy,
  MessageSquare,
  Bug,
  HelpCircle,
} from 'lucide-react';

const TICKET_TYPES = [
  { id: 'support', label: 'Support', icon: HelpCircle },
  { id: 'bug', label: 'Bug Report', icon: Bug },
  { id: 'feedback', label: 'Feedback', icon: MessageSquare },
];

const FAQS = [
  {
    q: 'How does Sign in with Google work with the backend?',
    a: 'The frontend loads Google Identity Services (gsi/client) to obtain a Google ID token, then POSTs { idToken } to /api/user/google with credentials included. The backend verifies the token via google-auth-library and sets a 7-day httpOnly JWT cookie.',
  },
  {
    q: 'Why does Google Sign-In ask for VITE_GOOGLE_CLIENT_ID?',
    a: 'Google Identity Services requires your public OAuth 2.0 Web Client ID on the frontend. Set VITE_GOOGLE_CLIENT_ID in frontend/.env to match GOOGLE_CLIENT_ID in backend/.env so ID token audience verification succeeds.',
  },
  {
    q: 'What channels does RelayOTP support for OTP delivery?',
    a: 'The backend includes an SMTP email OTP sender (sendOtpEmail with 5-minute expiry in email.service.js) and a dual-SIM SMS gateway device schema (SmsDevice with simSlot 0 or 1 and online/offline tracking).',
  },
  {
    q: 'Where are Support tickets stored right now?',
    a: 'The SupportTicket Mongoose schema (type, subject, message, status) is ready in backend/src/models/supportTicket.model.js, and its HTTP route has not been mounted yet. This form builds the exact ticket payload so you can copy or wire it up once the route is live.',
  },
];

export default function SupportSection({ user, onOpenAuth }) {
  const [type, setType] = useState('support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [draftPayload, setDraftPayload] = useState(null);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setDraftPayload({
      type,
      subject: subject.trim(),
      message: message.trim(),
      status: 'open',
      userEmail: user?.email || 'sign-in-required',
      createdAt: new Date().toISOString(),
    });
  };

  const handleCopyPayload = async () => {
    if (!draftPayload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(draftPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Support</span>
          <h2 className="section-title">Support, Bugs &amp; Feedback</h2>
          <p className="section-subtitle">
            Draft a request matching the backend <code>SupportTicket</code> model or browse common
            setup answers below.
          </p>
        </div>

        <div className="support-grid">
          <div className="panel-card">
            <div className="panel-card-head">
              <LifeBuoy size={18} />
              <h3>Create a Support Ticket</h3>
            </div>

            <div className="info-banner info-banner-compact">
              <Info size={15} />
              <span>
                The backend defines <code>SupportTicket</code>, but no ticket POST route is mounted
                yet. Submitting below generates a ready-to-send JSON payload without modifying the
                backend.
              </span>
            </div>

            <form className="support-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <span className="form-label">Ticket type</span>
                <div className="type-pills" role="radiogroup" aria-label="Ticket type">
                  {TICKET_TYPES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={type === item.id}
                        className={`type-pill ${type === item.id ? 'is-active' : ''}`}
                        onClick={() => setType(item.id)}
                      >
                        <Icon size={14} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="support-subject" className="form-label">
                  Subject
                </label>
                <input
                  id="support-subject"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Google OAuth audience mismatch"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="support-message" className="form-label">
                  Message
                </label>
                <textarea
                  id="support-message"
                  rows={4}
                  className="form-textarea"
                  placeholder="Describe what you're building or the issue you hit..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  Prepare Ticket Payload
                </button>
                {!user && (
                  <button type="button" className="btn-secondary" onClick={onOpenAuth}>
                    Sign in first
                  </button>
                )}
              </div>
            </form>

            {draftPayload && (
              <div className="doc-code-wrap draft-output">
                <div className="doc-code-bar">
                  <span>Prepared SupportTicket Payload</span>
                  <button type="button" className="copy-btn" onClick={handleCopyPayload}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                </div>
                <pre className="code-block">
                  <code>{JSON.stringify(draftPayload, null, 2)}</code>
                </pre>
              </div>
            )}
          </div>

          <div className="panel-card">
            <div className="panel-card-head">
              <HelpCircle size={18} />
              <h3>Frequently Asked Questions</h3>
            </div>

            <div className="faq-list">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`faq-item ${isOpen ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={16} className="faq-chevron" />
                    </button>
                    {isOpen && <p className="faq-answer">{item.a}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
