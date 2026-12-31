// Where a new building stands on its lot, and how big it is drawn. No drawing here, so the tests can check it. The bill never reads any of it.
export const FLOOR = 3.4;   // metres a story, about 11 feet
export const useOf = e => e.units ? 'apt' : e.rooms ? 'hotel' : e.spaces ? 'garage' : e.ind ? 'ind' : e.office ? 'office' : 'shop';
// how tall it is drawn, in metres: warehouses have high ceilings
export const high = e => useOf(e) === 'ind' || (e.blds && e.ind) ? e.stories * FLOOR * 1.9 + 1.2 : e.home === 'house' || e.home === 'duplex' ? 9.4 : e.stories === 1 && useOf(e) === 'shop' ? 5.2 : e.stories * FLOOR;
export const feet = e => Math.round(high(e) * 3.281 / 5) * 5;
export const tall = e => !e.park && high(e) * 3.281 > 200;
// one floor, in square metres, and the least a building this tall is drawn with
const plate = e => ((e.units || 0) * 1100 + (e.shop || 0) + (e.office || 0) + (e.ind || 0) + (e.rooms || 0) * 700 + (e.spaces || 0) * 330) / e.stories * .0929, least = e => Math.max(9, high(e) / 14);
export const thin = e => !e.park && e.home !== 'house' && e.home !== 'duplex' && plate(e) / (e.blds || 1) < least(e) ** 2;
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
// points round the edge of a rectangle, and whether a point is in it
export const edge = (r, pad = 0) => { const c = Math.cos(r.an), s = Math.sin(r.an), A = r.a / 2 + pad, B = r.b / 2 + pad, o = [], n = Math.max(2, Math.ceil(r.a / 12)), m = Math.max(2, Math.ceil(r.b / 12)), put = (u, v) => o.push([r.x + u * c - v * s, r.z + u * s + v * c]); for (let i = 0; i <= n; i++) for (const v of [-B, B]) put(-A + 2 * A * i / n, v); for (let i = 1; i < m; i++) for (const u of [-A, A]) put(u, -B + 2 * B * i / m); return o; };
export const holds = (r, x, z, pad) => { const c = Math.cos(r.an), s = Math.sin(r.an), X = x - r.x, Z = z - r.z; return Math.abs(X * c + Z * s) < r.a / 2 + pad && Math.abs(-X * s + Z * c) < r.b / 2 + pad; };
// how much of it is over the lot line or on top of a building that stays. 0 = it fits
export function off(r, p, keep = [], pad = 0, stop = 1e9) {
  let n = 0; for (const [x, z] of edge(r, pad)) { if (!inside(p, x, z)) n++; for (const k of keep) if (inside(k, x, z)) n++; if (n > stop) return n; }
  for (let i = 0; i < p.length; i += 2) if (holds(r, p[i], p[i + 1], pad)) n++; for (const k of keep) for (let i = 0; i < k.length; i += 2) if (holds(r, k[i], k[i + 1], pad + 3)) n++; return n;
}
// a small building beside the ones that stay: the open spot nearest to `from` that is inside the lot lines and clear of them, or null when there is none
export function nook(p, keep, a, b, an, from) {
  const xs = p.filter((_, k) => k % 2 === 0), zs = p.filter((_, k) => k % 2), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0, at = [from];
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) at.push([x0 + w * i / 30, z0 + h * j / 30]); at.sort((q, r) => Math.hypot(q[0] - from[0], q[1] - from[1]) - Math.hypot(r[0] - from[0], r[1] - from[1]));
  for (const pad of [4, 1.5, .3]) for (const t of [0, Math.PI / 2]) for (const [x, z] of at) if (!off({ x, z, a, b, an: an + t }, p, keep, pad, 0)) return [x, z, t]; return null;
}
// e = a build edit, l = its lot, keep = outlines of buildings that stay -> { parts: [{x, z, an, a, b}], deck, out }. Very deep blocks of homes become rows with courts between them, or a block around a courtyard.
export function place(e, l, keep = [], from = [l.x, l.z], tight = false) { // tight = one block, no rows, to leave land for a garage
  const min = least(e), use = useOf(e), rooms = use === 'apt' || use === 'hotel', S = Math.max(plate(e), min * min), shapes = [], as0 = Math.min(2.6, Math.max(1, l.l / l.w)), xs = l.p.filter((_, k) => k % 2 === 0), zs = l.p.filter((_, k) => k % 2), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  for (const split of rooms && !tight ? [1, 0] : [0]) for (const as of [as0, 1.3, 1, 1.8, 2.4, ...(e.on ? [3.5, 5, 8, 12] : [])]) { // a piece of a divided lot can be a long thin strip
    const a = Math.max(min, Math.sqrt(S * as)), b = Math.max(min, S / a), k = split && b > 34 ? Math.round(b / 20) : 1; if (split && k === 1 && b > 34) continue; for (const q of [0, 1]) shapes.push({ a, b: k > 1 ? b + (k - 1) * 15 : b, k, d: b / k, an: l.an + q * Math.PI / 2 }); }
  let best = null, bn = 1e9; find: for (const pad of [4, .5]) for (const s of shapes) { const at = [from]; for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) at.push([x0 + (x1 - x0) * i / 14, z0 + (z1 - z0) * j / 14]); at.push(...at.splice(1).sort((p, q) => Math.hypot(p[0] - from[0], p[1] - from[1]) - Math.hypot(q[0] - from[0], q[1] - from[1]))); for (const [x, z] of at) { const r = { ...s, x, z }, n = off(r, l.p, keep, pad, bn); if (n < bn) { bn = n; best = r; if (!n) break find; } } }
  const { x, z, an, a, b, k, d } = best, c = Math.cos(an), s = Math.sin(an), part = (u, v, A, B, t = 0) => ({ x: x + u * c - v * s, z: z + u * s + v * c, an: an + t, a: A, b: B });
  if (k > 1) return { out: bn, parts: Array.from({ length: k }, (_, i) => part(0, -b / 2 + d / 2 + i * (d + 15), a, d)) };
  if (rooms && Math.min(a, b) > 44) { const w = 18, m = b - 2 * w; return { out: bn, parts: [part(0, -(b - w) / 2, a, w), part(0, (b - w) / 2, a, w), part(-(a - w) / 2, 0, m, w, Math.PI / 2), part((a - w) / 2, 0, m, w, Math.PI / 2)], deck: part(0, 0, a - 2 * w, m) }; }
  return { out: bn, parts: [part(0, 0, a, b)] };
}
// ---- a campus: several buildings on one lot, set round a green. e.blds = how many. Sizes are for the whole campus and are shared out evenly within each use.
export const MOSTB = 40;
export function shares(e) { // shops go under the homes, or else under offices or a hotel
  const U = [['apt', (e.units || 0) * 1100], ['hotel', (e.rooms || 0) * 700], ['office', e.office || 0], ['ind', e.ind || 0]].filter(q => q[1]).map(([use, sf]) => ({ use, sf, n: 1 })), host = U.find(q => q.use === 'apt') || U.find(q => q.use === 'office') || U.find(q => q.use === 'hotel');
  if (e.shop) host ? (host.sf += e.shop, host.shop = true) : U.push({ use: 'shop', sf: e.shop, n: 1 }); for (let k = U.length; k < (e.blds || 1) && U.length; k++) U.reduce((a, b) => b.sf / b.n > a.sf / a.n ? b : a).n++;
  return U.flatMap(q => Array.from({ length: q.n }, () => ({ use: q.use, shop: !!q.shop, m2: q.sf / q.n / e.stories * .0929 })));
}
// -> { parts: [{x, z, an, a, b, use, shop, front}], green, sides, walks: [[x, z], ...][] } or null when there is no room. street = a point on the closest road
export function campus(e, l, keep = [], street = [l.x, l.z]) {
  const S = shares(e), n = S.length, min = least(e), yard = n >= 4 ? 1 : 0, cars = Math.ceil(n / 3), box = [0, 1].map(k => { const v = l.p.filter((_, i) => i % 2 === k); return [Math.min(...v), Math.max(...v)]; }), mid = box.map(q => (q[0] + q[1]) / 2), R = Math.hypot(...box.map(q => q[1] - q[0])) / 2; if (n < 2) return null; let best = null;
  // try many grids; take the one that wraps closest around its green and still has room to park
  for (const [gi, gap] of [26, 20, 15, 11].entries()) for (const as of [2.2, 1.5, 1]) { const D = S.map(q => { const m = Math.max(q.m2, min * min), a = Math.max(min, Math.sqrt(m * as)); return [a, Math.max(min, m / a)]; }), a = Math.max(...D.map(q => q[0])), b = Math.max(...D.map(q => q[1])), A = a + gap, B = b + gap, I = Math.ceil(R / A) + 1, J = Math.ceil(R / B) + 1; if ((n + yard) * a * b > l.ac * 4047) continue;
    for (const t of [0, 1]) for (let f = 0; f < 9; f++) { const an = l.an + t * Math.PI / 2, c = Math.cos(an), s = Math.sin(an), at = (u, v) => [mid[0] + u * c - v * s, mid[1] + u * s + v * c], C = []; for (let i = -I; i <= I; i++) for (let j = -J; j <= J; j++) { const u = (i + (f % 3) / 3) * A, v = (j + Math.floor(f / 3) / 3) * B, [x, z] = at(u, v), r = { x, z, an, a, b, u, v }; if (inside(l.p, x, z) && !off(r, l.p, keep, 4, 0)) C.push(r); }
      if (C.length < n + yard) continue; const far = (p, q) => Math.hypot((p.u - q.u) / A, (p.v - q.v) / B), short = Math.max(0, n + yard + cars - C.length); for (const g of C) { const d = C.filter(q => q !== g).map(q => far(q, g)).sort((p, q) => p - q), cost = d.slice(0, n - 1 + yard).reduce((t, q) => t + q, 0) / n + short * .25 + gi * .06 + (as === 1 ? .05 : 0); if (!best || cost < best.cost) best = { cost, C, g, D, an, at, A, B, a, b, far, c, s }; } } }
  if (!best) return null; const { C, g, D, an, at, A, B, a, b, far, c, s } = best, ring = C.filter(q => q !== g).sort((p, q) => far(p, g) - far(q, g)), around = yard ? ring : [g, ...ring], road = q => Math.hypot(q.x - street[0], q.z - street[1]);
  const spots = around.slice(0, n).sort((p, q) => road(p) - road(q)), rank = { shop: 0, office: 1, hotel: 2, apt: 3, ind: 4 }, T = S.map((q, i) => ({ ...q, d: D[i] })).sort((p, q) => rank[p.use] - rank[q.use]), hub = yard ? g : { u: spots.reduce((t, q) => t + q.u, 0) / n, v: spots.reduce((t, q) => t + q.v, 0) / n };
  const parts = spots.map((q, i) => ({ x: q.x, z: q.z, an, a: T[i].d[0], b: T[i].d[1], use: T[i].use, shop: T[i].shop, front: hub.v - q.v < -1 ? -1 : 1, u: q.u, v: q.v })), sides = yard ? new Set(parts.filter(p => far(p, g) < 1.1).map(p => Math.abs(p.u - g.u) > 1 ? 'u' + Math.sign(p.u - g.u) : 'v' + Math.sign(p.v - g.v))).size : 0;
  // walks run in the gaps between rows, never through a building
  const walks = parts.map(p => { const w = p.v + p.front * B / 2, P = [[p.u, p.v + p.front * p.b / 2], [p.u, w]]; if (!yard) P.push([hub.u, w]); else if (Math.abs(w - g.v) < B * .6) P.push([g.u, w], [g.u, g.v + Math.sign(w - g.v) * b / 2]); else { const k = g.u + (p.u < g.u ? -1 : 1) * A / 2; P.push([k, w], [k, g.v], [g.u + Math.sign(k - g.u) * a / 2, g.v]); } return P.map(q => at(...q)); });
  return { out: 0, parts, sides, green: yard ? { x: g.x, z: g.z, an, a, b } : null, walks };
}
