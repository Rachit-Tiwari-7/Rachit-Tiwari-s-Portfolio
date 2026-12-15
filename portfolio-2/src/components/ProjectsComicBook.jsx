import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COMIC_PROJECTS, COMIC_SPREAD_COUNT } from '../utils/projectsComicData';
import { reducedMotion } from '../utils/performance';
import { useComicBookMotion } from './useComicBookMotion';
import { playSfx } from '../utils/sfx';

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
function LeftProjectPage({ project, layoutIndex, loadImage = true, lazyImage = true }) {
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
        <figure className="manga-panel manga-panel--art">
          <div className="comic-artwork">
            <div className="comic-art-layout">
              {loadImage && (
                <img
                  src={`/project-covers/${project.id}.webp`}
                  alt={project.imageAlt}
                  className="comic-panel-img"
                  width="640"
                  height="960"
                  loading={lazyImage ? 'lazy' : 'eager'}
                  decoding="async"
                />
              )}
              <span className="comic-art-label">{project.imageCaption}</span>
            </div>
          </div>
          <figcaption className="comic-art-caption">
            <span className="comic-art-status">{project.status}</span>
            {project.imageDetails && <small>{project.imageDetails}</small>}
            {project.imageSteps && (
              <ol className="comic-art-steps" aria-label="Hackathon workflow">
                {project.imageSteps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            )}
            {project.imageLegend && (
              <ul className="comic-art-legend" aria-label="Segmentation mask legend">
                {project.imageLegend.map(({ label, color }) => (
                  <li key={label}>
                    <span className="comic-mask-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            )}
          </figcaption>
        </figure>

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

function CoverFront({ mobile = false }) {
  return (
    <div className="comic-cover-front">
      <div className="comic-cover-speedlines" aria-hidden="true" />
      <div className="comic-cover-top">
        <span className="comic-cover-issue">02 // PROJECTS · {String(COMIC_PROJECTS.length).padStart(2, '0')} BUILDS</span>
        <span className="comic-cover-price">{COMIC_SPREAD_COUNT * 2} PAGES</span>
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
        <span>{mobile ? 'TAP TO OPEN' : 'CLICK TO OPEN'}</span>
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

export default function ProjectsComicBook({ onBackToPortfolio, mobile }) {
  if (mobile) return <MobileProjects onBackToPortfolio={onBackToPortfolio} />;
  return <DesktopProjects onBackToPortfolio={onBackToPortfolio} />;
}

function BookStack({ side, stackRef }) {
  return (
    <div className={`comic-binding comic-binding--${side}`} ref={stackRef} aria-hidden="true">
      <div className="comic-binding-board" />
      <div className="comic-paper-block">
        <div className="comic-paper-edge comic-paper-edge--fore" />
        <div className="comic-paper-edge comic-paper-edge--top" />
        <div className="comic-paper-edge comic-paper-edge--bottom" />
      </div>
    </div>
  );
}

function ProjectSectionSign() {
  return <h2 className="comic-section-sign">Projects</h2>;
}

function DesktopProjects({ onBackToPortfolio }) {
  const {
    stageRef, bookRef, stackRefs, leafRefs, handRef, phase, activeSpread, leafCount, open, step,
  } = useComicBookMotion();
  const tiltRef = useRef(null);
  const tiltBounds = useRef(null);
  const tiltFrame = useRef(0);
  const nextRef = useRef(null);
  const coverRef = useRef(null);
  const focusNext = useRef(false);
  const focusCover = useRef(false);
  const closed = phase === 'closed';

  useEffect(() => {
    if (phase === 'open' && focusNext.current) {
      nextRef.current?.focus({ preventScroll: true });
      focusNext.current = false;
    } else if (phase === 'closed' && focusCover.current) {
      coverRef.current?.focus({ preventScroll: true });
      focusCover.current = false;
    }
  }, [phase]);

  useEffect(() => () => cancelAnimationFrame(tiltFrame.current), []);

  const tilt = (event) => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    tiltBounds.current ??= event.currentTarget.getBoundingClientRect();
    const { left, top, width, height } = tiltBounds.current;
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    cancelAnimationFrame(tiltFrame.current);
    tiltFrame.current = requestAnimationFrame(() => {
      tiltRef.current.style.transform = `rotateX(${-y * 6}deg) rotateY(${x * 8}deg)`;
    });
  };

  const resetTilt = () => {
    tiltBounds.current = null;
    cancelAnimationFrame(tiltFrame.current);
    tiltRef.current.style.transform = '';
  };

  const openArchive = () => {
    resetTilt();
    open();
  };

  const changeSpread = (direction) => {
    if (step(direction)) focusCover.current = true;
  };

  const onKeyDown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (closed && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      focusNext.current = true;
      openArchive();
    } else if (phase === 'open' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      changeSpread(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };

  return (
    <section className="comic-book-scroll-track" ref={stageRef} aria-label="Project Archive">
      <div className="comic-book-sticky">
        <div className="comic-stage-bg-lines" aria-hidden="true" />

        <div
          ref={coverRef}
          className={`comic-perspective-wrap ${closed ? 'is-closed' : 'is-open'}`}
          onClick={closed ? openArchive : undefined}
          onKeyDown={onKeyDown}
          onPointerMove={closed ? tilt : undefined}
          onPointerLeave={resetTilt}
          role={closed ? 'button' : undefined}
          tabIndex={closed ? 0 : undefined}
          aria-label={closed ? 'Open Project Archive' : undefined}
        >
          {closed && (
            <div className="comic-thought-bubble" aria-hidden="true">click to see projects</div>
          )}

          <div className="comic-book-rig" ref={tiltRef}>
            <div className="comic-book" ref={bookRef}>
              <BookStack side="left" stackRef={(node) => { stackRefs.current[0] = node; }} />
              <BookStack side="right" stackRef={(node) => { stackRefs.current[1] = node; }} />
              <div className="comic-bound-spine" aria-hidden="true" />

              <div className="comic-board-right" inert={activeSpread !== leafCount - 1}>
                <FinaleRightPage onBackToPortfolio={onBackToPortfolio} />
              </div>

              {Array.from({ length: leafCount }, (_, i) => (
                <div
                  key={COMIC_PROJECTS[i]?.id ?? 'finale-leaf'}
                  className={`comic-leaf ${i === 0 ? 'comic-leaf--cover' : ''}`}
                  ref={(node) => { leafRefs.current[i] = node; }}
                >
                  <div className="comic-leaf-rim" aria-hidden="true"><i /><i /><i /></div>
                  <div className="comic-leaf-face comic-leaf-face--front" inert={activeSpread !== i - 1}>
                    {i === 0 ? (
                      <CoverFront />
                    ) : (
                      <RightRepoPage project={COMIC_PROJECTS[i - 1]} layoutIndex={i - 1} />
                    )}
                  </div>
                  <div className="comic-leaf-face comic-leaf-face--back" inert={activeSpread !== i}>
                    {i < COMIC_PROJECTS.length ? (
                      <LeftProjectPage project={COMIC_PROJECTS[i]} layoutIndex={i} lazyImage={false}
                        loadImage={phase !== 'closed' && Math.abs(i - Math.max(0, activeSpread)) <= 1} />
                    ) : (
                      <FinaleLeftPage />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <JoJoPinchingHand handRef={handRef} />

          {phase === 'open' && (
            <>
              <button
                type="button"
                className="comic-flip-btn comic-flip-btn--prev comic-flip-edge comic-flip-edge--left"
                onClick={() => changeSpread(-1)}
                aria-label={activeSpread === 0 ? 'Close Project Archive from the first spread' : 'Flip back to previous spread'}
              >
                <span className="comic-flip-btn-arrow">◀</span>
                <span>PREV</span>
              </button>
              <button
                ref={nextRef}
                type="button"
                className="comic-flip-btn comic-flip-btn--next comic-flip-edge comic-flip-edge--right"
                onClick={() => changeSpread(1)}
                aria-label={activeSpread === leafCount - 1 ? 'Close Project Archive from the last spread' : 'Flip forward to next spread'}
              >
                <span>NEXT</span>
                <span className="comic-flip-btn-arrow">▶</span>
              </button>
              <span className="comic-spread-count" aria-live="polite">Spread {activeSpread + 1} of {leafCount}</span>
            </>
          )}
        </div>
        <ProjectSectionSign />
      </div>
    </section>
  );
}

function MobileProjects({ onBackToPortfolio }) {
  const [chapter, setChapter] = useState(-1);
  const stage = useRef(null);
  const leaf = useRef(null);
  const cover = useRef(null);
  const controls = useRef(null);
  const animation = useRef(null);
  const direction = useRef(0);
  const chapterChanged = useRef(false);
  const project = COMIC_PROJECTS[chapter];
  const closed = chapter === -1;

  useLayoutEffect(() => {
    if (!chapterChanged.current) return;
    chapterChanged.current = false;
    if (closed) cover.current.focus({ preventScroll: true });
    else if (!controls.current.contains(document.activeElement)) controls.current.focus({ preventScroll: true });

    if (!reducedMotion.matches) {
      const k = direction.current;
      animation.current = leaf.current.animate([
        { rotate: `0 1 0 ${k * 55}deg`, opacity: 0.4 },
        { rotate: '0 1 0 0deg', opacity: 1 },
      ], { duration: 390, easing: 'cubic-bezier(.16, .8, .26, 1)' });
    }
  }, [chapter, closed]);

  useLayoutEffect(() => () => {
    if (!animation.current) return;
    animation.current.onfinish = null;
    animation.current.cancel();
  }, []);

  function turn(nextChapter) {
    if (nextChapter === chapter || animation.current?.playState === 'running') return;
    const next = nextChapter < 0 || nextChapter >= COMIC_SPREAD_COUNT ? -1 : nextChapter;
    direction.current = nextChapter > chapter ? 1 : -1;
    playSfx('flip');

    const commit = () => {
      chapterChanged.current = true;
      setChapter(next);
    };
    if (!closed) stage.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (reducedMotion.matches) {
      commit();
      return;
    }

    const outgoing = leaf.current.animate([
      { rotate: '0 1 0 0deg', opacity: 1 },
      { rotate: `0 1 0 ${direction.current * -79}deg`, opacity: 0 },
    ], { duration: closed ? 410 : 290, easing: 'cubic-bezier(.55, .05, .84, .45)', fill: 'forwards' });
    animation.current = outgoing;
    outgoing.onfinish = commit;
  }

  return (
    <section className="comic-pocket-book" aria-label="Project Archive">
      <div className="comic-pocket-stage" ref={stage}>
        {!closed && (
          <div className="comic-pocket-controls" ref={controls} tabIndex={-1} role="group" aria-label="Project Archive controls">
            <button type="button" onClick={() => turn(chapter - 1)} aria-label={chapter === 0 ? 'Close archive from first chapter' : 'Previous chapter'}>←</button>
            <select aria-label="Jump to a project" value="" onChange={(event) => turn(Number(event.target.value))}>
              <option value="" disabled>Jump…</option>
              {COMIC_PROJECTS.map((item, index) => <option key={item.id} value={index}>{item.chapter} / {item.title}</option>)}
              <option value={COMIC_PROJECTS.length}>Epilogue</option>
            </select>
            <button type="button" onClick={() => turn(chapter + 1)} aria-label={chapter === COMIC_SPREAD_COUNT - 1 ? 'Close archive from last chapter' : 'Next chapter'}>→</button>
            <button type="button" onClick={() => turn(-1)} aria-label="Close Project Archive">×</button>
            <span className="comic-pocket-status" role="status">{project?.title ?? 'Epilogue'} · {chapter + 1} of {COMIC_SPREAD_COUNT}</span>
          </div>
        )}

        <div className={`comic-pocket-perspective${closed ? ' is-closed' : ''}`}>
          <div className="comic-pocket-leaf" key={chapter} ref={leaf}>
            {closed ? (
              <div className="comic-pocket-cover">
                <CoverFront mobile />
                <button type="button" ref={cover} onClick={() => turn(0)} aria-label="Open Project Archive" />
              </div>
            ) : (
              <article className="comic-pocket-spread" aria-label={project?.title ?? 'Epilogue'}>
                {project ? (
                  <>
                    <LeftProjectPage project={project} layoutIndex={chapter} lazyImage={false} />
                    <RightRepoPage project={project} layoutIndex={chapter} />
                  </>
                ) : (
                  <>
                    <FinaleLeftPage />
                    <FinaleRightPage onBackToPortfolio={onBackToPortfolio} />
                  </>
                )}
              </article>
            )}
          </div>
        </div>
      </div>
      <ProjectSectionSign />
    </section>
  );
}
