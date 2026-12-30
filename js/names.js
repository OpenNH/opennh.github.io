// Names on the map: places people know, then streets. Only names that fit are drawn, so none overlap or hide under a panel.
import * as THREE from 'three';

const REACH = { 0: 2e4, 2: 2e4, 3: 2e4, 4: 4200, 5: 1500, 6: 800 };   // how far out each class of road is still named
export function names({ scene, net, hAt, paths }) {
  const LB = new THREE.Group(); scene.add(LB); const all = [];
  const add = (n, o) => { const q = { n, pts: [], ...o }; all.push(q); return q; };
  net.places.forEach((p, i) => { const n = p[0]; if (p) add(n, { place: 1, rank: i, reach: i < 6 ? 2e4 : i < 12 ? 5000 : 2600, pts: [[p[1], p[2], 40, -1]] }); });
  const road = new Map(), put = (n, c, i, path) => { if (!n || /ramp|entrance|unnamed/i.test(n)) return; let r = road.get(n); if (!r) road.set(n, r = add(n, { c, len: 0, pts: [] })); r.c = Math.min(r.c, c); let d = 60; for (let k = 1; k < path.length; k++) { const s = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); r.len += s; d += s; if (d >= 110) { d = 0; r.pts.push([path[k][0], path[k][1], (path[k][2] || 0) + 3, i]); } } if (!r.pts.length) { const m = path[path.length >> 1]; r.pts.push([m[0], m[1], (m[2] || 0) + 3, i]); } };
  net.secs.forEach((s, i) => put(s.n, s.c, i, paths[i]));
  for (const e of net.edges) if (e.c === 0) { const p = []; for (let i = 0; i < e.p.length; i += 2) p.push([e.p[i], e.p[i + 1], 0]); put(e.n.replace(/^Interstate (\d+).*/, 'I-$1').replace(/ (North|South|East|West)$/, ''), 0, -1, p); }
  for (const r of road.values()) { r.rank = 100 + r.c * 100 - Math.min(99, r.len / 60); r.reach = REACH[r.c] || 800; }
  const draw = q => { const c = document.createElement('canvas'), g = c.getContext('2d'), px = q.place ? 34 : 28, f = `${q.place ? 700 : 600} ${px}px "Libre Franklin", Overpass, system-ui, sans-serif`; g.font = f; const w = Math.ceil(g.measureText(q.n).width) + 20; c.width = w; c.height = px + 14; g.font = f; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(q.n, 10, c.height / 2 + 1); g.fillStyle = q.place ? '#18242e' : '#33434f'; g.fillText(q.n, 10, c.height / 2 + 1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); q.s.renderOrder = 20; const k = (q.place ? 15.5 : 14) / px; q.w = w * k; q.h = c.height * k; LB.add(q.s); };
  let hot = new Set(), hotSecs = new Set(), kept = [[], []], sel = [[], []]; const heat = () => { hot = new Set([...kept[0], ...sel[0]]); hotSecs = new Set([...kept[1], ...sel[1]]); }; const v = new THREE.Vector3(), ax = new THREE.Vector3();
  // free: the part of the picture no panel covers, in the same pixels as W and H
  function lay(cam, far, W, H, free, big = 1) {
    cam.updateMatrixWorld(); const cx = (free.l + free.r) / 2, cy = (free.t + free.b) / 2, room = (free.r - free.l) * (free.b - free.t), cap = Math.max(5, Math.min(16, Math.round(room / 24000 / big / big))), boxes = [], shown = [], unit = big, per = 2 * Math.tan(cam.fov * Math.PI / 360) / H * unit; cam.getWorldDirection(ax);
    const spots = q => { const o = []; for (const p of q.pts) { v.set(p[0], hAt(p[0], p[1]) + p[2], p[1]); const d = v.clone().sub(cam.position).dot(ax); if (d < 10 || d > far * 2.4 + 500) continue; v.project(cam); if (v.z > 1) continue; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; o.push([Math.hypot(x - cx, y - cy) - (q.at === p ? 260 : 0) - (hotSecs.has(p[3]) ? 1e4 : 0), x, y, p, d]); } return o.sort((a, b) => a[0] - b[0]).slice(0, 14); };
    const list = all.filter(q => hot.has(q.n) || (far < q.reach && !(q.place && far < 350))).sort((a, b) => (hot.has(b.n) - hot.has(a.n)) || (a.rank - (a.on ? 25 : 0)) - (b.rank - (b.on ? 25 : 0)));
    for (const q of list) { if (shown.length >= cap) break; const sp = spots(q); if (!sp.length) continue; if (!q.s) draw(q); const w = q.w * unit + 14, h = q.h * unit + 8;
      const hit = sp.find(([, x, y]) => x - w / 2 > free.l && x + w / 2 < free.r && y - h / 2 > free.t && y + h / 2 < free.b && !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - y) < (b[3] + h) / 2)); if (!hit) continue; const [, x, y, p, d] = hit; boxes.push([x, y, w, h]); shown.push(q); q.at = p; q.s.position.set(p[0], hAt(p[0], p[1]) + p[2], p[1]); q.s.scale.set(q.w * d * per, q.h * d * per, 1); }
    const on = new Set(shown); for (const q of all) { q.on = on.has(q); if (q.s) q.s.visible = q.on; if (!q.on) q.at = null; }
  }
  return { lay, show: v => { LB.visible = v; }, hot: (n, s) => { kept = [n, s]; heat(); }, pick: (n, s) => { sel = [n, s]; heat(); }, shown: () => all.filter(q => q.on).map(q => q.n) };
}
