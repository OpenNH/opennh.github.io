// The tax bill for one town. Every town figure comes from T (towns/<slug>/tax.json). A missing figure stops the page; it never falls back to another town.
import { secsOf, expand } from './edits.js'; import { metres } from './walks.js';
export const MI = 1609.344;
const SALEM = 'This starting number comes from Salem, not this town. Change it if you know better.';
export const ASSUME = {
  years: { v: 20, n: 'Years to repay a bond', u: 'years', src: 'A common length for a town bond.', lo: 1, hi: 30 },
  rate: { v: 4, n: 'Bond interest rate', u: '%', src: 'New Hampshire Municipal Bond Bank sale, July 2026: 3.84% for 20 years.', lo: 0, hi: 9 },
  aid: { v: 0, n: 'Share paid by the state or others', u: '%', src: 'Starts at 0. On a state road the state often pays most or all of it.', lo: 0, hi: 100 },
  rot1: { v: 2.5, n: 'One-lane rotary', u: '$M', src: 'Iowa DOT planning range: $2 to $3 million. Land not included.', lo: .3, hi: 15 },
  rot2: { v: 3.25, n: 'Two-lane rotary', u: '$M', src: 'Iowa DOT planning range: $2.5 to $4 million. Land not included.', lo: .3, hi: 20 },
  signal: { v: .4, n: 'New traffic signal', u: '$M', src: 'Signal and wiring only. Iowa DOT planning range (2024): $300,000 to $500,000. With road work it costs far more.', lo: .05, hi: 3 },
  unsignal: { v: 20000, n: 'Remove a signal and add stop signs', u: '$', src: 'One Vermont bid of $13,500 for removal only (VTrans 2020), plus our guess for signs and markings.', ours: 1, lo: 1000, hi: 300000 },
  allway: { v: 20000, n: 'All-way stop where there is no signal', u: '$', src: 'University of New Hampshire road program (2025): average of $20,000 an intersection.', lo: 500, hi: 100000 },
  oneway: { v: .3, n: 'One-way change, per mile', u: '$M', src: 'Our estimate, from an undated national guide.', ours: 1, lo: 0, hi: 20 },
  diet: { v: .0325, n: 'Four lanes to three, per mile', u: '$M', src: 'FHWA road diet fact sheet: $25,000 to $40,000 per mile for restriping.', lo: .01, hi: 5 },
  lane: { v: 4, n: 'Added lane by widening, per lane-mile', u: '$M', src: 'Arkansas DOT planning sheet (January 2026). Not a New Hampshire figure. Land not included.', lo: .5, hi: 30 },
  pass: { v: 5.1, n: 'Passing lane, per mile', u: '$M', src: 'Arkansas DOT planning sheet (January 2026): city road, two lanes to three. Not a New Hampshire figure. Land not included.', lo: .5, hi: 30 },
  bike: { v: .0146, n: 'Painted bike lanes, per mile', u: '$M', src: 'VTrans cost report (2020). No widening.', lo: .002, hi: 2 },
  bikesep: { v: .3, n: 'Separated bike lanes, per mile', u: '$M', src: 'Somerville, MA bicycle plan (2023). No widening.', lo: .05, hi: 10 },
  slow: { v: 1000, n: 'New speed limit signs, per mile', u: '$', src: '$250 a sign (Portsmouth, NH, 2014), times our guess of four signs a mile.', ours: 1, lo: 0, hi: 50000 },
  walk: { v: 2.07, n: 'Sidewalk, one side, per mile', u: '$M', src: SALEM + ' Its 2026 capital plan.', salem: 1, lo: .2, hi: 8 },
  house: { v: 994000, n: 'Taxable value per new house', u: '$', src: SALEM + ' 2026 assessments of houses built since 2015.', salem: 1, lo: 0, hi: 5e6 },
  duplex: { v: 411000, n: 'Taxable value per duplex or townhouse home', u: '$', src: SALEM + ' 2026 assessments.', salem: 1, lo: 0, hi: 3e6 },
  apt: { v: 300000, n: 'Taxable value per apartment', u: '$', src: SALEM + ' 2026 assessments.', salem: 1, lo: 0, hi: 2e6 },
  shop: { v: 271, n: 'Taxable value per sq ft of shops', u: '$', src: SALEM + ' 2026 assessment.', salem: 1, lo: 0, hi: 1000 },
  office: { v: 230, n: 'Taxable value per sq ft of offices', u: '$', src: SALEM + ' 2026 assessment.', salem: 1, lo: 0, hi: 1000 },
  ind: { v: 94, n: 'Taxable value per sq ft of industrial space', u: '$', src: SALEM + ' 2026 assessments.', salem: 1, lo: 0, hi: 800 },
  svcUnit: { v: 1180, n: 'Town services per new home, per year', u: '$', src: SALEM + ' A 2023 study, in 2022 dollars.', salem: 1, lo: 0, hi: 10000 },
  svcSf: { v: .96, n: 'Town services per sq ft of business space, per year', u: '$', src: SALEM + ' A 2023 study, in 2022 dollars.', salem: 1, lo: 0, hi: 5 },
  kids: { v: .06, n: 'Students per new apartment', u: 'students', src: 'NH Housing, From Homes to Classrooms (2024).', lo: 0, hi: 1 },
  kids2: { v: .25, n: 'Students per new duplex or townhouse home', u: 'students', src: 'NH Housing, From Homes to Classrooms (2024).', lo: 0, hi: 2 },
  kids1: { v: .4, n: 'Students per new house', u: 'students', src: 'NH Housing, From Homes to Classrooms (2024).', lo: 0, hi: 2 },
  pupil: { v: 21545, n: 'Cost per added student', u: '$', src: 'NH Department of Education: state average, 2023-24.', lo: 0, hi: 60000 }
};
const KID = { house: 'kids1', duplex: 'kids2', apt: 'kids' };
export const values = over => Object.fromEntries(Object.entries(ASSUME).map(([k, q]) => [k, Number.isFinite(over?.[k]) ? over[k] : q.v]));
const need = (T, k) => { if (!Number.isFinite(T?.[k])) throw new Error(`No ${k} figure for this town`); return T[k]; };
// what the town and the schools raise from local property tax in a year
export const levies = T => { const base = need(T, 'vu'); return { base, town: base * need(T, 'town') / 1000, school: base * need(T, 'school') / 1000 }; };
const payment = (c, pct, n) => { const r = pct / 100; return r ? c * r / (1 - (1 + r) ** -n) : c / n; };
// one change: build cost, yearly cost, and taxable value added or removed
export function line(e, net, a, T) {
  const o = { cost: 0, priv: 0, town: 0, school: 0, added: 0, removed: 0 }, road = f => { for (const i of secsOf(e)) { const s = net.secs[i]; o[s.j === 'P' ? 'priv' : 'cost'] += f(s, s.l / MI, i); } }, M = 1e6;
  if (e.k === 'oneway') road((s, m) => m * a.oneway * M); else if (e.k === 'diet') road((s, m) => m * a.diet * M); else if (e.k === 'lane') road((s, m) => m * (s.o ? 1 : 2) * a.lane * M); else if (e.k === 'pass') road((s, m) => m * a.pass * M);
  else if (e.k === 'bike') road((s, m) => m * (e.sep ? a.bikesep : a.bike) * M); else if (e.k === 'walk') road((s, m, i) => metres(net, [i], e.both) / MI * a.walk * M); else if (e.k === 'slow') road((s, m) => m * a.slow);
  else if (['rotary', 'signal', 'allway'].includes(e.k)) { const r = net.rot[e.r]; o[r.j === 'P' ? 'priv' : 'cost'] = e.k === 'rotary' ? (r.m ? a.rot2 : a.rot1) * M : e.k === 'signal' ? a.signal * M : r.s ? a.unsignal : a.allway; }
  else if (e.k === 'build') { const u = e.units || 0, sf = (e.shop || 0) + (e.office || 0) + (e.ind || 0); o.removed = e.was || 0; if (!e.bare) { o.added = u * a[e.home || 'apt'] + (e.shop || 0) * a.shop + (e.office || 0) * a.office + (e.ind || 0) * a.ind; o.town = u * a.svcUnit + sf * a.svcSf; if (!T.coop) o.school = u * a[KID[e.home || 'apt']] * a.pupil; } }
  else throw new Error('No price for ' + e.k);
  return o;
}
export function bill(list, net, T, over) {
  const a = values(over), L = levies(T), ed = expand(list, net), t = { cost: 0, priv: 0, town: 0, school: 0, added: 0, removed: 0 }; for (const e of ed) { const q = line(e, net, a, T); for (const k in t) t[k] += q[k]; }
  const local = t.cost * (1 - a.aid / 100), year = local ? payment(local, a.rate, a.years) : 0, B = L.base + t.added - t.removed, dTown = ((L.town + t.town + year) / B - L.town / L.base) * 1000, dSchool = T.coop ? 0 : ((L.school + t.school) / B - L.school / L.base) * 1000;
  return { ...t, a, coop: T.coop || '', local, year, dTown, dSchool, dRate: dTown + dSchool, on: v => (dTown + dSchool) * v / 1000 };
}
