import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { COMIC_PROJECTS } from '../utils/projectsComicData';

gsap.registerPlugin(ScrollTrigger);

// Scroll progress windows [start, end] for each of the 8 turning leaves:
// Leaf 0 = Cover -> Spread 1; Leaf 1..6 = Spread 1->2 .. Spread 6->7; Leaf 7 = Spread 7 -> Finale Spread 8.
const LEAF_RANGES = [
  [0.02, 0.11],
  [0.14, 0.22],
  [0.25, 0.33],
  [0.36, 0.44],
  [0.47, 0.55],
  [0.58, 0.66],
  [0.69, 0.77],
  [0.80, 0.89],
];

// Target scroll progress when clicking a chapter button (lands centered on that spread)
const CHAPTER_TARGETS = [0.125, 0.235, 0.345, 0.455, 0.565, 0.675, 0.785, 0.95];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/**
 * JoJo-style inked manga hand that sweeps in, pinches the page edge,
 * and arcs across the spine during each page turn.
 */
function JoJoPinchingHand({ handRef }) {
  return (
    <div className="jojo-hand-overlay" ref={handRef} aria-hidden="true">
      <svg
        viewBox="0 0 220 180"
        className="jojo-hand-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Dramatic JoJo speed-slash behind hand */}
        <path
          d="M198 32 L145 58 M208 66 L152 78 M192 104 L148 102"
          stroke="#d62828"
          strokeWidth="3.5"
          strokeLinecap="square"
        />

        {/* Wrist & Cuff (sharp angular JoJo manga shading) */}
        <path
          d="M126 112 L212 138 L198 176 L108 144 Z"
          fill="#161311"
          stroke="#161311"
          strokeWidth="4"
          strokeLinejoin="miter"
        />
        <path
          d="M128 118 L156 127 L146 154 L116 143 Z"
          fill="#e6b83c"
          stroke="#161311"
          strokeWidth="3"
        />

        {/* Back of hand / Palm */}
        <path
          d="M58 76 L112 68 L142 96 L128 134 L72 126 L48 98 Z"
          fill="#fdf9ef"
          stroke="#161311"
          strokeWidth="4.5"
          strokeLinejoin="miter"
        />

        {/* Araki-style angular hatching lines on knuckles/palm */}
        <path
          d="M84 82 L104 88 M88 92 L114 99 M94 102 L120 110 M76 112 L106 120"
          stroke="#161311"
          strokeWidth="2.5"
        />

        {/* Curled Middle, Ring & Pinky Fingers */}
        <path
          d="M68 102 L42 108 L36 122 L64 120 Z"
          fill="#f5eedc"
          stroke="#161311"
          strokeWidth="4"
          strokeLinejoin="miter"
        />
        <path
          d="M76 116 L50 124 L48 136 L78 132 Z"
          fill="#e9dec4"
          stroke="#161311"
          strokeWidth="4"
          strokeLinejoin="miter"
        />

        {/* Index Finger reaching to pinch */}
        <path
          d="M66 76 L26 60 L14 72 L24 84 L62 88 Z"
          fill="#fdf9ef"
          stroke="#161311"
          strokeWidth="4.5"
          strokeLinejoin="miter"
        />
        {/* Index knuckle crease */}
        <path d="M40 68 L36 78" stroke="#161311" strokeWidth="3" />

        {/* Thumb opposing index finger in a tight pinch */}
        <path
          d="M64 94 L28 96 L16 84 L26 75 L58 82 Z"
          fill="#f5eedc"
          stroke="#161311"
          strokeWidth="4.5"
          strokeLinejoin="miter"
        />

        {/* Pinch contact spark */}
        <path
          d="M12 78 L2 74 M14 70 L6 60 M14 86 L4 94"
          stroke="#d62828"
          strokeWidth="3.5"
          strokeLinecap="square"
        />
      </svg>
      <span className="jojo-hand-sfx">シュッ!!</span>
    </div>
  );
}

/**
 * Rearranged Manga Panel Left Page — 6 distinct asymmetric panel layouts (layout-0 .. layout-5)
 * inspired by Image 2's dynamic manga gutters and slanted cuts.
 */
function LeftProjectPage({ project, layoutIndex }) {
  const layoutClass = `manga-layout--${(layoutIndex % 6) + 1}`;

  return (
    <div className={`comic-page-inner comic-page-inner--left ${layoutClass}`}>
      <div className="comic-page-topbar">
        <span className="comic-ch-badge" style={{ '--panel-accent': project.accent }}>
          {project.chapter}
        </span>
        <span className="comic-cat-tag">{project.category}</span>
        <span className="comic-year-stamp">{project.year}</span>
      </div>

      <div className="manga-grid-left">
        {/* Panel A: Title + SFX Header Panel */}
        <div className="manga-panel manga-panel--title">
          <div className="comic-sfx-float" aria-hidden="true">
            {project.sfx}
          </div>
          <h2 className="comic-project-title">{project.title}</h2>
          <p className="comic-project-sub">{project.subtitle}</p>
        </div>

        {/* Panel B: Visual Artwork Panel */}
        <div className="manga-panel manga-panel--art">
          <img src={project.image} alt={project.title} className="comic-panel-img" loading="lazy" />
          <div className="comic-panel-halftone" aria-hidden="true" />
          <span className="comic-status-sticker" style={{ '--panel-accent': project.accent }}>
            {project.status}
          </span>
        </div>

        {/* Panel C: Narration / Synopsis Box */}
        <div className="manga-panel manga-panel--synopsis">
          <div className="comic-box-label">SYNOPSIS //</div>
          <p className="comic-description">{project.description}</p>
        </div>

        {/* Panel D: Key Highlights Strip */}
        <div className="manga-panel manga-panel--highlights">
          <ul className="comic-highlights">
            {project.highlights.map((item, idx) => (
              <li key={idx} className="comic-highlight-item">
                <span className="comic-bullet-diamond" style={{ background: project.accent }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="comic-page-footer">
        <span>RACHIT // ARCHIVE</span>
        <span className="comic-page-num">PG. {project.pageLeft}</span>
      </div>
    </div>
  );
}

/**
 * Rearranged Manga Panel Right Page — Repo links, System Specs, and Tech Arsenal
 * in 6 distinct panel arrangements.
 */
function RightRepoPage({ project, layoutIndex }) {
  const layoutClass = `manga-right-layout--${(layoutIndex % 6) + 1}`;

  return (
    <div className={`comic-page-inner comic-page-inner--right ${layoutClass}`}>
      <div className="comic-page-topbar">
        <span className="comic-cat-tag">REPOSITORY &amp; SPECS</span>
        <span className="comic-ch-badge comic-ch-badge--dark">SPREAD {project.chapter}</span>
      </div>

      <div className="manga-grid-right">
        {/* Panel R1: Repo Card */}
        <div className="manga-panel manga-panel--repo comic-repo-card">
          <div className="comic-repo-header">
            <span className="comic-repo-kicker">SOURCE CODE // GITHUB</span>
            <span className="comic-repo-branch">main</span>
          </div>
          <div className="comic-repo-name">{project.repoName}</div>
          <div className="comic-action-row">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="comic-action-btn comic-action-btn--primary"
              style={{ '--btn-accent': project.accent }}
            >
              OPEN REPO →
            </a>
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target={project.liveUrl.startsWith('http') ? '_blank' : undefined}
                rel={project.liveUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="comic-action-btn"
              >
                LIVE DEMO ↗
              </a>
            )}
          </div>
        </div>

        {/* Panel R2: Specs Grid */}
        <div className="manga-panel manga-panel--specs">
          <div className="comic-section-heading">SYSTEM SPECS //</div>
          <div className="comic-specs-grid">
            {project.specs.map((spec) => (
              <div key={spec.label} className="comic-spec-cell">
                <span className="comic-spec-label">{spec.label}</span>
                <span className="comic-spec-value">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Panel R3: Tech Arsenal */}
        <div className="manga-panel manga-panel--stack">
          <div className="comic-section-heading">TECH ARSENAL //</div>
          <div className="comic-tech-tags">
            {project.tech.map((t) => (
              <span key={t} className="comic-tech-tag">
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Panel R4: JoJo Next Cue */}
        <div className="manga-panel manga-panel--cue comic-next-cue">
          <span>TURN PAGE FOR NEXT CHAPTER →</span>
        </div>
      </div>

      <div className="comic-page-footer">
        <span className="comic-page-num">PG. {project.pageRight}</span>
        <span>RACHIT // VOL. 01</span>
      </div>
    </div>
  );
}

function CoverFront() {
  return (
    <div className="comic-cover-front">
      <div className="comic-cover-speedlines" aria-hidden="true" />
      <div className="comic-cover-top">
        <span className="comic-cover-issue">02 // PROJECTS · 07 BUILDS</span>
        <span className="comic-cover-price">16 PAGES</span>
      </div>

      <div className="comic-cover-emblem">
        <div className="comic-cover-sfx" aria-hidden="true">
          ゴゴゴゴ
        </div>
        <div className="comic-cover-kicker">RACHIT TIWARI PRESENTS</div>
        <h2 className="comic-cover-title">
          PROJECT
          <br />
          <span>ARCHIVE</span>
        </h2>
        <div className="comic-cover-sub">HARD-EDGE MANGA EDITION // VOL. 01</div>
      </div>

      <div className="comic-cover-strip">
        <span>SCROLL DOWN TO OPEN</span>
        <span className="comic-cover-arrow">▼</span>
      </div>
    </div>
  );
}

function FinaleLeftPage() {
  return (
    <div className="comic-page-inner comic-page-inner--left finale-page finale-page--left">
      <div className="comic-page-topbar">
        <span className="comic-ch-badge" style={{ '--panel-accent': '#d62828' }}>
          FINALE
        </span>
        <span className="comic-cat-tag">EPILOGUE // SIDE A</span>
        <span className="comic-year-stamp">2026+</span>
      </div>

      <div className="finale-grid-left">
        {/* Panel 1: Massive tilted JoJo slam headline */}
        <div className="manga-panel finale-panel--hero">
          <div className="comic-sfx-float finale-sfx-menacing" aria-hidden="true">
            ゴゴゴゴ
          </div>
          <div className="finale-kicker-tag">STATUS: UNSTOPPABLE</div>
          <h2 className="finale-big-title">
            MORE TO
            <span>COME</span>
          </h2>
          <div className="finale-cook-stamp">LET HIM COOK 🧑‍🍳</div>
        </div>

        {/* Panel 2: Funky 3AM Prod Quote */}
        <div className="manga-panel finale-panel--quote">
          <div className="comic-box-label">DEV LOG // 03:00 AM</div>
          <p className="finale-quote-text">
            “NO CAP, STILL PUSHING TO PROD AT 3AM”
          </p>
          <span className="finale-quote-sub">
            git commit -m &quot;fixed it (real)&quot; // sleep.exe not responding
          </span>
        </div>

        {/* Panel 3: 3AM Dev Telemetry Strip */}
        <div className="finale-stats-row">
          <div className="manga-panel finale-stat-box">
            <span className="finale-stat-k">SLEEP</span>
            <span className="finale-stat-v">404</span>
          </div>
          <div className="manga-panel finale-stat-box finale-stat-box--gold">
            <span className="finale-stat-k">CAFFEINE</span>
            <span className="finale-stat-v">9000+</span>
          </div>
          <div className="manga-panel finale-stat-box finale-stat-box--ink">
            <span className="finale-stat-k">BRAIN</span>
            <span className="finale-stat-v">COOKING</span>
          </div>
        </div>
      </div>

      <div className="comic-page-footer">
        <span>RACHIT // ARCHIVE</span>
        <span className="comic-page-num">PG. 15</span>
      </div>
    </div>
  );
}

function FinaleRightPage({ onBackToPortfolio }) {
  return (
    <div className="comic-page-inner comic-page-inner--right finale-page finale-page--right">
      <div className="comic-page-topbar">
        <span className="comic-cat-tag">SEASON 02 TEASER</span>
        <span className="comic-ch-badge comic-ch-badge--dark">EPILOGUE // SIDE B</span>
      </div>

      <div className="finale-grid-right">
        {/* Panel 1: JoJo To Be Continued Arrow */}
        <div className="manga-panel finale-panel--tbc">
          <div className="comic-panel-halftone" aria-hidden="true" />
          <div className="finale-tbc-eyebrow">NEW REPOS DROPPING SOON™</div>
          <div className="finale-tbc-arrow">
            <span>◀━━</span>
            <strong>TO BE CONTINUED</strong>
          </div>
        </div>

        {/* Panel 2: What's Cooking Next */}
        <div className="manga-panel finale-panel--kitchen">
          <div className="comic-section-heading">IN THE KITCHEN //</div>
          <ul className="finale-kitchen-list">
            <li>
              <span className="finale-emoji-badge">⚡</span>
              <span>WEIRDER AI AGENTS &amp; 3D WEB EXPERIMENTS</span>
            </li>
            <li>
              <span className="finale-emoji-badge">🛠️</span>
              <span>ZERO-SLEEP HACKATHON SPEEDRUNS</span>
            </li>
            <li>
              <span className="finale-emoji-badge">🚀</span>
              <span>OPEN-SOURCE TOOLS BUILT FOR CHAOS &amp; SPEED</span>
            </li>
          </ul>
        </div>

        {/* Panel 3: Funky CTA & Stamp */}
        <div className="manga-panel finale-panel--cta">
          <div className="comic-action-row">
            <a
              href="https://github.com/Rachit-Tiwari-7"
              target="_blank"
              rel="noreferrer"
              className="comic-action-btn comic-action-btn--primary"
              style={{ '--btn-accent': '#d62828' }}
            >
              FOLLOW ON GITHUB →
            </a>
            <button
              type="button"
              className="comic-action-btn"
              onClick={onBackToPortfolio}
            >
              PORTFOLIO HOME ↗
            </button>
          </div>
          <div className="finale-end-stamp">END OF VOL. 01 — STAY TUNED!!</div>
        </div>
      </div>

      <div className="comic-page-footer">
        <span className="comic-page-num">PG. 16</span>
        <span>RACHIT // VOL. 01</span>
      </div>
    </div>
  );
}

export default function ProjectsComicBook({ onBackToPortfolio }) {
  const trackRef = useRef(null);
  const bookRef = useRef(null);
  const leftBoardRef = useRef(null);
  const edgesRef = useRef([]);
  const handRef = useRef(null);
  const leafRefs = useRef([]);
  const stRef = useRef(null);
  const [activeSpread, setActiveSpread] = useState(-1);

  useEffect(() => {
    const track = trackRef.current;
    const book = bookRef.current;
    const leftBoard = leftBoardRef.current;
    const hand = handRef.current;
    if (!track || !book) return;

    const applyProgress = (p) => {
      // 1) Top-down isometric closed book -> flat open reading view
      const openT = clamp01((p - LEAF_RANGES[0][0]) / (LEAF_RANGES[0][1] - LEAF_RANGES[0][0]));
      const easedOpen = openT < 0.5 ? 4 * openT * openT * openT : 1 - Math.pow(-2 * openT + 2, 3) / 2;

      const shiftX = -25 * (1 - easedOpen);
      const tiltX = 38 * (1 - easedOpen); // 38deg top-down angle -> 0deg flat reading view
      const tiltZ = -24 * (1 - easedOpen); // -24deg isometric rotation -> 0deg aligned
      const bookScale = 0.88 + 0.12 * easedOpen;

      book.style.transform = `translateX(${shiftX}%) rotateX(${tiltX}deg) rotateZ(${tiltZ}deg) scale(${bookScale})`;

      // Hide left back board while book is closed so only the closed cover shows;
      // fade out 3D closed-book thickness edges once flat open.
      if (leftBoard) {
        leftBoard.style.opacity = String(clamp01((easedOpen - 0.45) / 0.25));
      }
      const edgeOpacity = String(clamp01(1 - easedOpen * 1.4));
      edgesRef.current.forEach((el) => {
        if (el) el.style.opacity = edgeOpacity;
      });

      // 2) Flip each of the 6 leaves and track active turning leaf for the JoJo hand
      let currentSpread = -1;
      let activeTurnT = null;

      LEAF_RANGES.forEach(([start, end], i) => {
        const leaf = leafRefs.current[i];
        if (!leaf) return;

        const t = clamp01((p - start) / (end - start));
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const deg = -180 * eased;

        const isFlipped = deg <= -90;
        const zIndex = isFlipped ? 20 + (i + 1) : 20 + (LEAF_RANGES.length - i);
        // Apply translateZ BEFORE rotateY so positive Z always stays toward the viewer!
        const tz = isFlipped ? (i + 1) * 1.2 : (LEAF_RANGES.length - i) * 1.2;

        leaf.style.transform = `translateZ(${tz}px) rotateY(${deg}deg)`;
        leaf.style.zIndex = String(zIndex);

        if (t > 0 && t < 1) {
          activeTurnT = eased;
        }
        if (t > 0.5) {
          currentSpread = i;
        }
      });

      // 3) Animate JoJo pinching hand sweeping in, grabbing page edge, and turning across spine
      if (hand) {
        if (activeTurnT === null) {
          hand.style.opacity = '0';
          hand.style.transform = 'translate3d(180px, 40px, 90px) rotate(14deg) scale(0.92)';
        } else {
          // Fade in quickly at start, fade out at end of turn
          const fadeIn = clamp01(activeTurnT / 0.14);
          const fadeOut = clamp01((1 - activeTurnT) / 0.14);
          const opacity = Math.min(fadeIn, fadeOut);

          // Arc from right page edge (+340px) across spine to left page edge (-320px)
          const moveT = clamp01((activeTurnT - 0.1) / 0.8);
          const handX = 340 - 660 * moveT;
          const handY = -36 * Math.sin(moveT * Math.PI) + 18;
          const handRot = 10 - 28 * moveT;
          const pinchScale = 0.96 + 0.06 * Math.sin(moveT * Math.PI);

          hand.style.opacity = String(opacity);
          hand.style.transform = `translate3d(${handX}px, ${handY}px, 120px) rotate(${handRot}deg) scale(${pinchScale})`;
        }
      }

      setActiveSpread((prev) => (prev === currentSpread ? prev : currentSpread));
    };

    applyProgress(0);

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      onUpdate: (self) => {
        applyProgress(self.progress);
      },
    });
    stRef.current = st;

    return () => {
      st.kill();
      stRef.current = null;
    };
  }, []);

  const jumpToChapter = (index) => {
    const st = stRef.current;
    if (!st) return;
    const targetScroll = st.start + (st.end - st.start) * CHAPTER_TARGETS[index];
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  return (
    <main className="comic-projects-root" id="projects">
      {/* Intro Hero Banner */}
      <section className="comic-projects-intro">
        <div className="comic-intro-grid">
          <div className="comic-intro-kicker">
            <span className="comic-kicker-pill">02 // PROJECTS · 07 BUILDS · 16 PAGES</span>
            <button
              type="button"
              className="comic-back-link"
              onClick={onBackToPortfolio}
            >
              ← BACK TO PORTFOLIO
            </button>
          </div>
          <h1 className="comic-intro-headline">
            THE <span>PROJECT</span> CHRONICLES
          </h1>
          <p className="comic-intro-lead">
            Scroll down to unfold the top-down comic book. Watch the JoJo manga hand pinch and flip
            through 7 project spreads — plain-English breakdowns on the left, live repos &amp; specs on the right.
          </p>
          <div className="comic-scroll-cue">
            <span>SCROLL DOWN TO OPEN COVER</span>
            <span className="comic-scroll-arrow">↓</span>
          </div>
        </div>
      </section>

      {/* Desktop 3D Scroll-Driven Comic Book */}
      <section className="comic-book-scroll-track" ref={trackRef}>
        <div className="comic-book-sticky">
          <div className="comic-stage-bg-lines" aria-hidden="true" />

          <div className="comic-perspective-wrap">
            <div className="comic-book" ref={bookRef}>
              {/* 3D Book Thickness Edges (visible in top-down closed & isometric state) */}
              <div
                className="comic-book-spine-3d"
                ref={(el) => { edgesRef.current[0] = el; }}
                aria-hidden="true"
              />
              <div
                className="comic-book-pages-edge-3d"
                ref={(el) => { edgesRef.current[1] = el; }}
                aria-hidden="true"
              />
              <div
                className="comic-book-bottom-3d"
                ref={(el) => { edgesRef.current[2] = el; }}
                aria-hidden="true"
              />

              {/* Stationary Left Back Board */}
              <div className="comic-board-left" ref={leftBoardRef} aria-hidden="true">
                <div className="comic-board-inside">RACHIT // VOL. 01</div>
              </div>

              {/* Stationary Right Back Board (Finale Spread Right Page) */}
              <div className="comic-board-right">
                <FinaleRightPage onBackToPortfolio={onBackToPortfolio} />
              </div>

              {/* 8 Turning Leaves (Cover + 6 Project Transitions + Transition to Finale) */}
              {LEAF_RANGES.map((_, i) => (
                <div
                  key={i < COMIC_PROJECTS.length ? COMIC_PROJECTS[i].id : 'finale-leaf'}
                  className={`comic-leaf ${i === 0 ? 'comic-leaf--cover' : ''}`}
                  ref={(el) => {
                    leafRefs.current[i] = el;
                  }}
                >
                  <div className="comic-leaf-face comic-leaf-face--front">
                    {i === 0 ? (
                      <CoverFront />
                    ) : (
                      <RightRepoPage project={COMIC_PROJECTS[i - 1]} layoutIndex={i - 1} />
                    )}
                  </div>
                  <div className="comic-leaf-face comic-leaf-face--back">
                    {i < COMIC_PROJECTS.length ? (
                      <LeftProjectPage project={COMIC_PROJECTS[i]} layoutIndex={i} />
                    ) : (
                      <FinaleLeftPage />
                    )}
                  </div>
                </div>
              ))}

              {/* Center Spine Shadow */}
              <div className="comic-spine-gutter" aria-hidden="true" />
            </div>

            {/* JoJo Manga Pinching Hand Overlay */}
            <JoJoPinchingHand handRef={handRef} />
          </div>

          {/* Bottom Chapter Quick-Jump Bar */}
          <nav className="comic-chapter-bar" aria-label="Comic chapters">
            <span className="comic-chapter-status">
              {activeSpread < 0
                ? 'COVER // CLOSED'
                : activeSpread < COMIC_PROJECTS.length
                  ? `${COMIC_PROJECTS[activeSpread].chapter} — ${COMIC_PROJECTS[activeSpread].title}`
                  : 'FINALE — LET HIM COOK 🧑‍🍳'}
            </span>
            <div className="comic-chapter-pills">
              {COMIC_PROJECTS.map((proj, idx) => (
                <button
                  key={proj.id}
                  type="button"
                  className={`comic-chapter-btn ${activeSpread === idx ? 'is-active' : ''}`}
                  onClick={() => jumpToChapter(idx)}
                >
                  0{idx + 1}
                </button>
              ))}
              <button
                type="button"
                className={`comic-chapter-btn comic-chapter-btn--finale ${
                  activeSpread === COMIC_PROJECTS.length ? 'is-active' : ''
                }`}
                onClick={() => jumpToChapter(COMIC_PROJECTS.length)}
              >
                FIN
              </button>
            </div>
          </nav>
        </div>
      </section>

      {/* Mobile / Tablet Fallback Stack (< 900px) */}
      <section className="comic-mobile-stack" aria-label="Project comic spreads">
        {COMIC_PROJECTS.map((proj, idx) => (
          <article key={proj.id} className="comic-mobile-spread">
            <div className="comic-mobile-card">
              <LeftProjectPage project={proj} layoutIndex={idx} />
            </div>
            <div className="comic-mobile-card">
              <RightRepoPage project={proj} layoutIndex={idx} />
            </div>
          </article>
        ))}
        <article className="comic-mobile-spread">
          <div className="comic-mobile-card">
            <FinaleLeftPage />
          </div>
          <div className="comic-mobile-card">
            <FinaleRightPage onBackToPortfolio={onBackToPortfolio} />
          </div>
        </article>
      </section>
    </main>
  );
}
