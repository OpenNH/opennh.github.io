// The underground view: the town is dimmed to dark earth and the water and sewer pipes show below it, lit and round.
// It is painted over the finished picture, so nothing about the map itself changes. Buildings still hide what is behind them.
import * as THREE from 'three';
export const DEEP = { w: 1.5, s: 2.7 }, SIDES = 8;   // metres. Drawn depths, not surveyed ones
export function under({ R, cam, ground, hAt, blocks, small }) {
  const soilS = new THREE.Scene(), pipeS = new THREE.Scene(), wall = new THREE.Scene(), size = { value: .5 };
  const soil = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14, uniforms: { far: { value: 1 } },
    vertexShader: 'varying vec3 q; void main() { q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 q; uniform float far; float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1.)), f.x), f.y); }
      void main() { float g = n(q.xz / 9.) * .6 + n(q.xz / 2.3) * .4 * far; gl_FragColor = vec4(mix(vec3(.018, .012, .008), vec3(.056, .038, .024), g), .84);
#include <colorspace_fragment>
}` });
  soilS.add(Object.assign(new THREE.Mesh(ground.geometry, soil), { frustumCulled: false }));
  const mask = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  // Each pipe's thickness is set while drawing, so it stays readable from any height
  const mats = {}, paint = c => mats[c] ||= new THREE.ShaderMaterial({ uniforms: { size, c: { value: new THREE.Color(c) } },
    vertexShader: `attribute vec3 round; attribute vec3 over; uniform float size; varying vec3 v; varying vec3 e; void main() { vec3 p = position + vec3(over.x, 0., over.y) * (size * 1.7 + .5); p.y -= size * over.z; p += round * size; v = normalize(mat3(viewMatrix) * round); vec4 m = viewMatrix * vec4(p, 1.); e = -normalize(m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 c; varying vec3 v; varying vec3 e; void main() { vec3 n = normalize(v); float d = max(dot(n, normalize(vec3(-.35, .75, .55))), 0.), s = pow(max(dot(n, normalize(normalize(e) + normalize(vec3(-.35, .75, .55)))), 0.), 40.); gl_FragColor = vec4(c * (.42 + .75 * d) + vec3(s * .45), 1.);
#include <colorspace_fragment>
}` });
  // a stand-in for each building mesh that blocks the view but paints nothing
  const twins = new WeakMap(), twin = m => { let q = twins.get(m); if (!q) { q = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, mask, m.count) : new THREE.Mesh(m.geometry, mask); if (m.isInstancedMesh) q.instanceMatrix = m.instanceMatrix; q.frustumCulled = false; twins.set(m, q); } return q; };
  let on = false, count = 0;
  /** runs = { color: [[points [x,z][], 'w' or 's'], ...] } */
  function lay(runs) {
    for (const m of [...pipeS.children]) { pipeS.remove(m); m.geometry.dispose(); } count = 0;
    for (const c in runs) { const P = [], N = [], O = [], I = []; for (const [pts, u] of runs[c]) { if (pts.length < 2) continue; count++; const k0 = P.length / 3, side = u === 'w' ? -1 : 1;
      pts.forEach(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, y = hAt(x, z) - DEEP[u]; for (let s = 0; s < SIDES; s++) { const t = s / SIDES * 2 * Math.PI, q = Math.cos(t); P.push(x, y, z); N.push(nx * q, Math.sin(t), nz * q); O.push(nx * side, nz * side, u === 'w' ? 1 : 1.6); } if (i) for (let s = 0; s < SIDES; s++) { const n = (s + 1) % SIDES, A = k0 + (i - 1) * SIDES, B = A + SIDES; I.push(A + s, B + s, A + n, A + n, B + s, B + n); } }); }
      if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('round', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('over', new THREE.Float32BufferAttribute(O, 3)); g.setIndex(I); const m = new THREE.Mesh(g, paint(c)); m.material.side = THREE.DoubleSide; m.frustumCulled = false; pipeS.add(m); }
  }
  /** After the map is drawn. far = how far the eye is from what it looks at */
  function draw(far) {
    if (!on) return; size.value = Math.max(.28, far * (small ? .0036 : .0026)); soil.uniforms.far.value = Math.max(0, 1 - far / 900); const auto = R.autoClear, sh = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
    try { R.clearDepth(); if (far < 1300) for (const m of blocks()) wall.add(twin(m)); /* from high up the pipes are drawn fat, and rooftops would chop them into dashes */ R.render(wall, cam); R.render(soilS, cam); R.render(pipeS, cam); } finally { wall.clear(); R.autoClear = auto; R.shadowMap.autoUpdate = sh; }
  }
  return { lay, draw, set: v => { on = v; }, get on() { return on; }, info: () => ({ on, runs: count, size: size.value, colors: pipeS.children.length }) };
}
