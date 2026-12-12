import React from 'react';

const PENNANT_LINKS = [
  { label: 'PROFILE', href: '#profile', color: '#cd2127', rot: '-4deg' },
  { label: 'WORK', href: '#work', color: '#1c2329', rot: '3deg' },
  { label: 'STACK', href: '#stack', color: '#e6b83c', rot: '-3deg', darkText: true },
  { label: 'GITHUB', href: 'https://github.com/Rachit-Tiwari-7', color: '#3b6ea5', rot: '4deg', external: true },
  { label: 'TOP ↑', href: '#top', color: '#2d4540', rot: '-2deg' },
];

export default function Footer({ onOpenLetter }) {
  return (
    <footer className="paper-footer" id="contact">
      {/* Torn-paper edge from Tech Stack */}
      <div className="paper-torn-divider paper-torn-divider--footer" aria-hidden="true">
        <svg viewBox="0 0 1440 54" preserveAspectRatio="none" className="paper-torn-svg">
          <path
            d="M0,24 L54,10 L108,36 L166,14 L224,38 L280,12 L338,34 L396,16 L454,40 L512,14 L570,32 L628,12 L686,38 L744,16 L802,34 L860,10 L918,36 L976,14 L1034,38 L1092,16 L1150,34 L1208,12 L1266,36 L1324,14 L1382,32 L1440,18 L1440,54 L0,54 Z"
            fill="#ddeff9"
          />
        </svg>
      </div>

      <div className="footer-top">
        <div>
          <div className="paper-footer-eyebrow">the bottom of the page</div>
          <h2 className="footer-headline">
            Ready to build
            <br />
            something bold?
          </h2>
        </div>

        <div className="footer-cta-row">
          <button
            type="button"
            className="footer-pill footer-pill--ink"
            onClick={onOpenLetter}
          >
            GET IN TOUCH ✉
          </button>
          <button
            type="button"
            className="footer-pill"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            BACK TO TOP ↑
          </button>
        </div>
      </div>

      {/* Clothesline pennant flags */}
      <div className="paper-clothesline" aria-label="Quick navigation flags">
        <div className="paper-clothesline-cord" />
        <div className="paper-pennant-row">
          {PENNANT_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className={`paper-pennant ${item.darkText ? 'is-dark-text' : ''}`}
              style={{ '--flag-bg': item.color, '--flag-rot': item.rot }}
            >
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="footer-meta">
        <div>
          <h4>©2026</h4>
          <p>RACHIT TIWARI STUDIO</p>
        </div>

        <div>
          <h4>BUSINESS ENQUIRY</h4>
          <a href="mailto:hello@rachittiwari.dev">E: hello@rachittiwari.dev</a>
          <a href="#contact">Available for select collaborations</a>
        </div>

        <div>
          <h4>ORGANISATIONS</h4>
          <a href="https://github.com/Rachit-Tiwari-7" target="_blank" rel="noreferrer">
            GitHub · Rachit-Tiwari-7
          </a>
          <a href="#stack">Sharedots · Engineering</a>
        </div>
      </div>

      {/* Ink dot-matrix giant paper wordmark */}
      <div className="footer-wordmark-wrap" aria-hidden="true">
        <svg className="footer-wordmark-svg" viewBox="0 0 1200 210">
          <defs>
            <pattern
              id="dotMatrixFill"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="3" cy="3" r="1.45" fill="rgba(18, 50, 74, 0.24)" />
            </pattern>
          </defs>
          <text
            x="50%"
            y="175"
            textAnchor="middle"
            fill="url(#dotMatrixFill)"
            stroke="rgba(18, 50, 74, 0.26)"
            strokeWidth="1.2"
            fontFamily="DM Sans, Space Grotesk, sans-serif"
            fontWeight="800"
            fontSize="205"
            letterSpacing="12"
          >
            RACHIT
          </text>
        </svg>
      </div>
    </footer>
  );
}
