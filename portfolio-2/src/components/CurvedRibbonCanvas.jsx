import { fitPixelRatio, onDemandFrames, reducedMotion, saveData } from '../utils/performance';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createCardTextures } from '../utils/cardTextures';
import { PORTFOLIO_CARDS, previewUrl } from '../utils/cardPhotos';

const SHADOW_LIFT = {
  'twilight-courtyard': 0.07,
  'rooftop-terrace': 0.17,
  'good-boy': 0.10,
  'nextgen-victory': 0.10,
};

const VERTEX_SHADER = `
  uniform float uCurve;
  uniform float uRadius;
  uniform float uHover;
  uniform float uVelocity;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Bend plane vertices smoothly along a convex cylinder of radius uRadius
    float theta = pos.x / uRadius;
    vec3 curvedPos = vec3(
      uRadius * sin(theta),
      pos.y,
      uRadius * (cos(theta) - 1.0)
    );

    vec3 finalPos = mix(pos, curvedPos, uCurve);
    // Subtle velocity-reactive wave bend during fast scroll
    finalPos.z += sin(uv.x * 3.14159) * uVelocity * 0.65;
    finalPos.z += uHover * 0.24;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uVelocity;
  uniform float uShadowLift;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 centerPos, vec2 size, float radius) {
    return length(max(abs(centerPos) - size + radius, 0.0)) - radius;
  }

  void main() {
    vec2 halfSize = vec2(0.5, 0.5);
    float dist = roundedBoxSDF(vUv - 0.5, halfSize, 0.026);
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);

    if (alpha < 0.01) discard;

    if (!gl_FrontFacing) {
      gl_FragColor = vec4(0.011, 0.012, 0.015, alpha * uOpacity);
      #include <colorspace_fragment>
      return;
    }

    // Subtle chromatic shift proportional to scroll velocity
    float shift = clamp(abs(uVelocity) * 0.012, 0.0, 0.009);
    vec4 sampleColor = texture2D(uTexture, vUv);
    if (shift > 0.0001) {
      sampleColor.r = texture2D(uTexture, vUv + vec2(shift, 0.0)).r;
      sampleColor.b = texture2D(uTexture, vUv - vec2(shift, 0.0)).b;
    }
    gl_FragColor = vec4(sampleColor.rgb * (1.0 + uHover * 0.06), sampleColor.a * alpha * uOpacity);
    #include <colorspace_fragment>

    // Lift the photo's shadows in display space without lightening the ink frame.
    vec2 edge = min(vUv, 1.0 - vUv);
    if (uShadowLift > 0.0 && edge.x > 0.022 && edge.y > 0.04) {
      vec3 remaining = max(vec3(0.0), 1.0 - gl_FragColor.rgb);
      gl_FragColor.rgb += 4.0 * uShadowLift * gl_FragColor.rgb * remaining * remaining;
    }
  }
`;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function approach(current, target, blend) {
  const next = lerp(current, target, blend);
  return Math.abs(target - next) < 0.001 ? target : next;
}

export default function CurvedRibbonCanvas({ progressRef, requestFrameRef, onSelectCard }) {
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
    camera.position.set(0, 0, 11.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    let gridQuality = false;
    function sizeBuffer() {
      const { clientWidth: width, clientHeight: height } = container;
      const budget = gridQuality ? 2_000_000 : 1_200_000;
      renderer.setDrawingBufferSize(width, height, fitPixelRatio(width, height, budget));
    }
    sizeBuffer();
    container.appendChild(renderer.domElement);

    const cardTextures = createCardTextures((index, texture) => {
      meshes[index].material.uniforms.uTexture.value = texture;
      requestFrameRef.current?.();
    });
    const cardW = 3.2;
    const cardH = 1.75;
    const cylinderRadius = 6.2;
    const geometry = new THREE.PlaneGeometry(cardW, cardH, 26, 8);

    const meshes = cardTextures.textures.map((texture, index) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        uniforms: {
          uTexture: { value: texture },
          uCurve: { value: 1.0 },
          uRadius: { value: cylinderRadius },
          uHover: { value: 0.0 },
          uVelocity: { value: 0.0 },
          uOpacity: { value: 1.0 },
          uShadowLift: { value: SHADOW_LIFT[PORTFOLIO_CARDS[index].id] ?? 0 },
        },
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = cardTextures.textures.length - index;
      mesh.userData = { index, card: PORTFOLIO_CARDS[index] };
      scene.add(mesh);
      return mesh;
    });

    // Longer, complete 3D helical S-curl spline carrying 12 cards with clean gaps
    const spline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(9.4, -5.6, -5.2),
        new THREE.Vector3(6.4, -3.2, -1.1),
        new THREE.Vector3(3.4, -1.4, 2.1),
        new THREE.Vector3(0.4, -0.3, 2.7),
        new THREE.Vector3(-2.9, 0.8, 1.8),
        new THREE.Vector3(-5.8, 2.9, 1.5),
        new THREE.Vector3(-8.0, 4.3, -1.8),
        new THREE.Vector3(-10.2, 5.4, -5.2),
      ],
      false,
      'centripetal',
      0.5
    );

    // Reusable math objects
    const ribbonPos = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const camForward = new THREE.Vector3(0, 0, 1);
    const basisRight = new THREE.Vector3();
    const basisUp = new THREE.Vector3();
    const basisNormal = new THREE.Vector3();
    const basisMatrix = new THREE.Matrix4();
    const ribbonQuat = new THREE.Quaternion();
    const bankQuat = new THREE.Quaternion();
    const ribbonScale = new THREE.Vector3();

    const gridPos = new THREE.Vector3();
    const gridQuat = new THREE.Quaternion();
    const gridScale = new THREE.Vector3();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const normMouse = { x: 0, y: 0, sx: 0, sy: 0 };
    let hoveredIndex = -1;
    let pendingPointer = null;
    let smoothP = progressRef.current;
    const hits = [];

    function findCard(event) {
      const rect = container.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      hits.length = 0;
      raycaster.intersectObjects(meshes, false, hits);
      const hit = hits.find(({ object }) => object.visible && object.material.uniforms.uOpacity.value > 0.25);
      return { rect, mesh: hit?.object };
    }

    const handlePointerMove = (event) => {
      pendingPointer = event;
      frames.request();
    };

    const handlePointerLeave = () => {
      pendingPointer = null;
      hoveredIndex = -1;
      container.style.cursor = 'default';
      normMouse.x = 0;
      normMouse.y = 0;
      frames.request();
    };

    const handleClick = (e) => {
      if (!onSelectCard) return;
      const { rect, mesh: hitMesh } = findCard(e);
      if (hitMesh) {
        const idx = hitMesh.userData.index;
        // Project card's 4 corners to viewport coordinates for smooth FLIP expansion
        const hw = cardW * 0.5;
        const hh = cardH * 0.5;
        const corners = [
          new THREE.Vector3(-hw, hh, 0),
          new THREE.Vector3(hw, hh, 0),
          new THREE.Vector3(-hw, -hh, 0),
          new THREE.Vector3(hw, -hh, 0),
        ];
        hitMesh.updateMatrixWorld();
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        corners.forEach((c) => {
          c.applyMatrix4(hitMesh.matrixWorld).project(camera);
          const sx = rect.left + (c.x * 0.5 + 0.5) * rect.width;
          const sy = rect.top + (-c.y * 0.5 + 0.5) * rect.height;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        });
        onSelectCard({
          card: PORTFOLIO_CARDS[idx],
          preview: previewUrl(PORTFOLIO_CARDS[idx]),
          index: idx,
          originRect: {
            left: minX,
            top: minY,
            width: Math.max(120, maxX - minX),
            height: Math.max(68, maxY - minY),
          },
        });
      }
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      sizeBuffer();
      frames.request();
    };
    window.addEventListener('resize', handleResize);

    let smoothVel = 0;
    const animate = (_now, dt) => {
      if (pendingPointer) {
        const { mesh } = findCard(pendingPointer);
        hoveredIndex = mesh?.userData.index ?? -1;
        container.style.cursor = mesh ? 'pointer' : 'default';
        normMouse.x = pointer.x;
        normMouse.y = pointer.y;
        pendingPointer = null;
      }

      const staticMotion = reducedMotion.matches;
      const targetP = progressRef.current;
      const prevP = smoothP;
      smoothP = approach(smoothP, targetP, staticMotion ? 1 : 1 - Math.exp(-9.5 * dt));
      const instantVel = staticMotion ? 0 : clamp(((smoothP - prevP) / dt) * 0.9, -1.6, 1.6);
      smoothVel = approach(smoothVel, instantVel, staticMotion ? 1 : 1 - Math.exp(-10 * dt));
      const mouseDamp = staticMotion ? 1 : 1 - Math.exp(-6.5 * dt);
      const targetX = staticMotion ? 0 : normMouse.x;
      const targetY = staticMotion ? 0 : normMouse.y;
      normMouse.sx = approach(normMouse.sx, targetX, mouseDamp);
      normMouse.sy = approach(normMouse.sy, targetY, mouseDamp);
      let needsFrame = smoothP !== targetP || smoothVel !== 0 || normMouse.sx !== targetX || normMouse.sy !== targetY;
      const settled = targetP >= 0.915 && smoothP === targetP && smoothVel === 0;
      if (settled !== gridQuality) {
        gridQuality = settled;
        sizeBuffer();
      }
      if (settled && !saveData && renderer.domElement.width >= 960) cardTextures.loadDetails();

      const p = smoothP;

      // 12 cards travel along the full curl from bottom-right -> front-center -> top crest before peeling into 4x3 grid
      const tSweep = clamp(p / 0.78, 0, 1);
      const spacing = 0.075;
      const headU = lerp(0.08, 1.66, tSweep);

      // Responsive 4x3 grid sizing (12 cards: 4 columns x 3 rows)
      const gScale = Math.min(0.88, camera.aspect * 0.51);
      const colSpacing = 3.36 * gScale;
      const rowSpacing = 2.02 * gScale;

      meshes.forEach((mesh, i) => {
        const pStart = 0.345 + i * 0.037;
        const tCard = easeInOutQuart(clamp((p - pStart) / 0.16, 0, 1));

        // Each card rides up to the upper crest (u ~ 0.78) and gently continues along the top arc as it peels off
        const rawU = headU - i * spacing;
        const u = Math.min(rawU, 0.78 + tCard * 0.14);
        const uClamped = clamp(u, 0.001, 0.999);

        spline.getPointAt(uClamped, ribbonPos);
        spline.getTangentAt(uClamped, tangent);

        ribbonPos.x += normMouse.sx * 0.18;
        ribbonPos.y += normMouse.sy * 0.12;

        // Smooth Frenet-like frame aligned to tangent (right-side up) & facing camera
        basisRight.copy(tangent).negate().normalize();
        basisUp.crossVectors(camForward, basisRight).normalize();
        basisNormal.crossVectors(basisRight, basisUp).normalize();
        basisMatrix.makeBasis(basisRight, basisUp, basisNormal);
        ribbonQuat.setFromRotationMatrix(basisMatrix);

        // Gentle banking roll & parallax pitch along the curl
        const bankAngle = Math.sin(uClamped * Math.PI * 2.2) * 0.18 - normMouse.sy * 0.04;
        bankQuat.setFromAxisAngle(basisRight, bankAngle);
        ribbonQuat.premultiply(bankQuat);

        const sRibbon = lerp(0.5, 0.66, Math.sin(uClamped * Math.PI));
        ribbonScale.set(sRibbon, sRibbon, sRibbon);

        const col = i % 4;
        const row = Math.floor(i / 4);
        gridPos.set(
          (col - 1.5) * colSpacing + normMouse.sx * 0.08,
          (1 - row) * rowSpacing + normMouse.sy * 0.06 + 0.04,
          -i * 0.004
        );
        gridQuat.identity();
        gridScale.set(gScale, gScale, gScale);

        // Arc incoming cards behind the settled grid plane to prevent Z-clipping
        mesh.position.lerpVectors(ribbonPos, gridPos, tCard);
        mesh.position.z -= Math.sin(tCard * Math.PI) * 1.35;

        mesh.quaternion.slerpQuaternions(ribbonQuat, gridQuat, tCard);
        mesh.scale.lerpVectors(ribbonScale, gridScale, tCard);

        // Hover scale & Z lift
        const isHovered = hoveredIndex === i;
        const targetHover = isHovered ? 1.0 : 0.0;
        const hoverDamp = staticMotion ? 1 : 1 - Math.exp(-9 * dt);
        const curHover = approach(mesh.material.uniforms.uHover.value, targetHover, hoverDamp);
        needsFrame ||= (curHover !== targetHover);
        mesh.material.uniforms.uHover.value = curHover;
        mesh.scale.multiplyScalar(1 + curHover * 0.045);
        mesh.position.z += curHover * 0.08;

        // Smooth fade at spline ends, full opacity once peeling into 4x3 grid
        const ribbonVis = smoothstep(-0.01, 0.08, u) * smoothstep(1.02, 0.9, u);
        mesh.material.uniforms.uOpacity.value = lerp(ribbonVis, 1.0, tCard);
        mesh.visible = mesh.material.uniforms.uOpacity.value > 0.001;
        mesh.material.uniforms.uCurve.value = 1.0 - tCard;
        mesh.material.uniforms.uVelocity.value = smoothVel * (1.0 - tCard * 0.65);
      });

      renderer.render(scene, camera);
      return needsFrame;
    };

    const frames = onDemandFrames(container, animate);
    requestFrameRef.current = frames.request;
    reducedMotion.addEventListener('change', frames.request);

    return () => {
      reducedMotion.removeEventListener('change', frames.request);
      requestFrameRef.current = null;
      frames.dispose();
      container.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('click', handleClick);
      geometry.dispose();
      cardTextures.dispose();
      meshes.forEach((m) => m.material.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef, requestFrameRef, onSelectCard]);

  return <div ref={containerRef} className="ribbon-canvas-wrap" />;
}
