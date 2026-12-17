import { useNearby, reducedMotion, easeInOutCubic } from '../utils/performance';
import { playSfx } from '../utils/sfx';
// @refresh reset
import React, { useCallback, useEffect, useRef, useState } from 'react';

const AcademicStats3D = React.lazy(() => import('./AcademicStats3D'));

/**
 * Big cartoonish comic-book BOOM! starburst SVG that pops over the sphere
 * to cover the explosion while words escape outward into the blanks.
 */
function CartoonBoomBurst() {
  return (
    <div className="sphere-boom-burst" aria-hidden="true">
      <svg viewBox="0 0 420 340" className="sphere-boom-svg">
        {/* Radiating comic speed lines */}
        <g stroke="#121435" strokeWidth="5" strokeLinecap="round">
          <line x1="210" y1="8" x2="210" y2="42" />
          <line x1="210" y1="298" x2="210" y2="332" />
          <line x1="14" y1="170" x2="54" y2="170" />
          <line x1="366" y1="170" x2="406" y2="170" />
          <line x1="52" y1="48" x2="84" y2="76" />
          <line x1="368" y1="48" x2="336" y2="76" />
          <line x1="52" y1="292" x2="84" y2="264" />
          <line x1="368" y1="292" x2="336" y2="264" />
        </g>

        {/* Outer hard-ink shadow */}
        <polygon
          points="216,22 252,78 320,38 308,108 386,106 336,164 398,214 322,226 352,296 276,264 256,326 206,274 148,322 142,256 68,284 96,218 24,202 84,154 38,94 114,104 106,36 172,78"
          fill="#121435"
        />

        {/* Crimson outer comic spikes */}
        <polygon
          points="210,16 246,72 314,32 302,102 380,100 330,158 392,208 316,220 346,290 270,258 250,320 200,268 142,316 136,250 62,278 90,212 18,196 78,148 32,88 108,98 100,30 166,72"
          fill="#2E5BFF"
          stroke="#121435"
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* Orange-gold mid starburst */}
        <polygon
          points="210,50 238,96 292,68 282,124 342,126 300,168 346,208 288,214 306,266 248,240 232,288 196,246 154,282 150,232 94,250 116,200 64,186 110,148 76,104 134,114 130,64 178,96"
          fill="#ff9f1c"
          stroke="#121435"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Bright cream-yellow core */}
        <polygon
          points="210,84 232,118 272,98 264,140 308,144 276,174 308,204 264,208 274,244 234,224 220,258 194,228 164,252 162,216 122,228 138,192 100,180 134,154 112,122 152,130 150,94 186,118"
          fill="#fff3b0"
          stroke="#121435"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Cartoonish smoke puffs around the blast */}
        <g fill="#fdf9ef" stroke="#121435" strokeWidth="5">
          <circle cx="72" cy="112" r="22" />
          <circle cx="54" cy="128" r="15" />
          <circle cx="348" cy="122" r="21" />
          <circle cx="366" cy="140" r="14" />
          <circle cx="96" cy="264" r="18" />
          <circle cx="326" cy="262" r="19" />
        </g>

        {/* Bold comic BOOM! text */}
        <g transform="translate(210, 178) rotate(-7)">
          <text
            x="5"
            y="6"
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="'Shrikhand', cursive"
            fontSize="74"
            fill="#121435"
          >
            BOOM!
          </text>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="'Shrikhand', cursive"
            fontSize="74"
            fill="#fdf9ef"
            stroke="#121435"
            strokeWidth="10"
            paintOrder="stroke fill"
          >
            BOOM!
          </text>
        </g>
      </svg>
    </div>
  );
}

const SPHERE_PHRASES = [
  { id: 'ai-systems', text: 'AI SYSTEMS', accent: '#2E5BFF', lat: 0.45, lon: -0.5 },
  { id: 'agentic', text: 'AGENTIC WORKFLOWS', accent: '#121435', lat: 0.25, lon: 0.45 },
  { id: 'automation', text: 'AUTOMATION', accent: '#2E5BFF', lat: 0.05, lon: -0.65 },
  { id: 'ml-pipelines', text: 'ML PIPELINES', accent: '#121435', lat: -0.1, lon: 0.2 },
  { id: 'data-science', text: 'DATA SCIENCE', accent: '#121435', lat: -0.32, lon: -0.35 },
  { id: 'fast-learner', text: 'FAST LEARNER', accent: '#2E5BFF', lat: -0.45, lon: 0.55 },
  { id: 'break-rebuild', text: 'BUILD, BREAK & REBUILD', accent: '#121435', lat: 0.15, lon: -0.05 },
];

export default function AboutSphereTestPage({ onBackToPortfolio, embedded = false }) {
  const mountRef = useRef(null);
  const nearby = useNearby(mountRef, 240);
  const active = nearby || !embedded;
  const Root = embedded ? 'section' : 'main';
  const proseRef = useRef(null);
  const blankRefs = useRef({});
  const flyingRefs = useRef({});
  const sceneRef = useRef(null);
  const flightRafRef = useRef(0);
  const boomTimerRef = useRef(0);
  const phaseRef = useRef('sphere');
  const explodedRef = useRef(false);

  // 'sphere' | 'exploding' | 'filled'
  const [phase, setPhase] = useState('sphere');
  const [boomActive, setBoomActive] = useState(false);
  const [flyingWords, setFlyingWords] = useState([]);
  const [filledMap, setFilledMap] = useState({});

  useEffect(() => {
    phaseRef.current = phase;
    explodedRef.current = phase !== 'sphere';
  }, [phase]);

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    import('./AboutSphereScene').then(({ mountAboutSphere }) => {
      if (!disposed) sceneRef.current = mountAboutSphere(mountRef.current, explodedRef);
    });
    return () => {
      disposed = true;
      clearTimeout(boomTimerRef.current);
      cancelAnimationFrame(flightRafRef.current);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [active]);

  const handleExplodeSphere = useCallback((manual = true) => {
    if (phaseRef.current !== 'sphere') return;
    if (manual && mountRef.current?.dataset.sphereDragged === '1') {
      mountRef.current.dataset.sphereDragged = '0';
      return;
    }
    const container = mountRef.current;
    if (!container) return;
    if (manual) playSfx('boom');

    const originRect = container.getBoundingClientRect();
    const originX = originRect.left + originRect.width / 2;
    const originY = originRect.top + originRect.height / 2;

    // Project each phrase's 3D point on the sphere surface to viewport coordinates
    const flights = SPHERE_PHRASES.map((item, idx) => {
      let fromX = originX;
      let fromY = originY;

      const ndc = sceneRef.current?.project(item.lat, item.lon);
      if (ndc) {
        fromX = originRect.left + (ndc.x * 0.5 + 0.5) * originRect.width;
        fromY = originRect.top + (-ndc.y * 0.5 + 0.5) * originRect.height;
      }

      const targetEl = blankRefs.current[item.id];
      const tr = targetEl ? targetEl.getBoundingClientRect() : originRect;
      const toX = tr.left + tr.width / 2;
      const toY = tr.top + tr.height / 2;

      // Sweeping circular Bezier control point (arcs smoothly outward from the BOOM! cloud)
      const dx = toX - fromX;
      const dy = toY - fromY;
      const arcSign = idx % 2 === 0 ? -1 : 1;
      const arcLift = 90 + (idx % 3) * 45;
      const ctrlX = (fromX + toX) * 0.5 - dy * 0.36 * arcSign;
      const ctrlY = (fromY + toY) * 0.5 + dx * 0.14 * arcSign - arcLift;

      return {
        ...item,
        delay: 240 + idx * 65,
        duration: 960,
        fromX,
        fromY,
        ctrlX,
        ctrlY,
        toX,
        toY,
        startRot: (idx % 2 === 0 ? -1 : 1) * (12 + (idx % 3) * 4),
        landed: false,
      };
    });

    if (reducedMotion.matches || proseRef.current?.getBoundingClientRect().bottom < 0) {
      setFilledMap(Object.fromEntries(flights.map(item => [item.id, true])));
      phaseRef.current = 'filled';
      setPhase('filled');
      if (manual && proseRef.current?.getBoundingClientRect().top > innerHeight * .6)
        proseRef.current.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    phaseRef.current = 'exploding';
    setPhase('exploding');
    setBoomActive(true);
    setFlyingWords(flights);

    clearTimeout(boomTimerRef.current);
    boomTimerRef.current = setTimeout(() => {
      setBoomActive(false);
    }, 1050);

    // 60fps curved Bezier flight loop (zero React re-renders per frame)
    cancelAnimationFrame(flightRafRef.current);
    const startTime = performance.now();

    const stepFlight = (now) => {
      const elapsed = now - startTime;
      let allDone = true;

      flights.forEach((f) => {
        const localT = (elapsed - f.delay) / f.duration;
        const el = flyingRefs.current[f.id];

        if (localT <= 0) {
          allDone = false;
          if (el) {
            el.style.opacity = '0';
            el.style.transform = `translate3d(${f.fromX}px, ${f.fromY}px, 0) translate(-50%, -50%) scale(0.7) rotate(${f.startRot}deg)`;
          }
          return;
        }

        if (localT < 1) {
          allDone = false;
          const u = easeInOutCubic(localT);
          const inv = 1 - u;

          // Live-sample target rect during scroll so words land pixel-perfectly
          const targetEl = blankRefs.current[f.id];
          if (targetEl) {
            const tr = targetEl.getBoundingClientRect();
            f.toX = tr.left + tr.width / 2;
            f.toY = tr.top + tr.height / 2;
          }

          // Quadratic Bezier circular arc
          const x = inv * inv * f.fromX + 2 * inv * u * f.ctrlX + u * u * f.toX;
          const y = inv * inv * f.fromY + 2 * inv * u * f.ctrlY + u * u * f.toY;
          const rot = f.startRot * (1 - u);
          const scale = 1.18 - 0.18 * u;
          const alpha = localT < 0.12 ? localT / 0.12 : 1;

          if (el) {
            el.style.opacity = String(alpha);
            el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale}) rotate(${rot}deg)`;
          }
        } else if (!f.landed) {
          f.landed = true;
          if (el) el.style.opacity = '0';
          setFilledMap((prev) => ({ ...prev, [f.id]: true }));
        }
      });

      if (!allDone) {
        flightRafRef.current = requestAnimationFrame(stepFlight);
      } else {
        setFlyingWords([]);
        phaseRef.current = 'filled';
        setPhase('filled');
        if (manual && proseRef.current?.getBoundingClientRect().top > innerHeight * .6) {
          proseRef.current.scrollIntoView({block: 'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        }
      }
    };

    flightRafRef.current = requestAnimationFrame(stepFlight);
  }, []);

  const renderBlank = (id, widthCh = 15) => {
    const phrase = SPHERE_PHRASES.find((p) => p.id === id);
    const isFilled = Boolean(filledMap[id]);
    const Blank = isFilled ? 'a' : 'span';
    return (
      <Blank
        ref={(el) => {
          blankRefs.current[id] = el;
        }}
        className={`sphere-dash-blank ${isFilled ? 'is-filled' : ''}`}
        style={{
          minWidth: isFilled ? 'auto' : `${widthCh}ch`,
          '--blank-accent': phrase?.accent || '#2E5BFF',
          cursor: isFilled ? 'pointer' : undefined,
        }}
        href={isFilled ? '#stack' : undefined}
        title={isFilled ? 'Jump to Tech Stack ↓' : undefined}
        onClick={isFilled ? () => playSfx('click') : undefined}
      >
        {isFilled ? phrase.text : '\u00A0'}
      </Blank>
    );
  };

  return (
    <Root className="sphere-test-root" id={embedded ? "about" : "about-test"}>
      <div className="sphere-test-topbar">
        <span className="comic-kicker-pill">01 // ABOUT · WORD SPHERE</span>
        {!embedded && <button
          type="button"
          className="comic-back-link"
          onClick={onBackToPortfolio}
        >
          ← BACK TO PORTFOLIO
        </button>}
      </div>

      {/* Left-Right Split Stage: About Card on Left, 3D Sphere / Bouncing Core on Right */}
      <section className="sphere-test-stage sphere-test-stage--split">
        {/* Left Side: Main About Me Narrative with Dashed Blanks */}
        <article className="sphere-about-prose" ref={proseRef}>
          <div className="sphere-prose-kicker">ABOUT ME // FILL-IN-THE-CHAOS</div>
          <h1 className="sphere-prose-headline">
            I DESIGN <span>AUTONOMOUS</span> SYSTEMS
          </h1>

          <p className="sphere-prose-paragraph">
            I&apos;m an enthusiast of {renderBlank('ai-systems', 12)} &amp;{' '}
            {renderBlank('agentic', 19)} who loves designing{' '}
            {renderBlank('automation', 12)}, training {renderBlank('ml-pipelines', 14)}, and
            exploring {renderBlank('data-science', 14)}. As a{' '}
            {renderBlank('fast-learner', 14)}, I pick up new stacks dangerously fast—mostly because
            I love to {renderBlank('break-rebuild', 22)} until it&apos;s{' '}
            <span className="sphere-prose-tenx">10×</span> cleaner.
          </p>
        </article>

        {/* Right Side: 3D Kinetic Text Sphere -> White Silhouette + Bouncing AGENTIC / AI / ML */}
        <div className="sphere-canvas-zone">
          <div
            className={`sphere-canvas-mount ${phase === 'sphere' ? 'is-clickable' : ''}`}
            ref={mountRef}
            onClick={() => handleExplodeSphere()}
            role={phase === 'sphere' ? 'button' : undefined}
            tabIndex={phase === 'sphere' ? 0 : undefined}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && phase === 'sphere') {
                e.preventDefault();
                handleExplodeSphere();
              }
            }}
            aria-label="Click the 3D text sphere to trigger the BOOM explosion"
          >
            {phase === 'sphere' && (
              <span className="sphere-thought-bubble" aria-hidden="true">
                click me!
              </span>
            )}
            {boomActive && <CartoonBoomBurst />}
          </div>
        </div>
      </section>

      <section className="sphere-experience" aria-labelledby="founder-experience-title">
        <h2 className="sphere-experience-label" id="founder-experience-title">Experience</h2>
        <article className="sphere-experience-card">
          <div className="sphere-experience-header">
            <div>
              <h3>Eurion AI</h3>
              <p className="sphere-experience-role">Founder and Lead AI Engineer</p>
              <p className="sphere-experience-period"><time dateTime="2025-01">Jan 2025</time> – Present</p>
            </div>
            <p className="sphere-experience-metric"><strong>50+</strong> active users</p>
          </div>
          <div className="sphere-experience-product">
            <p>I built <strong>Prix AI</strong> end to end.</p>
            <ul>
              <li>Summarizes GitHub pull requests.</li>
              <li>Diagnoses CI/CD failures.</li>
              <li>Opens new pull requests with proposed fixes.</li>
              <li>Drafts step-by-step plans for new GitHub issues.</li>
            </ul>
          </div>
          <a className="comic-back-link sphere-experience-link" href="https://www.prixai.xyz/" target="_blank" rel="noopener noreferrer">
            Explore Prix AI <span aria-hidden="true">↗</span>
          </a>
        </article>
      </section>

      <React.Suspense fallback={null}>
        <AcademicStats3D />
      </React.Suspense>

      {/* Flying Words Portal (travels along smooth circular Bezier arc -> exact dashed blanks) */}
      {flyingWords.map((fw) => (
        <span
          key={fw.id}
          ref={(el) => {
            flyingRefs.current[fw.id] = el;
          }}
          className="sphere-flying-word"
          style={{
            color: fw.accent,
          }}
          aria-hidden="true"
        >
          {fw.text}
        </span>
      ))}
    </Root>
  );
}
