// @refresh reset
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TROPHY_WINS } from '../utils/trophiesData';

/**
 * Adds both a bold inverted-hull comic silhouette AND sharp comic-book crease lines.
 */
function addExaggeratedComicEdges(mesh, outlineMat, lineMat, hullScale = 1.075, edgeThreshold = 18) {
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(hullScale);
  mesh.add(outline);

  if (lineMat) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, edgeThreshold);
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.scale.setScalar(1.004);
    mesh.add(lines);
  }
}

/**
 * Creates a crisp 80s-anime hand-inked metallic + enamel inlay texture for trophy cups.
 */
function createAnimeTrophyTexture(metalHex, accentHex, variant = 0) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base metallic color
  ctx.fillStyle = metalHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical metallic sheen bands (80s anime cel-metal look)
  const sheen = ctx.createLinearGradient(0, 0, size, 0);
  sheen.addColorStop(0.0, 'rgba(0,0,0,0.16)');
  sheen.addColorStop(0.18, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.55, 'rgba(0,0,0,0.14)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.30)');
  sheen.addColorStop(1.0, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  // Enamel mid-band with bold comic ink borders
  const bandY = 178;
  const bandH = 132;
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, bandY, size, bandH);

  // Ornate chevron / diamond pattern inside the enamel band
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, bandY);
  ctx.lineTo(size, bandY);
  ctx.moveTo(0, bandY + bandH);
  ctx.lineTo(size, bandY + bandH);
  ctx.stroke();

  const cols = 4;
  const step = size / cols;
  for (let i = 0; i < cols; i++) {
    const cx = i * step + step * 0.5;
    const cy = bandY + bandH * 0.5;
    // Gold/metal diamond or chevron inlay
    ctx.fillStyle = variant % 2 === 0 ? '#d62828' : metalHex;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 42);
    ctx.lineTo(cx + 30, cy);
    ctx.lineTo(cx, cy + 42);
    ctx.lineTo(cx - 30, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#161311';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sweeping V-scroll wings flanking each diamond
    ctx.strokeStyle = metalHex;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 20);
    ctx.quadraticCurveTo(cx - 28, cy + 28, cx, cy + 52);
    ctx.quadraticCurveTo(cx + 28, cy + 28, cx + 56, cy - 20);
    ctx.stroke();

    ctx.strokeStyle = '#161311';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // 80s anime diagonal ink hatching along lower shadow band
  ctx.strokeStyle = 'rgba(22, 19, 17, 0.36)';
  ctx.lineWidth = 3;
  for (let x = -60; x < size + 60; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 340);
    ctx.lineTo(x + 28, 430);
    ctx.stroke();
  }

  // Crisp white anime highlight slash
  ctx.strokeStyle = 'rgba(255, 253, 244, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(118, 90);
  ctx.lineTo(136, 320);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Extruded 3D 5-point Star geometry for classic 80s-anime championship finials.
 */
function createStarGeometry(outerR = 0.14, innerR = 0.06, depth = 0.045) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = -Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds an angular 80s-anime wing fin for trophy shoulders & star crests.
 */
function createWingGeometry(scale = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.22 * scale, 0.12 * scale);
  shape.lineTo(0.16 * scale, 0.02 * scale);
  shape.lineTo(0.20 * scale, -0.02 * scale);
  shape.lineTo(0.11 * scale, -0.06 * scale);
  shape.lineTo(0, -0.04 * scale);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026 * scale,
    bevelEnabled: false,
  });
  geo.center();
  return geo;
}

/**
 * Builds a numbered comic nameplate texture for each trophy's pedestal.
 */
function createPlaqueTexture(num, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fdf9ef';
  ctx.fillRect(0, 0, 128, 64);

  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 56);

  ctx.fillStyle = accent;
  ctx.fillRect(8, 8, 18, 48);

  ctx.fillStyle = '#161311';
  ctx.font = '900 30px "Syne", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${num}`, 74, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Returns LatheGeometry profile points [radius, y] for 7 real-life trophy cup silhouettes.
 */
function getCupProfile(style) {
  switch (style) {
    case 'tulip':
      return [
        [0.0, 0.0], [0.24, 0.0], [0.22, 0.06], [0.09, 0.12],
        [0.07, 0.28], [0.13, 0.36], [0.26, 0.56], [0.29, 0.78],
        [0.24, 0.94], [0.27, 0.98], [0.21, 0.98], [0.19, 0.78], [0.0, 0.44],
      ];
    case 'flute':
      return [
        [0.0, 0.0], [0.22, 0.0], [0.19, 0.06], [0.07, 0.14],
        [0.06, 0.34], [0.11, 0.48], [0.18, 0.78], [0.25, 1.04],
        [0.28, 1.08], [0.22, 1.08], [0.15, 0.78], [0.0, 0.50],
      ];
    case 'amphora':
      return [
        [0.0, 0.0], [0.23, 0.0], [0.18, 0.07], [0.08, 0.15],
        [0.09, 0.28], [0.28, 0.52], [0.27, 0.74], [0.15, 0.88],
        [0.22, 1.00], [0.17, 1.00], [0.12, 0.85], [0.0, 0.52],
      ];
    case 'goblet':
      return [
        [0.0, 0.0], [0.24, 0.0], [0.20, 0.06], [0.08, 0.14],
        [0.12, 0.22], [0.07, 0.30], [0.25, 0.48], [0.30, 0.72],
        [0.28, 0.90], [0.23, 0.90], [0.21, 0.68], [0.0, 0.42],
      ];
    case 'bowl':
      return [
        [0.0, 0.0], [0.26, 0.0], [0.22, 0.07], [0.10, 0.16],
        [0.08, 0.32], [0.34, 0.52], [0.37, 0.76], [0.39, 0.84],
        [0.33, 0.84], [0.29, 0.68], [0.0, 0.44],
      ];
    case 'faceted':
      return [
        [0.0, 0.0], [0.24, 0.0], [0.20, 0.06], [0.08, 0.15],
        [0.07, 0.30], [0.24, 0.52], [0.30, 0.82], [0.33, 0.96],
        [0.26, 0.96], [0.22, 0.74], [0.0, 0.44],
      ];
    case 'chalice':
    default:
      return [
        [0.0, 0.0], [0.25, 0.0], [0.21, 0.06], [0.08, 0.14],
        [0.07, 0.32], [0.16, 0.44], [0.28, 0.72], [0.34, 0.94],
        [0.36, 0.98], [0.30, 0.98], [0.24, 0.74], [0.0, 0.46],
      ];
  }
}

/**
 * Builds mirrored left + right real-trophy handles with 80s-anime winged shoulders & chain-links.
 */
function buildHandles(style, metalMat, accentMat, outlineMat, lineMat) {
  if (style === 'none') return null;
  const group = new THREE.Group();
  const wingGeo = createWingGeometry(0.85);

  const makeSide = (sign) => {
    const sideGroup = new THREE.Group();
    let curve;

    if (style === 'winged') {
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.22, 0.56, 0),
        new THREE.Vector3(sign * 0.48, 0.72, 0),
        new THREE.Vector3(sign * 0.50, 0.98, 0),
        new THREE.Vector3(sign * 0.30, 0.90, 0),
      ]);
      // Shoulder wing fin
      const wing = new THREE.Mesh(wingGeo, metalMat);
      wing.position.set(sign * 0.46, 0.86, 0);
      wing.scale.x = sign;
      wing.rotation.z = sign * 0.35;
      addExaggeratedComicEdges(wing, outlineMat, lineMat, 1.12, 16);
      sideGroup.add(wing);
    } else if (style === 'tallLoop') {
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.16, 0.52, 0),
        new THREE.Vector3(sign * 0.40, 0.68, 0),
        new THREE.Vector3(sign * 0.36, 1.08, 0),
        new THREE.Vector3(sign * 0.21, 0.92, 0),
      ]);
    } else if (style === 'angular') {
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.22, 0.52, 0),
        new THREE.Vector3(sign * 0.46, 0.54, 0),
        new THREE.Vector3(sign * 0.44, 0.90, 0),
        new THREE.Vector3(sign * 0.26, 0.90, 0),
      ]);
      // Chain-link bead accents along the vertical arm
      for (let k = 0; k < 3; k++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 12), metalMat);
        link.position.set(sign * 0.45, 0.62 + k * 0.11, 0);
        link.rotation.y = k % 2 === 0 ? 0 : Math.PI / 2;
        sideGroup.add(link);
      }
    } else if (style === 'ring') {
      const ringGeo = new THREE.TorusGeometry(0.115, 0.036, 10, 20);
      const ring = new THREE.Mesh(ringGeo, metalMat);
      ring.position.set(sign * 0.33, 0.68, 0);
      const ringOutline = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.056, 10, 20), outlineMat);
      ring.add(ringOutline);
      sideGroup.add(ring);
      return sideGroup;
    } else if (style === 'ear') {
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.28, 0.54, 0),
        new THREE.Vector3(sign * 0.45, 0.64, 0),
        new THREE.Vector3(sign * 0.43, 0.82, 0),
        new THREE.Vector3(sign * 0.31, 0.82, 0),
      ]);
    } else {
      // Classic ornate scroll with winged crest flare
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.20, 0.50, 0),
        new THREE.Vector3(sign * 0.44, 0.60, 0),
        new THREE.Vector3(sign * 0.44, 0.90, 0),
        new THREE.Vector3(sign * 0.28, 0.90, 0),
      ]);
      const gemNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), accentMat);
      gemNode.position.set(sign * 0.44, 0.75, 0);
      addExaggeratedComicEdges(gemNode, outlineMat, lineMat, 1.14, 10);
      sideGroup.add(gemNode);
    }

    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.038, 10, false);
    const mesh = new THREE.Mesh(tubeGeo, metalMat);
    const outlineTubeGeo = new THREE.TubeGeometry(curve, 16, 0.058, 10, false);
    mesh.add(new THREE.Mesh(outlineTubeGeo, outlineMat));
    if (lineMat) {
      const edges = new THREE.EdgesGeometry(tubeGeo, 28);
      mesh.add(new THREE.LineSegments(edges, lineMat));
    }
    sideGroup.add(mesh);
    return sideGroup;
  };

  group.add(makeSide(1));
  group.add(makeSide(-1));
  return group;
}

/**
 * Builds subtle 80s-anime finial/topper resting on a domed trophy lid.
 */
function buildFinial(style, accentMat, metalMat, outlineMat, lineMat) {
  const group = new THREE.Group();
  group.position.y = 1.00;

  // Ornate domed trophy lid under the finial (CylinderGeometry guarantees outward normals)
  const lidGeo = new THREE.CylinderGeometry(0.11, 0.27, 0.16, 14);
  const lidMesh = new THREE.Mesh(lidGeo, metalMat);
  lidMesh.position.y = 0.06;
  addExaggeratedComicEdges(lidMesh, outlineMat, lineMat, 1.07, 20);
  group.add(lidMesh);

  const topper = new THREE.Group();
  topper.position.y = 0.30;

  if (style === 'crown') {
    const crownGeo = new THREE.CylinderGeometry(0.15, 0.10, 0.14, 6);
    const crown = new THREE.Mesh(crownGeo, metalMat);
    addExaggeratedComicEdges(crown, outlineMat, lineMat, 1.12, 12);
    topper.add(crown);
  } else if (style === 'orb') {
    const orbGeo = new THREE.IcosahedronGeometry(0.11, 1);
    const orb = new THREE.Mesh(orbGeo, accentMat);
    addExaggeratedComicEdges(orb, outlineMat, lineMat, 1.12, 20);
    topper.add(orb);
  } else if (style === 'gem' || style === 'diamond') {
    const gemGeo = new THREE.OctahedronGeometry(0.12, 0);
    const gem = new THREE.Mesh(gemGeo, accentMat);
    gem.scale.set(0.88, 1.28, 0.88);
    addExaggeratedComicEdges(gem, outlineMat, lineMat, 1.14, 10);
    topper.add(gem);
  } else if (style === 'laurel') {
    const wreathGeo = new THREE.TorusGeometry(0.12, 0.034, 10, 18);
    const wreath = new THREE.Mesh(wreathGeo, metalMat);
    const wOut = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.054, 10, 18), outlineMat);
    wreath.add(wOut);
    topper.add(wreath);
  } else if (style === 'flame') {
    const flameGeo = new THREE.ConeGeometry(0.10, 0.24, 6);
    const flame = new THREE.Mesh(flameGeo, accentMat);
    addExaggeratedComicEdges(flame, outlineMat, lineMat, 1.14, 12);
    topper.add(flame);
  } else {
    // Signature 80s-anime 5-pointed Star + Winged Crest Finial
    const starMesh = new THREE.Mesh(createStarGeometry(0.16, 0.072, 0.048), metalMat);
    addExaggeratedComicEdges(starMesh, outlineMat, lineMat, 1.11, 20);
    topper.add(starMesh);

    const wGeo = createWingGeometry(0.92);
    const leftW = new THREE.Mesh(wGeo, metalMat);
    leftW.position.set(-0.17, -0.07, 0);
    leftW.scale.x = -1;
    leftW.rotation.z = -0.48;
    addExaggeratedComicEdges(leftW, outlineMat, lineMat, 1.11, 20);
    topper.add(leftW);

    const rightW = new THREE.Mesh(wGeo, metalMat);
    rightW.position.set(0.17, -0.07, 0);
    rightW.rotation.z = 0.48;
    addExaggeratedComicEdges(rightW, outlineMat, lineMat, 1.11, 20);
    topper.add(rightW);
  }

  group.add(topper);
  return group;
}

/**
 * Builds a true 3D 80s-anime metallic trophy with enamel inlays, winged/chain handles & ink edges.
 */
function buildTrophyAssembly(win, index, outlineMat, lineMat, baseMat) {
  const root = new THREE.Group();
  root.userData = { winIndex: index };

  // 1) Stationary Chiseled 2-Step Obsidian Pedestal
  const pedestalGroup = new THREE.Group();
  let pedGeo;
  if (win.baseStyle === 'octagonal') {
    pedGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.34, 8);
  } else if (win.baseStyle === 'cylinder') {
    pedGeo = new THREE.CylinderGeometry(0.35, 0.40, 0.34, 12);
  } else if (win.baseStyle === 'column') {
    pedGeo = new THREE.BoxGeometry(0.62, 0.40, 0.62);
  } else {
    pedGeo = new THREE.BoxGeometry(0.68, 0.32, 0.68);
  }

  const pedMesh = new THREE.Mesh(pedGeo, baseMat);
  pedMesh.position.y = 0.16;
  pedMesh.userData = { winIndex: index };
  addExaggeratedComicEdges(pedMesh, outlineMat, lineMat, 1.06, 16);
  pedestalGroup.add(pedMesh);

  // Stepped top cap on pedestal
  const capGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.06, 8);
  const capMesh = new THREE.Mesh(capGeo, baseMat);
  capMesh.position.y = 0.35;
  capMesh.userData = { winIndex: index };
  addExaggeratedComicEdges(capMesh, outlineMat, lineMat, 1.05, 16);
  pedestalGroup.add(capMesh);

  // Numbered comic plaque on front of pedestal
  const plaqueTex = createPlaqueTexture(win.num, win.accent);
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), plaqueMat);
  const plaqueZ =
    win.baseStyle === 'octagonal' || win.baseStyle === 'cylinder' ? 0.43 : 0.38;
  plaque.position.set(0, 0.16, plaqueZ);
  plaque.userData = { winIndex: index };
  pedestalGroup.add(plaque);

  root.add(pedestalGroup);

  // 2) Spinning & Floating 80s-Anime 3D Metallic Trophy Group
  const trophyGroup = new THREE.Group();
  trophyGroup.position.y = 0.39;

  const cupTex = createAnimeTrophyTexture(win.metal, win.accent, index);
  const cupMat = new THREE.MeshStandardMaterial({
    map: cupTex,
    metalness: 0.56,
    roughness: 0.26,
    envMapIntensity: 1.15,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(win.metal),
    metalness: 0.76,
    roughness: 0.22,
    envMapIntensity: 1.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(win.accent),
    metalness: 0.45,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });

  // Cup body with ornate enamel inlay texture
  const pts = getCupProfile(win.cupStyle).map(([r, y]) => new THREE.Vector2(r, y));
  const radialSegs = win.cupStyle === 'faceted' ? 8 : 14;
  const cupGeo = new THREE.LatheGeometry(pts, radialSegs);
  const cupMesh = new THREE.Mesh(cupGeo, cupMat);
  cupMesh.userData = { winIndex: index };
  addExaggeratedComicEdges(cupMesh, outlineMat, lineMat, 1.07, 22);
  trophyGroup.add(cupMesh);

  // 3D Protruding Stem Collar Ring
  const collarGeo = new THREE.TorusGeometry(0.11, 0.03, 8, 16);
  const collarMesh = new THREE.Mesh(collarGeo, accentMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.32;
  collarMesh.userData = { winIndex: index };
  const collarOutline = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.048, 8, 16), outlineMat);
  collarMesh.add(collarOutline);
  trophyGroup.add(collarMesh);

  // 3D Front Crest Gem mounted on the cup belly
  const frontGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), accentMat);
  frontGem.scale.set(0.85, 1.25, 0.55);
  frontGem.position.set(0, 0.68, 0.29);
  frontGem.userData = { winIndex: index };
  addExaggeratedComicEdges(frontGem, outlineMat, lineMat, 1.14, 10);
  trophyGroup.add(frontGem);

  // Handles
  const handles = buildHandles(win.handleStyle, metalMat, accentMat, outlineMat, lineMat);
  if (handles) {
    handles.traverse((c) => {
      c.userData = { winIndex: index };
    });
    trophyGroup.add(handles);
  }

  // Domed Lid + Finial topper
  const finial = buildFinial(win.finialStyle, accentMat, metalMat, outlineMat, lineMat);
  finial.traverse((c) => {
    c.userData = { winIndex: index };
  });
  trophyGroup.add(finial);

  // Invisible hit-target cylinder
  const hitGeo = new THREE.CylinderGeometry(0.50, 0.50, 1.65, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = 0.68;
  hitMesh.userData = { winIndex: index };
  trophyGroup.add(hitMesh);

  root.add(trophyGroup);

  return {
    root,
    trophyGroup,
    plaqueTex,
    cupTex,
    cupMat,
    metalMat,
    accentMat,
  };
}

export default function TrophyShelfPage({ onBackToPortfolio }) {
  const mountRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);

  const hoveredIdxRef = useRef(null);
  const selectedIdxRef = useRef(null);

  useEffect(() => {
    hoveredIdxRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    selectedIdxRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedIdx(null);
      } else if (e.key === 'ArrowRight' && selectedIdxRef.current !== null) {
        setSelectedIdx((prev) => (prev + 1) % TROPHY_WINS.length);
      } else if (e.key === 'ArrowLeft' && selectedIdxRef.current !== null) {
        setSelectedIdx((prev) => (prev - 1 + TROPHY_WINS.length) % TROPHY_WINS.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    const overviewCamPos = new THREE.Vector3(0, 2.25, 11.2);
    const overviewLookAt = new THREE.Vector3(0, 0.15, 0);
    camera.position.copy(overviewCamPos);
    camera.lookAt(overviewLookAt);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Studio PBR environment for crisp metallic 3D reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    // Dramatic 3D key + rim lighting so every bevel, rim, and handle pops in 3D
    const ambient = new THREE.AmbientLight(0xfff6e0, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffdf5, 2.2);
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffcf70, 1.25);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Shared materials (exaggerated comic outlines + crisp ink crease lines)
    const outlineMat = new THREE.MeshBasicMaterial({
      color: 0x161311,
      side: THREE.BackSide,
    });
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x161311,
      transparent: true,
      opacity: 0.72,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x24201d,
      metalness: 0.2,
      roughness: 0.55,
    });
    const shelfMat = new THREE.MeshStandardMaterial({
      color: 0xe6d6b8,
      metalness: 0.08,
      roughness: 0.72,
    });

    // 2-Tier Staggered Comic Shelf Planks (6 top, 5 bottom)
    const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.22, 1.45), shelfMat);
    upperShelf.position.set(0, 0.84, -0.75);
    addExaggeratedComicEdges(upperShelf, outlineMat, lineMat, 1.025, 20);
    scene.add(upperShelf);

    const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.22, 1.45), shelfMat);
    lowerShelf.position.set(0, -1.18, 0.45);
    addExaggeratedComicEdges(lowerShelf, outlineMat, lineMat, 1.025, 20);
    scene.add(lowerShelf);

    // Build all 11 unique real-life 3D trophies
    const assemblies = TROPHY_WINS.map((win, i) => {
      const item = buildTrophyAssembly(win, i, outlineMat, lineMat, baseMat);
      const isUpper = i < 6;
      const col = isUpper ? i : i - 6;
      const count = isUpper ? 6 : 5;
      const spacing = isUpper ? 1.56 : 1.64;
      const x = (col - (count - 1) / 2) * spacing;
      const y = isUpper ? 0.95 : -1.07;
      const z = isUpper ? -0.75 : 0.45;

      item.root.position.set(x, y, z);
      item.basePos = new THREE.Vector3(x, y, z);
      item.hoverVal = 0;
      scene.add(item.root);
      return item;
    });

    // Raycaster for hover + click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const currentLookAt = overviewLookAt.clone();
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();

    const updatePointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        assemblies.map((a) => a.root),
        true
      );
      if (hits.length > 0) {
        const idx = hits[0].object.userData.winIndex;
        if (typeof idx === 'number') {
          if (hoveredIdxRef.current !== idx) setHoveredIdx(idx);
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      if (hoveredIdxRef.current !== null) setHoveredIdx(null);
      renderer.domElement.style.cursor = 'default';
    };

    const onPointerClick = (e) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        assemblies.map((a) => a.root),
        true
      );
      if (hits.length > 0) {
        const idx = hits[0].object.userData.winIndex;
        if (typeof idx === 'number') {
          setSelectedIdx(idx);
          return;
        }
      }
      if (selectedIdxRef.current !== null) {
        setSelectedIdx(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onPointerClick);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const hIdx = hoveredIdxRef.current;
      const sIdx = selectedIdxRef.current;

      // Animate all 11 trophies (hover float + spin, or idle subtle bob)
      assemblies.forEach((item, i) => {
        const isHovered = hIdx === i;
        const isSelected = sIdx === i;
        const targetHover = isHovered || isSelected ? 1 : 0;
        item.hoverVal += (targetHover - item.hoverVal) * Math.min(1, dt * 8);

        const floatY = 0.38 + item.hoverVal * 0.24 + Math.sin(elapsed * 2.1 + i * 0.7) * 0.025;
        item.trophyGroup.position.y = floatY;

        const spinSpeed = isHovered ? 2.6 : isSelected ? 1.15 : 0.22;
        item.trophyGroup.rotation.y += spinSpeed * dt;

        const scaleBoost = 1 + item.hoverVal * 0.08;
        item.trophyGroup.scale.setScalar(scaleBoost);
      });

      // Smooth camera focus or overview
      if (sIdx !== null && assemblies[sIdx]) {
        const focusPos = assemblies[sIdx].basePos;
        // Offset camera slightly right so trophy sits left-of-center beside the comic card
        targetCamPos.set(focusPos.x + 1.05, focusPos.y + 1.25, focusPos.z + 4.35);
        targetLookAt.set(focusPos.x + 0.78, focusPos.y + 0.82, focusPos.z);
      } else {
        // Subtle mouse parallax in overview
        const px = pointer.x > -2 ? pointer.x * 0.35 : 0;
        const py = pointer.y > -2 ? pointer.y * 0.20 : 0;
        targetCamPos.set(overviewCamPos.x + px, overviewCamPos.y + py, overviewCamPos.z);
        targetLookAt.copy(overviewLookAt);
      }

      const camLerp = Math.min(1, dt * 5.2);
      camera.position.lerp(targetCamPos, camLerp);
      currentLookAt.lerp(targetLookAt, camLerp);
      camera.lookAt(currentLookAt);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onPointerClick);

      assemblies.forEach((item) => {
        item.plaqueTex.dispose();
        item.cupTex.dispose();
        item.cupMat.dispose();
        item.metalMat.dispose();
        item.accentMat.dispose();
      });
      envRT.dispose();
      pmrem.dispose();
      outlineMat.dispose();
      lineMat.dispose();
      baseMat.dispose();
      shelfMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedWin = selectedIdx !== null ? TROPHY_WINS[selectedIdx] : null;
  const hoveredWin = hoveredIdx !== null ? TROPHY_WINS[hoveredIdx] : null;

  return (
    <main className="trophy-page-root" id="trophies">
      {/* Top Header Strip */}
      <div className="trophy-topbar">
        <div className="trophy-topbar-left">
          <span className="comic-kicker-pill">HALL OF WINS // 11 HACKATHONS</span>
          <h1 className="trophy-page-title">
            THE <span>TROPHY</span> SHELF
          </h1>
        </div>

        <div className="trophy-topbar-right">
          <span className="trophy-hint-pill">HOVER TO SPIN · CLICK TO INSPECT</span>
          <button
            type="button"
            className="comic-back-link"
            onClick={onBackToPortfolio}
          >
            ← BACK TO PORTFOLIO
          </button>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <div className="trophy-canvas-stage" ref={mountRef} />

      {/* Live Hover Tooltip */}
      {hoveredWin && !selectedWin && (
        <div className="trophy-hover-pill" role="status">
          <span
            className="trophy-hover-num"
            style={{ background: hoveredWin.accent }}
          >
            #{hoveredWin.num}
          </span>
          <span className="trophy-hover-name">{hoveredWin.hackathon}</span>
          <span className="trophy-hover-place">{hoveredWin.placement}</span>
        </div>
      )}

      {/* Selected Trophy Comic Breakdown Card */}
      {selectedWin && (
        <aside className="trophy-detail-card" aria-label={selectedWin.hackathon}>
          <div className="trophy-detail-top">
            <span
              className="trophy-detail-badge"
              style={{ background: selectedWin.accent }}
            >
              #{selectedWin.num} · {selectedWin.placement}
            </span>
            <button
              type="button"
              className="trophy-detail-close"
              onClick={() => setSelectedIdx(null)}
            >
              SHELF ✕
            </button>
          </div>

          <div className="trophy-detail-year">
            {selectedWin.hackathon} // {selectedWin.year}
          </div>
          <h2 className="trophy-detail-project">{selectedWin.project}</h2>
          <p className="trophy-detail-summary">{selectedWin.summary}</p>

          <div className="trophy-detail-specs">
            <div className="trophy-spec-box">
              <span>TRACK</span>
              <strong>{selectedWin.track}</strong>
            </div>
            <div className="trophy-spec-box">
              <span>PRIZE</span>
              <strong>{selectedWin.prize}</strong>
            </div>
            <div className="trophy-spec-box">
              <span>TEAM</span>
              <strong>{selectedWin.team}</strong>
            </div>
          </div>

          <div className="trophy-detail-actions">
            <a
              href={selectedWin.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="trophy-repo-btn"
              style={{ background: selectedWin.accent }}
            >
              VIEW PROJECT →
            </a>
            <div className="trophy-nav-arrows">
              <button
                type="button"
                className="trophy-arrow-btn"
                onClick={() =>
                  setSelectedIdx(
                    (selectedIdx - 1 + TROPHY_WINS.length) % TROPHY_WINS.length
                  )
                }
                aria-label="Previous trophy"
              >
                ←
              </button>
              <button
                type="button"
                className="trophy-arrow-btn"
                onClick={() =>
                  setSelectedIdx((selectedIdx + 1) % TROPHY_WINS.length)
                }
                aria-label="Next trophy"
              >
                →
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Bottom Quick-Jump Bar (#01 - #11) */}
      <nav className="trophy-bottom-bar" aria-label="Trophy quick select">
        <span className="trophy-bottom-label">
          {selectedWin
            ? `INSPECTING #${selectedWin.num} — ${selectedWin.hackathon}`
            : '11 WINS // CLICK ANY TROPHY'}
        </span>
        <div className="trophy-pills-row">
          {TROPHY_WINS.map((win, idx) => (
            <button
              key={win.id}
              type="button"
              className={`trophy-num-btn ${selectedIdx === idx ? 'is-active' : ''}`}
              onClick={() => setSelectedIdx(idx)}
            >
              {win.num}
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}
