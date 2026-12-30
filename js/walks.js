// Sidewalks that exist today, and what is missing. Data: data/sidewalks.json (build/build_sidewalks.py). Sides: 0 = left, 1 = right, going the way the section runs.
export function ready(net, d) {
  if (d.ver !== net.ver) throw new Error('sidewalks.json was built for other map data');
  const have = new Map(d.s.map(([i, l, r, u]) => [i, { s: [l, r], u: u || [] }])); net.sw = { have, med: new Map(d.med), left: new Set(d.left) }; return net;
}
const NONE = { s: [[], []], u: [] }, at = (net, i) => { if (!net.sw) throw new Error('no sidewalk data'); return net.sw.have.get(i) || NONE; };
export const main = (net, i) => net.sw.left.has(i) ? 0 : 1, median = (net, i) => net.sw.med.get(i);
export const total = r => r.reduce((a, q) => a + q[1] - q[0], 0);
// what is left of 0..len once the stretches in r are taken out
const rest = (r, len) => { const o = []; let p = 0; for (const [a, b] of [...r].sort((x, y) => x[0] - y[0])) { if (a > p + .5) o.push([p, a]); p = Math.max(p, b); } if (p < len - .5) o.push([p, len]); return o; };
// stretches we are sure of on a side, and stretches that only the Town's map shows (side not known)
export const sure = (net, i, k) => at(net, i).s[k], maybe = (net, i) => at(net, i).u;
// for the bill, an unconfirmed stretch counts toward the main side, so it is not charged
export const has = (net, i, k) => { const h = at(net, i); return k === main(net, i) ? [...h.s[k], ...h.u] : h.s[k]; };
export const gaps = (net, i, k) => k === median(net, i) ? [] : rest(has(net, i, k), net.secs[i].l);
// the stretches a change would build: [[side, from, to], ...]
export const missing = (net, i, both) => { const m = main(net, i); return (both ? [m, 1 - m] : [m]).flatMap(k => gaps(net, i, k).map(([a, b]) => [k, a, b])); };
export const metres = (net, ss, both) => ss.reduce((a, i) => a + missing(net, i, both).reduce((b, q) => b + q[2] - q[1], 0), 0);
// compass name of a side
export function side(net, i, k) {
  const s = net.secs[i], end = (q, last) => { const [j, d] = q, p = net.edges[j].p; return (d > 0) === last ? p.slice(-2) : p.slice(0, 2); }, a = end(s.e[0], false), b = end(s.e[s.e.length - 1], true), x = -(b[1] - a[1]) * (k ? 1 : -1), z = (b[0] - a[0]) * (k ? 1 : -1);
  return Math.abs(x) > Math.abs(z) ? x > 0 ? 'east' : 'west' : z > 0 ? 'south' : 'north';
}
