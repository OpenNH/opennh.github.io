// The small map of the whole town in the corner: what the big map is showing, what the plan has changed, and a click to go there.
const D = 2, CLS = [[0, .7, '#4f6b7c'], [2000, 1, '#7f9bab'], [9000, 1.7, '#d3dfe6']];
export function mini({ cv, M, net, bound, spots, off }) {
  const W = cv.width = 172 * D, H = cv.height = 204 * D, P = Array.isArray(bound[0]) ? bound : Array.from({ length: bound.length / 2 }, (_, i) => [bound[2 * i], bound[2 * i + 1]]), xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), S = Math.min((W - 14 * D) / (x1 - x0), (H - 14 * D) / (z1 - z0)), X = x => W / 2 + (x - (x0 + x1) / 2) * S, Z = z => H / 2 + (z - (z0 + z1) / 2) * S;
  const base = document.createElement('canvas'); base.width = W; base.height = H; const g = base.getContext('2d'), line = (c, p, close) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(X(q[0]), Z(q[1])) : c.moveTo(X(q[0]), Z(q[1]))); if (close) c.closePath(); };
  line(g, P, true); g.fillStyle = '#2c4a44'; g.fill(); g.strokeStyle = '#89a79b'; g.lineWidth = 1.2 * D; g.stroke();
  g.lineCap = g.lineJoin = 'round'; for (const [v, w, c] of CLS) { g.strokeStyle = c; g.lineWidth = w * D; const top = CLS[CLS.findIndex(q => q[0] === v) + 1]?.[0] ?? 1e9; net.secs.forEach((s, i) => { const f = s.g === '0' ? 9000 : s.v || 0; if (f < v || f >= top) return; const p = M.path(i); if (p?.length) { line(g, p); g.stroke(); } }); }
  const c = cv.getContext('2d'); let was = ''; function draw() {
    if (off() || !cv.offsetParent && getComputedStyle(cv).display === 'none') return; const q = M.seen(), s = spots(), k = JSON.stringify([q.map(p => p.map(Math.round)), s]); if (k === was) return; was = k; c.clearRect(0, 0, W, H); c.drawImage(base, 0, 0);
    line(c, q, true); c.fillStyle = '#ffffff26'; c.fill(); c.strokeStyle = '#ffd36b'; c.lineWidth = 1.6 * D; c.stroke();
    const w = q.map(p => X(p[0])), h = q.map(p => Z(p[1])); if (Math.max(...w) - Math.min(...w) < 14 * D && Math.max(...h) - Math.min(...h) < 14 * D) { const [x, z] = M.center(); c.beginPath(); c.arc(X(x), Z(z), 8 * D, 0, 7); c.stroke(); }
    for (const [x, z] of s) { c.beginPath(); c.arc(X(x), Z(z), 3.4 * D, 0, 7); c.fillStyle = '#ff2d9b'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = D; c.stroke(); }
  }
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * W - W / 2) / S + (x0 + x1) / 2, z = ((e.clientY - r.top) / r.height * H - H / 2) / S + (z0 + z1) / 2; M.aim(x, z, Math.min(2600, M.center()[2])); };
  setInterval(draw, 150); return { draw };
}
