import React from 'react';
import hireBanner from '../assets/pls-hire-me-banner.webp';
import { playSfx } from '../utils/sfx';

export default function Footer({ onOpenLetter }) {
  const triggerHireEasterEgg = () => {
    playSfx('chime');
    onOpenLetter?.("Hey Rachit! Saw your 'pls hire me 🙏' banner — let's build something awesome together.");
  };

  return (
    <footer className="paper-footer paper-footer--hire" id="contact">
      {/* Dedicated photo stage so bottom metadata bar NEVER covers the face */}
      <div className="footer-hire-stage">
        <div
          className="footer-hire-bg"
          style={{ backgroundImage: `url(${hireBanner})` }}
          aria-hidden="true"
        />
        <div className="footer-hire-scrim" aria-hidden="true" />

        <div className="footer-top">
          <div className="paper-footer-eyebrow">the bottom of the page</div>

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

        {/* Left & Right texts + Amitabh circular cameo flanking the centered face */}
        <div className="footer-center-flanks">
          <div className="footer-flank-left">
            <h2 className="footer-left-name">
              RACHIT
              <br />
              TIWARI
            </h2>
          </div>

          <div className="footer-flank-spacer" aria-hidden="true" />

          <div className="footer-flank-right">
            <button
              type="button"
              className="footer-pls-hire-callout"
              onClick={triggerHireEasterEgg}
              title="Click to send a quick hire note ✉"
            >
              <span className="footer-pls-hire-text">pls hire me</span>{' '}
              <span className="footer-pls-hire-emoji" role="img" aria-label="please hands">
                🙏
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Lowered metadata dock below the photo stage so face & chin stay 100% visible */}
      <div className="footer-bottom-dock">
        <div className="footer-meta">
          <div>
            <h4>©2026</h4>
            <p>RACHIT TIWARI STUDIO</p>
          </div>

          <div>
            <h4>BUSINESS ENQUIRY</h4>
            <a href="mailto:rachittiwari2007up@gmail.com">E: rachittiwari2007up@gmail.com</a>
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
      </div>
    </footer>
  );
}
