// Piezas de construcción para las escenas de los trabajos prácticos (medidas reales en mm).
// Torno: eje de la pieza = X, herramienta del lado −Y, vertical Z. Fresado, limado y rectificado: Z vertical.
import * as THREE from 'three';
import { V, D2R } from '../geom.js';
import { polyline, label3d, meshFromPoly, etiquetaGuia } from '../draw3d.js';
import { flecha3, cota } from '../dibujo_tp.js';
import { buildPlaquita, codigoISO } from '../plaquita.js';
export { THREE, V, D2R, polyline, label3d, etiquetaGuia, flecha3, cota, codigoISO };

export const C = { bruto: 0xa9adb3, mec: 0x8fc0e8, corte: 0xf08a3c, maq: 0x5b6573, maq2: 0x7a8594, hta: 0x3f4650, ins: 0xd9a520, muela: 0xd8d2c4, muelaC: 0x6f7f78, viruta: 0xe9a15b };
export const n2 = (x, d = 2) => { const v = +(+x).toFixed(d); return v.toLocaleString('es-AR', { useGrouping: Math.abs(v) >= 10000, maximumFractionDigits: 3 }); };
export const mat = (color, op = 1, e = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide, transparent: op < 1, opacity: op, depthWrite: op === 1, ...e });
const tag = (m, nombre) => { m.userData.labels = ['x_' + nombre]; m.userData.nombre = nombre; m.geometry.clearGroups(); m.geometry.addGroup(0, Infinity, 0); if (!Array.isArray(m.material)) m.material = [m.material]; return m; };
export const bordes = (m, col = 0x1f2937, op = 0.45) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); m.add(l); return m; };

export function caja(x0, x1, y0, y1, z0, z1, color, nombre, op = 1) {
  const m = tag(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat(color, op)), nombre);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return bordes(m);
}
// Cilindro entre A y B
export function cil(A, B, r, color, nombre, o = {}) {
  const d = V().subVectors(B, A), m = tag(new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, d.length(), o.n ?? 64), mat(color, o.op ?? 1)), nombre);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); return o.sinBordes ? m : bordes(m, 0x1f2937, 0.3);
}
// Prisma: contorno [[a, b]...] extruido h sobre +c. plano 'xy' (extruye Z) · 'xz' (extruye Y) · 'yz' (extruye X)
export function prisma(pts, h, color, nombre, plano = 'xy', agujeros = [], op = 1) {
  const s = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1])));
  for (const a of agujeros) s.holes.push(new THREE.Path(a.map(q => new THREE.Vector2(q[0], q[1]))));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 });
  if (plano === 'xz') g.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  if (plano === 'yz') g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.computeVertexNormals(); return bordes(tag(new THREE.Mesh(g, mat(color, op)), nombre));
}
export const circ = (r, n = 48, cx = 0, cy = 0, a0 = 0, a1 = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });

// ---------- cuerpo de revolución (eje X) cuyo perfil cambia durante la operación ----------
// perfil: [[x, r, color], ...]; ri = radio del agujero; th1 < 2π deja ver el interior
export class Revolucion {
  constructor(nombre, o = {}) { this.g = new THREE.Group(); this.nombre = nombre; this.o = { NT: 84, th0: 0, th1: 2 * Math.PI, op: 1, ...o }; this.mesh = null; }
  set(perfil, ri = 0) {
    const { NT, th0, th1, op } = this.o, pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
    const pf = perfil.slice(), a = pf[0], b = pf[pf.length - 1];
    const rin = typeof ri === 'function' ? ri : () => ri;
    const cerr = [[a[0], rin(a[0]), a[2]], ...pf, [b[0], rin(b[0]), b[2]]];
    const bandas = []; for (let i = 0; i + 1 < cerr.length; i++) bandas.push([cerr[i], cerr[i + 1], 1]);
    if (this.o.tapa != null) bandas[bandas.length - 1][3] = this.o.tapa;
    if (rin(a[0]) > 0 || rin(b[0]) > 0) { const xs = [...new Set(pf.map(q => q[0]))].sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i++) bandas.push([[xs[i], rin(xs[i] + 1e-6), this.o.colInt ?? C.bruto], [xs[i + 1], rin(xs[i + 1] - 1e-6), this.o.colInt ?? C.bruto], -1]); }
    for (const [p, q, s, cb] of bandas) {
      const dx = q[0] - p[0], dr = q[1] - p[1], L = Math.hypot(dx, dr); if (L < 1e-7) continue;
      const nx = -dr / L * s, nr = dx / L * s;
      c.set(cb ?? q[3] ?? q[2] ?? p[2] ?? C.bruto); const k0 = pos.length / 3;
      for (let j = 0; j <= NT; j++) { const t = th0 + (th1 - th0) * j / NT, cs = -Math.cos(t), sn = Math.sin(t); for (const w of [p, q]) { pos.push(w[0], w[1] * cs, w[1] * sn); nor.push(nx, nr * cs, nr * sn); col.push(c.r, c.g, c.b); } }
      for (let j = 0; j < NT; j++) { const A = k0 + 2 * j; if (s > 0) idx.push(A, A + 1, A + 3, A, A + 3, A + 2); else idx.push(A, A + 3, A + 1, A, A + 2, A + 3); }
    }
    if (th1 - th0 < 2 * Math.PI - 1e-3) for (const t of [th0, th1]) {
      const cs = -Math.cos(t), sn = Math.sin(t), sg = t === th0 ? -1 : 1; c.set(this.o.colCorte ?? 0xc7ced8);
      for (let i = 0; i + 1 < pf.length; i++) { const p = pf[i], q = pf[i + 1], k0 = pos.length / 3; if (Math.abs(p[0] - q[0]) < 1e-9) continue; for (const [x, r] of [[p[0], rin(p[0] + 1e-6)], [p[0], p[1]], [q[0], q[1]], [q[0], rin(q[0] - 1e-6)]]) { pos.push(x, r * cs, r * sn); nor.push(0, sg * sn, -sg * cs); col.push(c.r, c.g, c.b); } if (sg > 0) idx.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); else idx.push(k0, k0 + 2, k0 + 1, k0, k0 + 3, k0 + 2); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.addGroup(0, Infinity, 0);
    if (!this.mesh) { this.mesh = new THREE.Mesh(G, [mat(0xffffff, op, { vertexColors: true, roughness: 0.45, metalness: 0.25 })]); this.mesh.userData.labels = ['x_' + this.nombre]; this.mesh.userData.nombre = this.nombre; this.g.add(this.mesh); }
    else { this.mesh.geometry.dispose(); this.mesh.geometry = G; }
    // marcas para que se note el giro
    if (this.marca) { this.g.remove(this.marca); this.marca.geometry.dispose(); }
    this.marca = polyline(pf.map(q => V(q[0], -(q[1] + 0.06 + q[1] * 0.002) * Math.cos(2.2), (q[1] + 0.06 + q[1] * 0.002) * Math.sin(2.2))), 0x1f2937, { opacity: 0.55 }); this.g.add(this.marca);
  }
}

// Pasadas de torneado: cada una {x0, x1, r0, r1, t (peso), kappa, tipo:'cil'|'frente'|'perfil'|'retorno'|'rosca', f}
// Devuelve el perfil [[x, r, color]] y la posición de la punta para el avance u de la pasada activa
export function perfilTorneado(inicial, pasadas, iAct, u, opt = {}) {
  const xs = new Set(); inicial.forEach(q => { xs.add(q[0]); });
  const regs = []; let punta = null;
  pasadas.forEach((p, i) => { if (i > iAct || p.tipo === 'retorno') return; const v = i < iAct ? 1 : u; regs.push([p, v]); });
  const add = x => { xs.add(x - 1e-4); xs.add(x + 1e-4); };
  const L0 = inicial[0][0], L1 = inicial[inicial.length - 1][0];
  for (const [p, v] of regs) {
    if (p.tipo === 'perfil') p.pts.forEach(q => add(q[0])), add(p.pts[0][0] + (p.pts[p.pts.length - 1][0] - p.pts[0][0]) * v);
    else if (p.tipo === 'frente') { add(p.xf); } else if (p.tipo === 'ranura') { add(p.xa); add(p.xb); if (p.radio) for (let i = 1; i < 10; i++) xs.add(p.xa + (p.xb - p.xa) * i / 10); } else { const xt = p.x0 + (p.x1 - p.x0) * v; add(xt); add(p.x0); if (v < 1) { const k = Math.tan((p.kappa ?? 90) * D2R), s = Math.sign(p.x1 - p.x0); if (k > 0 && k < 50) xs.add(xt + s * (p.r0 - p.r1) / k); } }
  }
  const interp = (pts, x) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); if (x >= lo - 1e-9 && x <= hi + 1e-9 && hi > lo) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return null; };
  const lista = [...xs].filter(x => x >= L0 - 1e-9 && x <= L1 + 1e-9).sort((a, b) => a - b);
  const out = lista.map(x => {
    let r = interp(inicial, x) ?? 0, col = C.bruto, banda;
    for (const [p, v] of regs) {
      let rn = null, cc = p.col ?? C.mec;
      if (p.tipo === 'frente') { if (x > p.xf) { rn = p.r0 + (p.r1 - p.r0) * v; cc = C.corte; if (x < p.xf + 2e-4) banda = C.mec; } }
      else if (p.tipo === 'ranura') { if (x > p.xa && x < p.xb) { let pr = p.r0 + (p.r1 - p.r0) * v; if (p.radio) { const m = (p.xa + p.xb) / 2, R = (p.xb - p.xa) / 2; pr += R - Math.sqrt(Math.max(0, R * R - (x - m) ** 2)); } rn = pr; } }
      else if (p.tipo === 'perfil') { const a = p.pts[0][0], b = p.pts[p.pts.length - 1][0], xt = a + (b - a) * v, s = Math.sign(b - a); if ((x - a) * s >= -1e-9 && (xt - x) * s >= -1e-9) rn = interp(p.pts, x); }
      else { const s = Math.sign(p.x1 - p.x0), xt = p.x0 + (p.x1 - p.x0) * v; if ((xt - x) * s >= 0 && (x - p.x0) * s >= -1e-9) rn = p.r1; else if ((x - xt) * s > 0 && (p.kappa ?? 90) <= 88) { rn = p.r1 + (x - xt) * s * Math.tan(Math.min(89.9, p.kappa ?? 90) * D2R); cc = C.corte; } }
      if (rn != null && rn < r - 1e-9) { r = rn; col = cc; }
    }
    const pa = pasadas[iAct]; if (pa && pa.tipo === 'cil' && u < 1 && (pa.kappa ?? 90) > 88) { const xt = pa.x0 + (pa.x1 - pa.x0) * u; if (x > xt && x < xt + 2e-4) banda = C.corte; }
    return [x, r, col, banda];
  });
  const p = pasadas[iAct]; if (p) {
    if (p.tipo === 'frente') punta = [p.xf, p.r0 + (p.r1 - p.r0) * u];
    else if (p.tipo === 'ranura') punta = [(p.xa), p.r0 + (p.r1 - p.r0) * u];
    else if (p.tipo === 'perfil') { const a = p.pts[0][0], b = p.pts[p.pts.length - 1][0], x = a + (b - a) * u; punta = [x, interp(p.pts, x)]; }
    else if (p.tipo === 'retorno') punta = [p.x0 + (p.x1 - p.x0) * u, p.r1 + (p.sep ?? 4)];
    else punta = [p.x0 + (p.x1 - p.x0) * u, p.r1];
  }
  return { perfil: out, punta };
}
// Reparte 0…1 entre etapas según su peso
export function etapa(pasadas, u) {
  const W = pasadas.map(p => p.w ?? 1), S = W.reduce((a, b) => a + b, 0); let a = 0;
  for (let i = 0; i < W.length; i++) { if (u * S <= a + W[i] + 1e-9 || i === W.length - 1) return [i, Math.min(1, Math.max(0, (u * S - a) / W[i]))]; a += W[i]; }
}

// ---------- máquina ----------
export function plato(x, r, agarre = 0, rp) { // plato de 3 garras en x (mira hacia +X); agarre: largo de las garras; rp: radio de la pieza
  const g = new THREE.Group(), R = Math.max(r * 1.9, rp + r * 0.7), e = R * 0.45;
  g.add(cil(V(x - e, 0, 0), V(x, 0, 0), R, C.maq, 'Plato del torno'));
  for (let i = 0; i < 3; i++) { const j = caja(x, x + agarre, rp, Math.min(R * 0.96, rp + r * 0.75), -r * 0.2, r * 0.2, C.maq2, 'Garra del plato'); const q = new THREE.Group(); q.add(j); q.rotation.x = i * 2 * Math.PI / 3 + 0.5; g.add(q); }
  return g;
}
export function contrapunto(x, d) { const g = new THREE.Group(); g.add(cil(V(x, 0, 0), V(x + d * 0.9, 0, 0), 0.01, C.maq2, 'Contrapunto giratorio', { r2: d * 0.42 })); g.add(cil(V(x + d * 0.9, 0, 0), V(x + d * 2.4, 0, 0), d * 0.55, C.maq, 'Contrapunto (cabezal móvil)')); return g; }

// Portaherramientas + plaquita ISO reales (los mismos sólidos del modelo "Portaherramientas con plaquita"). Punta en el origen.
export function herramientaISO(prm) {
  const p = { forma: 'C', inc: 'N', estilo: 'L', gamA: -6, lamA: -6, re: 0.8, ic: 12.7, mango: '2525M', ...prm };
  const T = buildPlaquita(p), g = new THREE.Group(), meshes = [];
  for (const b of T.bodies) { const m = meshFromPoly(b.P, { uniform: b.role === 'inserto_m' ? C.ins : b.role === 'asiento' ? 0x2b3036 : 0x59636f }); m.userData.mesh.userData.nombre = b.role === 'inserto_m' ? 'Plaquita' : 'Portaherramientas'; m.userData.mesh.userData.labels = m.userData.mesh.userData.labels.map(l => l.startsWith('incid') || l === 'desprendimiento' || l === 'punta' ? l : 'x_h'); meshes.push(m.userData.mesh); g.add(m); }
  const dy = T.yMax, dx = T.tipReal.x; g.children.forEach(c => c.position.set(-dx, -dy, 0));
  const G = new THREE.Group(); G.add(g); G.userData = { T, p, meshes, codigo: codigoISO(p) }; return G;
}

// Viruta esquemática para las escenas de conjunto (la detallada está en "Herramientas monofilo")
export function rulo(R, ancho, esp, vueltas = 1.6, paso = 0) {
  const pos = [], idx = [], N = Math.ceil(vueltas * 40);
  for (let i = 0; i <= N; i++) { const t = i / 40 * 2 * Math.PI, r = R * (1 - 0.16 * t / (2 * Math.PI)) * (i % 2 ? 1 : 0.985); for (const [w, q] of [[0, 0], [ancho, 0], [ancho, esp], [0, esp]]) { const rr = r - q; pos.push(w + paso * t / (2 * Math.PI), -rr * Math.sin(t), R - rr * Math.cos(t)); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = 4 * i + k, b = 4 * i + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return tag(new THREE.Mesh(g, mat(C.viruta, 1, { metalness: 0.4, roughness: 0.4 })), 'Viruta');
}
// Giro: flecha curva alrededor de un eje. centro, eje, radio
export function giro(Cn, eje, r, txt, color = 0xc2410c, sentido = 1, a0 = 0.3, esc = 1) {
  const g = new THREE.Group(), z = eje.clone().normalize(), x = Math.abs(z.z) > 0.9 ? V(1, 0, 0) : V(0, 0, 1), y = V().crossVectors(z, x).normalize(), xx = V().crossVectors(y, z).normalize();
  const P = t => Cn.clone().addScaledVector(xx, r * Math.cos(t)).addScaledVector(y, r * Math.sin(t)), pts = []; for (let i = 0; i <= 30; i++) pts.push(P(a0 + sentido * 1.5 * i / 30));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r * 0.018 * esc, 8), new THREE.MeshBasicMaterial({ color })));
  const d = V().subVectors(pts[30], pts[28]).normalize(), k = new THREE.Mesh(new THREE.ConeGeometry(r * 0.055 * esc, r * 0.16 * esc, 14), new THREE.MeshBasicMaterial({ color })); k.position.copy(pts[30]).addScaledVector(d, r * 0.06 * esc); k.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(k);
  if (txt) g.add(label3d(txt, P(a0 + sentido * 0.75).addScaledVector(P(a0 + sentido * 0.75).sub(Cn).normalize(), r * 0.14), color, 'cara')); return g;
}

// Lupa: sección de viruta sin deformar dibujada a otra escala, en un plano vertical que mira al operario
export function lupaSeccion(P, f, ap, kappa, esc, txt = '') {
  const g = new THREE.Group(), k = kappa * D2R, s = esc, cx = ap / Math.tan(k), q = (x, y) => V(P.x + x * s, P.y, P.z + y * s);
  const pts = [q(0, 0), q(f, 0), q(f - cx, -ap), q(-cx, -ap)], G = new THREE.BufferGeometry().setFromPoints(pts); G.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.9 })); m.renderOrder = 8; g.add(m, polyline([...pts, pts[0]], 0x92400e, { depthTest: false, renderOrder: 9 }));
  const o = ap * s * 0.22;
  g.add(cota(pts[3], pts[2], V(0, 0, -1), o, `f = ${n2(f)}`, 0x1d4ed8), cota(V(Math.min(pts[0].x, pts[3].x), P.y, P.z), V(Math.min(pts[0].x, pts[3].x), P.y, P.z - ap * s), V(-1, 0, 0), o, `a<sub>p</sub> = ${n2(ap)}`, 0x047857));
  g.add(label3d(`sección de la viruta sin deformar${txt}`, q(f / 2, 0).add(V(0, 0, o)), 0x92400e, 'mini')); return g;
}

// ---------- muelas ----------
let texGrano = {};
function textura(color, tam) {
  const k = color + '_' + tam; if (texGrano[k]) return texGrano[k];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200 / tam; i++) { const v = rnd(); x.fillStyle = v < 0.45 ? 'rgba(40,40,40,.28)' : v < 0.8 ? 'rgba(255,255,255,.4)' : 'rgba(120,70,20,.25)'; x.beginPath(); x.arc(rnd() * 256, rnd() * 256, tam * (0.5 + rnd()), 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return texGrano[k] = t;
}
// Muela recta: eje X, centrada en el origen
export function muela(D, b, d, abrasivo = 'A', grano = 46) {
  const g = new THREE.Group(), tam = Math.max(1, Math.min(6, 110 / grano)), t = textura(abrasivo === 'C' ? '#63746c' : '#d9cfbd', +tam.toFixed(1)).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(D / 30)), Math.max(1, Math.round(b / 12)));
  const t2 = textura(abrasivo === 'C' ? '#63746c' : '#d9cfbd', +tam.toFixed(1)).clone(); t2.needsUpdate = true; t2.repeat.set(0.04, 0.04);
  const sh = new THREE.Shape(); sh.absarc(0, 0, D / 2, 0, 2 * Math.PI); const h = new THREE.Path(); h.absarc(0, 0, d / 2, 0, 2 * Math.PI, true); sh.holes.push(h);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ShapeGeometry(sh, 72), mat(0xffffff, 1, { map: t2, roughness: 0.95, metalness: 0 })); f.rotation.y = Math.PI / 2; f.position.x = s * b / 2; f.userData.nombre = 'Muela'; g.add(f); }
  const l = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, b, 120, 1, true), mat(0xffffff, 1, { map: t, roughness: 0.95, metalness: 0 })); l.rotation.z = Math.PI / 2; tag(l, 'Muela (cara de trabajo)'); g.add(l);
  g.add(cil(V(-b * 0.72, 0, 0), V(b * 0.72, 0, 0), d / 2, C.maq2, 'Husillo portamuela'), cil(V(-b * 0.6, 0, 0), V(b * 0.6, 0, 0), Math.min(D * 0.36, d * 0.85), C.maq, 'Bridas de sujeción'));
  g.userData.mesh = l; return g;
}

// Microestructura ampliada: granos (tamaño según n.º), puentes de aglomerante (grado) y poros (estructura)
export const ESTR = { grano: g => g <= 24 ? 'grueso' : g <= 60 ? 'medio' : g <= 180 ? 'fino' : 'muy fino', grado: l => l <= 'H' ? 'muy blanda' : l <= 'K' ? 'blanda' : l <= 'O' ? 'media' : l <= 'S' ? 'dura' : 'muy dura', estr: e => e <= 3 ? 'muy cerrada' : e <= 8 ? 'cerrada' : 'abierta (porosa)' };
export function microMuela(P, L, p, titulo = true) {
  const g = new THREE.Group(), dg = 25.4 / p.grano, ventana = 4, s = L / ventana;      // ventana de 4 mm de lado
  const sep = dg * (0.95 + 0.035 * p.estr), n = Math.max(2, Math.min(9, Math.floor(ventana / sep))), h = Math.min(3, n);
  let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const geo = new THREE.DodecahedronGeometry(dg / 2 * s, 0), nG = n * n * h, M = new THREE.InstancedMesh(geo, mat(p.abr === 'C' ? 0x2f3f46 : 0xf1e6d0, 1, { flatShading: true, roughness: 0.35 }), nG), pts = [], mt = new THREE.Matrix4(), qt = new THREE.Quaternion();
  for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) for (let k = 0; k < n; k++) { const c = V(P.x + (i - (n - 1) / 2 + (rnd() - 0.5) * 0.3) * sep * s, P.y + (j - (h - 1) / 2 + (rnd() - 0.5) * 0.3) * sep * s, P.z + (k - (n - 1) / 2 + (rnd() - 0.5) * 0.3) * sep * s); qt.setFromAxisAngle(V(rnd(), rnd(), rnd()).normalize(), rnd() * 6); const e = 0.82 + rnd() * 0.3; mt.compose(c, qt, V(e, e * (0.8 + rnd() * 0.3), e)); M.setMatrixAt(pts.length, mt); pts.push(c); }
  g.add(M);
  const gr = p.grado.charCodeAt(0) - 65, rb = dg * s * (0.04 + 0.014 * gr), ligs = [];
  for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) if (pts[a].distanceTo(pts[b]) < sep * s * 1.2) ligs.push([pts[a], pts[b]]);
  const B = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), mat(0xb5542b, 1), ligs.length); ligs.forEach(([a, b], i) => { const d = V().subVectors(b, a), l = d.length(); mt.compose(a.clone().lerp(b, 0.5), qt.setFromUnitVectors(V(0, 1, 0), d.normalize()), V(rb, l, rb)); B.setMatrixAt(i, mt); }); g.add(B);
  const w = n * sep * s / 2 + dg * s * 0.4;
  if (titulo) g.add(label3d(`<b>${p.abr}${p.grano}${p.grado}${p.estr}V</b> ampliada ${n2(s, 0)}×<br><small>granos ${p.abr === 'C' ? 'de carburo de silicio' : 'de alúmina'} · puentes de aglomerante · poros</small>`, P.clone().add(V(0, 0, w * 1.18)), 0x7c2d12, 'cara'));
  g.userData.w = w; return g;
}
export const tabla = filas => `<table class="tabla">${filas.map(f => f.length === 1 ? `<tr><th colspan="2">${f[0]}</th></tr>` : `<tr><td>${f[0]}</td><td>${f[1]}</td></tr>`).join('')}</table>`;
export const F = s => `<p class="f">${s}</p>`;
