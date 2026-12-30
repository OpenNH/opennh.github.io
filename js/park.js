// Parking a builder has to provide: how many spaces, where they go, and what a garage adds to rent or price. All of it is the builder's cost. None of it reaches the tax bill.
import { cover } from './idea.js'; import { shape } from './bays.js';
export const SPACE = 330, USABLE = .85, BESIDE = .7, MOSTL = 5, UNDER = 4, LEAST = 12000, ALONE = 1.5;   // sq ft of land a space takes with its aisle, share of a lot that can be used, and the share once parking is stacked, with its ramps and drives, most garage levels, levels under a building, smallest garage floor that leaves room for ramps, acres a lot needs before a garage stands apart from the building
// spaces each use starts with. One a home is the most State law lets a town require; the rest are our placeholders. shops and offices are per 1,000 sq ft
export const RATE = { units: 1, shop: 3, office: 3, ind: 1, rooms: 1 }, MOSTP = 6000;
const per = { units: 1, rooms: 1, shop: 1000, office: 1000, ind: 1000 };
export const parks = e => (e.k || 'build') === 'build' && !e.bare && !e.park && !e.spaces && e.home !== 'house' && e.home !== 'duplex' && !!(e.units || e.shop || e.office || e.ind || e.rooms);
export const usual = e => Object.keys(RATE).reduce((t, k) => t + Math.ceil((e[k] || 0) / per[k] * RATE[k]), 0);
export const need = e => !parks(e) ? 0 : Math.max(0, (e.pk ?? usual(e)) - (e.away || 0));   // away = spaces in a garage a district shares
// ground under buildings that stay: from the map's outlines when they are loaded, or else a guess from the assessor's floor area
export const stays = (net, e) => e.redo || (e.on && !e.on.kept) ? 0 : net.foot?.[e.lot] ?? ((l => (l.sf || 0) + (l.h || 0) * 1200)(net.lots[e.lot]));
/** e = a building, l = its lot or piece, kept = sq ft of ground under buildings that stay
 *  -> { need, lot, garage, levels, how: 'lot' | 'garage' | 'under' | 'none' | '', plate, short } by area alone, not a layout */
export function parking(e, l, kept = 0) {
  const n = need(e); if (!n) return { need: 0, lot: 0, garage: 0, levels: 0, plate: 0, short: 0, how: '' }; const fit = Math.min(1, shape(l) / USABLE), ground = cover(e, l) * l.ac * 43560, free = Math.max(0, l.ac * 43560 * USABLE * fit - ground - kept), room = Math.floor(free / SPACE), o = { need: n, lot: n, garage: 0, levels: 0, plate: 0, short: 0, how: n ? 'lot' : '' }; if (n <= room) return o;
  // past that, some parking is stacked. One level under the building comes first when it is enough: it takes the fewest garage spaces
  const spare = Math.max(0, l.ac * 43560 * BESIDE * fit - ground - kept), open = Math.floor(spare / SPACE), each = Math.floor(ground / SPACE), g = n - open, L = each ? Math.ceil(g / each) : 99, under = { ...o, how: 'under', garage: g, lot: open, levels: L, plate: ground }; if (L === 1) return under;
  // a garage beside it, open parking on what is left. Of the garages that fit, the one with the fewest spaces, then the fewest levels.
  let best = null; if (l.ac >= ALONE) for (let L = 2; L <= MOSTL; L++) { let g = Math.ceil((n * SPACE - spare) / SPACE / (1 - 1 / L)); if (g > n) continue; g = Math.min(n, Math.max(g, Math.floor(LEAST * L / SPACE))); const f = Math.max(LEAST, g * SPACE / L), lot = n - g; if (f + lot * SPACE > spare + SPACE) continue; if (!best || g < best.garage) best = { garage: g, lot, levels: L, plate: f }; }
  if (best) return { ...o, how: 'garage', ...best };
  if (L <= UNDER) return under; // no room for one beside it: more levels under the building
  return { ...o, how: 'none', garage: 0, lot: room, short: n - room };
}
// what it costs to build, without land. a = the assumptions in use
export const making = (e, a) => (e.units || 0) * (e.home === 'condo' ? a.makeC : a.makeA) + (e.shop || 0) * a.makeS + (e.office || 0) * a.makeO + (e.ind || 0) * a.makeI + (e.rooms || 0) * a.makeR;
export const shareOf = (e, k) => Math.ceil((e[k] || 0) / per[k] * RATE[k]) / usual(e);
/** What the garage does to the project and to what each user pays. Shares follow the spaces each use starts with. -> null when there is no garage */
export function garageCost(e, p, a) {
  if (!p.garage) return null; const base = making(e, a), cost = p.garage * a.garage, keep = p.garage * a.garageOp, year = cost * a.want / 100 + keep, out = { base, cost, total: base + cost, keep, year, adds: [] };
  for (const k in RATE) if (e[k]) { const s = shareOf(e, k); out.adds.push(k === 'units' && e.home === 'condo' ? { k: 'condo', n: e.units, price: cost * s / e.units, month: keep * s / e.units / 12 } : { k, n: e[k], year: year * s / e[k], month: year * s / e[k] / 12 }); }
  return out;
}
