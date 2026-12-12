import * as T from 'three';

export function palette() {
  const css = getComputedStyle(document.documentElement);
  return Object.fromEntries('ink night panel cobalt cyan mint mustard coral cream'.split(' ')
    .map(key => [key, css.getPropertyValue('--' + key).trim()]));
}

export function toon({color, map, side, transparent, opacity, emissive, emissiveIntensity, ...options} = {}) {
  const ramp = new T.DataTexture(new Uint8Array([36, 97, 174, 255]), 4, 1, T.RedFormat);
  ramp.magFilter = ramp.minFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  const material = new T.MeshToonMaterial({gradientMap:ramp});
  for (const [key, value] of Object.entries({color, map, side, transparent, opacity, emissive, emissiveIntensity,
    depthWrite:options.depthWrite, vertexColors:options.vertexColors, flatShading:options.flatShading})) {
    if (value !== undefined && key in material) material.setValues({[key]:value});
  }
  material.addEventListener('dispose', () => ramp.dispose());
  return material;
}

export function outline(group) {
  const hulls = [];
  group.traverse(mesh => {
    if (!mesh.isMesh || !mesh.material.isMeshToonMaterial || mesh.material.transparent) return;
    const hull = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial({color:0x121435,side:T.BackSide}));
    hull.scale.setScalar(1.035);
    hull.raycast = () => {};
    hulls.push([mesh,hull]);
  });
  hulls.forEach(([mesh,hull]) => mesh.add(hull));
}

export function rimLights(scene) {
  for (const [x,color] of [[-5,0x38e8e1],[5,0xff6b78]]) {
    const light = new T.DirectionalLight(color,1.65);
    light.position.set(x,1,-4);
    scene.add(light);
  }
}
