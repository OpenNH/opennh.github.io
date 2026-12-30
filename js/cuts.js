// Dividing one lot with lines someone draws. No drawing here, so the tests can check it.
// {k:'cut', lot, clear: 1 = tear down what is there, cuts: [x1,z1,x2,z2,...] in tenths of a metre, on: {piece: what to build}}
// Each line splits exactly one piece: the old piece keeps its number and the new one goes last. So taking off the last line only ever removes the last piece.
export const LINES = 15, SMALL = 50;   // the least a piece can be, in square metres (about 540 sq ft)
export const area = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a / 2); };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
// the stretch of a drawn line that lies in a piece, run out to the edges on both sides -> {t0, t1, i, j, got} or null
function chord(p, [x1, z1, x2, z2]) {
  const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1) return null; const ux = (x2 - x1) / L, uz = (z2 - z1) / L, n = p.length / 2, side = i => { const d = (p[i * 2] - x1) * uz - (p[i * 2 + 1] - z1) * ux; return Math.abs(d) < 1e-6 ? 1e-6 : d; }, hit = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = side(i), b = side(j); if (a > 0 === b > 0) continue; const u = a / (a - b), x = p[i * 2] + (p[j * 2] - p[i * 2]) * u, z = p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * u; hit.push({ t: (x - x1) * ux + (z - z1) * uz, i, x, z }); }
  hit.sort((a, b) => a.t - b.t); let best = null; for (let k = 0; k + 1 < hit.length; k += 2) { const a = hit[k], b = hit[k + 1], got = Math.min(L, b.t) - Math.max(0, a.t); if (got > .5 && b.t - a.t > 1 && (!best || got > best.got)) best = { a, b, got }; } return best;
}
function halve(p, { a, b }) { // the two outlines either side of the line
  const n = p.length / 2, walk = (from, to) => { const o = [from.x, from.z]; for (let i = (from.i + 1) % n, k = 0; k <= n; i = (i + 1) % n, k++) { o.push(p[i * 2], p[i * 2 + 1]); if (i === to.i) break; } o.push(to.x, to.z); return o; }; return [walk(a, b), walk(b, a)];
}
/** Outlines after every line, or null when a line does not split anything or leaves a sliver. ends: where each line really starts and stops. */
export function carve(p, cuts) {
  const P = [[...p]], ends = []; for (let k = 0; k < cuts.length; k += 4) {
    const s = cuts.slice(k, k + 4).map(v => v / 10); let w = -1, c = null; P.forEach((q, i) => { const h = chord(q, s); if (h && (!c || h.got > c.got + 1e-9)) { c = h; w = i; } }); if (!c) return null;
    let [x, y] = halve(P[w], c); if (area(x) < SMALL || area(y) < SMALL) return null; if (area(y) > area(x)) [x, y] = [y, x]; P[w] = x; P.push(y); ends.push([c.a.x, c.a.z, c.b.x, c.b.z, w]);
  }
  return { P, ends };
}
// the point of a shape farthest from its edges: where its number goes
export function heart(p) {
  const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = p.length; let best = [p[0], p[1]], bd = -1;
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) { const x = x0 + (x1 - x0) * i / 24, z = z0 + (z1 - z0) * j / 24; if (!inside(p, x, z)) continue; let d = 1e9; for (let k = 0; k < n; k += 2) { const ax = p[k], az = p[k + 1], dx = p[(k + 2) % n] - ax, dz = p[(k + 3) % n] - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } if (d > bd) { bd = d; best = [x, z]; } }
  return best;
}
// ---- the street side. A lot line counts as street front when a road runs along it: within the road's half width and the strip beside it.
const roadsBy = new WeakMap(); function roads(net, l) {
  let m = roadsBy.get(net); if (!m) roadsBy.set(net, m = new Map()); if (m.has(l)) return m.get(l); const R = Math.hypot(l.l, l.w) + 40, o = [];
  for (const e of net.edges) { if (e.c < 2) continue; const p = e.p; for (let k = 2; k < p.length; k += 2) { const ax = p[k - 2], az = p[k - 1], dx = p[k] - ax, dz = p[k + 1] - az, u = Math.min(1, Math.max(0, ((l.x - ax) * dx + (l.z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(l.x - ax - dx * u, l.z - az - dz * u) < R) o.push([ax, az, dx, dz, (e.k || 2) * 1.8 + 11]); } } m.set(l, o); return o;
}
const byRoad = (rs, x, z, ux, uz) => rs.some(([ax, az, dx, dz, r]) => { const L = Math.hypot(dx, dz) || 1, u = ((x - ax) * dx + (z - az) * dz) / (L * L); if (u < -.02 || u > 1.02 || Math.abs(ux * dx + uz * dz) / L < .7) return false; return Math.abs((x - ax) * dz - (z - az) * dx) / L < r; });
/** Metres of a piece's outline that lie on the lot's own edge along a street, and which way the street runs. */
export function front(net, l, p = l.p) {
  const rs = roads(net, l), n = p.length; let len = 0, sx = 0, sz = 0; if (!rs.length) return { len, an: l.an };
  const edge = (x, z) => { for (let i = 0, m = l.p.length; i < m; i += 2) { const ax = l.p[i], az = l.p[i + 1], dx = l.p[(i + 2) % m] - ax, dz = l.p[(i + 3) % m] - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < .3) return true; } return false; };
  for (let i = 0; i < n; i += 2) { const ax = p[i], az = p[i + 1], dx = p[(i + 2) % n] - ax, dz = p[(i + 3) % n] - az, L = Math.hypot(dx, dz), k = Math.max(1, Math.round(L / 2)); if (L < .01) continue; for (let q = 0; q < k; q++) { const x = ax + dx * (q + .5) / k, z = az + dz * (q + .5) / k; if (byRoad(rs, x, z, dx / L, dz / L) && edge(x, z)) { len += L / k; const s = dx * sx + dz * sz < 0 ? -1 : 1; sx += dx * s / k; sz += dz * s / k; } } }
  return { len, an: len ? Math.atan2(sz, sx) : l.an };
}
/** The share of one lot line that has a street running along it, 0 to 1. */
export function along(net, l, a, b) { const rs = roads(net, l), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), k = Math.max(1, Math.round(L / 2)); if (L < .01) return 0; let n = 0; for (let q = 0; q < k; q++) if (byRoad(rs, a[0] + dx * (q + .5) / k, a[1] + dz * (q + .5) / k, dx / L, dz / L)) n++; return n / k; }
/** Whether a point lies in the strip beside any street. */
export const beside = (net, l, x, z) => roads(net, l).some(([ax, az, dx, dz, r]) => { const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * u, z - az - dz * u) < r; });
// ---- pieces as lots
// the tightest box round a piece, and its angle
function snug(p, an0) { let best = null; const D = [an0]; for (let i = 0, n = p.length; i < n; i += 2) { const dx = p[(i + 2) % n] - p[i], dz = p[(i + 3) % n] - p[i + 1]; if (Math.hypot(dx, dz) > 5) D.push(Math.atan2(dz, dx)); } for (const an of D) { const c = Math.cos(an), s = Math.sin(an), U = [], V = []; for (let k = 0; k < p.length; k += 2) { U.push(p[k] * c + p[k + 1] * s); V.push(-p[k] * s + p[k + 1] * c); } const a = Math.max(...U) - Math.min(...U), b = Math.max(...V) - Math.min(...V); if (!best || a * b < best.a * best.b - .5) best = { a, b, an }; } return best; }
const memo = new WeakMap();
/** The pieces, each shaped like a lot. What is there today is shared out so the pieces always add up to the whole lot: on cleared land it all sits on the first piece that gets built. */
export function pieces(net, e) {
  let m = memo.get(net); if (!m) memo.set(net, m = new Map()); const l = net.lots[e.lot], K = `${e.lot}/${e.cuts}`; let G = m.get(K);
  if (G === undefined) { const c = carve(l.p, e.cuts), all = area(l.p); G = c && { ends: c.ends, P: c.P.map((p, i) => { const [x, z] = heart(p), { a, b, an } = snug(p, l.an), share = area(p) / all; return { p, x, z, share, ac: l.ac * share, l: Math.max(a, b), w: Math.min(a, b), an: a >= b ? an : an + Math.PI / 2, front: front(net, l, p).len, pc: i, id: `${K}/${i}` }; }) }; if (m.size > 200) m.clear(); m.set(K, G); }
  if (!G) return null; const had = !!(l.h || l.sf), first = Math.min(...Object.keys(e.on || {}).map(Number)), zero = { h: 0, sf: 0, t: 0, th: 0, v: 0, tx: 0, as: 0 }, held = had && !e.clear ? holds(net, e, G.P) : null;
  return Object.assign(G.P.map((q, i) => { const mine = e.clear ? i === first : held ? held.has(i) : false, one = held && [...held][0] === i, take = e.clear ? (mine ? 1 : 0) : had ? 0 : q.share; return { ...l, ...zero, ...(e.clear ? mine && { h: l.h, sf: l.sf, t: l.t, th: l.th, v: l.v, tx: l.tx, as: l.as } : one && { h: l.h, sf: l.sf, t: l.t, th: l.th }), ...q, take, kept: !!mine && !e.clear }; }), { ends: G.ends });
}
// which pieces hold a building that stays. net.rings comes with the page's building outlines; the tests and the traffic model do without
export const rings = (net, i) => net.rings ? net.rings(i) : [];
function holds(net, e, P) { const o = new Set(); for (const r of rings(net, e.lot)) { const [x, z] = heart(r); P.forEach((q, i) => { if (inside(q.p, x, z)) o.add(i); }); } return o; }
/** Does a line run through a building that stays? -> index of the line, or -1 */
export function through(net, e) {
  if (e.clear) return -1; const P = pieces(net, e); if (!P) return -1; const R = rings(net, e.lot); return P.ends.findIndex(([x1, z1, x2, z2]) => { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(L / .7); for (const r of R) for (let k = 0; k <= n; k++) if (inside(r, x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n)) return true; return false; });
}
/** One build change for each piece that gets a building. Everything that counts homes, dollars or trips reads these. */
export const unfold = (net, e) => { const P = pieces(net, e); return P ? Object.keys(e.on).map(Number).sort((a, b) => a - b).filter(i => P[i]).map(i => ({ ...e.on[i], k: 'build', lot: e.lot, redo: e.clear ? 1 : 0, on: P[i] })) : []; };
export const lotOf = (net, e) => e.on || net.lots[e.lot];
export const unroll = (net, list) => list.some(e => e.k === 'cut') ? list.flatMap(e => e.k === 'cut' ? unfold(net, e) : [e]) : list;
// ---- drawing help
/** Two taps -> a line. Nearly square to the lot's edges, or to a line already there, becomes exactly square. Anything else stays as drawn. */
export function aim(l, cuts, a, b, near = 6) {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, an = Math.atan2(b[1] - a[1], b[0] - a[0]), D = []; for (let i = 0, n = l.p.length; i < n; i += 2) { const dx = l.p[(i + 2) % n] - l.p[i], dz = l.p[(i + 3) % n] - l.p[i + 1]; if (Math.hypot(dx, dz) > 8) D.push(Math.atan2(dz, dx)); } for (let k = 0; k < cuts.length; k += 4) D.push(Math.atan2(cuts[k + 3] - cuts[k + 1], cuts[k + 2] - cuts[k]));
  let t = an, best = near * Math.PI / 180; for (const d of D) { const q = Math.PI / 2, off = ((an - d) % q + q * 1.5) % q - q / 2; if (Math.abs(off) < best) { best = Math.abs(off); t = an - off; } } const c = Math.cos(t) * L, s = Math.sin(t) * L; return [x - c, z - s, x + c, z + s].map(v => Math.round(v * 10));
}
/** Lines that share a lot into n strips of equal size, each running back from the street. An odd shape is tried the other way too. null = it cannot be done evenly with straight lines */
export function even(net, l, n) {
  const f = front(net, l); for (const an of [f.an + Math.PI / 2, f.an]) { const c = strips(l, n, an), g = carve(l.p, c), a = g && g.P.map(area); if (a && Math.max(...a) < Math.min(...a) * 1.03) return c; } return null;
}
function strips(l, n, an) {
  const c = Math.cos(an), s = Math.sin(an), U = [], V = []; for (let i = 0; i < l.p.length; i += 2) { U.push(l.p[i] * c + l.p[i + 1] * s); V.push(-l.p[i] * s + l.p[i + 1] * c); }
  const u0 = Math.min(...U) - 1, u1 = Math.max(...U) + 1, v0 = Math.min(...V), v1 = Math.max(...V), all = area(l.p), below = v => { const o = []; for (let i = 0, m = U.length; i < m; i++) { const j = (i + 1) % m, a = V[i] <= v, b = V[j] <= v; if (a) o.push(U[i], V[i]); if (a !== b) { const t = (v - V[i]) / (V[j] - V[i]); o.push(U[i] + (U[j] - U[i]) * t, v); } } return o.length > 5 ? area(o) : 0; }, out = [];
  for (let k = 1; k < n; k++) { let a = v0, b = v1; for (let q = 0; q < 40; q++) { const m = (a + b) / 2; below(m) < all * k / n ? a = m : b = m; } out.push(...[[u0, a], [u1, a]].flatMap(([u, v]) => [u * c - v * s, u * s + v * c].map(q => Math.round(q * 10)))); }
  return out;
}
export const sqft = q => q.ac * 43560;
