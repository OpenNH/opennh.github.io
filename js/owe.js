// A special assessment district (HB 1588 of 2026, Chapter 329): the owners who benefit pay for a public improvement, in place of every taxpayer. A plan holds one.
// {k:'sad', lots:[ids], by, yrs, w}. w: 1 = public garages, 2 = road, sidewalk and traffic work, 3 = both. Water and sewer stay out: they have their own owner charge.
import { parks, parking, stays } from './park.js';
export const isSad = e => e.k === 'sad', BY = { value: 'Property value', acres: 'Lot size', units: 'Number of homes', even: 'The same for every lot' }, YRS = 20;
const ROADS = ['walk', 'lane', 'pass', 'diet', 'oneway', 'bike', 'rotary', 'signal', 'allway'];
export const covers = (s, e) => e.k === 'build' ? !!(e.spaces && s.w & 1) : ROADS.includes(e.k) && !!(s.w & 2);
// ed = the plan with overlaps removed, lines = its bill lines. values() is what a lot is worth with the plan, before any exemption
export function weigh(s, ed, lines, net) {
  return s.lots.filter(i => !net.lots[i].pub).map(i => { const l = net.lots[i], here = ed.map((e, j) => [e, lines[j]]).filter(([e]) => e.k === 'build' && e.lot === i), gone = here.some(([e]) => e.redo), homes = (gone ? 0 : l.h || 0) + here.reduce((t, [e]) => t + (e.units || 0), 0) + ed.reduce((t, e) => t + (e.k === 'homes' ? (e.by.find(q => q[0] === i)?.[1] || 0) / 100 : 0), 0), v = Math.max(0, (l.as || l.v || 0) + here.reduce((t, [, o]) => t + o.added - o.removed, 0)); return { i, homes, acres: l.ac, value: v, even: 1, owners: gone ? 1 : l.n || 1 }; }).map(q => ({ ...q, w: s.by === 'units' ? q.homes : q[s.by] }));
}
/** What the district pays for and who owes what. cost is after any state share. pay = the loan formula, rate in % */
export function owed(ed, lines, net, a, pay) {
  const s = ed.find(isSad); if (!s) return null; const cost = ed.reduce((t, e, j) => t + (covers(s, e) ? lines[j].cost : 0), 0) * (1 - a.aid / 100), W = weigh(s, ed, lines, net), all = W.reduce((t, q) => t + q.w, 0), ok = cost > 0 && all > 0, year = ok ? pay(cost, a.rateD, s.yrs) : 0, own = W.reduce((t, q) => t + q.owners, 0);
  return { s, cost: ok ? cost : 0, found: cost, year, out: s.lots.length - W.length, owners: own, agree: Math.ceil(own * .6 - 1e-9), lots: W.map(q => ({ ...q, share: ok ? q.w / all : 0, year: ok ? year * q.w / all : 0 })) };
}
// A shared garage the district pays for can hold spaces its buildings would have to stack themselves. -> the same edits, with `away` = spaces they leave to it
export function shareOut(E, net) {
  const s = E.find(isSad); if (!s || !(s.w & 1)) return E; let left = E.reduce((t, e) => t + (e.k === 'build' && e.spaces || 0), 0); if (!left) return E; const L = new Set(s.lots);
  return E.map(e => { if (!parks(e) || e.k !== 'build' || !L.has(e.lot) || !left) return e; const p = parking(e, e.on || net.lots[e.lot], stays(net, e)), n = Math.min(left, p.garage + p.short); if (!n) return e; left -= n; return { ...e, away: n }; });
}
