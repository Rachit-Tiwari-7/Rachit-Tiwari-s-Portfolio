import { visibleFrames, pixelRatio } from '../utils/performance';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  TECH_CATEGORIES,
  TECH_STACK_ITEMS,
} from '../utils/techStackData';

gsap.registerPlugin(ScrollTrigger);

const TAPE_ACCENTS = {
  languages: '#38bdf8',
  frontend: '#a78bfa',
  backend: '#34d399',
  ai: '#f472b6',
  infra: '#fbbf24',
};

function getHexLuminance(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function boostForDarkBg(hex) {
  const clean = (hex || '#ffffff').replace('#', '');
  let r = parseInt(clean.slice(0, 2), 16) || 0;
  let g = parseInt(clean.slice(2, 4), 16) || 0;
  let b = parseInt(clean.slice(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum < 0.62) {
    const mix = Math.min(0.45, (0.62 - lum) * 1.15);
    r = Math.round(r + (255 - r) * mix);
    g = Math.round(g + (255 - g) * mix);
    b = Math.round(b + (255 - b) * mix);
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function createSoftStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xf4f1ea);

  const makePanel = (color, intensity, pos, rot, scale) => {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    envScene.add(m);
  };

  // Warm daylight paper-studio lighting
  makePanel(0xfffcf5, 1.15, [0, 9, 6], [Math.PI / 2.2, 0, 0], [16, 6, 1]);
  makePanel(0xe9eef2, 0.9, [-10, 1, 6], [0, Math.PI / 2.8, 0], [7, 10, 1]);
  makePanel(0xf7efe4, 0.9, [10, 1, 6], [0, -Math.PI / 2.8, 0], [7, 10, 1]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function createRoundedSquareShape(size, radius) {
  const s = new THREE.Shape();
  const h = size / 2;
  const r = radius;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

function createNormalizedRoundedPlaneGeo(size, radius) {
  const shape = createRoundedSquareShape(size, radius);
  const geo = new THREE.ShapeGeometry(shape, 6);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + size / 2) / size;
    uvs[i * 2 + 1] = (pos.getY(i) + size / 2) / size;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function createCrispTileTexture(item) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm ivory comic-paper card face
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#fdf9ef');
  bg.addColorStop(1, '#f4ebd6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle comic Ben-Day halftone dots on card face
  ctx.fillStyle = 'rgba(22, 19, 17, 0.065)';
  for (let gx = 18; gx < size - 14; gx += 16) {
    for (let gy = 18; gy < size - 14; gy += 16) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bold comic ink outer outline around tile
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(7, 7, size - 14, size - 14, 36);
  ctx.stroke();

  // Colored washi-tape strip at top center with comic ink outline
  const tapeColor = TAPE_ACCENTS[item.category] || '#d62828';
  ctx.fillStyle = tapeColor;
  ctx.fillRect(size / 2 - 44, 5, 88, 16);
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(size / 2 - 44, 5, 88, 16);

  const lum = getHexLuminance(item.hex);
  const useDarkBadge = lum >= 0.34;

  // Hard comic offset shadow behind emblem box
  const boxSize = 164;
  const centerY = size * 0.405;
  ctx.fillStyle = '#161311';
  ctx.beginPath();
  ctx.roundRect(size / 2 - boxSize / 2 + 6, centerY - boxSize / 2 + 6, boxSize, boxSize, 30);
  ctx.fill();

  // Large high-contrast emblem backing: deep obsidian for colored/light icons, pure white for dark icons
  ctx.fillStyle = useDarkBadge ? '#0b0f16' : '#ffffff';
  ctx.beginPath();
  ctx.roundRect(size / 2 - boxSize / 2, centerY - boxSize / 2, boxSize, boxSize, 30);
  ctx.fill();
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Larger, bolder, razor-sharp brand logo
  ctx.save();
  const iconScale = 5.65;
  ctx.translate(size / 2 - 12 * iconScale, centerY - 12 * iconScale);
  ctx.scale(iconScale, iconScale);
  const p2d = new Path2D(item.path);
  const iconColor = useDarkBadge ? boostForDarkBg(item.hex) : '#0a0d12';
  if (item.stroke) {
    ctx.strokeStyle = iconColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(p2d);
  } else {
    ctx.fillStyle = iconColor;
    ctx.fill(p2d);
  }
  ctx.restore();

  // Bold high-contrast dark-ink label
  ctx.fillStyle = '#0a0d12';
  ctx.font = '900 30px "DM Sans", "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.name, size / 2, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

export default function TechStackBlower({ sectionRef }) {
  const canvasWrapRef = useRef(null);
  const slotRefs = useRef({});
  const progressRef = useRef(0);

  const [tableOpacity, setTableOpacity] = useState(0);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [activeItem, setActiveItem] = useState(null);

  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 14.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    const envMap = createSoftStudioEnv(renderer);
    scene.environment = envMap;

    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.42);
    keyLight.position.set(3, 5, 10);
    scene.add(keyLight);

    // Lightweight shared geometries & body material
    const tileSize = 1.0;
    const tileRadius = 0.19;
    const bodyGeo = new THREE.ExtrudeGeometry(
      createRoundedSquareShape(tileSize, tileRadius),
      {
        depth: 0.12,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      }
    );
    bodyGeo.center();

    const frontGeo = createNormalizedRoundedPlaneGeo(tileSize * 0.96, tileRadius * 0.92);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x161311,
      metalness: 0.02,
      roughness: 0.85,
      envMapIntensity: 0.12,
    });

    const textures = [];
    const frontMats = [];
    const tileGroups = [];

    TECH_STACK_ITEMS.forEach((item, idx) => {
      const tex = createCrispTileTexture(item);
      textures.push(tex);

      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.05,
      });
      frontMats.push(frontMat);

      const group = new THREE.Group();
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      frontMesh.position.z = 0.092;
      group.add(bodyMesh);
      group.add(frontMesh);

      const fanSpread = ((idx % 9) - 4) * 0.95 + (Math.sin(idx * 2.1) * 0.35);
      group.userData = {
        idx,
        item,
        targetPos: new THREE.Vector3(0, 0, 0),
        targetScale: 1,
        apexPos: new THREE.Vector3(
          fanSpread,
          0.35 + (idx % 5) * 0.42,
          0.8 + (idx % 3) * 0.35
        ),
        hoverVal: 0,
      };

      group.position.set(0, -5.0, 0);
      group.scale.setScalar(0.001);
      scene.add(group);
      tileGroups.push(group);
    });

    // Lightweight blower particle stream
    const streamCount = 48;
    const streamPositions = new Float32Array(streamCount * 3);
    const streamData = [];
    for (let i = 0; i < streamCount; i++) {
      streamData.push({
        x: (Math.random() - 0.5) * 0.7,
        y: -4.8 + Math.random() * 4.0,
        z: (Math.random() - 0.5) * 0.8,
        speed: 3.2 + Math.random() * 3.8,
        spread: (Math.random() - 0.5) * 1.4,
      });
    }
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPositions, 3));
    const streamMat = new THREE.PointsMaterial({
      color: 0xf7f4ea,
      size: 0.075,
      transparent: true,
      opacity: 0.5,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const streamPoints = new THREE.Points(streamGeo, streamMat);
    scene.add(streamPoints);

    // Map each DOM slot rect to exact 3D world coordinate on z=0
    const tmpVec = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    let targetsReady = false;
    const computeSlotTargets = () => {
      const containerRect = container.getBoundingClientRect();
      if (containerRect.width < 20 || containerRect.height < 20) return;

      camera.aspect = containerRect.width / containerRect.height;
      camera.updateProjectionMatrix();
      // Offscreen scenes may not have rendered yet when slots are measured.
      camera.updateMatrixWorld();
      renderer.setSize(containerRect.width, containerRect.height);

      const firstEl = slotRefs.current[TECH_STACK_ITEMS[0].id];
      let worldSlotW = 0.85;
      if (firstEl) {
        const r = firstEl.getBoundingClientRect();
        if (r.width < 10) return;
        const ndcW = (r.width / containerRect.width) * 2;
        const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const visW = visH * camera.aspect;
        worldSlotW = (ndcW * 0.5) * visW;
      }
      const fitScale = clamp(worldSlotW / 0.96, 0.44, 0.84);

      let validCount = 0;
      tileGroups.forEach((group) => {
        const el = slotRefs.current[group.userData.item.id];
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.width < 5 || rect.height < 5) return;
        const cx = rect.left + rect.width / 2 - containerRect.left;
        const cy = rect.top + rect.height / 2 - containerRect.top;

        const ndcX = (cx / containerRect.width) * 2 - 1;
        const ndcY = -(cy / containerRect.height) * 2 + 1;

        tmpVec.set(ndcX, ndcY, 0.5).unproject(camera);
        rayDir.copy(tmpVec).sub(camera.position).normalize();
        const dist = -camera.position.z / rayDir.z;
        group.userData.targetPos
          .copy(camera.position)
          .addScaledVector(rayDir, dist);
        group.userData.targetScale = fitScale;
        validCount++;
      });

      if (validCount === tileGroups.length) {
        targetsReady = true;
      }
    };

    computeSlotTargets();
    const ro = new ResizeObserver(() => {
      computeSlotTargets();
    });
    ro.observe(container);

    // Purely scroll-triggered & scrubbed blower -> horizontal table choreography
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.75,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const tblOp = clamp((self.progress - 0.28) / 0.28, 0, 1);
        setTableOpacity(tblOp);
      },
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const normMouse = { x: 0, y: 0, sx: 0, sy: 0 };
    let hoveredId = null;

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      normMouse.x = pointer.x;
      normMouse.y = pointer.y;

      if (progressRef.current < 0.6) return;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(tileGroups, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj.parent && !obj.userData?.item) obj = obj.parent;
        if (obj.userData?.item) {
          hoveredId = obj.userData.item.id;
          container.style.cursor = 'pointer';
          setHoveredItem(obj.userData.item);
          return;
        }
      }
      if (hoveredId !== null) {
        hoveredId = null;
        container.style.cursor = 'default';
        setHoveredItem(null);
      }
    };

    const onClick = () => {
      if (hoveredId) {
        const found = TECH_STACK_ITEMS.find((x) => x.id === hoveredId);
        if (found) setActiveItem((prev) => (prev?.id === found.id ? null : found));
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    container.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      computeSlotTargets();
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    let smoothP = progressRef.current;
    const emitterPos = new THREE.Vector3(0, -4.6, 0);

    const animate = (now) => {
      if (!targetsReady) computeSlotTargets();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      smoothP += (progressRef.current - smoothP) * (1 - Math.exp(-7.5 * dt));
      normMouse.sx += (normMouse.x - normMouse.sx) * (1 - Math.exp(-7 * dt));
      normMouse.sy += (normMouse.y - normMouse.sy) * (1 - Math.exp(-7 * dt));

      // Animate bottom-center blower air stream
      const posAttr = streamGeo.attributes.position;
      const streamActive = smoothP > 0.02 && smoothP < 0.92 ? 1.0 : 0.28;
      streamMat.opacity = streamActive * 0.48;
      for (let i = 0; i < streamCount; i++) {
        const sd = streamData[i];
        sd.y += sd.speed * dt * (0.6 + streamActive * 0.9);
        sd.x += sd.spread * dt * 0.45;
        if (sd.y > 1.8) {
          sd.y = -4.6;
          sd.x = (Math.random() - 0.5) * 0.6;
        }
        posAttr.setXYZ(i, sd.x, sd.y, sd.z);
      }
      posAttr.needsUpdate = true;

      const timeSec = now * 0.001;

      tileGroups.forEach((group) => {
        const ud = group.userData;
        const stagger = (ud.idx / TECH_STACK_ITEMS.length) * 0.34;

        // Extended, fluid scroll choreography: launch (0 -> 0.54) & settle (0.38 -> 0.97)
        const tLaunch = easeOutCubic(clamp((smoothP - stagger * 0.55) / 0.36, 0, 1));
        const tSettle = easeInOutQuart(clamp((smoothP - (0.38 + stagger * 0.62)) / 0.38, 0, 1));

        if (tLaunch <= 0.001) {
          group.position.copy(emitterPos);
          group.scale.setScalar(0.001);
          return;
        }

        // Continuous C1 blend from emitter -> swirling apex -> exact chalk table slot
        const midX = lerp(ud.apexPos.x, ud.targetPos.x, tSettle);
        const midY = lerp(ud.apexPos.y, ud.targetPos.y, tSettle);
        const midZ = lerp(ud.apexPos.z, ud.targetPos.z, tSettle);
        const swirl = Math.sin(ud.idx * 1.7) * 0.35;

        group.position.set(
          lerp(emitterPos.x, midX, tLaunch) + Math.sin(tLaunch * Math.PI) * (1 - tSettle) * swirl,
          lerp(emitterPos.y, midY, tLaunch) + Math.sin(tLaunch * Math.PI) * (1 - tSettle) * 0.45,
          lerp(emitterPos.z, midZ, tLaunch) + Math.sin(tSettle * Math.PI) * 0.75
        );
        group.scale.setScalar(ud.targetScale * lerp(0.001, 0.9 + 0.1 * tSettle, tLaunch));

        // Hover elevation
        const isHov = hoveredId === ud.item.id && smoothP > 0.6;
        ud.hoverVal += ((isHov ? 1 : 0) - ud.hoverVal) * (1 - Math.exp(-12 * dt));
        group.position.z += ud.hoverVal * 0.55;
        group.scale.multiplyScalar(1 + ud.hoverVal * 0.14);

        // ALL tiles face the camera and subtly tilt toward cursor position (never flipped upward/white!)
        const subtleFloat = Math.sin(timeSec * 1.5 + ud.idx * 0.35) * 0.015 * tSettle;
        group.position.y += subtleFloat;

        const targetRotY = normMouse.sx * 0.24 - group.position.x * 0.018;
        const targetRotX = -normMouse.sy * 0.22 + group.position.y * 0.018;
        const launchSpin = (1 - tSettle) * Math.sin(tLaunch * Math.PI) * 0.35;

        group.rotation.x = clamp(targetRotX, -0.38, 0.38);
        group.rotation.y = clamp(targetRotY + launchSpin, -0.45, 0.45);
        group.rotation.z = (1 - tSettle) * ((ud.idx % 2 === 0 ? 1 : -1) * 0.12 * (1 - tLaunch));
      });

      renderer.render(scene, camera);
    };

    const stopFrames = visibleFrames(container, animate);

    return () => {
      stopFrames();
      ro.disconnect();
      st.kill();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('click', onClick);
      bodyGeo.dispose();
      frontGeo.dispose();
      bodyMat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      textures.forEach((t) => t.dispose());
      frontMats.forEach((m) => m.dispose());
      envMap.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sectionRef]);

  const grouped = TECH_CATEGORIES.map((cat) => ({
    ...cat,
    items: TECH_STACK_ITEMS.filter((i) => i.category === cat.id),
  }));

  return (
    <>
      {/* Hidden SVG filter for authentic dusty rough chalk strokes */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter id="chalk-stroke" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="tech-blower-sticky">
        <div className="tech-blower-header">
          <div className="paper-stack-eyebrow">what i work with</div>
          <h2 className="tech-blower-title">
            ENGINEERING <span>ECOSYSTEM</span>
          </h2>
        </div>

        <div className="tech-blower-stage">
          {/* Single Horizontal Table with Glowing White Border */}
          <div
            className="tech-table-shell"
            style={{
              opacity: tableOpacity,
            }}
          >
            {grouped.map((row) => (
              <div key={row.id} className="tech-table-row">
                <div
                  className="tech-row-label"
                  style={{ '--col-accent': row.accent }}
                >
                  <span className="tech-col-dot" />
                  <span>{row.label}</span>
                </div>
                <div className="tech-row-slots">
                  {row.items.map((item) => (
                    <div
                      key={item.id}
                      ref={(el) => {
                        if (el) slotRefs.current[item.id] = el;
                      }}
                      className={`tech-slot ${
                        hoveredItem?.id === item.id ? 'is-hovered' : ''
                      } ${activeItem?.id === item.id ? 'is-active' : ''}`}
                      aria-label={item.name}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Lightweight Three.js 3D Rounded-Square Tiles + Scroll-Driven Blower */}
          <div ref={canvasWrapRef} className="tech-blower-canvas" />

          {/* Bottom-Center Glowing Blower Nozzle */}
          <div className="tech-blower-nozzle" aria-hidden="true">
            <div className="tech-blower-ring" />
            <div className="tech-blower-core" />
          </div>

          {/* Active / Hovered Detail Pill */}
          {(activeItem || hoveredItem) && (
            <div className="tech-detail-pill">
              <span
                className="tech-detail-dot"
                style={{ backgroundColor: (activeItem || hoveredItem).hex }}
              />
              <strong>{(activeItem || hoveredItem).name}</strong>
              <span>·</span>
              <span>
                {TECH_CATEGORIES.find(
                  (c) => c.id === (activeItem || hoveredItem).category
                )?.label}
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
