import * as THREE from 'three';
import { visibleFrames, pixelRatio, reducedMotion, easeInOutCubic } from '../utils/performance';
import { outline, rimLights } from '../utils/anime';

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

function easeOutBackSoft(t) {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function vividMat(hex) {
  return new THREE.MeshToonMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: 0.48,
  });
}

function createBouncingCoreElements(scene) {
  const specs = [
    {
      pos: new THREE.Vector3(-0.48, 0.25, 0.15),
      vel: new THREE.Vector3(1.25, -0.95, 0.85),
      rotVel: new THREE.Vector3(1.1, 1.5, 0.7),
      buildMesh: (group) => {
        const core = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.25, 0),
          vividMat('#2e5bff')
        );
        group.add(core);
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2;
          const node = new THREE.Mesh(
            new THREE.SphereGeometry(0.095, 14, 12),
            vividMat(i === 0 ? '#ffd166' : '#38e8e1')
          );
          node.position.set(Math.cos(ang) * 0.34, Math.sin(ang) * 0.24, Math.sin(ang * 2) * 0.16);
          group.add(node);
        }
      },
    },
    {
      pos: new THREE.Vector3(0.45, -0.22, -0.18),
      vel: new THREE.Vector3(-1.15, 1.32, -0.78),
      rotVel: new THREE.Vector3(1.4, -1.2, 1.0),
      buildMesh: (group) => {
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.19, 0.065, 48, 8, 2, 3),
          vividMat('#ff4d6d')
        );
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.13, 0),
          vividMat('#ffd166')
        );
        group.add(knot, gem);
      },
    },
    {
      pos: new THREE.Vector3(0.02, 0.42, -0.28),
      vel: new THREE.Vector3(0.92, -1.28, 1.12),
      rotVel: new THREE.Vector3(-1.0, 1.35, 1.15),
      buildMesh: (group) => {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.3, 0.3),
          vividMat('#00d4c8')
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.3, 0.05, 10, 28),
          vividMat('#ff9f1c')
        );
        ring.rotation.x = Math.PI * 0.36;
        ring.rotation.y = Math.PI * 0.2;
        group.add(cube, ring);
      },
    },
  ];

  const items = specs.map((spec) => {
    const root = new THREE.Group();
    const shapeGroup = new THREE.Group();
    spec.buildMesh(shapeGroup);
    outline(shapeGroup, 1.09);
    root.add(shapeGroup);

    root.position.copy(spec.pos);
    root.visible = false;
    root.scale.setScalar(0.01);
    scene.add(root);

    return {
      root,
      shapeGroup,
      basePos: spec.pos.clone(),
      vel: spec.vel.clone(),
      rotVel: spec.rotVel.clone(),
    };
  });

  return { items, disposable: [] };
}

export function mountAboutSphere(container, explodedRef) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;

  const scene = new THREE.Scene();
  rimLights(scene);
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const { items: bouncers, disposable: bouncerDisposables } = createBouncingCoreElements(scene);
  const camera = new THREE.PerspectiveCamera(
    38,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    40
  );
  camera.position.set(0, 0, 5.6);

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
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
  let dragActive = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let spinVelY = 0;
  let spinVelX = 0;
  const onPointerDown = (e) => {
    if (explodedRef.current) return;
    dragActive = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    container.dataset.sphereDragged = '0';
  };
  const onPointerMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (dragActive) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 5) container.dataset.sphereDragged = '1';
      spinVelY += dx * 0.012;
      spinVelX += dy * 0.008;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    }
  };
  const onPointerUp = () => {
    dragActive = false;
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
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
        bouncers.forEach((b) => {
          b.root.visible = false;
          b.root.position.copy(b.basePos);
        });
      }
      reformTime = Math.min(1, reformTime + dt * 2.2);
      const reformEase = easeOutBackSoft(reformTime);
      sphereMesh.scale.setScalar(0.4 + 0.6 * reformEase);
      sphereMat.opacity = Math.min(1, reformTime * 1.4);
      backSphereMat.opacity = 0.11 * Math.min(1, reformTime * 1.4);

      // Smooth continuous 3D spin + drag inertia + subtle pointer tilt
      if (!reducedMotion.matches) sphereMesh.rotation.y += (0.36 + spinVelY) * dt;
      sphereMesh.rotation.x += (0.18 - pointerY * 0.22 + spinVelX - sphereMesh.rotation.x) * Math.min(1, dt * 4);
      sphereMesh.rotation.z += (-0.22 + pointerX * 0.14 - sphereMesh.rotation.z) * Math.min(1, dt * 4);
      spinVelY *= Math.exp(-3.2 * dt);
      spinVelX *= Math.exp(-3.2 * dt);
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

      // Bouncing 3D themed elements (AGENTIC, AI, ML) inside the remaining ball silhouette
      if (explodeTime > 0.18) {
        const appear = easeOutBackSoft(Math.min(1, (explodeTime - 0.18) / 0.45));
        const maxR = 1.06;
        const minSep = 0.72;
        bouncers.forEach((b) => {
          b.root.visible = true;
          b.root.scale.setScalar(Math.max(0.01, appear));
          b.root.position.addScaledVector(b.vel, dt);
          b.shapeGroup.rotation.x += b.rotVel.x * dt;
          b.shapeGroup.rotation.y += b.rotVel.y * dt;
          b.shapeGroup.rotation.z += b.rotVel.z * dt;

          const dist = b.root.position.length();
          if (dist > maxR) {
            const normal = b.root.position.clone().normalize();
            b.root.position.copy(normal).multiplyScalar(maxR);
            if (b.vel.dot(normal) > 0) {
              b.vel.reflect(normal);
            }
          }
        });

        // Pairwise elastic bounce between the 3 elements
        for (let i = 0; i < bouncers.length; i++) {
          for (let j = i + 1; j < bouncers.length; j++) {
            const a = bouncers[i];
            const c = bouncers[j];
            const delta = a.root.position.clone().sub(c.root.position);
            const d = delta.length();
            if (d > 0.001 && d < minSep) {
              const n = delta.divideScalar(d);
              const push = (minSep - d) * 0.5;
              a.root.position.addScaledVector(n, push);
              c.root.position.addScaledVector(n, -push);
              const relVel = a.vel.clone().sub(c.vel);
              const sepSpeed = relVel.dot(n);
              if (sepSpeed < 0) {
                a.vel.addScaledVector(n, -sepSpeed);
                c.vel.addScaledVector(n, sepSpeed);
              }
            }
          }
        }
      }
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

  function dispose() {
    stopFrames();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    sphereGeo.dispose();
    sphereMat.dispose();
    sphereTex.dispose();
    backSphereMat.dispose();
    ribbonPatches.forEach((p) => {
      p.geometry.dispose();
      p.material.dispose();
    });
    bouncers.forEach((b) => {
      b.root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    });
    bouncerDisposables.forEach((d) => d.dispose());
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  function project(lat, lon) {
    const radius = 1.62;
    return new THREE.Vector3(
      radius * Math.cos(lat) * Math.sin(lon),
      radius * Math.sin(lat),
      radius * Math.cos(lat) * Math.cos(lon)
    ).applyEuler(sphereMesh.rotation).project(camera);
  }

  return { dispose, project };
}
