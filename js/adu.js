// Placing an accessory dwelling unit on a house lot, and checking the spot. No drawing here, so the tests can check it.
// {k:'adu', lot, x, z = middle in tenths of a metre, an = degrees 0-179, a, b = feet long and deep, st = stories, at: 1 = joined to the house}

import { along, beside } from './cuts.js'; import { onLot } from './pipes.js';
export const FT = .3048, MAX = 950, SIDE = [10, 60], SLOP = 2;   // SLOP: our lot lines are smoothed by up to 2 feet
// front, side and rear setbacks in feet, and the most of the lot buildings may cover
export const YARD = { RES: [30, 15, 30, .3], RUR: [30, 30, 30, .3], REC: [30, 15, 15], B1: [30, 15, 30], B2: [30, 15, 30] }, WET = 40, SHORE = [40, 50];
export const allows = l => !!YARD[l.zn] && l.c === 'r' && l.ty === 'house' && l.h === 1 && !l.n && !l.pub && l.p?.length > 5;
export const floor = e => e.a * e.b * e.st;
export const rect = e => ({ x: e.x / 10, z: e.z / 10, an: e.an * Math.PI / 180, a: e.a * FT, b: e.b * FT });
const corners = (r, pad = 0) => { const c = Math.cos(r.an), s = Math.sin(r.an), A = r.a / 2 + pad, B = r.b / 2 + pad; return [[-A, -B], [A, -B], [A, B], [-A, B]].map(([u, v]) => [r.x + u * c - v * s, r.z + u * s + v * c]); };
const inP = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const toSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * u, z - az - dz * u); };
const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) > 0 !== o(a, b, d) > 0 && o(c, d, a) > 0 !== o(c, d, b) > 0; };
const inR = (r, x, z) => { const c = Math.cos(r.an), s = Math.sin(r.an), X = x - r.x, Z = z - r.z; return Math.abs(X * c + Z * s) <= r.a / 2 && Math.abs(-X * s + Z * c) <= r.b / 2; };
/** Metres from a rectangle to a line segment. 0 when they touch. */
export function gap(r, a, b, C = corners(r)) { if (inR(r, ...a) || inR(r, ...b)) return 0; let d = 1e9; for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; if (cross(p, q, a, b)) return 0; d = Math.min(d, toSeg(...p, ...a, ...b), toSeg(...a, ...p, ...q), toSeg(...b, ...p, ...q)); } return d; }
const segs = (p, open) => { const o = []; for (let i = 0; i < p.length - (open ? 2 : 0); i += 2) o.push([[p[i], p[i + 1]], [p[(i + 2) % p.length], p[(i + 3) % p.length]]]); return o; };
const toPoly = (r, p, C) => inP(p, r.x, r.z) ? 0 : Math.min(...segs(p).map(([a, b]) => gap(r, a, b, C)));
/** Building outlines on each lot, from the map's own buildings. */
export function outlines(buildings) { const m = new Map(); for (const b of buildings) { if (b[0] < 0) continue; const f = b[4], o = Array.isArray(f[0]) ? f.map(([x, z, an, a, b]) => corners({ x, z, an, a, b }).flat()) : [f]; if (!m.has(b[0])) m.set(b[0], []); m.get(b[0]).push(...o); } return m; }
const size = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
// a back line that wiggles, along a brook or an old wall, is one line: each short piece takes the direction of the stretch it belongs to
function straighten(E, tol) {
  const n = E.length, s = E.findIndex(e => e.front); if (s < 0) return; const run = []; const cut = (i, j) => { const a = run[i].a, b = run[j].b; let w = 0, k = i; for (let q = i; q < j; q++) { const d = toSeg(...run[q].b, ...a, ...b); if (d > w) { w = d; k = q; } } if (w > tol) { cut(i, k); cut(k + 1, j); return; } const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .5) return; for (let q = i; q <= j; q++) { const t = run[q].n, f = dz * t[0] - dx * t[1]; run[q].m = [dz / L, -dx / L]; run[q].f = f * run[q].L; } const g = run.slice(i, j + 1).reduce((t, q) => t + q.f, 0) < 0 ? -1 : 1; for (let q = i; q <= j; q++) run[q].n = [run[q].m[0] * g, run[q].m[1] * g]; };
  for (let k = 1; k <= n; k++) { const e = E[(s + k) % n]; if (!e.front) run.push(e); if ((e.front || k === n) && run.length) { if (run.length > 1) cut(0, run.length - 1); run.length = 0; } }
}
// ---- the lot: what each line is, and what is near it
const lots = new WeakMap();
export function site(net, i) {
  let m = lots.get(net); if (!m) lots.set(net, m = new Map()); if (m.has(i)) return m.get(i); const l = net.lots[i], Y = YARD[l.zn] || [30, 30, 30], sg = size(l.p) > 0 ? 1 : -1, E = segs(l.p).map(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, n: [(b[1] - a[1]) / (L || 1) * sg, -(b[0] - a[0]) / (L || 1) * sg] }; }).filter(e => e.L > .05);
  for (const e of E) e.front = along(net, l, e.a, e.b) > .5;
  // a short bend between or beside street lines, lying wholly along the street, is street too
  for (let go = true; go;) { go = false; E.forEach((e, k) => { if (!e.front && e.L < 15 && (E[(k + 1) % E.length].front || E[(k + E.length - 1) % E.length].front) && [e.a, e.b, [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]].every(p => beside(net, l, ...p))) e.front = go = true; }); } straighten(E, Math.min(8, Math.min(l.l, l.w) * .15)); const F = E.filter(e => e.front), dirs = []; for (const e of F) { const d = dirs.find(d => d[0] * e.n[0] + d[1] * e.n[1] > .8 * Math.hypot(...d)); if (d) { d[0] += e.n[0] * e.L; d[1] += e.n[1] * e.L; } else dirs.push([e.n[0] * e.L, e.n[1] * e.L]); }
  for (const e of E) {
    if (e.front) { e.kind = 'street'; e.lo = e.hi = Y[0]; continue; }
    const back = Math.max(-1, ...dirs.map(d => -(d[0] * e.n[0] + d[1] * e.n[1]) / Math.hypot(...d))), one = dirs.length === 1;   // 1 = faces straight away from the street
    if (one && back > .8) { e.kind = 'rear'; e.lo = e.hi = Y[2]; } else if (one && back < .5) { e.kind = 'side'; e.lo = e.hi = Y[1]; } else if (dirs.length > 1 && back < .5) { e.kind = 'side'; e.lo = e.hi = Y[1]; } else { e.kind = dirs.length ? 'side or rear' : 'lot'; e.lo = Math.min(Y[1], Y[2]); e.hi = dirs.length ? Math.max(Y[1], Y[2]) : Math.max(...Y); }
  }
  // a side line runs back from the street. One that only meets rear lines at both ends might be part of the rear.
  if (dirs.length) { const n = E.length, ok = new Set(), from = E.map((e, k) => e.kind === 'street' ? k : -1).filter(k => k >= 0); for (const k of from) for (const s of [1, -1]) for (let j = (k + s + n) % n; E[j].kind === 'side'; j = (j + s + n) % n) ok.add(j); E.forEach((e, k) => { if (e.kind === 'side' && !ok.has(k)) { e.kind = 'side or rear'; e.lo = Math.min(Y[1], Y[2]); e.hi = Math.max(Y[1], Y[2]); } }); }
  const near = p => { for (let k = 0; k < p.length; k += 2) if (Math.hypot(p[k] - l.x, p[k + 1] - l.z) < l.l + l.w + 80) return true; return inP(p, l.x, l.z); }, T = net.wet || {}, foot = net.outl?.get(i) || [], big = foot.length ? foot.reduce((a, b) => Math.abs(size(b)) > Math.abs(size(a)) ? b : a) : null;
  const o = { l, E, corner: dirs.length > 1, street: !!dirs.length, foot, big, built: foot.reduce((t, p) => t + Math.abs(size(p)), 0), wet: (T.wet || []).filter(near), water: [...(T.water || []).map(q => q.p).filter(near).map(p => ({ p })), ...(T.river || []).filter(q => near(q.p)).map(q => ({ p: q.p, w: q.w || 0 }))] };
  if (m.size > 400) m.clear(); m.set(i, o); return o;
}
const ft = m => m / FT, say = v => Math.floor(v + 1e-6);
/** Every check for a spot. -> { ok, list: [{ id, ok: true | false | 'ask', t }], near } */
export function check(e, net) {
  const S = site(net, e.lot), l = S.l, r = rect(e), C = corners(r), list = [], put = (id, ok, t) => list.push({ id, ok, t }), sf = floor(e), inLot = inP(l.p, r.x, r.z) && !S.E.some(q => gap(r, q.a, q.b, C) === 0);
  put('size', sf <= MAX, sf <= MAX ? `${sf} sq ft of floor. The most is ${MAX}.` : `${sf} sq ft of floor is too much. The most is ${MAX}.`);
  let slack = 1e9; if (!inLot) put('line', false, 'It crosses a lot line.'); else for (const kind of ['street', 'side', 'rear', 'side or rear', 'lot']) {
    const Q = S.E.filter(q => q.kind === kind).map(q => [ft(gap(r, q.a, q.b, C)), q]); if (!Q.length) continue; const [d, q] = Q.reduce((a, b) => b[0] < a[0] ? b : a), name = kind === 'street' ? 'street line' : kind === 'lot' ? 'nearest lot line' : `${kind} line`; slack = Math.min(slack, d - q.lo);
    if (d < q.lo) put(kind, false, `${say(d)} ft from the ${name}. It needs ${q.lo}.`); else if (d < q.hi) put(kind, 'ask', `${say(d)} ft from the ${name}. It needs ${q.lo} to ${q.hi}, depending on which kind of line the Town says it is.`); else put(kind, true, `${say(d)} ft from the ${name}. It needs ${q.hi}.`);
  }
  const hit = S.foot.map(p => toPoly(r, p, C)), tight = { ...r, a: r.a - .6, b: r.b - .6 }, over = S.foot.some(p => toPoly(tight, p) === 0), home = S.big ? toPoly(r, S.big, C) : 1e9;
  if (over) put('over', false, 'It sits on top of a building that is there now.'); else if (e.at) { if (home > .5) put('join', false, 'It does not touch the house. Move it closer or choose a separate building.'); else put('join', true, 'Joined to the house.'); } else if (hit.some(d => d < .3)) put('join', false, 'It touches a building that is there now. Move it away, or choose joined to the house.'); else put('join', true, S.foot.length ? 'Clear of the buildings there now.' : 'Our map has no building outlines on this lot.');
  if (YARD[l.zn]?.[3]) { const land = l.ac * 4046.86, was = S.built / land, c = (S.built + r.a * r.b) / land, m = YARD[l.zn][3]; put('cover', c <= m, `Buildings would cover ${(c * 100).toFixed(c > m ? 1 : 0)}% of the lot${was > m ? `, and they already cover ${(was * 100).toFixed(1)}%` : ''}. The most is ${m * 100}%.`); }
  for (const p of S.wet) { const d = ft(toPoly(r, p, C)); if (d < WET) { put('wet', e.at && d > 0 ? 'ask' : false, `${say(d)} ft from a wetland on our map. It needs ${WET}.${e.at && d > 0 ? ' Additions to an older house can be exempt.' : ''}`); break; } }
  for (const q of S.water) { const d = ft(q.w != null ? Math.max(0, Math.min(...segs(q.p, true).map(([a, b]) => gap(r, a, b, C))) - q.w / 2) : toPoly(r, q.p, C)); if (d < SHORE[1]) { put('water', d < SHORE[0] ? false : 'ask', `${say(d)} ft from water on our map. It needs ${SHORE[0]}, or ${SHORE[1]} on shoreland the state protects.`); break; } }
  if (l.zn[0] === 'B') put('pave', 'ask', 'Buildings and paving together may cover half the lot here. Our map does not have the paving.');
  const septic = !!net.pi && !onLot(net, 's', e.lot); if (septic) put('septic', 'ask', 'No Town sewer on this lot. The septic system must be approved for a second home, and the tank and leach field may rule this spot out.');
  return { septic, ok: list.every(q => q.ok !== false), ask: list.some(q => q.ok === 'ask' && q.id !== 'septic'), list, slack, close: slack >= 0 && slack < SLOP };
}
/** How a point does against the lines, water and buildings, for shading: true when a wall may stand there. */
export function open(net, i) { const S = site(net, i); return (x, z) => inP(S.l.p, x, z) && !S.E.some(q => toSeg(x, z, ...q.a, ...q.b) < q.lo * FT) && !S.foot.some(p => inP(p, x, z)) && !S.wet.some(p => inP(p, x, z) || segs(p).some(([a, b]) => toSeg(x, z, ...a, ...b) < WET * FT)) && !S.water.some(q => q.w != null ? segs(q.p, true).some(([a, b]) => toSeg(x, z, ...a, ...b) < q.w / 2 + SHORE[0] * FT) : inP(q.p, x, z) || segs(q.p).some(([a, b]) => toSeg(x, z, ...a, ...b) < SHORE[0] * FT)); }
const deg = an => ((Math.round(an * 180 / Math.PI) % 180) + 180) % 180;
// the longest wall of the house gives the angle a new building should match
export function start(net, i) { const S = site(net, i), W = S.big ? segs(S.big).map(([a, b]) => [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]).sort((a, b) => b[0] - a[0])[0][1] : S.l.an; return { k: 'adu', lot: i, x: Math.round(S.l.x * 10), z: Math.round(S.l.z * 10), an: deg(W), a: 30, b: 24, st: 1 }; }
/** Put it flush against the house wall nearest a point. */
export function join(e, net, x, z) {
  const S = site(net, e.lot); if (!S.big) return e; const sg = size(S.big) > 0 ? 1 : -1; let best = null;
  for (const [a, b] of segs(S.big)) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.5) continue; const d = toSeg(x, z, ...a, ...b), n = [(b[1] - a[1]) / L * sg, -(b[0] - a[0]) / L * sg], out = (x - a[0]) * n[0] + (z - a[1]) * n[1], s = d - (out > 0 ? 1 : 0); if (!best || s < best.s) best = { s, a, b, n, L }; }
  if (!best) return e; const { a, b, n, L } = best, u = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (L * L))), k = e.b * FT / 2 + .12, X = a[0] + (b[0] - a[0]) * u + n[0] * k, Z = a[1] + (b[1] - a[1]) * u + n[1] * k; return { ...e, at: 1, x: Math.round(X * 10), z: Math.round(Z * 10), an: deg(Math.atan2(b[1] - a[1], b[0] - a[0])) };
}
/** A spot that passes every check, near the house and away from the street, or null. */
export function find(e, net) { for (const [a, b] of [[e.a, e.b], [28, 20], [24, 18], [20, 16], [18, 14]]) { if (a * b > e.a * e.b || (a === e.a) !== (b === e.b)) continue; const q = spot({ ...e, a, b }, net); if (q) return q; } return null; }
function spot(e, net) {
  const S = site(net, e.lot), l = S.l, good = [], h = S.big ? [S.big.reduce((t, v, i) => t + (i % 2 ? 0 : v), 0) / S.big.length * 2, S.big.reduce((t, v, i) => t + (i % 2 ? v : 0), 0) / S.big.length * 2] : [l.x, l.z], str = (x, z) => Math.min(1e4, ...S.E.filter(q => q.front).map(q => toSeg(x, z, ...q.a, ...q.b))), hs = str(...h);
  const cost = (x, z) => Math.abs(Math.hypot(x - h[0], z - h[1]) - 18) + (S.street ? Math.max(0, hs + 4 - str(x, z)) * 1.2 : 0), rate = q => { const c = check(q, net); if (c.ok) good.push([(c.ask ? 40 : 0) + (c.close ? 15 : 0) + cost(q.x / 10, q.z / 10), q]); };
  if (e.at && S.big) for (const [a, b] of segs(S.big)) for (let k = .1; k < 1; k += .1) for (const f of [0, 1]) rate(join(f ? { ...e, a: e.b, b: e.a } : e, net, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k));
  else { // cheapest spots first, so the first clean pass is the best one
    const R = Math.min(75, l.l + l.w), step = Math.max(1.2, Math.min(2.5, R / 30)), may = open(net, e.lot), A = [...new Set([e.an, (e.an + 90) % 180, deg(l.an), (deg(l.an) + 90) % 180])], at = []; for (let x = h[0] - R; x <= h[0] + R; x += step) for (let z = h[1] - R; z <= h[1] + R; z += step) at.push([cost(x, z), x, z]); at.sort((a, b) => a[0] - b[0]);
    for (const [c, x, z] of at) { if (good.length && good.some(q => q[0] <= c)) break; if (may(x, z)) for (const an of A) rate({ ...e, x: Math.round(x * 10), z: Math.round(z * 10), an }); }
  }
  return good.length ? good.reduce((a, b) => b[0] < a[0] ? b : a)[1] : null;
}
