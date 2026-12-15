import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import LetterScrollCanvas from './LetterScrollCanvas';
import { playSfx } from '../utils/sfx';

const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

/**
 * Comic-inked Carrier Pigeon SVG with animated flapping wings
 * that swoops in, grabs the rolled scroll, and flies off-screen.
 */
function CarrierPigeon({ phase }) {
  return (
    <div className={`pigeon-flight-wrap pigeon-flight--${phase}`} aria-hidden="true">
      <div className="pigeon-body-bob">
        <svg
          className="pigeon-svg"
          viewBox="0 0 220 170"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Back Wing (animated flap) */}
          <g className="pigeon-wing-back">
            <path
              d="M95 72 C74 30 34 16 14 28 C28 52 54 74 88 86 Z"
              fill="#cbd5e1"
              stroke="#161311"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>

          {/* Tail Feathers */}
          <path
            d="M52 96 L12 114 L22 128 L60 112 Z"
            fill="#94a3b8"
            stroke="#161311"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Pigeon Torso */}
          <path
            d="M54 96 C62 66 96 52 132 58 C154 62 168 78 160 100 C150 120 102 126 54 96 Z"
            fill="#f8fafc"
            stroke="#161311"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />

          {/* Iridescent Neck Band (comic crimson & teal accent) */}
          <path
            d="M126 56 C138 64 146 76 144 92"
            stroke="#0f766e"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M134 59 C144 67 150 77 148 90"
            stroke="#d62828"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Head & Courier Goggles */}
          <circle
            cx="154"
            cy="56"
            r="20"
            fill="#f8fafc"
            stroke="#161311"
            strokeWidth="4.5"
          />
          {/* Aviator Goggle Strap + Lens */}
          <path d="M136 52 L172 50" stroke="#161311" strokeWidth="4" />
          <circle
            cx="160"
            cy="52"
            r="8"
            fill="#fff3b0"
            stroke="#161311"
            strokeWidth="3.5"
          />
          <circle cx="162" cy="52" r="2.8" fill="#161311" />

          {/* Sharp Beak */}
          <path
            d="M172 54 L194 60 L172 66 Z"
            fill="#e6b83c"
            stroke="#161311"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Feet gripping the rolled scroll */}
          <path
            d="M108 114 L104 134 M104 134 L94 140 M104 134 L112 140"
            stroke="#d62828"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M126 114 L124 134 M124 134 L116 140 M124 134 L134 140"
            stroke="#d62828"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Rolled Parchment Scroll carried by Pigeon */}
          <g className="pigeon-carried-scroll">
            <rect
              x="82"
              y="132"
              width="78"
              height="20"
              rx="6"
              fill="#ebd099"
              stroke="#161311"
              strokeWidth="3.5"
            />
            {/* Crimson ribbon */}
            <rect
              x="116"
              y="130"
              width="10"
              height="24"
              fill="#d62828"
              stroke="#161311"
              strokeWidth="2.5"
            />
          </g>

          {/* Front Wing (animated flap) */}
          <g className="pigeon-wing-front">
            <path
              d="M106 78 C90 22 44 4 18 18 C34 50 64 80 100 92 Z"
              fill="#e2e8f0"
              stroke="#161311"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M44 26 L78 58 M34 38 L72 68"
              stroke="#161311"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        </svg>
        <span className="pigeon-sfx">FLAP! FLAP!</span>
      </div>
    </div>
  );
}

/**
 * Dedicated Contact Letter page (#contact).
 * - Presents the coffee-stained parchment letter rising smoothly from the bottom of the screen.
 * - On Send: rolls the letter into a 3D scroll swoop, a comic Carrier Pigeon fetches it
 *   and flies off-screen, then displays a crisp "MESSAGE SENT!" confirmation.
 */
export default function LetterContactPage({ onBackToPortfolio, prefillMessage }) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState(
    prefillMessage ? 'Let’s Work Together! 🚀' : 'A Proposal of Collaboration'
  );
  const [message, setMessage] = useState(
    prefillMessage ||
    'I recently explored your portfolio and would love to discuss building something extraordinary together.'
  );
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const requestRef = useRef(null);

  // 'unrolling' | 'compose' | 'rolling' | 'fetching' | 'sent'
  const [sendPhase, setSendPhase] = useState('unrolling');
  const timersRef = useRef([]);
  const tlRef = useRef(null);
  const threeStateRef = useRef({
    unroll: 0,
    opacity: 1,
    posX: 0,
    posY: -2.4,
    posZ: 0,
    rotX: 0.55,
    rotY: -0.32,
    rotZ: 0.08,
    scale: 0.9,
  });

  const formattedDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const startUnrollEntrance = () => {
    timersRef.current.forEach(clearTimeout);
    if (tlRef.current) tlRef.current.kill();
    setSendPhase('unrolling');
    playSfx('paper');

    threeStateRef.current = {
      unroll: 0,
      opacity: 1,
      posX: 0,
      posY: -2.35,
      posZ: 0,
      rotX: 0.55,
      rotY: -0.32,
      rotZ: 0.08,
      scale: 0.9,
    };

    const tl = gsap.timeline();
    tl.to(threeStateRef.current, {
      posY: 0,
      posZ: 0.35,
      rotX: 0.38,
      rotY: -0.22,
      scale: 1,
      duration: 1.05,
      ease: 'power3.out',
    })
      .to(
        threeStateRef.current,
        {
          unroll: 1,
          posZ: 0,
          rotX: 0,
          rotY: 0,
          rotZ: 0,
          duration: 1.35,
          ease: 'power2.inOut',
        },
        '-=0.18'
      )
      .add(() => {
        setSendPhase('compose');
      })
      .to(threeStateRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: 'power1.out',
      });

    tlRef.current = tl;
  };

  useEffect(() => {
    startUnrollEntrance();
    return () => {
      const request = requestRef.current;
      requestRef.current = null;
      request?.abort();
      timersRef.current.forEach(clearTimeout);
      if (tlRef.current) tlRef.current.kill();
    };
  }, []);

  const buildFullLetterText = () => {
    const who = senderName.trim() || 'A Fellow Builder';
    const reply = senderEmail.trim() ? `\nReturn Address: ${senderEmail.trim()}` : '';
    return `Dated: ${formattedDate}\n\nTo Rachit Tiwari,\n\n${message.trim()}\n\nYours sincerely,\n${who}${reply}`;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (sendPhase !== 'compose' || requestRef.current) return;
    if (!WEB3FORMS_ACCESS_KEY) {
      setSendError('The contact form is temporarily unavailable. You can still copy your letter.');
      return;
    }
    if (!message.trim()) {
      setSendError('Write a message before sending your letter.');
      return;
    }

    const request = new AbortController();
    requestRef.current = request;
    const timeout = setTimeout(() => request.abort(), 12_000);
    setSendError('');
    setSending(true);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          name: senderName.trim() || 'A Fellow Builder',
          email: senderEmail.trim(),
          subject: subject.trim() || 'Letter for Rachit Tiwari',
          message: message.trim(),
        }),
        signal: request.signal,
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error('Submission rejected');
    } catch {
      if (requestRef.current === request) {
        setSendError('Your letter could not be sent. Your draft is still here. Try again in a moment.');
      }
      return;
    } finally {
      clearTimeout(timeout);
      if (requestRef.current === request) {
        requestRef.current = null;
        setSending(false);
      }
    }

    if (request.signal.aborted) return;

    timersRef.current.forEach(clearTimeout);
    if (tlRef.current) tlRef.current.kill();
    timersRef.current = [];

    // 1) Letter rolls back up in a 3D WebGL swoop
    setSendPhase('rolling');
    playSfx('paper');
    threeStateRef.current = {
      unroll: 1,
      opacity: 1,
      posX: 0,
      posY: 0,
      posZ: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scale: 1,
    };

    const tl = gsap.timeline();
    tl.to(threeStateRef.current, {
      unroll: 0,
      posY: 0.15,
      posZ: 0.3,
      rotX: 0.52,
      rotY: -0.28,
      rotZ: 0.08,
      scale: 0.72,
      duration: 1.15,
      ease: 'power2.inOut',
    });
    tlRef.current = tl;

    // 2) Pigeon swoops in, snatches the 3D scroll, and flies off screen
    const t1 = setTimeout(() => {
      setSendPhase('fetching');
      playSfx('pigeon');
      gsap.to(threeStateRef.current, {
        opacity: 0,
        posX: 0.4,
        posY: 0.6,
        scale: 0.4,
        delay: 0.92,
        duration: 0.25,
        ease: 'power1.in',
      });
    }, 1180);

    // 3) Show "MESSAGE SENT!" after the delivery animation.
    const t2 = setTimeout(() => {
      setSendPhase('sent');
      playSfx('chime');
    }, 3560);

    timersRef.current = [t1, t2];
  };

  const handleReset = () => {
    setSubject('');
    setMessage('');
    startUnrollEntrance();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildFullLetterText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <main className="letter-page-root letter-page-root--direct" id="contact">
      <div className="comic-stage-bg-lines" aria-hidden="true" />

      <div className="letter-direct-topbar">
        <span className="comic-kicker-pill">04 // CONTACT · NIGHT POST</span>
        <button
          type="button"
          className="comic-back-link"
          onClick={onBackToPortfolio}
        >
          ← BACK TO PORTFOLIO
        </button>
      </div>

      <section className="letter-direct-stage">
        {sendPhase !== 'sent' && (
          <LetterScrollCanvas scrollStateRef={threeStateRef} />
        )}

        {sendPhase !== 'sent' && (
          <div className={`parchment-scroll-shell parchment-shell--${sendPhase}`}>
            <form
              className="parchment-letter-card parchment-letter-card--direct"
              onSubmit={handleSend}
              aria-busy={sending}
            >
              <div className="parchment-coffee-stains" aria-hidden="true" />
              <div className="parchment-fold-v" aria-hidden="true" />
              <div className="parchment-fold-h" aria-hidden="true" />

              <div className="parchment-header-meta">
                <span className="parchment-postmark">NIGHT POST // EXPRESS</span>
                <span className="parchment-date">{formattedDate}</span>
              </div>

              <div className="parchment-salutation">To Rachit Tiwari,</div>

              <div className="parchment-subject-row">
                <label htmlFor="letter-subject" className="parchment-field-label">
                  Re:
                </label>
                <input
                  id="letter-subject"
                  type="text"
                  className="parchment-cursive-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject of your dispatch..."
                  disabled={sending || sendPhase !== 'compose'}
                />
              </div>

              <textarea
                className="parchment-cursive-textarea"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message in blue ink..."
                rows={5}
                required
                disabled={sending || sendPhase !== 'compose'}
              />

              <div className="parchment-signoff">
                <span className="parchment-yours">Yours sincerely,</span>
                <div className="parchment-sign-fields">
                  <input
                    type="text"
                    className="parchment-cursive-input"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Your Name"
                    disabled={sending || sendPhase !== 'compose'}
                  />
                  <input
                    type="email"
                    className="parchment-cursive-input"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="your@email.com"
                    aria-label="Your Email"
                    required
                    disabled={sending || sendPhase !== 'compose'}
                  />
                </div>
              </div>

              <div className="parchment-actions">
                <button
                  type="submit"
                  className="parchment-send-btn"
                  disabled={sending || sendPhase !== 'compose'}
                >
                  {sending ? 'SENDING LETTER…' : sendPhase === 'compose' ? 'SEND VIA CARRIER PIGEON 🕊️' : 'ROLLING SCROLL...'}
                </button>
                <button
                  type="button"
                  className="parchment-copy-btn"
                  onClick={handleCopy}
                  disabled={sendPhase !== 'compose'}
                >
                  {copied ? 'COPIED ✓' : 'COPY LETTER'}
                </button>
              </div>
              {sendError && <p className="parchment-send-error" role="alert">{sendError}</p>}
            </form>
          </div>
        )}

        {/* Carrier Pigeon swooping in & flying off-screen with the rolled scroll */}
        {sendPhase === 'fetching' && <CarrierPigeon phase={sendPhase} />}

        {/* Final "MESSAGE SENT!" Comic Confirmation */}
        {sendPhase === 'sent' && (
          <div className="letter-sent-card" role="status" aria-live="polite">
            <div className="letter-sent-badge">DISPATCH COMPLETE</div>
            <h2 className="letter-sent-title">MESSAGE SENT!</h2>
            <p className="letter-sent-copy">
              Our carrier pigeon has swooped off with your letter for{' '}
              <strong>Rachit Tiwari</strong>.
            </p>
            <div className="letter-sent-actions">
              <button
                type="button"
                className="parchment-copy-btn"
                onClick={handleReset}
              >
                WRITE ANOTHER ↺
              </button>
              <button
                type="button"
                className="parchment-copy-btn"
                onClick={onBackToPortfolio}
              >
                ← BACK TO PORTFOLIO
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
