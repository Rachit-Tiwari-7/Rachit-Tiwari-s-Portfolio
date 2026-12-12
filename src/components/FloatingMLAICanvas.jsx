import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ELEMENT_SPECS = [
  { id: 'gradient-descent', threshold: 0.02, side: -0.97, yNorm: 0.43, z: 0.3, scale: 0.62 },
  { id: 'decision-boundary', threshold: 0.08, side: 0.97, yNorm: 0.43, z: -0.2, scale: 0.62 },
  { id: 'tensor-cube', threshold: 0.14, side: -0.98, yNorm: 0.25, z: -0.4, scale: 0.60 },
  { id: 'neural-cluster', threshold: 0.20, side: 0.98, yNorm: 0.25, z: 0.3, scale: 0.64 },
  { id: 'attention-web', threshold: 0.26, side: -0.98, yNorm: 0.06, z: 0.2, scale: 0.62 },
  { id: 'vector-capsule', threshold: 0.32, side: 0.97, yNorm: 0.06, z: 0.4, scale: 0.66 },
  { id: 'inference-core', threshold: 0.38, side: 0.98, yNorm: -0.13, z: -0.2, scale: 0.62 },
  { id: 'agent-orchestrator', threshold: 0.45, side: -0.98, yNorm: -0.13, z: 0.25, scale: 0.64 },
  { id: 'tool-pipeline', threshold: 0.52, side: 0.97, yNorm: -0.31, z: 0.15, scale: 0.62 },
  { id: 'webhook-bolt', threshold: 0.59, side: -0.97, yNorm: -0.31, z: 0.35, scale: 0.62 },
  { id: 'memory-loop', threshold: 0.66, side: 0.95, yNorm: -0.46, z: -0.15, scale: 0.60 },
  { id: 'scheduler-gear', threshold: 0.73, side: -0.95, yNorm: -0.46, z: 0.1, scale: 0.60 },
];

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050608);

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const topPanel = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  topPanel.scale.set(14, 14, 1);
  topPanel.position.set(0, 9, 2);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  const keyPanel = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
  );
  keyPanel.scale.set(10, 12, 1);
  keyPanel.position.set(8, 3, 6);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const cyanStrip = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  cyanStrip.scale.set(8, 12, 1);
  cyanStrip.position.set(-9, 1, 4);
  cyanStrip.lookAt(0, 0, 0);
  envScene.add(cyanStrip);

  const warmStrip = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xff6b35, side: THREE.DoubleSide })
  );
  warmStrip.scale.set(7, 8, 1);
  warmStrip.position.set(5, -7, 4);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function setGroupOpacity(group, opacity) {
  group.traverse((obj) => {
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.userData.baseOpacity === undefined) {
          m.userData.baseOpacity = m.opacity ?? 1;
        }
        m.transparent = true;
        m.opacity = m.userData.baseOpacity * opacity;
      });
    }
  });
}

// 1. [ML] Gradient Descent Surface
function createGradientDescentSurface() {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1.5, 1.5, 16, 16);
  const pos = geo.attributes.position;

  let minZ = Infinity;
  let minX = 0;
  let minY = 0;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z =
      0.32 * (x * x + y * y) -
      0.16 * Math.cos(x * 3.1) * Math.cos(y * 3.1);
    pos.setZ(i, z);
    if (z < minZ) {
      minZ = z;
      minX = x;
      minY = y;
    }
  }
  geo.computeVertexNormals();

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
  });
  const mesh = new THREE.Mesh(geo, wireMat);
  mesh.rotation.x = -1.05;
  group.add(mesh);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xff5a1f,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.7,
      metalness: 0.35,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.5,
    })
  );
  ball.position.set(minX, minY, minZ + 0.12);
  mesh.add(ball);

  return group;
}

// 2. [ML] Decision Boundary Plane
function createDecisionBoundaryPlane() {
  const group = new THREE.Group();

  const planeGeo = new THREE.PlaneGeometry(1.35, 1.15, 16, 16);
  const pPos = planeGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    pPos.setZ(i, Math.sin(x * 2.2) * 0.18 + Math.cos(y * 1.8) * 0.08);
  }
  planeGeo.computeVertexNormals();

  const glassPlane = new THREE.Mesh(
    planeGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.32,
      roughness: 0.05,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.52,
      reflectivity: 1.0,
      envMapIntensity: 2.8,
      side: THREE.DoubleSide,
    })
  );
  glassPlane.rotation.y = 0.45;
  glassPlane.rotation.x = -0.25;
  group.add(glassPlane);

  const cyanMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.4,
  });
  const amberMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.4,
  });

  const sphereGeo = new THREE.SphereGeometry(0.068, 14, 14);
  const cyanOffsets = [
    [-0.35, 0.22, 0.32],
    [-0.18, -0.18, 0.38],
    [-0.42, -0.05, 0.24],
    [-0.22, 0.32, 0.28],
  ];
  const amberOffsets = [
    [0.34, 0.18, -0.32],
    [0.2, -0.24, -0.34],
    [0.44, -0.02, -0.22],
    [0.25, 0.34, -0.26],
  ];

  cyanOffsets.forEach(([x, y, z]) => {
    const s = new THREE.Mesh(sphereGeo, cyanMat);
    s.position.set(x, y, z);
    group.add(s);
  });
  amberOffsets.forEach(([x, y, z]) => {
    const s = new THREE.Mesh(sphereGeo, amberMat);
    s.position.set(x, y, z);
    group.add(s);
  });

  return group;
}

// 3. [ML] 3D Feature Tensor Cube (3x3x3 micro-cubes)
function createTensorCube() {
  const group = new THREE.Group();
  const cellGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  const step = 0.29;

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const isCore = x === 0 && y === 0 && z === 0;
        const mat = new THREE.MeshPhysicalMaterial({
          color: isCore ? 0xff5a1f : 0x93c5fd,
          emissive: isCore ? 0xff4d1c : 0x38bdf8,
          emissiveIntensity: isCore ? 0.85 : 0.28,
          transparent: true,
          opacity: isCore ? 0.96 : 0.44,
          roughness: 0.06,
          metalness: isCore ? 0.4 : 0.72,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 2.5,
        });
        const cube = new THREE.Mesh(cellGeo, mat);
        cube.position.set(x * step, y * step, z * step);
        group.add(cube);
      }
    }
  }
  return group;
}

// 4. [AI] Neural Network Cluster (3 layers + synaptic lines)
function createNeuralNetworkCluster() {
  const group = new THREE.Group();
  const layers = [
    [-0.5, [0.32, 0, -0.32]],
    [0, [0.42, 0.14, -0.14, -0.42]],
    [0.5, [0.24, -0.24]],
  ];

  const nodePositions = [];
  const nodeGeo = new THREE.SphereGeometry(0.068, 16, 16);
  const nodeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.6,
  });

  layers.forEach(([lx, ys], li) => {
    const col = [];
    ys.forEach((ly, ni) => {
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      const lz = Math.sin(li * 1.4 + ni) * 0.14;
      node.position.set(lx, ly, lz);
      group.add(node);
      col.push(node.position);
    });
    nodePositions.push(col);
  });

  const lineVerts = [];
  for (let l = 0; l < nodePositions.length - 1; l++) {
    nodePositions[l].forEach((a) => {
      nodePositions[l + 1].forEach((b) => {
        lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      });
    });
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
  });
  group.add(new THREE.LineSegments(lineGeo, lineMat));

  return group;
}

// 5. [AI] Transformer Attention Web (2 columns + glowing Bezier arcs)
function createTransformerAttentionWeb() {
  const group = new THREE.Group();
  const tokenGeo = new THREE.BoxGeometry(0.18, 0.11, 0.12);
  const leftMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5e7eb,
    metalness: 0.92,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.6,
  });
  const rightMat = new THREE.MeshPhysicalMaterial({
    color: 0xff5a1f,
    emissive: 0xff4d1c,
    emissiveIntensity: 0.45,
    metalness: 0.45,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.4,
  });

  const ys = [0.38, 0.13, -0.13, -0.38];
  const leftPts = [];
  const rightPts = [];

  ys.forEach((y) => {
    const lBox = new THREE.Mesh(tokenGeo, leftMat);
    lBox.position.set(-0.46, y, 0);
    group.add(lBox);
    leftPts.push(new THREE.Vector3(-0.36, y, 0));

    const rBox = new THREE.Mesh(tokenGeo, rightMat);
    rBox.position.set(0.46, y, 0);
    group.add(rBox);
    rightPts.push(new THREE.Vector3(0.36, y, 0));
  });

  const pairs = [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 3],
    [2, 1],
    [3, 2],
    [3, 0],
  ];

  pairs.forEach(([i, j], idx) => {
    const start = leftPts[i];
    const end = rightPts[j];
    const mid = new THREE.Vector3(
      0,
      (start.y + end.y) * 0.5,
      (idx % 2 === 0 ? 1 : -1) * 0.28
    );
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.011, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: idx % 2 === 0 ? 0x0284c7 : 0xff4d1c,
      transparent: true,
      opacity: 0.72,
    });
    group.add(new THREE.Mesh(tubeGeo, tubeMat));
  });

  return group;
}

// 6. [AI] Vector Embedding Capsule
function createVectorEmbeddingCapsule() {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  // Frosted glass pill background
  ctx.fillStyle = 'rgba(20, 22, 26, 0.86)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 160, 80);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 22px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBEDDING VECTOR', 256, 58);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 36px "Space Grotesk", monospace';
  ctx.fillText('[0.82, -0.14, 0.91]', 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const pill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.57),
    new THREE.MeshPhysicalMaterial({
      map: tex,
      transparent: true,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
    })
  );
  group.add(pill);
  return group;
}

// 7. [AI] AI Inference Core (Beveled 4-point star crystal + orbital ring)
function createInferenceCore() {
  const group = new THREE.Group();

  const starShape = new THREE.Shape();
  const outer = 0.48;
  const inner = 0.16;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  starGeo.center();

  const starMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.98,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: 0xff4d1c,
    emissiveIntensity: 0.22,
    envMapIntensity: 2.8,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  group.add(star);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.02, 16, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0xff5a1f,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.75,
      metalness: 0.75,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.5,
    })
  );
  ring.rotation.x = 1.1;
  ring.rotation.y = 0.35;
  group.add(ring);

  return group;
}

// 8. [Agentic] Multi-Agent Orchestrator Hub
function createAgentOrchestrator() {
  const group = new THREE.Group();

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      metalness: 0.95,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      envMapIntensity: 2.8,
    })
  );
  group.add(core);

  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    metalness: 0.85,
    roughness: 0.08,
    clearcoat: 1.0,
    envMapIntensity: 2.5,
  });

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.016, 12, 48), ringMat);
  ring1.rotation.x = 1.05;
  ring1.rotation.y = 0.4;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.014, 12, 48), ringMat);
  ring2.rotation.x = -0.85;
  ring2.rotation.z = 0.6;
  group.add(ring2);

  const satGeo = new THREE.SphereGeometry(0.085, 18, 18);
  const satMats = [0xff5a1f, 0x22d3ee, 0xfbbf24].map(
    (col) =>
      new THREE.MeshPhysicalMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.6,
        metalness: 0.45,
        roughness: 0.06,
        clearcoat: 1.0,
        envMapIntensity: 2.5,
      })
  );

  [
    [0.48, 0.12, 0.18],
    [-0.42, -0.24, 0.28],
    [0.08, 0.44, -0.32],
  ].forEach(([x, y, z], i) => {
    const sat = new THREE.Mesh(satGeo, satMats[i]);
    sat.position.set(x, y, z);
    group.add(sat);
  });

  return group;
}

// 9. [Agentic] Tool-Calling Pipeline (Plan -> Tool -> Verify)
function createToolPipeline() {
  const group = new THREE.Group();
  const nodeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.14);
  const colors = [0xe2e8f0, 0x38bdf8, 0xff5a1f];
  const xs = [-0.46, 0, 0.46];

  xs.forEach((x, i) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: colors[i],
      emissive: i === 0 ? 0x38bdf8 : colors[i],
      emissiveIntensity: i === 0 ? 0.2 : 0.55,
      metalness: i === 0 ? 0.92 : 0.55,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.6,
    });
    const box = new THREE.Mesh(nodeGeo, mat);
    box.position.set(x, i === 1 ? 0.14 : -0.06, 0);
    box.rotation.z = i === 1 ? 0.22 : -0.15;
    group.add(box);
  });

  const curve1 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.34, -0.04, 0),
    new THREE.Vector3(-0.22, 0.24, 0.16),
    new THREE.Vector3(-0.1, 0.14, 0)
  );
  const curve2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.1, 0.14, 0),
    new THREE.Vector3(0.24, 0.22, -0.16),
    new THREE.Vector3(0.34, -0.04, 0)
  );

  [curve1, curve2].forEach((c, idx) => {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(c, 16, 0.018, 8, false),
      new THREE.MeshPhysicalMaterial({
        color: idx === 0 ? 0x38bdf8 : 0xff5a1f,
        emissive: idx === 0 ? 0x38bdf8 : 0xff4d1c,
        emissiveIntensity: 0.7,
        metalness: 0.5,
        roughness: 0.1,
        clearcoat: 1.0,
      })
    );
    group.add(tube);
  });

  return group;
}

// 10. [Automation] Webhook Trigger Bolt
function createWebhookBolt() {
  const group = new THREE.Group();

  const boltShape = new THREE.Shape();
  boltShape.moveTo(0.08, 0.44);
  boltShape.lineTo(-0.22, 0.02);
  boltShape.lineTo(0.02, 0.02);
  boltShape.lineTo(-0.1, -0.44);
  boltShape.lineTo(0.24, -0.02);
  boltShape.lineTo(0.0, -0.02);
  boltShape.closePath();

  const boltGeo = new THREE.ExtrudeGeometry(boltShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  boltGeo.center();

  const bolt = new THREE.Mesh(
    boltGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xff6b35,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.7,
    })
  );
  group.add(bolt);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.022, 16, 56),
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.06,
      clearcoat: 1.0,
      envMapIntensity: 2.6,
    })
  );
  halo.rotation.x = 0.55;
  group.add(halo);

  return group;
}

// 11. [Agentic] Memory Feedback Knot
function createMemoryLoop() {
  const group = new THREE.Group();
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.32, 0.085, 72, 16, 2, 3),
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      metalness: 0.96,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.8,
    })
  );
  group.add(knot);
  return group;
}

// 12. [Automation] Cron / Event Scheduler Gear
function createSchedulerGear() {
  const group = new THREE.Group();
  const teeth = 8;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i * Math.PI * 2) / (teeth * 4);
    const mod = i % 4;
    const r = mod === 1 || mod === 2 ? 0.46 : 0.34;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.14, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const gearGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  gearGeo.center();

  const gear = new THREE.Mesh(
    gearGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.7,
    })
  );
  group.add(gear);

  const coreGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xff5a1f,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.75,
      metalness: 0.35,
      roughness: 0.06,
      clearcoat: 1.0,
      envMapIntensity: 2.5,
    })
  );
  group.add(coreGem);

  return group;
}

export default function FloatingMLAICanvas({ progressRef }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 10.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    // Crisp studio lighting for metallic & glass materials
    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.4);
    dirLight.position.set(4, 6, 6);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    const creators = [
      createGradientDescentSurface,
      createDecisionBoundaryPlane,
      createTensorCube,
      createNeuralNetworkCluster,
      createTransformerAttentionWeb,
      createVectorEmbeddingCapsule,
      createInferenceCore,
      createAgentOrchestrator,
      createToolPipeline,
      createWebhookBolt,
      createMemoryLoop,
      createSchedulerGear,
    ];

    const items = creators.map((createFn, index) => {
      const group = createFn();
      const spec = ELEMENT_SPECS[index];
      setGroupOpacity(group, 0);
      scene.add(group);
      return {
        group,
        spec,
        reveal: 0,
        phase: index * 1.15,
        launched: false,
        age: 0,
        posX: 0,
        posY: -10,
        velX: 0,
        velY: 0,
        flingVx: 0,
        flingVy: 0,
        extraRotX: 0,
        extraRotY: 0,
        velRotX: 0,
        velRotY: 0,
        tapPulse: 0,
        hovered: false,
      };
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let activeDrag = null; // { item, lastClientX, lastClientY, moved }

    const findHitItem = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const visibleGroups = items
        .filter((it) => it.group.visible && it.reveal > 0.15)
        .map((it) => it.group);
      const hits = raycaster.intersectObjects(visibleGroups, true);
      if (!hits.length) return null;

      let obj = hits[0].object;
      while (obj && obj.parent && obj.parent !== scene) {
        obj = obj.parent;
      }
      return items.find((it) => it.group === obj) || null;
    };

    const handlePointerDown = (e) => {
      if (e.target.closest('button, a, input, [role="slider"], .dot-drag-wrap')) {
        return;
      }
      const hitItem = findHitItem(e.clientX, e.clientY);
      if (!hitItem) return;

      e.preventDefault();
      activeDrag = {
        item: hitItem,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: 0,
      };
      hitItem.flingVx = 0;
      hitItem.flingVy = 0;
      hitItem.tapPulse = 0.6;
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e) => {
      if (activeDrag) {
        const dxPx = e.clientX - activeDrag.lastClientX;
        const dyPx = e.clientY - activeDrag.lastClientY;
        activeDrag.lastClientX = e.clientX;
        activeDrag.lastClientY = e.clientY;
        activeDrag.moved += Math.hypot(dxPx, dyPx);

        const vFov = (camera.fov * Math.PI) / 180;
        const halfH = Math.tan(vFov / 2) * camera.position.z;
        const halfW = halfH * camera.aspect;
        const worldPerPxX = (halfW * 2) / Math.max(1, container.clientWidth);
        const worldPerPxY = (halfH * 2) / Math.max(1, container.clientHeight);

        const it = activeDrag.item;
        const dWx = dxPx * worldPerPxX;
        const dWy = -dyPx * worldPerPxY;
        it.posX += dWx;
        it.posY += dWy;
        it.flingVx = clamp(dWx * 50, -18, 18);
        it.flingVy = clamp(dWy * 50, -18, 18);
        it.velRotY = clamp(dxPx * 0.015, -0.35, 0.35);
        it.velRotX = clamp(dyPx * 0.015, -0.35, 0.35);
        return;
      }

      if (e.target.closest('button, a, input, [role="slider"], .dot-drag-wrap')) {
        items.forEach((it) => {
          it.hovered = false;
        });
        document.body.style.userSelect = '';
      document.body.style.cursor = '';
        return;
      }

      const hitItem = findHitItem(e.clientX, e.clientY);
      items.forEach((it) => {
        it.hovered = it === hitItem;
      });
      document.body.style.cursor = hitItem ? 'grab' : '';
    };

    const handlePointerUp = () => {
      if (!activeDrag) return;
      const it = activeDrag.item;
      if (activeDrag.moved < 8) {
        // Quick tap: snappy spin + bounce + upward hop
        it.tapPulse = 1.0;
        it.velY += 4.2;
        it.velX += -Math.sign(it.posX || 1) * 1.4;
        it.velRotY += 0.32;
        it.velRotX += 0.16;
      } else {
        // Fling release: preserve throw velocity so it bounces off screen edges
        it.velX = it.flingVx;
        it.velY = it.flingVy;
        it.age = 0.2;
      }
      activeDrag = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = it.hovered ? 'grab' : '';
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - startTime) * 0.001;
      const dt = clamp((now - lastTime) * 0.001, 0.004, 0.033);
      lastTime = now;
      const p = progressRef.current;

      // Compute visible frustum bounds at z = 0
      const vFov = (camera.fov * Math.PI) / 180;
      const halfH = Math.tan(vFov / 2) * camera.position.z;
      const halfW = halfH * camera.aspect;
      const isNarrow = container.clientWidth < 768;
      const boundX = halfW * 0.92;
      const boundY = halfH * 0.86;

      items.forEach((item, idx) => {
        const { group, spec, phase } = item;

        if (isNarrow) {
          group.visible = false;
          return;
        }
        group.visible = true;

        const homeX = spec.side * halfW * 0.89;
        const homeY = spec.yNorm * halfH * 1.54;

        // Trigger launch from bottom when crossing threshold
        if (p >= spec.threshold && !item.launched) {
          item.launched = true;
          item.age = 0;
          item.posX = spec.side * halfW * 0.16;
          item.posY = -halfH - 0.9;
          item.velX = spec.side * (5.8 + (idx % 3) * 1.2);
          item.velY = 10.6 + (idx % 4) * 1.3;
          item.velRotY = spec.side * 0.20;
          item.velRotX = -0.10;
        } else if (p < spec.threshold - 0.03 && item.launched) {
          item.launched = false;
        }

        const targetReveal = item.launched ? 1 : 0;
        item.reveal += (targetReveal - item.reveal) * 0.16;
        const r = item.reveal;
        const eased = easeOutBack(clamp(r, 0, 1));

        const isBeingDragged = activeDrag?.item === item;
        if (item.launched && !isBeingDragged) {
          item.age += dt;
          // Gravity during initial ballistic flight + gradual homing spring to gutter
          const settleBlend = clamp((item.age - 0.45) / 1.0, 0, 1);
          const springK = settleBlend * 3.4;
          const gravity = (1 - settleBlend) * -5.2;

          item.velX += (homeX - item.posX) * springK * dt;
          item.velY += ((homeY - item.posY) * springK + gravity) * dt;

          const damp = Math.exp(-(1.1 + settleBlend * 2.1) * dt);
          item.velX *= damp;
          item.velY *= damp;

          item.posX += item.velX * dt;
          item.posY += item.velY * dt;

          // Real elastic edge-bounce physics against all 4 viewport bounds
          const restitution = 0.74;
          if (item.posX > boundX) {
            item.posX = boundX;
            item.velX = -Math.abs(item.velX) * restitution;
            item.velRotY += 0.14;
            item.tapPulse = Math.max(item.tapPulse, 0.4);
          } else if (item.posX < -boundX) {
            item.posX = -boundX;
            item.velX = Math.abs(item.velX) * restitution;
            item.velRotY -= 0.14;
            item.tapPulse = Math.max(item.tapPulse, 0.4);
          }
          if (item.posY > boundY) {
            item.posY = boundY;
            item.velY = -Math.abs(item.velY) * restitution;
            item.velRotX += 0.12;
            item.tapPulse = Math.max(item.tapPulse, 0.4);
          } else if (item.posY < -boundY && item.age > 0.32) {
            item.posY = -boundY;
            item.velY = Math.abs(item.velY) * restitution;
            item.velRotX -= 0.12;
            item.tapPulse = Math.max(item.tapPulse, 0.4);
          }
        }

        // Spin inertia + tap pulse decay
        item.extraRotX += item.velRotX;
        item.extraRotY += item.velRotY;
        item.velRotX *= 0.92;
        item.velRotY *= 0.92;
        item.tapPulse *= 0.88;

        const idleY = Math.sin(t * 1.15 + phase) * 0.09 * r;
        const dragLiftZ = isBeingDragged ? 0.65 : item.hovered ? 0.22 : 0;

        group.position.set(
          item.posX,
          item.posY + idleY,
          spec.z + dragLiftZ
        );

        const hoverBoost = isBeingDragged ? 1.16 : item.hovered ? 1.10 : 1.0;
        const pulseBoost = 1 + item.tapPulse * 0.22;
        const s = spec.scale * (0.55 + 0.45 * eased) * hoverBoost * pulseBoost;
        group.scale.setScalar(Math.max(0.001, s));

        // Subtle continuous 3D rotation + interactive spin
        if (idx === 5) {
          group.rotation.y = Math.sin(t * 0.7 + phase) * 0.22 + item.extraRotY;
          group.rotation.x = Math.cos(t * 0.6 + phase) * 0.08 + item.extraRotX;
        } else {
          group.rotation.y = t * 0.35 + phase + item.extraRotY;
          group.rotation.x = Math.sin(t * 0.5 + phase) * 0.22 + item.extraRotX;
        }

        setGroupOpacity(group, clamp(r * 1.25, 0, 1));
      });

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return <div ref={containerRef} className="floating-mlai-canvas" aria-hidden="true" />;
}
