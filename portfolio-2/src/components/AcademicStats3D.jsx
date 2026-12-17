import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { reducedMotion, useNearby } from '../utils/performance';
import { playSfx } from '../utils/sfx';

const ACADEMIC_STATS = [
  {
    id: 'class-10',
    kicker: 'CLASS X // BOARD',
    title: 'Secondary School (Class X)',
    value: '91.8%',
    scale: 'OUT OF 100',
    ratio: 0.918,
    accent: '#38e8e1',
    accentDark: '#169691',
    inkText: '#121435',
    institution: 'Gayatri Public School, Agra',
    meta: [
      { label: 'SCORE', value: '91.8 / 100' },
      { label: 'BOARD', value: 'CBSE' },
      { label: 'YEAR', value: '2022' },
    ],
    summary:
      'Built strong fundamentals in mathematics, science, and analytical problem-solving.',
    highlights: [
      'Scored 91.8% in CBSE Class X board examinations',
      'Early curiosity in computers, logic puzzles, and building from scratch',
    ],
  },
  {
    id: 'class-12',
    kicker: 'CLASS XII // BOARD',
    title: 'Senior Secondary (Class XII)',
    value: '92.8%',
    scale: 'OUT OF 100',
    ratio: 0.928,
    accent: '#ffcf48',
    accentDark: '#c89211',
    inkText: '#121435',
    institution: 'Gayatri Public School, Agra',
    meta: [
      { label: 'SCORE', value: '92.8 / 100' },
      { label: 'BOARD', value: 'CBSE' },
      { label: 'YEAR', value: '2024' },
    ],
    summary:
      'Leveled up in Physics, Chemistry, Mathematics, and Computer Science while prepping for engineering.',
    highlights: [
      'Scored 92.8% in CBSE Class XII board examinations',
      'Started experimenting with programming, automation, and real-world builds',
    ],
  },
  {
    id: 'btech-cgpa',
    kicker: 'B.TECH // CGPA',
    title: 'Bachelor of Technology',
    value: '9.03',
    scale: 'OUT OF 10',
    ratio: 0.903,
    accent: '#ff6b6b',
    accentDark: '#b93434',
    inkText: '#121435',
    institution: 'Vellore Institute of Technology, Bhopal',
    meta: [
      { label: 'CGPA', value: '9.03 / 10.0' },
      { label: 'DEGREE', value: 'B.Tech' },
      { label: 'EXPECTED', value: '2028' },
    ],
    summary:
      'Balancing a 9.03 CGPA with 11 hackathon wins, multi-agent AI systems, and full-stack & systems engineering.',
    highlights: [
      'Focus: Autonomous Agentic Workflows, ML Pipelines & Distributed Systems',
      '11x Hackathon Winner while maintaining 9.0+ academic standing',
    ],
  },
];

function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function createSlabFaceTexture(stat, maxAnisotropy = 4) {
  const w = 1024;
  const h = 540;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff7e6';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(18, 20, 53, 0.065)';
  for (let gx = w * 0.56; gx < w - 32; gx += 26) {
    for (let gy = 32; gy < h * 0.65; gy += 26) {
      ctx.beginPath();
      ctx.arc(gx, gy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = stat.accent;
  ctx.beginPath();
  ctx.moveTo(w - 205, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 165);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 20;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Bigger, clearer kicker pill
  const pillX = 52;
  const pillY = 48;
  const pillW = 520;
  const pillH = 78;

  ctx.fillStyle = '#121435';
  ctx.fillRect(pillX + 9, pillY + 9, pillW, pillH);

  ctx.fillStyle = stat.accent;
  ctx.fillRect(pillX, pillY, pillW, pillH);
  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 7;
  ctx.strokeRect(pillX, pillY, pillW, pillH);

  ctx.fillStyle = stat.inkText;
  ctx.font = '800 39px "Space Mono", "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(stat.kicker, pillX + 24, pillY + pillH / 2 + 2);

  // Huge bold score
  ctx.font = '900 186px "Bungee", "Syne", "Arial Black", sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#121435';
  ctx.fillText(stat.value, 60, 328);
  ctx.fillStyle = '#2E5BFF';
  ctx.fillText(stat.value, 50, 318);
  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 9;
  ctx.strokeText(stat.value, 50, 318);

  // Bigger, clearer scale + expand cue
  ctx.font = '800 40px "Space Mono", "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#121435';
  ctx.fillText(stat.scale, w - 52, 294);

  ctx.font = '800 26px "Space Mono", "JetBrains Mono", monospace';
  ctx.fillStyle = '#2E5BFF';
  ctx.fillText('CLICK TO EXPAND ↗', w - 52, 342);

  // Recessed XP bar track
  const barX = 52;
  const barY = 398;
  const barW = w - 104;
  const barH = 66;
  ctx.fillStyle = '#121435';
  ctx.fillRect(barX, barY, barW, barH);

  ctx.fillStyle = '#1d224b';
  ctx.fillRect(barX + 8, barY + 8, barW - 16, barH - 16);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function createExpandedFaceTexture(stat, maxAnisotropy = 4) {
  const w = 1440;
  const h = 760;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff7e6';
  ctx.fillRect(0, 0, w, h);

  // Halftone texture
  ctx.fillStyle = 'rgba(18, 20, 53, 0.05)';
  for (let gx = w * 0.62; gx < w - 34; gx += 28) {
    for (let gy = 34; gy < h * 0.52; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer comic ink border
  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Top-left kicker pill
  const pillX = 60;
  const pillY = 52;
  const pillW = 470;
  const pillH = 68;
  ctx.fillStyle = '#121435';
  ctx.fillRect(pillX + 8, pillY + 8, pillW, pillH);
  ctx.fillStyle = stat.accent;
  ctx.fillRect(pillX, pillY, pillW, pillH);
  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 6;
  ctx.strokeRect(pillX, pillY, pillW, pillH);
  ctx.fillStyle = '#121435';
  ctx.font = '800 32px "Space Mono", "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(stat.kicker, pillX + 22, pillY + pillH / 2 + 2);

  // Top-right close cue pill
  const closeW = 310;
  const closeH = 64;
  const closeX = w - 60 - closeW;
  const closeY = 54;
  ctx.fillStyle = '#121435';
  ctx.fillRect(closeX + 7, closeY + 7, closeW, closeH);
  ctx.fillStyle = '#ff6b6b';
  ctx.fillRect(closeX, closeY, closeW, closeH);
  ctx.strokeStyle = '#121435';
  ctx.lineWidth = 6;
  ctx.strokeRect(closeX, closeY, closeW, closeH);
  ctx.fillStyle = '#121435';
  ctx.font = '800 26px "Space Mono", "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CLICK TO CLOSE ✕', closeX + closeW / 2, closeY + closeH / 2 + 2);

  // Title & Institution on left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#121435';
  ctx.font = '900 54px "Bungee", "Syne", "Arial Black", sans-serif';
  ctx.fillText(stat.title.toUpperCase(), 60, 206);

  ctx.fillStyle = '#2E5BFF';
  ctx.font = '800 32px "Space Mono", "JetBrains Mono", monospace';
  ctx.fillText(stat.institution, 60, 256);

  // Score badge box on right
  const sbW = 340;
  const sbH = 148;
  const sbX = w - 60 - sbW;
  const sbY = 144;
  ctx.fillStyle = stat.accent;
  ctx.fillRect(sbX + 10, sbY + 10, sbW, sbH);
  ctx.fillStyle = '#121435';
  ctx.fillRect(sbX, sbY, sbW, sbH);
  ctx.fillStyle = stat.accent;
  ctx.font = '900 84px "Bungee", "Syne", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(stat.value, sbX + sbW / 2, sbY + 96);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '700 24px "Space Mono", "JetBrains Mono", monospace';
  ctx.fillText(stat.scale, sbX + sbW / 2, sbY + 132);

  // Full-width XP Bar
  const barX = 60;
  const barY = 312;
  const barW = w - 120;
  const barH = 34;
  ctx.fillStyle = '#121435';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#1d224b';
  ctx.fillRect(barX + 6, barY + 6, barW - 12, barH - 12);
  ctx.fillStyle = stat.accent;
  ctx.fillRect(barX + 6, barY + 6, (barW - 12) * stat.ratio, barH - 12);

  // 3 Meta Boxes
  const metaY = 374;
  const metaGap = 24;
  const metaW = (w - 120 - metaGap * 2) / 3;
  const metaH = 114;
  stat.meta.forEach((item, i) => {
    const mx = 60 + i * (metaW + metaGap);
    ctx.fillStyle = '#121435';
    ctx.fillRect(mx + 7, metaY + 7, metaW, metaH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx, metaY, metaW, metaH);
    ctx.strokeStyle = '#121435';
    ctx.lineWidth = 6;
    ctx.strokeRect(mx, metaY, metaW, metaH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#2E5BFF';
    ctx.font = '800 24px "Space Mono", "JetBrains Mono", monospace';
    ctx.fillText(item.label, mx + 22, metaY + 40);

    ctx.fillStyle = '#121435';
    ctx.font = '800 34px "Space Mono", "JetBrains Mono", monospace';
    ctx.fillText(item.value, mx + 22, metaY + 88);
  });

  // Summary & Highlights
  ctx.textAlign = 'left';
  ctx.fillStyle = '#121435';
  ctx.font = '600 30px "DM Sans", "Space Grotesk", sans-serif';
  let nextY = wrapCanvasText(ctx, stat.summary, 60, 548, w - 120, 40);

  nextY += 10;
  ctx.font = '600 27px "DM Sans", "Space Grotesk", sans-serif';
  stat.highlights.forEach((hl) => {
    ctx.fillStyle = '#2E5BFF';
    ctx.fillText('◆', 60, nextY);
    ctx.fillStyle = '#121435';
    nextY = wrapCanvasText(ctx, hl, 96, nextY, w - 156, 36);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export default function AcademicStats3D() {
  const mountRef = useRef(null);
  const nearby = useNearby(mountRef, 260);
  const [inView, setInView] = useState(false);
  const inViewRef = useRef(false);
  const isVisibleRef = useRef(true);

  const [expandedIdx, setExpandedIdx] = useState(-1);
  const expandedIdxRef = useRef(-1);
  const [hoveredIdx, setHoveredIdx] = useState(-1);

  useEffect(() => {
    expandedIdxRef.current = expandedIdx;
  }, [expandedIdx]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          setInView(true);
          inViewRef.current = true;
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleSlab = useCallback((idx) => {
    setExpandedIdx((prev) => {
      const next = prev === idx ? -1 : idx;
      playSfx(next === -1 ? 'collapse' : 'expand');
      return next;
    });
  }, []);

  useEffect(() => {
    if (expandedIdx === -1) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        playSfx('collapse');
        setExpandedIdx(-1);
      } else if (e.key === 'ArrowRight') {
        playSfx('click');
        setExpandedIdx((prev) => (prev + 1) % ACADEMIC_STATS.length);
      } else if (e.key === 'ArrowLeft') {
        playSfx('click');
        setExpandedIdx((prev) => (prev - 1 + ACADEMIC_STATS.length) % ACADEMIC_STATS.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedIdx]);

  useEffect(() => {
    if (!nearby) return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.04, 7.2);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.45);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38e8e1, 0.75);
    rimLight.position.set(-6, -3, 4);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const slabW = 3.75;
    const slabH = 1.98;
    const slabDepth = 0.25;
    const bodyShape = createRoundedRectShape(slabW, slabH, 0.14);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: slabDepth,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
    });
    bodyGeo.center();

    const outlineGeo = bodyGeo.clone();
    const faceGeo = new THREE.PlaneGeometry(slabW - 0.04, slabH - 0.04);

    const barMaxW = (slabW - 0.04) * ((1024 - 120) / 1024);
    const barH = (slabH - 0.04) * (44 / 540);
    const barGeo = new THREE.BoxGeometry(1, barH, 0.08);

    const gemGeo = new THREE.OctahedronGeometry(0.17, 0);
    const gemOutlineGeo = new THREE.OctahedronGeometry(0.21, 0);

    const disposables = [bodyGeo, outlineGeo, faceGeo, barGeo, gemGeo, gemOutlineGeo];
    const slabs = [];
    const hitMeshes = [];

    ACADEMIC_STATS.forEach((stat, idx) => {
      const group = new THREE.Group();

      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x121435,
        side: THREE.BackSide,
      });
      const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
      outlineMesh.scale.set(1.035, 1.055, 1.12);
      outlineMesh.position.set(0.06, -0.07, -0.03);
      group.add(outlineMesh);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: stat.accent,
        roughness: 0.35,
        metalness: 0.08,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.userData.slabIndex = idx;
      group.add(bodyMesh);
      hitMeshes.push(bodyMesh);

      // Compact face (always opaque base)
      const compactTex = createSlabFaceTexture(stat, maxAniso);
      const compactMat = new THREE.MeshBasicMaterial({
        map: compactTex,
      });
      const compactMesh = new THREE.Mesh(faceGeo, compactMat);
      compactMesh.position.z = slabDepth / 2 + 0.048;
      compactMesh.userData.slabIndex = idx;
      group.add(compactMesh);
      hitMeshes.push(compactMesh);

      // Expanded detail face (lazy-created on first expand to keep initial load lightweight)
      const expandedMat = new THREE.MeshBasicMaterial({
        map: null,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const expandedMesh = new THREE.Mesh(faceGeo, expandedMat);
      expandedMesh.position.z = slabDepth / 2 + 0.056;
      expandedMesh.visible = false;
      expandedMesh.userData.slabIndex = idx;
      group.add(expandedMesh);
      hitMeshes.push(expandedMesh);

      const barMat = new THREE.MeshStandardMaterial({
        color: stat.accent,
        emissive: stat.accentDark,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 1,
      });
      const barMesh = new THREE.Mesh(barGeo, barMat);
      const barLeftX = -(slabW - 0.04) / 2 + (slabW - 0.04) * (60 / 1024);
      const barCenterY = (slabH - 0.04) * (0.5 - (398 + 33) / 540);
      barMesh.position.set(barLeftX, barCenterY, slabDepth / 2 + 0.075);
      barMesh.scale.x = 0.001;
      group.add(barMesh);

      const gemGroup = new THREE.Group();
      gemGroup.position.set(slabW / 2 - 0.1, slabH / 2 + 0.14, 0.24);
      const gemOutline = new THREE.Mesh(
        gemOutlineGeo,
        new THREE.MeshBasicMaterial({ color: 0x121435, side: THREE.BackSide })
      );
      const gemMesh = new THREE.Mesh(
        gemGeo,
        new THREE.MeshStandardMaterial({
          color: stat.accent,
          roughness: 0.22,
          metalness: 0.15,
        })
      );
      gemGroup.add(gemOutline, gemMesh);
      group.add(gemGroup);

      disposables.push(
        outlineMat,
        bodyMat,
        compactTex,
        compactMat,
        expandedMat,
        barMat,
        gemOutline.material,
        gemMesh.material
      );
      rootGroup.add(group);
      slabs.push({
        stat,
        group,
        compactMat,
        expandedMesh,
        expandedMat,
        expandedBuilt: false,
        barMesh,
        barMat,
        gemGroup,
        barLeftX,
        barMaxW,
        targetRatio: stat.ratio,
        currentRatio: reducedMotion.matches ? stat.ratio : 0.04,
        baseRotY: (idx - 1) * -0.07,
        baseRotX: 0.03,
        phase: idx * 1.35,
        hoverAmt: 0,
        expandAmt: 0,
        currPos: new THREE.Vector3((idx - 1) * 4.0, 0, 0),
        currScale: new THREE.Vector3(1, 1, 1),
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pointer = { x: 0, y: 0, active: false };
    let currentHovered = -1;
    let isMobileLayout = false;
    let restCamZ = 5.4;
    let expandedCamZ = 6.2;
    const mobileExpandedScale = 1.18;

    const getHitIndex = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return -1;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      return hits.length > 0 ? hits[0].object.userData.slabIndex : -1;
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.active = true;

      const hit = getHitIndex(e);
      if (hit !== currentHovered) {
        currentHovered = hit;
        setHoveredIdx(hit);
        if (hit >= 0) playSfx('hover');
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
      if (currentHovered !== -1) {
        currentHovered = -1;
        setHoveredIdx(-1);
      }
    };

    const onClick = (e) => {
      const hit = getHitIndex(e);
      if (hit >= 0) {
        toggleSlab(hit);
      } else if (expandedIdxRef.current !== -1) {
        toggleSlab(expandedIdxRef.current);
      }
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('click', onClick);

    const layoutSlabs = () => {
      const width = container.clientWidth || 1000;
      const height = container.clientHeight || 350;
      const aspect = width / height;
      camera.aspect = aspect;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);

      isMobileLayout = width < 720;
      if (isMobileLayout) {
        const horizontalSpanAtUnitDepth = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
        // Reserve room for the bevel, offset outline, and hover tilt beyond the printed face.
        const framedWidth = (slabW + 0.35) / 0.91;
        restCamZ = Math.max(11.2, (framedWidth * 1.045) / horizontalSpanAtUnitDepth + 0.55);
        expandedCamZ = Math.max(6.2, (framedWidth * mobileExpandedScale) / horizontalSpanAtUnitDepth + 1.0);
        slabs.forEach((s, i) => {
          s.basePos = new THREE.Vector3(0, (1 - i) * 2.35, 0);
          s.baseRotY = (i % 2 === 0 ? 1 : -1) * 0.05;
        });
      } else {
        // Fit all 3 slabs (total ~12.4 units wide) with generous side margins — zero clipping
        restCamZ = Math.max(6.2, 23.0 / aspect);
        expandedCamZ = Math.max(6.1, 14.5 / aspect);
        const spacing = 4.0;
        slabs.forEach((s, i) => {
          s.basePos = new THREE.Vector3((i - 1) * spacing, 0, i === 1 ? 0.1 : 0);
          s.baseRotY = (i - 1) * -0.07;
        });
      }
      camera.updateProjectionMatrix();
    };

    layoutSlabs();
    if (isMobileLayout) camera.position.z = restCamZ;
    const ro = new ResizeObserver(layoutSlabs);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!isVisibleRef.current) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const isReduced = reducedMotion.matches;
      const activeIdx = expandedIdxRef.current;
      const hasExpanded = activeIdx !== -1;

      if (hasExpanded && slabs[activeIdx] && !slabs[activeIdx].expandedBuilt) {
        const tex = createExpandedFaceTexture(slabs[activeIdx].stat, maxAniso);
        slabs[activeIdx].expandedMat.map = tex;
        slabs[activeIdx].expandedMat.needsUpdate = true;
        slabs[activeIdx].expandedBuilt = true;
        disposables.push(tex);
      }

      const targetPx = pointer.active && !isReduced ? pointer.x : 0;
      const targetPy = pointer.active && !isReduced ? pointer.y : 0;

      // Smoothly pull camera between resting and expanded distances
      const desiredCamZ = hasExpanded ? expandedCamZ : restCamZ;
      camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 3.4);

      slabs.forEach((slab, idx) => {
        const isTargetExpanded = idx === activeIdx;
        const isHover = idx === currentHovered && (!hasExpanded || isTargetExpanded);

        slab.hoverAmt += ((isHover ? 1 : 0) - slab.hoverAmt) * Math.min(1, dt * 9);
        // Slow, fluid expansion & collapse
        const expandSpeed = isReduced ? 20 : 3.2;
        slab.expandAmt += ((isTargetExpanded ? 1 : 0) - slab.expandAmt) * Math.min(1, dt * expandSpeed);

        const e = slab.expandAmt;
        const bobY = isReduced ? 0 : Math.sin(t * 1.45 + slab.phase) * (0.045 * (1 - e * 0.65));

        // Destination position: expanded slab glides to center front; siblings drift gently aside
        let targetX = slab.basePos.x;
        let targetY = slab.basePos.y + bobY + slab.hoverAmt * 0.05;
        let targetZ = slab.basePos.z + slab.hoverAmt * 0.28;

        if (hasExpanded) {
          if (isTargetExpanded) {
            targetX = 0;
            targetY = bobY;
            targetZ = 0.65;
          } else if (isMobileLayout) {
            targetY = (idx < activeIdx ? 1 : -1) * 7.5;
            targetZ = -2.8;
          } else {
            const side = idx < activeIdx ? -1 : 1;
            targetX = side * 12.0;
            targetZ = -2.6;
          }
        }

        const posSpeed = isReduced ? 20 : 3.6;
        slab.currPos.x += (targetX - slab.currPos.x) * Math.min(1, dt * posSpeed);
        slab.currPos.y += (targetY - slab.currPos.y) * Math.min(1, dt * posSpeed);
        slab.currPos.z += (targetZ - slab.currPos.z) * Math.min(1, dt * posSpeed);
        slab.group.position.copy(slab.currPos);

        // Destination scale: expanded slab grows smoothly in 3D
        const hoverScale = 1 + slab.hoverAmt * (isTargetExpanded ? 0.02 : 0.045);
        let targetSx = hoverScale;
        let targetSy = hoverScale;
        let targetSz = hoverScale;

        if (isTargetExpanded) {
          const expandMultX = isMobileLayout ? mobileExpandedScale : 1.5;
          const expandMultY = isMobileLayout ? 1.24 : 1.5;
          targetSx = THREE.MathUtils.lerp(hoverScale, expandMultX, e);
          targetSy = THREE.MathUtils.lerp(hoverScale, expandMultY, e);
          targetSz = THREE.MathUtils.lerp(hoverScale, 1.12, e);
        } else if (hasExpanded) {
          targetSx = 0.15;
          targetSy = 0.15;
          targetSz = 0.15;
        }

        slab.currScale.x += (targetSx - slab.currScale.x) * Math.min(1, dt * posSpeed);
        slab.currScale.y += (targetSy - slab.currScale.y) * Math.min(1, dt * posSpeed);
        slab.currScale.z += (targetSz - slab.currScale.z) * Math.min(1, dt * posSpeed);
        slab.group.scale.copy(slab.currScale);
        slab.group.visible = slab.currScale.x > 0.18;

        // Rotation: expanded slab levels out nicely for effortless reading with gentle cursor tilt
        const restRotY = slab.baseRotY * (1 - e);
        const restRotX = slab.baseRotX * (1 - e * 0.5);
        const tiltMult = isTargetExpanded ? 0.06 : 0.14;
        const desiredRotY = restRotY + targetPx * tiltMult;
        const desiredRotX = restRotX - targetPy * (tiltMult * 0.7);
        slab.group.rotation.y += (desiredRotY - slab.group.rotation.y) * Math.min(1, dt * 6);
        slab.group.rotation.x += (desiredRotX - slab.group.rotation.x) * Math.min(1, dt * 6);

        // Smooth crossfade over opaque compact face (no see-through flicker, no bar overlap)
        const fadeOutBar = Math.max(0, 1 - e * 5.0);
        const fadeInExpanded = Math.max(0, Math.min(1, (e - 0.18) / 0.65));
        slab.expandedMat.opacity = fadeInExpanded;
        slab.expandedMesh.visible = fadeInExpanded > 0.01;
        slab.barMat.opacity = fadeOutBar;
        slab.barMesh.visible = fadeOutBar > 0.02;

        if (inViewRef.current || isReduced) {
          slab.currentRatio += (slab.targetRatio - slab.currentRatio) * Math.min(1, dt * 4.2);
        }
        const w = Math.max(0.02, slab.barMaxW * slab.currentRatio);
        slab.barMesh.scale.x = w;
        slab.barMesh.position.x = slab.barLeftX + w / 2;

        if (!isReduced) {
          slab.gemGroup.rotation.y = t * 1.6 + slab.phase;
          slab.gemGroup.rotation.z = Math.sin(t * 2 + slab.phase) * 0.25;
        }
      });

      renderer.render(scene, camera);
    };

    tick();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('click', onClick);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [nearby, toggleSlab]);

  return (
    <div className={`academic-stats-wrap ${inView ? 'is-visible' : ''}`}>
      {expandedIdx === -1 && (
        <span className="academic-thought-bubble" aria-hidden="true">
          click to expand!
        </span>
      )}
      <div
        ref={mountRef}
        className={`academic-stats-canvas ${hoveredIdx >= 0 ? 'is-hovering' : ''} ${
          expandedIdx !== -1 ? 'is-expanded' : ''
        }`}
        role="region"
        aria-label="Academic scores: Class 10th 91.8 out of 100, Class 12th 92.8 out of 100, B.Tech CGPA 9.03 out of 10"
      >
        <span className="sr-only">
          Class 10th: 91.8 out of 100 at Gayatri Public School, Agra (CBSE 2022).
          Class 12th: 92.8 out of 100 at Gayatri Public School, Agra (CBSE 2024).
          B.Tech CGPA: 9.03 out of 10 at Vellore Institute of Technology, Bhopal (Expected 2028).
        </span>
      </div>
    </div>
  );
}
