import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Generates a high-resolution coffee-stained comic parchment texture
 * (without duplicate text) for seamless 3D unroll -> HTML letter handoff.
 */
function createParchmentScrollTexture() {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Base warm parchment gradient
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, '#f1ddb4');
  grad.addColorStop(0.65, '#e5c68f');
  grad.addColorStop(1, '#cf9f5d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Coffee stains
  const stains = [
    { x: w * 0.14, y: h * 0.16, r: 160, a: 0.24 },
    { x: w * 0.86, y: h * 0.84, r: 190, a: 0.28 },
    { x: w * 0.74, y: h * 0.25, r: 120, a: 0.16 },
  ];
  stains.forEach(({ x, y, r, a }) => {
    const sg = ctx.createRadialGradient(x, y, 8, x, y, r);
    sg.addColorStop(0, `rgba(116, 66, 22, ${a})`);
    sg.addColorStop(1, 'rgba(116, 66, 22, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Coffee cup ring
  ctx.strokeStyle = 'rgba(114, 66, 24, 0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w * 0.83, h * 0.2, 42, 0, Math.PI * 2);
  ctx.stroke();

  // Horizontal ruled writing lines
  ctx.strokeStyle = 'rgba(98, 62, 28, 0.14)';
  ctx.lineWidth = 1.5;
  for (let y = 160; y < h - 80; y += 44) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(w - 64, y);
    ctx.stroke();
  }

  // Fold creases
  ctx.strokeStyle = 'rgba(88, 50, 18, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h);
  ctx.moveTo(0, h * 0.48);
  ctx.lineTo(w, h * 0.48);
  ctx.stroke();

  // Comic hard ink border
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const VERTEX_SHADER = `
  uniform float uUnroll;
  uniform float uHeight;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float halfH = uHeight * 0.5;
    float yFront = -halfH + uUnroll * uHeight;

    // Anything above yFront curls into a 3D Archimedean spiral scroll
    if (pos.y > yFront && uUnroll < 0.999) {
      float dist = pos.y - yFront;
      float rBase = 0.26;
      float angle = dist / rBase;
      float r = max(0.08, rBase - 0.024 * angle);
      pos.y = yFront + r * sin(angle);
      pos.z += r * (1.0 - cos(angle));
      vShade = 0.68 + 0.32 * cos(angle);
    } else {
      vShade = 1.0;
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 color = tex.rgb * mix(vec3(0.28,0.32,0.58), vec3(1.0), 0.5 * (step(0.56,vShade) + step(0.88,vShade)));
    gl_FragColor = vec4(color, tex.a * uOpacity);
  }
`;

/**
 * Three.js 3D Scroll Mesh that rises from the bottom of the screen rolled up,
 * unrolls with real 3D spiral geometry, and coils back up on Send.
 */
export default function LetterScrollCanvas({ scrollStateRef }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const planeW = 4.1;
    const planeH = 3.05;
    const geometry = new THREE.PlaneGeometry(planeW, planeH, 48, 72);
    const texture = createParchmentScrollTexture();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uUnroll: { value: 0 },
        uHeight: { value: planeH },
        uOpacity: { value: 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.DoubleSide,
      transparent: true,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let rafId = 0;
    const renderLoop = () => {
      const state = scrollStateRef.current;
      material.uniforms.uUnroll.value = state.unroll;
      material.uniforms.uOpacity.value = state.opacity;

      mesh.position.x = state.posX || 0;
      mesh.position.y = state.posY;
      mesh.position.z = state.posZ;
      mesh.rotation.x = state.rotX;
      mesh.rotation.y = state.rotY;
      mesh.rotation.z = state.rotZ;
      mesh.scale.setScalar(state.scale || 1);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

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
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollStateRef]);

  return <div className="letter-three-canvas-wrap" ref={mountRef} aria-hidden="true" />;
}
