// What is on record for a lot (assessed value and zoning) and what the town raises and spends. Values and zoning are shown, never saved or sent.
import { levies } from './bill.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, nn = v => Math.round(v).toLocaleString('en-US'), big = v => v >= 1e6 ? `$${(v / 1e6).toFixed(1)} million` : `$${nn(v)}`;
export const VALUES = 'https://services9.arcgis.com/wnvDDrXX8EouLkZP/arcgis/rest/services/NH_Parcels_BEA_Public_View/FeatureServer', ATLAS = 'https://www.arcgis.com/home/item.html?id=2c222435fb544f4b982be2e7f9aed3d2';
// an older file is raised to the state's 2025 total, and always called an estimate
export function facts(net, V, Z, name) {
  if (V.ver !== net.ver || Z.ver !== net.ver) throw new Error('values or zoning do not match this map');
  const up = V.k === 'old' ? 1 / V.r : 1, round = v => up === 1 ? v : Math.round(v * up / 1000) * 1000 || Math.round(v * up), mix = new Set(Z.mix);
  const value = i => { const q = V.lots[i]; if (!q) return null; if (q[3] === 2) return { piece: 1 }; if (q[3] === 1) return { v: 0, exempt: 1, listed: q[0], year: q[1], sf: q[2] }; return q[0] > 0 ? { v: round(q[0]), file: q[0], est: up !== 1, year: q[1], sf: q[2], n: q[4] || 1 } : null; };
  // one home's value, only where the lot or address holds one home
  const short = V.k === 'low' && V.r < .7, home = (i, adr) => { if (short) return 0; if (i < 0) { const v = V.adr?.[adr]; return v ? round(v) : 0; } const q = value(i), l = net.lots[i]; return q?.v && q.n === 1 && !(l.n > 1) && (q.sf || q.year) && /^(Single|Condo|Manufactured)/.test(l.u) ? q.v : 0; };
  const zone = i => { const z = Z.z[Z.lots[i]]; return z ? { ...z, two: mix.has(i) } : null; };
  const about = V.k === 'old' ? `The state's values for ${name} add up to ${Math.round(V.r * 100)}% of the town's 2025 taxable total, so they look older than the last revaluation. We raise every one by the same share. In Peterborough, where we could check against the town's own list, half of these estimates landed within 8% and four in five within 15%. Condos were further off.` : V.k === 'low' ? `The state's values for ${name} add up to ${Math.round(V.r * 100)}% of the town's 2025 taxable total. They may be behind, or some property may be missing. We cannot tell which, so we show them as they are. Check the tax bill.` : V.k === 'over' ? `The state's values for ${name} add up to more than the town's 2025 taxable total. Some property that pays no tax may not be marked in the file.` : V.k === 'none' ? `The state's file has no usable values for ${name}.` : `The state's values for ${name} add up to ${Math.round(V.r * 100)}% of the town's 2025 taxable total. A single lot can still be behind the tax bill.${V.chk ? ' ' + V.chk : ''}`;
  return { value, home, zone, about, short, k: V.k };
}
const HOW = { y: 'allowed, sometimes with conditions', h: 'needs a public hearing', n: 'not allowed' }, acres = a => Array.isArray(a) ? `${a[0]} to ${a[1]} acres, depending on water and sewer` : `${a} acre${a === 1 ? '' : 's'}`;
export function rule(q) { if (!q?.t) return 'Not on record'; const x = [HOW[q.t]]; if (q.old) x.push('older residents only'); if (q.aff) x.push('affordable homes only'); if (q.ac && String(q.ac) !== '0') x.push(`lot of at least ${acres(q.ac)}`); if (q.fr) x.push(`${q.fr} feet of road frontage`); const r = x.join(', '); return r[0].toUpperCase() + r.slice(1); }
// commercial land: state law now lets apartments in, whatever the 2023 map says
export const shops = z => z?.nr === 'c';
export function lotFacts(o, F, i, name) {
  const q = F.value(i), z = F.zone(i), t = el('dl', 'facts'), row = (a, b, c) => { const d = el('dd', '', b); t.append(el('dt', '', a), d); if (c) t.append(el('dd', 'why', c)); };
  if (!q) row('Assessed value', 'Not on record', F.k === 'none' ? F.about : 'The state file has no value for this lot.');
  else if (q.piece) row('Assessed value', 'Counted on another lot', 'This is a separate piece of a larger property.');
  else if (q.exempt) row('Assessed value', 'Pays no property tax', q.listed ? `Listed at $${nn(q.listed)}.` : '');
  else row('Assessed value', `${q.est ? 'About ' : ''}$${nn(q.v)}`, [q.est ? 'Our estimate for 2025.' : '', q.n > 1 ? `${q.n} records added together.` : '', q.est ? `The state file says $${nn(q.file)}, which looks older than the last revaluation.` : `From the state parcel file. Land and buildings together.${F.short ? ' It may be far below the tax bill.' : F.k === 'low' ? ' It may be behind the tax bill.' : ''}`].filter(Boolean).join(' '));
  if (q?.year) row('Built', String(q.year)); if (q?.sf) row('Inside', `${nn(q.sf)} sq ft`);
  if (!z) row('Zoning', 'No district on record', 'The state zoning map codes nothing here. Ask the town.');
  else row('Zoning', z.n + (z.c && z.c.toLowerCase().replace(/[^a-z0-9]/g, '') !== z.n.toLowerCase().replace(/[^a-z0-9]/g, '') ? ` (${z.c})` : ''), [z.j ? `Set by ${z.j}.` : '', z.ov ? 'An overlay with its own rules.' : '', z.two ? 'Part of the lot is in another district.' : ''].filter(Boolean).join(' '));
  o.append(t); if (!z) return;
  const d = el('details', 'zone'); d.append(el('summary', '', 'What the zoning allows')); const u = el('dl', 'facts'), put = (a, b) => u.append(el('dt', '', a), el('dd', '', b)); put('One home', rule(z.f1) + (z.f1?.t === 'h' ? '. The atlas lists a hearing even for one house, so check with the town' : '')); put('Two homes', rule(z.f2)); put('Five or more homes', rule(z.f5));
  if (z.sb) put('Setbacks for one home', ['front', 'side', 'back'].map((n, k) => z.sb[k] == null ? '' : `${n} ${z.sb[k]} feet`).filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())); if (z.h) put('Height limit', `${z.h} feet`);
  d.append(u, el('p', 's', `District rules as of June 2023, from the New Hampshire Zoning Atlas. ${name} may have changed them since, so check with the town.`), el('p', 's', `State law since then: one added apartment is allowed wherever a single home is, and a town can require no more than one parking space per home.${shops(z) ? ' Apartments must be allowed on commercial land if roads, water and sewer can handle them, with some exceptions.' : ''}`)); o.append(d);
}
// said beside the build button. It reports the 2023 rule for that kind of home and nothing more
export function zoneSays(z, f) {
  if (!z || !f.home) return 'This does not check zoning.'; const k = f.home === 'apt' ? 'f5' : f.home === 'duplex' ? 'f2' : 'f1', q = z[k], n = { f1: 'Single homes', f2: 'Two-family homes', f5: 'Buildings of five or more homes' }[k];
  if (!q?.t) return 'The zoning record does not cover this kind of home.'; if (q.t === 'n') return `${n} were not allowed here as of June 2023.${k !== 'f1' && shops(z) ? ' State law may allow them now on commercial land.' : k !== 'f1' && z.t === 'm' ? ' State law may allow them now if this district allows shops or offices. Ask the town.' : ' Ask the town what has changed.'}`;
  if (k === 'f1' && q.t === 'h') return 'The zoning atlas lists a public hearing for a single home here as of June 2023. Check with the town. This does not check lot size, setbacks or height.';
  return `${n} were allowed here as of June 2023, ${q.t === 'y' ? 'sometimes with conditions' : 'but only after a public hearing'}. This does not check lot size, setbacks or height.`;
}
export function budget(o, T, L, name, open, keep) {
  const d = el('details'), S = { ...levies(T), county: T.vu * T.county / 1000, state: T.v * T.state / 1000 }, bars = (R, top) => { const u = el('div', 'bars'); for (const [n, v, s] of R) { const r = el('div', 'bar'), b = el('i'); b.style.width = `${Math.max(0, v / top * 100)}%`; r.append(el('span', '', n), el('b', '', s || big(v)), b); u.append(r); } return u; }; d.className = 'budget'; d.open = !!open; d.ontoggle = () => keep(d.open);
  const R = [[T.coop ? 'Schools, this town\'s share' : 'Schools', S.school], ['Town', S.town], ['State education tax', S.state], ['County', S.county]].sort((a, b) => b[1] - a[1]); d.append(el('summary', '', `Where ${name}'s property tax goes`), bars(R.map(r => r[1] > 0 ? r : [r[0], 0, 'none raised']), Math.max(...R.map(r => r[1]))));
  d.append(el('p', 's', `Raised by property tax in ${T.year}, before veterans' credits: the state's rates times the town's taxable value. This is the part taxpayers cover, not the whole budget.${S.town <= 0 ? ` Other income covers all of the town's own costs in ${name}.` : ''}`));
  if (L.spend) d.append(el('h3', '', `What ${name} spent in ${L.spend.y}`), bars([...L.spend.g].sort((a, b) => (a[0] === 'Everything else') - (b[0] === 'Everything else') || b[1] - a[1]), Math.max(...L.spend.g.map(g => g[1]))), el('p', 's', `${big(L.spend.t)} in all, as the town reported it to the U.S. Census Bureau. It includes money from fees, grants and the state. A separate school district is not in it.`));
  else d.append(el('p', 's', `The Census Bureau has no complete report of ${name}'s spending by department for 2022 to 2024, so there is no breakdown here.`)); o.append(d);
}
