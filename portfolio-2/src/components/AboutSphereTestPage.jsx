import { visibleFrames, pixelRatio, useNearby, reducedMotion } from '../utils/performance';
// @refresh reset
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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

/**
 * Draws the transparent-background equirectangular kinetic typography texture
 * using Syne 800 so the 3D sphere and the flying/landed words share the exact same font.
 */
function paintKineticSphereCanvas(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const bands = [
    'AI SYSTEMS  •  AGENTIC WORKFLOWS  •  ',
    'AUTOMATION  •  ML PIPELINES  •  DATA SCIENCE  •  ',
    'FAST LEARNER  •  BUILD, BREAK & REBUILD  •  ',
    'AI SYSTEMS  •  AUTONOMOUS INFRA  •  AUTOMATION  •  ',
    'AGENTIC WORKFLOWS  •  ML PIPELINES  •  ',
    'DATA SCIENCE  •  AI SYSTEMS  •  FAST LEARNER  •  ',
    'BUILD, BREAK & REBUILD  •  AGENTIC AI  •  ',
    'AUTOMATION  •  ML PIPELINES  •  AI INFRA  •  ',
    'DATA SCIENCE  •  AGENTIC WORKFLOWS  •  ',
    'AI SYSTEMS  •  FAST LEARNER  •  AUTOMATION  •  ',
    'ML PIPELINES  •  BUILD, BREAK & REBUILD  •  ',
    'AGENTIC WORKFLOWS  •  DATA SCIENCE  •  ',
  ];

  const bandH = h / bands.length;
  bands.forEach((phrase, i) => {
    const yCenter = i * bandH + bandH * 0.5;
    ctx.font = '400 60px "Bungee", "Syne", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i % 4 === 2 ? '#2E5BFF' : '#121435';

    const unitW = ctx.measureText(phrase).width;
    const repeats = Math.ceil(w / unitW) + 2;
    const offsetX = -((i * 190) % unitW);
    for (let r = 0; r < repeats; r++) {
      ctx.fillText(phrase, offsetX + r * unitW, yCenter);
    }
  });
}

function createKineticSphereTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  paintKineticSphereCanvas(canvas);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.wrapS = THREE.RepeatWrapping;

  // Repaint once the local display font finishes loading so canvas never falls back
  if (document.fonts && document.fonts.ready) {
    document.fonts.load("800 48px Syne").then(() => {
      paintKineticSphereCanvas(canvas);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBackSoft(t) {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export default function AboutSphereTestPage({ onBackToPortfolio, embedded = false }) {
  const mountRef = useRef(null);
  const nearby = useNearby(mountRef);
  const active = nearby || !embedded;
  const Root = embedded ? 'section' : 'main';
  const proseRef = useRef(null);
  const blankRefs = useRef({});
  const flyingRefs = useRef({});
  const cameraRef = useRef(null);
  const sphereMeshRef = useRef(null);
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
    const container = mountRef.current;
    if (!container || !active) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      40
    );
    camera.position.set(0, 0, 5.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // 1) Main Transparent-Background Kinetic Typography 3D Sphere
    const sphereTex = createKineticSphereTexture();
    const sphereGeo = new THREE.SphereGeometry(1.68, 48, 36);
    const sphereMat = new THREE.MeshBasicMaterial({
      map: sphereTex,
      transparent: true,
      alphaTest: 0.06,
      opacity: 1,
      side: THREE.FrontSide,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    sphereMesh.rotation.z = -0.22;
    sphereMesh.rotation.x = 0.18;
    sphereMeshRef.current = sphereMesh;

    // Faint back-hemisphere ghost text so the transparent sphere reads as 3D
    const backSphereMat = new THREE.MeshBasicMaterial({
      map: sphereTex,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.BackSide,
    });
    const backSphereMesh = new THREE.Mesh(sphereGeo, backSphereMat);
    sphereMesh.add(backSphereMesh);
    scene.add(sphereMesh);

    // 2) Curved 3D Text-Ribbon Patches that peel off the sphere smoothly on click
    const ribbonPatches = [];
    const rows = 4;
    const cols = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const phiStart = (c / cols) * Math.PI * 2;
        const phiLen = (Math.PI * 2) / cols;
        const thetaStart = 0.25 + (r / rows) * (Math.PI - 0.5);
        const thetaLen = (Math.PI - 0.5) / rows;

        const patchGeo = new THREE.SphereGeometry(
          1.68,
          10,
          4,
          phiStart,
          phiLen,
          thetaStart,
          thetaLen
        );
        const patchMat = new THREE.MeshBasicMaterial({
          map: sphereTex,
          transparent: true,
          alphaTest: 0.05,
          opacity: 0,
          side: THREE.DoubleSide,
        });
        const patchMesh = new THREE.Mesh(patchGeo, patchMat);

        // Radial + tangential swirl vector from patch center
        const midPhi = phiStart + phiLen * 0.5;
        const midTheta = thetaStart + thetaLen * 0.5;
        const radial = new THREE.Vector3(
          -Math.cos(midPhi) * Math.sin(midTheta),
          Math.cos(midTheta),
          Math.sin(midPhi) * Math.sin(midTheta)
        ).normalize();
        const tangent = new THREE.Vector3(-radial.z, 0.25, radial.x).normalize();

        patchMesh.userData = {
          radial,
          tangent,
          baseVel: new THREE.Vector3(),
          vel: new THREE.Vector3(),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.4,
            (Math.random() - 0.5) * 3.2,
            (Math.random() - 0.5) * 2.4
          ),
        };
        patchMesh.visible = false;
        scene.add(patchMesh);
        ribbonPatches.push(patchMesh);
      }
    }

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let wasExploded = false;
    let explodeTime = 0;
    let reformTime = 1;
    const clock = new THREE.Clock();

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const isExploded = explodedRef.current;

      if (!isExploded) {
        if (wasExploded) {
          wasExploded = false;
          reformTime = 0;
          sphereMesh.visible = true;
          ribbonPatches.forEach((p) => {
            p.visible = false;
          });
        }
        reformTime = Math.min(1, reformTime + dt * 2.2);
        const reformEase = easeOutBackSoft(reformTime);
        sphereMesh.scale.setScalar(0.4 + 0.6 * reformEase);
        sphereMat.opacity = Math.min(1, reformTime * 1.4);
        backSphereMat.opacity = 0.11 * Math.min(1, reformTime * 1.4);

        // Smooth continuous 3D spin + subtle pointer tilt
        if (!reducedMotion.matches) sphereMesh.rotation.y += 0.36 * dt;
        sphereMesh.rotation.x += (0.18 - pointerY * 0.22 - sphereMesh.rotation.x) * Math.min(1, dt * 4);
        sphereMesh.rotation.z += (-0.22 + pointerX * 0.14 - sphereMesh.rotation.z) * Math.min(1, dt * 4);
      } else {
        if (!wasExploded) {
          wasExploded = true;
          explodeTime = 0;
          // Spawn curved text-ribbon patches at the sphere's exact current orientation
          ribbonPatches.forEach((p, idx) => {
            p.visible = true;
            p.position.set(0, 0, 0);
            p.rotation.copy(sphereMesh.rotation);
            p.scale.setScalar(1);
            p.material.opacity = 0.95;

            const worldDir = p.userData.radial.clone().applyEuler(sphereMesh.rotation);
            const worldTan = p.userData.tangent.clone().applyEuler(sphereMesh.rotation);
            const speed = 1.6 + (idx % 5) * 0.35;
            p.userData.vel
              .copy(worldDir)
              .multiplyScalar(speed)
              .addScaledVector(worldTan, 1.35);
          });
        }

        explodeTime += dt;

        // Smoothly swell & dissolve the main sphere over 0.36s instead of snapping off
        if (explodeTime < 0.38) {
          const t = explodeTime / 0.38;
          const swell = 1 + 0.34 * easeInOutCubic(t);
          sphereMesh.scale.setScalar(swell);
          sphereMesh.rotation.y += (0.36 + t * 3.2) * dt;
          sphereMat.opacity = Math.max(0, 1 - t);
          backSphereMat.opacity = 0.11 * Math.max(0, 1 - t);
        } else {
          sphereMesh.visible = false;
        }

        // Peel & spiral the curved text ribbons outward with smooth air drag
        const drag = Math.pow(0.18, dt);
        ribbonPatches.forEach((p) => {
          if (!p.visible) return;
          p.position.addScaledVector(p.userData.vel, dt);
          p.userData.vel.multiplyScalar(drag);
          p.rotation.x += p.userData.rotVel.x * dt;
          p.rotation.y += p.userData.rotVel.y * dt;
          p.rotation.z += p.userData.rotVel.z * dt;
          p.scale.setScalar(1 + explodeTime * 0.25);
          p.material.opacity = Math.max(0, 0.95 - explodeTime * 0.92);
          if (p.material.opacity <= 0.01) p.visible = false;
        });
      }

      renderer.render(scene, camera);
    };
    const stopFrames = visibleFrames(container, animate, true);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio());
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(boomTimerRef.current);
      stopFrames();
      cancelAnimationFrame(flightRafRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      sphereGeo.dispose();
      sphereMat.dispose();
      sphereTex.dispose();
      backSphereMat.dispose();
      ribbonPatches.forEach((p) => {
        p.geometry.dispose();
        p.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [active]);

  const handleExplodeSphere = useCallback((manual = true) => {
    if (phaseRef.current !== 'sphere') return;
    const container = mountRef.current;
    if (!container) return;
    const camera = cameraRef.current;
    const sphereMesh = sphereMeshRef.current;

    const originRect = container.getBoundingClientRect();
    const originX = originRect.left + originRect.width / 2;
    const originY = originRect.top + originRect.height / 2;

    // Project each phrase's 3D point on the sphere surface to viewport coordinates
    const flights = SPHERE_PHRASES.map((item, idx) => {
      let fromX = originX;
      let fromY = originY;

      if (camera && sphereMesh) {
        const radius = 1.62;
        const localPos = new THREE.Vector3(
          radius * Math.cos(item.lat) * Math.sin(item.lon),
          radius * Math.sin(item.lat),
          radius * Math.cos(item.lat) * Math.cos(item.lon)
        );
        localPos.applyEuler(sphereMesh.rotation);
        const ndc = localPos.project(camera);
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

  const handleReform = useCallback(() => {
    cancelAnimationFrame(flightRafRef.current);
    clearTimeout(boomTimerRef.current);
    setBoomActive(false);
    setFlyingWords([]);
    setFilledMap({});
    phaseRef.current = 'sphere';
    setPhase('sphere');
  }, []);

  // Trigger cartoonish BOOM! explosion automatically on scroll into the About section
  useEffect(() => {
    const triggerEl = proseRef.current;
    if (!triggerEl) return undefined;

    const st = ScrollTrigger.create({
      trigger: triggerEl,
      start: 'top 68%',
      onEnter: () => {
        handleExplodeSphere(false);
      },
      onLeaveBack: () => {
        handleReform();
      },
    });

    return () => {
      st.kill();
    };
  }, [handleExplodeSphere, handleReform]);

  const renderBlank = (id, widthCh = 15) => {
    const phrase = SPHERE_PHRASES.find((p) => p.id === id);
    const isFilled = Boolean(filledMap[id]);
    return (
      <span
        ref={(el) => {
          blankRefs.current[id] = el;
        }}
        className={`sphere-dash-blank ${isFilled ? 'is-filled' : ''}`}
        style={{
          minWidth: isFilled ? 'auto' : `${widthCh}ch`,
          '--blank-accent': phrase?.accent || '#2E5BFF',
        }}
      >
        {isFilled ? phrase.text : '\u00A0'}
      </span>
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

      {/* Vertical Scroll Stage: Sphere up top -> BOOM! on scroll -> About Me below */}
      <section className="sphere-test-stage sphere-test-stage--vertical">
        {/* Upper Level: 3D Kinetic Text Sphere + Cartoonish BOOM! Burst */}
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
            aria-label="Scroll down or click the 3D text sphere to trigger the BOOM explosion"
          >
            {boomActive && <CartoonBoomBurst />}
          </div>

          {phase === 'sphere' && (
            <button
              type="button"
              className="sphere-cta-pill"
              onClick={() => handleExplodeSphere()}
            >
              SCROLL DOWN OR CLICK TO BOOM ↓
            </button>
          )}

          {phase === 'filled' && (
            <button
              type="button"
              className="sphere-cta-pill sphere-cta-pill--reform"
              onClick={handleReform}
            >
              REFORM 3D SPHERE ↺
            </button>
          )}
        </div>

        {/* Lower Level: Main About Me Narrative with Dashed Blanks */}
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
      </section>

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
