import React, { useState } from 'react';

const LEARN_TOPICS = [
  {
    id: 'agentic',
    label: 'AGENTIC AI',
    pct: 98,
    quips: 'Designs multi-agent workflows that actually finish tasks instead of looping forever.',
  },
  {
    id: 'ml',
    label: 'ML MACHINES',
    pct: 95,
    quips: 'Trains & tunes models from scratch—only cries about CUDA memory twice a week.',
  },
  {
    id: 'infra',
    label: 'AI INFRA',
    pct: 96,
    quips: 'Turns duct-taped prototypes into fast, containerized, low-latency pipelines.',
  },
  {
    id: 'speed',
    label: 'SPEED-LEARNING',
    pct: 100,
    quips: 'Reads the docs once at midnight, ships a working prototype by sunrise.',
  },
];

export default function AboutMeSection() {
  const [activeTopic, setActiveTopic] = useState(0);
  const [loopState, setLoopState] = useState('build'); // 'build' | 'break' | 'rebuild'
  const [rebuildCount, setRebuildCount] = useState(1);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const topic = LEARN_TOPICS[activeTopic];

  const triggerLoop = (nextState) => {
    setLoopState(nextState);
    if (nextState === 'rebuild') {
      setRebuildCount((c) => c + 1);
    }
  };

  const cycleLoop = () => {
    if (loopState === 'build') triggerLoop('break');
    else if (loopState === 'break') triggerLoop('rebuild');
    else triggerLoop('build');
  };

  const handleLabMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  return (
    <section className="about-comic-section" id="about" aria-label="About Rachit Tiwari">
      <div className="about-comic-grid">
        {/* Left Panel: Hard-Edged Comic Origin Story + Interactive Speed-Learn Meter */}
        <article className="about-bio-panel">
          <div className="about-washi about-washi--tl" aria-hidden="true" />
          <div className="about-washi about-washi--br" aria-hidden="true" />

          <div className="about-kicker-row">
            <span className="about-kicker-pill">ABOUT ME // ORIGIN STORY</span>
            <span className="about-issue-tag">LVL. 99 BUILDER</span>
          </div>

          <h2 className="about-headline">
            I ENGINEER <span className="about-headline-accent">AUTONOMOUS</span> AI
          </h2>
          <p className="about-hand-sub">
            &#123;then break it at 3am just to rebuild it 10× faster&#125;
          </p>

          <p className="about-bio-copy">
            I&apos;m an <strong>AI &amp; autonomous-systems</strong> enthusiast who loves designing{' '}
            <strong>agentic workflows</strong>, tinkering with <strong>ML machines</strong>, and
            wiring up the <strong>infra</strong> that keeps them running. I pick up new tech
            dangerously fast—mostly by building things, breaking them on purpose, and rebuilding them
            better.
          </p>

          {/* Interactive Topic Absorption Meter */}
          <div className="about-learn-box">
            <div className="about-learn-header">
              <span>CLICK TO PROBE SKILL //</span>
              <strong>{topic.pct}% LOCKED IN</strong>
            </div>

            <div className="about-topic-pills" role="tablist" aria-label="Core interests">
              {LEARN_TOPICS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTopic === idx}
                  className={`about-topic-btn ${activeTopic === idx ? 'is-active' : ''}`}
                  onClick={() => setActiveTopic(idx)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="about-meter-track" aria-hidden="true">
              <div
                className="about-meter-fill"
                style={{ width: `${topic.pct}%` }}
              />
            </div>

            <p className="about-topic-quip">{topic.quips}</p>
          </div>
        </article>

        {/* Right Panel: Interactive BUILD -> BREAK -> REBUILD Comic Machine */}
        <aside
          className={`about-lab-panel about-lab--${loopState}`}
          onMouseMove={handleLabMove}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          style={{
            transform: `perspective(900px) rotateX(${tilt.y * -4}deg) rotateY(${tilt.x * 5}deg)`,
          }}
        >
          <div className="about-lab-topbar">
            <span className="about-lab-title">MY BRAIN LOOP // CLICK TO TEST</span>
            <span className="about-rebuild-counter">REBUILDS: {rebuildCount}</span>
          </div>

          <button
            type="button"
            className="about-machine-stage"
            onClick={cycleLoop}
            aria-label="Cycle Build, Break, and Rebuild state"
          >
            <div className="about-halftone-corner" aria-hidden="true" />

            {loopState === 'break' && (
              <div className="about-sfx-burst about-sfx-burst--break" aria-hidden="true">
                KRAKOOM!!
              </div>
            )}
            {loopState === 'rebuild' && (
              <div className="about-sfx-burst about-sfx-burst--rebuild" aria-hidden="true">
                V2.0 // 10× CLEANER ⚡
              </div>
            )}

            <div className="about-nodes-rig">
              <div className="about-node about-node--1">
                <span>01</span>
                <strong>AGENT</strong>
              </div>
              <div className="about-wire" aria-hidden="true" />
              <div className="about-node about-node--2">
                <span>02</span>
                <strong>WORKFLOW</strong>
              </div>
              <div className="about-wire" aria-hidden="true" />
              <div className="about-node about-node--3">
                <span>03</span>
                <strong>INFRA</strong>
              </div>
            </div>

            <div className="about-machine-status">
              {loopState === 'build' && 'STATUS: WIRED & RUNNING SMOOTHLY ✓'}
              {loopState === 'break' && 'STATUS: PROD ON FIRE (WORTH IT) 🔥'}
              {loopState === 'rebuild' && 'STATUS: REBUILT STRONGER & FASTER 🚀'}
            </div>
          </button>

          <div className="about-lab-controls">
            <button
              type="button"
              className={`about-loop-btn ${loopState === 'build' ? 'is-active' : ''}`}
              onClick={() => triggerLoop('build')}
            >
              1. BUILD 🛠️
            </button>
            <button
              type="button"
              className={`about-loop-btn about-loop-btn--break ${
                loopState === 'break' ? 'is-active' : ''
              }`}
              onClick={() => triggerLoop('break')}
            >
              2. BREAK 💥
            </button>
            <button
              type="button"
              className={`about-loop-btn about-loop-btn--rebuild ${
                loopState === 'rebuild' ? 'is-active' : ''
              }`}
              onClick={() => triggerLoop('rebuild')}
            >
              3. REBUILD ⚡
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
