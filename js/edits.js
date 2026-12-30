// What a change is, which changes clash, and what an area rule touches. Shared by the page, the bill, the traffic model and typed ideas.
// A lot divided by drawn lines: {k:'cut', lot, ...} (cuts.js)   An accessory unit someone places: {k:'adu', lot, x, z, ...} (adu.js)
// Road: {k, ss:[section ids], ...}   Junction: {k, r}   Lot: {k:'build', lot, ...}   Area: {k:'area', rule, at:[x,z,metres] | zn:'RES' | town:1, share, mph}   Bus line: {k:'line', st:[corner ids in order], ...} (transit.js)
import { POL, isPol, same } from './policy.js'; import { unfold } from './cuts.js'; import { settle } from './closing.js';
export const ROAD = ['oneway', 'bus', 'brt', 'diet', 'lane', 'pass', 'bike', 'walk', 'slow', 'close', 'water', 'sewer'], NODE = ['rotary', 'signal', 'allway'], LANES = ['bus', 'brt', 'diet', 'lane', 'pass'];
// a passing lane is one extra lane in one direction: {k:'pass', ss, dir}, dir as for a one-way road. Only a two-lane road with traffic both ways can take one.
export const canPass = s => !s.o && s.k === 2;
export const secsOf = e => e.ss || (e.s != null ? [e.s] : []);
const PIPE = ['water', 'sewer'], clash = (a, b) => a === b || (PIPE.includes(a) || PIPE.includes(b) ? false : a === 'close' || b === 'close') || (a === 'pass' && b === 'oneway') || (a === 'oneway' && b === 'pass') || (LANES.includes(a) && LANES.includes(b));
export const place = e => e.lots ? 'i' + e.lots : e.poly ? 'g' + e.poly : e.at ? 'at' + e.at.map(Math.round) : e.zn || 'town';
export const ONLOT = ['build', 'cut', 'adu'];
// add e, dropping whatever it replaces
export function merge(list, e) {
  const o = [];
  for (const q of list) {
    if (ROAD.includes(e.k) && ROAD.includes(q.k) && clash(e.k, q.k)) { const n = new Set(secsOf(e)), left = secsOf(q).filter(i => !n.has(i)); if (left.length) o.push(left.length === secsOf(q).length ? q : { ...q, ss: left }); }
    else if (NODE.includes(e.k) && NODE.includes(q.k) && e.r === q.r) continue;
    else if (ONLOT.includes(e.k) && ONLOT.includes(q.k) && e.lot === q.lot) continue;
    else if (isPol(e) && same(e, q)) continue;
    else if (e.k === 'sad' && q.k === 'sad') continue;   // a plan holds one assessment district
    else if (e.k === 'fac' && q.k === 'fac' && e.b === q.b) continue;   // one choice for each public building
    else if (e.k === 'line' && q.k === 'line' && String(e.st) === String(q.st)) continue;
    else if (e.k === 'zone' && q.k === 'zone' && place(e) === place(q)) continue;
    else if (e.k === 'area' && q.k === 'area' && e.rule === q.rule && place(e) === place(q)) continue;
    else o.push(q);
  }
  return [...o, e];
}
// which existing lots can take each lot rule: one-record single-family house lots
const inside = (e, x, z, zn) => e.town || (e.zn ? zn === e.zn : Math.hypot(x - e.at[0], z - e.at[1]) <= e.at[2]);
export const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const memo = new WeakMap(), once = (net, k, f) => { let m = memo.get(net); if (!m) memo.set(net, m = new Map()); if (!m.has(k)) { if (m.size > 60) m.clear(); m.set(k, f()); } return m.get(k); };
export const areaLots = (e, net) => once(net, 'l' + place(e), () => { const o = []; net.lots.forEach((l, i) => { if (l.c === 'r' && l.ty === 'house' && l.h === 1 && !l.n && inside(e, l.x, l.z, l.zn)) o.push(i); }); return o; });
// every lot in a district someone designs, by its middle point
export const zoneLots = (e, net) => e.lots ? e.lots : once(net, 'z' + place(e), () => { const o = []; net.lots.forEach((l, i) => { if (e.poly ? inPoly(e.poly, l.x, l.z) : inside(e, l.x, l.z, l.zn)) o.push(i); }); return o; });
// roads touched by an area rule: Town roads only. A zoning district has no roads of its own, so a road belongs to it when most nearby lots do.
let zc = null, zn0 = null;
const zoneOf = (net, i) => { if (zn0 !== net) { zn0 = net; const m = new Map(); for (const l of net.lots) for (const n of l.nn) { const q = m.get(n) || {}; q[l.zn] = (q[l.zn] || 0) + 1; m.set(n, q); } zc = m; } const [j] = net.secs[i].e[net.secs[i].e.length >> 1], t = {}; for (const n of [net.edges[j].a, net.edges[j].b]) for (const [k, v] of Object.entries(zc.get(n) || {})) t[k] = (t[k] || 0) + v; return Object.entries(t).sort((a, b) => b[1] - a[1])[0]?.[0]; };
export const areaSecs = (e, net) => once(net, 's' + e.rule + place(e), () => net.secs.map((s, i) => i).filter(i => { const s = net.secs[i]; if (s.j !== 'T' || (e.rule === 'slow' && s.c < 4)) return false; const p = net.edges[s.e[s.e.length >> 1][0]].p; return inside(e, p[0], p[1], e.zn && zoneOf(net, i)); }));
export const LOTRULE = ['adu', 'second'];
export const areaHomes = (e, net) => LOTRULE.includes(e.rule) ? Math.round(areaLots(e, net).length * e.share / 100) : 0;
// The plan with overlaps counted once: each road section gets one sidewalk and one speed change, each house lot takes each rule once (the largest share), bus service runs once.
// A lot with its own building change is left out of area rules.
export function expand(list, net) {
  const o = [], pipe = { water: new Set(), sewer: new Set() }, has = { water: new Set(), sewer: new Set() }, walk = new Map(), slow = new Map(), rule = { adu: new Map(), second: new Map() }, built = new Set(list.filter(e => ONLOT.includes(e.k)).map(e => e.lot));   // a placed accessory unit counts once, whatever an area rule says
  for (const e of list) if (e.k === 'adu') rule.adu.set(e.lot, 100);
  let brt = 0;
  for (const e of list) {
    if (e.k === 'walk' || (e.k === 'area' && e.rule === 'walk')) for (const i of e.k === 'area' ? areaSecs(e, net) : secsOf(e)) walk.set(i, Math.max(walk.get(i) || 0, e.both ? 2 : 1));
    else if (e.k === 'slow' || (e.k === 'area' && e.rule === 'slow')) for (const i of e.k === 'area' ? areaSecs(e, net) : secsOf(e)) slow.set(i, Math.min(slow.get(i) || 99, e.mph));
    else if (pipe[e.k] || (e.k === 'area' && pipe[e.rule])) for (const i of e.k === 'area' ? areaSecs(e, net) : secsOf(e)) (e.done ? has : pipe)[e.k === 'area' ? e.rule : e.k].add(i);
    else if (e.k === 'area') { const m = rule[e.rule]; for (const i of areaLots(e, net)) if (!built.has(i)) m.set(i, Math.max(m.get(i) || 0, e.share)); }
    else if (e.k === 'adu') continue;
    else if (e.k === 'cut') o.push({ k: 'cut', lot: e.lot }, ...unfold(net, e));   // the lines themselves cost nothing here; each building on a piece counts as its own
    else if (e.k === 'brt') o.push({ ...e, service: !brt++ });
    else o.push(e);
  }
  for (const n of [1, 2]) { const ss = [...walk].filter(q => q[1] === n).map(q => q[0]).sort((a, b) => a - b); if (ss.length) o.push({ k: 'walk', ss, ...(n === 2 ? { both: 1 } : {}) }); }
  for (const k in pipe) { for (const i of has[k]) pipe[k].delete(i); for (const [S, f] of [[pipe[k], {}], [has[k], { done: 1 }]]) if (S.size) o.push({ k, ...f, ss: [...S].sort((a, b) => a - b) }); }   // each street gets one main, and none where the visitor says there is one
  for (const mph of new Set([...slow.values()].sort())) o.push({ k: 'slow', mph, ss: [...slow].filter(q => q[1] === mph).map(q => q[0]).sort((a, b) => a - b) });
  for (const r of LOTRULE) if (rule[r].size) { const by = [...rule[r]].sort((a, b) => a[0] - b[0]); o.push({ k: 'homes', rule: r, by, n: Math.round(by.reduce((a, q) => a + q[1], 0) / 100) }); }
  return settle(o, net);
}
// does the traffic model represent this change at all?
export const modeled = (e, net) => e.k === 'cut' ? unfold(net, e).some(q => modeled(q, net)) : e.k === 'build' ? !!(e.units || e.shop || e.office || e.ind || e.rooms || ((e.redo || e.park) && ((e.on || net.lots[e.lot]).t || (e.on || net.lots[e.lot]).th))) : e.k === 'area' ? !['walk', 'water', 'sewer'].includes(e.rule) : e.k === 'bus' || e.k === 'brt' ? !e.widen && secsOf(e).some(i => net.secs[i].k >= 4) : !['pass', 'bike', 'walk', 'line', 'water', 'sewer', 'zone', 'fac', 'sad', ...POL].includes(e.k);
