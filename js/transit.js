// A bus line someone draws. Pure arithmetic: the route, the buses it needs, what it costs, who might ride. No traffic model.
// Line: {k:'line', st:[corner ids in order], t:0 regular | 1 rapid transit, gap: metres between extra stops or 0, hw: minutes between buses, hr: hours a day, dw: days a week, fare: cents}
import { secsOf } from './edits.js';
export const HW = [5, 10, 15, 20, 30, 45, 60, 90, 120], DW = { 5: 255, 6: 307, 7: 359 }, GAP = [0, 400, 800], FARE = [0, 100, 200, 300], MAXST = 25, WALK = 400, MI = 1609.344;
export const DAYS = { 5: 'Weekdays', 6: 'Monday to Saturday', 7: 'Every day' };
const memo = new WeakMap(), once = (net, k, f) => { let m = memo.get(net); if (!m) memo.set(net, m = new Map()); if (!m.has(k)) { if (m.size > 400) m.clear(); m.set(k, f()); } return m.get(k); };
// streets a bus can use: every named road. I-93 and its ramps are not in any section, so they are out.
const graph = net => once(net, 'graph', () => { const adj = net.nodes.map(() => []), sec = new Map(); net.secs.forEach((s, i) => s.e.forEach(([j]) => sec.set(j, i)));
  // the few metres inside some junctions belong to no section, but a bus still drives over them
  const all = [...sec.keys()]; net.edges.forEach((e, j) => { if (!sec.has(j) && e.c >= 2 && e.l <= 30 && e.n && e.n !== 'No Name') all.push(j); });
  for (const j of all) { const e = net.edges[j], w = e.l * (net.secs[sec.get(j)]?.j === 'P' ? 1.6 : e.c >= 5 ? 1.25 : 1); adj[e.a].push([e.b, j, 1, w]); if (!e.o) adj[e.b].push([e.a, j, -1, w]); } const inn = net.nodes.map(() => []); adj.forEach((q, u) => q.forEach(([v]) => inn[v].push(u)));
  // a stop must be a corner a bus can both reach and leave from the main road network
  const walk = (next, a) => { const seen = new Uint8Array(net.nodes.length), st = [a]; seen[a] = 1; while (st.length) for (const v of next(st.pop())) if (!seen[v]) { seen[v] = 1; st.push(v); } return seen; }, hub = (net.rot.find(r => r.s) || net.rot[0]).i, f = walk(u => adj[u].map(q => q[0]), hub), b = walk(u => inn[u], hub);
  return { adj, sec, ok: f.map((v, i) => v && b[i]) }; });
export const canStop = (net, n) => !!graph(net).ok[n];
export const secOfEdge = (net, j) => graph(net).sec.get(j);
// A road split into north and south halves counts as one road.
const bare = n => n.replace(/^(N|S|E|W|North|South|East|West) /, '');
export const road = (net, n) => { const g = graph(net), b = bare(n); return (g.names ||= new Set(net.edges.map(e => e.n))).has(b) ? n : b; };
const roadsAt = (net, n) => { const g = graph(net); return (g.at ||= [])[n] ||= new Set(g.adj[n].map(q => road(net, net.edges[q[1]].n))); };
// shortest drive from one corner to another, one-way streets respected: [[edge, direction], ...] or null.
// When both stops are on the same road the bus stays on it, unless that is much longer.
export const drive = (net, a, b) => once(net, `d${a}-${b}`, () => { const free = find(net, a, b); if (!free) return null; let best = null; for (const r of roadsAt(net, a)) if (roadsAt(net, b).has(r) && r !== 'No Name') { const p = find(net, a, b, r); if (p && (!best || len(net, p) < len(net, best))) best = p; } return best && len(net, best) <= len(net, free) * 1.5 + 50 ? best : free; });
const find = (net, a, b, only) => {
  const { adj } = graph(net), D = new Float64Array(net.nodes.length).fill(1e18), from = [], heap = [[0, a]]; D[a] = 0;
  const up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = () => { let i = 0; for (; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) return;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
  while (heap.length) { const [d, u] = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; down(); } if (u === b) break; if (d > D[u]) continue; for (const [v, j, dir, w] of adj[u]) if (d + w < D[v] && (!only || road(net, net.edges[j].n) === only)) { D[v] = d + w; from[v] = [u, j, dir]; heap.push([D[v], v]); up(heap.length - 1); } }
  if (D[b] > 1e17) return null; const o = []; for (let n = b; n !== a;) { const [u, j, dir] = from[n]; o.push([j, dir]); n = u; } return o.reverse();
};
const len = (net, p) => p.reduce((a, [j]) => a + net.edges[j].l, 0);
// a point some way along a path
function along(net, path, s) { for (const [j, d] of path) { const e = net.edges[j]; if (s > e.l) { s -= e.l; continue; } const p = []; for (let k = 0; k < e.p.length; k += 2) p.push([e.p[k], e.p[k + 1]]); if (d < 0) p.reverse(); let r = s; for (let k = 1; k < p.length; k++) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); if (r <= l || k === p.length - 1) { const u = l ? Math.min(1, r / l) : 0; return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * u, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * u]; } r -= l; } } return null; }
// the whole line, out and back. Divided and one-way roads can make the way back different.
export const route = (net, e) => once(net, `r${e.st}|${e.gap || 0}`, () => {
  const out = [], back = [], stops = [], at = n => net.nodes[n].slice(0, 2); if (e.st.length < 2 || !e.st.every(n => canStop(net, n))) return null; stops.push([...at(e.st[0]), 1]);
  for (let i = 1; i < e.st.length; i++) { const a = drive(net, e.st[i - 1], e.st[i]), b = drive(net, e.st[i], e.st[i - 1]); if (!a || !b || !a.length) return null; out.push(...a); back.unshift(...b); const L = len(net, a), n = e.gap ? Math.floor(L / e.gap - .5) : 0; for (let q = 1; q <= n; q++) { const p = along(net, a, L * q / (n + 1)); if (p) stops.push([...p, 0]); } stops.push([...at(e.st[i]), 1]); }
  const all = [...out, ...back], cover = new Map(); for (const j of new Set(all.map(q => q[0]))) { const s = secOfEdge(net, j); if (s != null) cover.set(s, (cover.get(s) || 0) + net.edges[j].l); } const ss = [...cover].filter(([s, l]) => l >= net.secs[s].l * .5).map(q => q[0]).sort((a, b) => a - b), touch = [...cover.keys()], corners = new Set(all.flatMap(([j]) => [net.edges[j].a, net.edges[j].b]));
  // one tapped corner used twice in a loop is one stop
  const uniq = stops.filter((s, i) => stops.findIndex(q => q[0] === s[0] && q[1] === s[1]) === i);
  return { out, back, stops: uniq, m: len(net, out), round: len(net, out) + len(net, back), ss, touch, signals: net.rot.filter(r => r.s && corners.has(r.i)).length };
});
// homes and business space within a quarter mile (straight line) of any stop
export const near = (net, e) => once(net, `n${e.st}|${e.gap || 0}`, () => { const r = route(net, e); let homes = 0, sf = 0; if (r) for (const l of net.lots) if ((l.h || l.sf) && r.stops.some(s => Math.hypot(s[0] - l.x, s[1] - l.z) <= WALK)) { homes += l.h || 0; sf += l.sf || 0; } return { homes, sf }; });
// the same, for several lines together, each lot counted once
export const nearAll = (net, es) => { const S = es.flatMap(e => route(net, e)?.stops || []); let homes = 0, sf = 0; for (const l of net.lots) if ((l.h || l.sf) && S.some(s => Math.hypot(s[0] - l.x, s[1] - l.z) <= WALK)) { homes += l.h || 0; sf += l.sf || 0; } return { homes, sf }; };
export const enough = q => q.homes >= 50 || q.sf >= 50000;
export const cornerName = (net, n) => once(net, 'c' + n, () => { const r = net.rot.find(r => r.i === n); if (r) return r.n; const s = new Set(); for (const e of net.edges) if ((e.a === n || e.b === n) && e.n) s.add(e.n); return [...s].slice(0, 2).join(' at ') || 'a corner'; });
// closest corner to a point
export const cornerAt = (net, x, z, max = 1e9) => { let b = -1, d = max; net.nodes.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d && canStop(net, i)) { d = q; b = i; } }); return b; };
// a tap means the street under the finger, then the closest corner on that street. The road the line is already on wins a near tie, and so does a main road over a side street. The farther out the map is zoomed, the wider a near tie is.
export const tapped = (net, x, z, max = 1e9, last = -1) => { const { adj } = graph(net), on = last >= 0 ? roadsAt(net, last) : new Set(), seen = new Set(); const near = Math.min(max, 600); let r = null, best = 1e18;
  adj.forEach(q => q.forEach(([, j]) => { if (seen.has(j)) return; seen.add(j); const e = net.edges[j], p = e.p, n = road(net, e.n); let d = 1e18; for (let k = 0; k + 3 < p.length; k += 2) { const u = p[k + 2] - p[k], v = p[k + 3] - p[k + 1], t = Math.max(0, Math.min(1, ((x - p[k]) * u + (z - p[k + 1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - p[k] - u * t, z - p[k + 1] - v * t)); } if (d > max) return; d += near * ((e.c >= 5 ? .25 : e.c === 4 ? .1 : 0) - (on.has(n) ? .25 : 0)); if (d < best) { best = d; r = n; } }));
  if (r == null) return -1; let b = -1, m = 1e18; net.nodes.forEach((p, i) => { if (!canStop(net, i) || !roadsAt(net, i).has(r)) return; const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; b = i; } }); return b; };
// an address stops on its own street, not on whichever corner is closest
export const cornerOn = (net, name, x, z) => { let b = -1, m = 1500; const r = road(net, name); net.nodes.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m && canStop(net, i) && roadsAt(net, i).has(r)) { m = d; b = i; } }); return b < 0 ? cornerAt(net, x, z) : b; };
// a whole road, end to end: the two corners farthest apart that a bus can run between without leaving it
export const ends = (net, name) => once(net, 'e' + road(net, name), () => { const n = road(net, name), c = net.nodes.map((_, i) => i).filter(i => canStop(net, i) && roadsAt(net, i).has(n)); let r = null, far = 0; for (const a of c) for (const b of c) if (a < b) { const d = Math.hypot(net.nodes[a][0] - net.nodes[b][0], net.nodes[a][1] - net.nodes[b][1]); if (d > far && find(net, a, b, n) && find(net, b, a, n)) { far = d; r = [a, b]; } } return r && far > 300 ? (net.nodes[r[0]][1] <= net.nodes[r[1]][1] ? r : r.reverse()) : null; });
// does the plan close a road this line uses, or make it one-way the other way?
export function blocked(net, e, list) { const r = route(net, e), o = new Set(); if (!r) return []; for (const q of list) if (q.k === 'close' || q.k === 'oneway') for (const s of secsOf(q)) for (const [j, d] of net.secs[s].e) if ([...r.out, ...r.back].some(([k, z]) => k === j && (q.k === 'close' || z !== d * q.dir))) o.add(net.secs[s].n); return [...o]; }
// Everything about one line, from the assumptions `a`. Dollars, daily riders, yearly totals. Ranges are [low, high].
export function service(net, e, a) {
  const r = route(net, e); if (!r) return null; const rapid = !!e.t, days = DW[e.dw], miles = r.m / MI, round = r.round / MI, turn = 1 + a.layover / 100, cycle = round / (rapid ? a.fastMph : a.busMph) * turn;
  const run = Math.max(1, Math.ceil(cycle * 60 / e.hw - 1e-9)), own = run + Math.ceil(run * a.spare / 100 - 1e-9), hours = run * e.hr * days, places = r.stops.length;
  const stops = places * 2 * (rapid ? a.station * 1e6 : a.busStop) + (rapid ? r.signals * a.tsp : 0), fleet = own * a.busBuy * 1e6, op = hours * a.busOp * (1 + a.para / 100);
  // Riders per bus-hour from nearby systems, times the bus-hours this route needs at one bus an hour, then a less-than-even response to more or fewer buses.
  // Tied to route length at ordinary bus speed, so a faster bus does not look like it loses riders. The high end comes from a free system, so a fare trims it.
  const q = near(net, e), base = round / a.busMph * turn * e.hr * (60 / e.hw) ** a.freq, R = enough(q) ? [a.rideLo * base, Math.max(a.rideLo, a.rideHi * (e.fare ? a.paidKeep / 100 : 1)) * base] : null;
  const got = e.fare / 100 * a.fareGot / 100, fares = R ? Math.min(op, R[0] * days * got) : 0, trip = Math.min(a.tripMi, miles), cars = R && [R[0] * a.carLo / 100, R[1] * a.carHi / 100];
  return { miles, places, run, own, stops, fleet, op, fares, riders: R, cars, trip, days, signals: r.signals, rapid, ...q,
    save: cars && cars.map(c => c * days * (trip * a.carMile - got)),
    // the federal corridor test on service alone: 14 weekday hours, a bus every 15 minutes or better
    rapidOk: rapid && e.hr >= 14 && e.hw <= 15 };
}
