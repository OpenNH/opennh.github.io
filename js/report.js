// The "Something wrong here?" button. It opens a public form on GitHub with only the town and a spot on the map filled in: never an address, a home value or what the visitor changed.
import { DIR } from './here.js';
export const FORM = 'https://github.com/OpenNH/opennh/issues/new';
const slug = () => DIR.split('/').filter(Boolean).pop();
// the state's map grid (UTM zone 19 north, NAD83, meters) to latitude and longitude
export function latlon(E, N) {
  const f = 1 / 298.257222101, n = f / (2 - f), A = 6378137 / (1 + n) * (1 + n ** 2 / 4 + n ** 4 / 64), x = N / (.9996 * A), y = (E - 5e5) / (.9996 * A), B = [n / 2 - 2 * n ** 2 / 3 + 37 * n ** 3 / 96, n ** 2 / 48 + n ** 3 / 15, 17 * n ** 3 / 480], D = [2 * n - 2 * n ** 2 / 3 - 2 * n ** 3, 7 * n ** 2 / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15];
  let a = x, b = y; B.forEach((c, i) => { const k = 2 * (i + 1); a -= c * Math.sin(k * x) * Math.cosh(k * y); b -= c * Math.cos(k * x) * Math.sinh(k * y); });
  const c = Math.asin(Math.sin(a) / Math.cosh(b)); return [(c + D.reduce((s, d, i) => s + d * Math.sin(2 * (i + 1) * c), 0)) * 180 / Math.PI, -69 + Math.atan2(Math.sinh(b), Math.cos(a)) * 180 / Math.PI];
}
let at = null; export const ready = fetch('origins.json').then(r => r.json()).then(o => { at = o; }).catch(() => { });
// where the picked road, junction or lot is; with nothing picked, the middle of the view
function spot(M, net, sel) {
  if (sel?.k === 'lot') return [net.lots[sel.i].x, net.lots[sel.i].z];
  const n = sel?.k === 'r' ? net.rot[sel.i].i : sel?.k === 's' ? (e => net.edges[e[e.length >> 1][0]].a)(net.secs[sel.i].e) : -1;
  return net.nodes[n] || M.center();
}
export function link(town, M, net, sel) {
  const q = new URLSearchParams({ template: 'wrong-on-the-map.yml', title: `${town}: `, town }), [x, z] = spot(M, net, sel).map(Math.round), o = at?.[slug()];
  if (o) { const [a, b] = latlon(o[0] + x, o[1] - z); q.set('spot', `${a.toFixed(5)}, ${b.toFixed(5)}`); }
  q.set('map', `https://opennh.github.io/#${slug()}/${x},${z}`); return `${FORM}?${q}`;
}
export function button(town, M, net, sel) {
  const w = document.createElement('div'), a = document.createElement('a'), p = document.createElement('p'); w.id = 'report'; a.className = 'btn'; a.textContent = 'Something wrong here?'; a.target = '_blank'; a.rel = 'noopener'; a.href = FORM;
  const set = () => { a.href = link(town, M, net, sel); }; for (const e of ['pointerdown', 'focus', 'click', 'contextmenu']) a.addEventListener(e, set);   // set at the last moment, so it is the spot in view
  p.className = 's'; p.textContent = `Opens a form on GitHub with the town and ${sel ? 'this spot' : 'the middle of your map'} filled in. You need a free GitHub account, and reports are public.`; w.append(a, p); return w;
}
