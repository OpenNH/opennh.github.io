// Sky, sunlight and where the sun is. The first look, 'day', is the map's own light.
import * as THREE from 'three';
const RAD = Math.PI / 180;
// from: toward the sun (x east, y up, z south). hi/lo: sky overhead and at the horizon. fall: 0 green leaves, 1 autumn
export const LOOKS = {
  day: { name: 'Clear day', from: [-1500, 2100, 1750], sun: '#fff0d6', s: 4.3, sky: '#dcebff', earth: '#9a9a74', f: 1.45, hi: '#4f8fce', lo: '#cfdfe8', haze: '#cfd9dc', cloud: .51, fall: 0 },
  morning: { name: 'Early morning', from: [1500, 700, 500], sun: '#ffe0ae', s: 5, sky: '#dcebff', earth: '#9a8f78', f: 1.45, hi: '#5d97cf', lo: '#f7e3c4', haze: '#e6dccb', cloud: .5, fall: 0 },
  golden: { name: 'Golden hour', from: [-1700, 560, 700], sun: '#ffb468', s: 6.2, sky: '#c9d8f6', earth: '#a88c70', f: 1.6, hi: '#4f6fae', lo: '#ffcfa2', haze: '#ecd0b6', cloud: .52, fall: 0 },
  autumn: { name: 'Fall afternoon', from: [-1500, 1250, 1500], sun: '#ffe6c0', s: 4.4, sky: '#d3e4fa', earth: '#a08d74', f: 1.45, hi: '#2f73b8', lo: '#c9dbe8', haze: '#c4d0d8', cloud: .53, fall: 1 },
  mist: { name: 'Cloudy', from: [-900, 2200, 900], sun: '#f4f3ee', s: 1.1, sky: '#eef3f7', earth: '#8f9285', f: 2.3, hi: '#aebccb', lo: '#dde4e8', haze: '#d3dade', cloud: .3, fall: 0 },
  dusk: { name: 'After sunset', from: [-1700, 260, 300], sun: '#ff9d6b', s: 1.5, sky: '#93a9e6', earth: '#6b6478', f: 2.3, night: 1, hi: '#22386f', lo: '#e39a78', haze: '#8b86a0', cloud: .5, fall: 0 },
};
// The real sun over Salem for a date (month 1-12, day) and a clock time in hours. Standard formulas, good to well under a degree. Returns height and compass bearing in degrees.
export function sunAt(month, day, hour, year = 2026, lat = 42.79, lon = -71.2) {
  const nth = (m, n) => 1 + (7 - new Date(Date.UTC(year, m - 1, 1)).getUTCDay()) % 7 + 7 * (n - 1), md = month * 100 + day, off = md >= 300 + nth(3, 2) && md < 1100 + nth(11, 1) ? -4 : -5;
  const d = Date.UTC(year, month - 1, day) / 864e5 + 2440587.5 + (hour - off) / 24 - 2451545, g = (357.529 + .98560028 * d) * RAD, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = (23.439 - 3.6e-7 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), H = ((280.46061837 + 360.98564736629 * d + lon) * RAD - ra), f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.sin(f) * Math.cos(H));
  return { alt: alt / RAD, az: ((az / RAD) % 360 + 360) % 360 };
}
export const toward = ({ alt, az }) => [Math.sin(az * RAD) * Math.cos(alt * RAD), Math.sin(alt * RAD), -Math.cos(az * RAD) * Math.cos(alt * RAD)];
const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** The light for a real date and time: the clear-day colors, warmed as the sun gets low. */
export function lookAt(month, day, hour) {
  const p = sunAt(month, day, hour), t = Math.min(1, Math.max(0, (p.alt - 2) / 28)), D = LOOKS.day, G = LOOKS.golden, N = LOOKS.dusk, up = p.alt > .5;
  if (!up) return { ...N, from: toward({ alt: 3, az: p.az }), s: 0, up, ...p, fall: month > 9 && month < 12 ? 1 : 0 };
  const o = { up, ...p, from: toward(p), s: Math.min(D.s, 3.3 + (D.s - 3.3) * t), night: 0, f: G.f + (D.f - G.f) * t, cloud: .5, fall: month > 9 && month < 12 ? 1 : 0 }; for (const k of ['sun', 'sky', 'earth', 'hi', 'lo', 'haze']) o[k] = mixc(G[k], D[k], t); return o;
}
export const U = { to: { value: new THREE.Vector3(0, 1, 0) }, hi: { value: new THREE.Color() }, lo: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cloud: { value: .5 }, time: { value: 0 }, eye: { value: 0 }, fall: { value: 0 }, night: { value: 0 } };
export function dome(small) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 r;uniform vec3 to,hi,lo,glow;uniform float cloud,time;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<${small ? 4 : 6};i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
void main(){vec3 d=normalize(r);float h=max(d.y,0.),g=max(dot(d,to),0.);
 vec3 c=mix(hi,lo,exp(-4.6*h));c+=glow*(.22*pow(g,6.)+.5*pow(g,60.));
 vec2 q=d.xz/(h+.12)*1.05+vec2(time*.004,time*.0015);float w=fb(q),lit=clamp(.62+2.4*(w-fb(q+to.xz*.16)),0.,1.);
 float cv=smoothstep(cloud,cloud+.17,w)*smoothstep(.015,.17,h);vec3 shade=mix(hi*.55+lo*.35,lo,.35),top=mix(vec3(1.),glow+.35,.35);
 c=mix(c,mix(shade,top,lit),cv*.93);
 float wisp=smoothstep(.5,.85,fb(q*vec2(.5,2.2)+31.))*smoothstep(.06,.4,h)*(1.-cv);c=mix(c,mix(lo,vec3(1.),.4),wisp*.35);
 c+=vec3(1.,.93,.75)*smoothstep(.99988,.99995,g)*(1.-cv);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.visible = false; return m;
}
