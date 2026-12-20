// Herramientas multifilo (diap. 42–43 y TP3 ej. 4): hoja de sierra, fresa de dientes rectos,
// escariador recto, brocha y broca helicoidal. Cada diente es una cuña con α, β y γ (α + β + γ = 90°),
// medidos en el plano perpendicular al filo, con la referencia propia de cada herramienta:
//   · herramientas rectas (sierra, brocha): plano de referencia ⟂ a la velocidad de corte;
//   · herramientas rotativas (fresa, escariador, broca): plano que pasa por el eje y por el filo (radial).
import * as THREE from 'three';
import { V, D2R, R2D } from './geom.js';
import { polyline, angleArc, label3d, arrow, etiquetaGuia, tube, COL } from './draw3d.js';

const f1 = x => ((Math.round(x * 10) / 10) + 0).toLocaleString('es-AR');
const f0 = x => Math.round(x).toLocaleString('es-AR');

export const COL_MULTI = {
  desprendimiento: COL.desprendimiento, incidencia_p: COL.incidencia_p, garganta: 0xc9b48a, faja: 0x4fb0c6,
  canal: 0xe8c27a, cuerpo: COL.cuerpo, mango: 0x8e9298, chaflan: 0x9b6fd6, guia: 0xb7bcc3, calibrado: 0x7fb3a0,
  incidencia2: 0x7aa3dc, pieza: 0xb9b9b0, pieza_m: 0x9fc3df, pieza_c: 0xe8a06a, transversal: 0x7b2cbf,
};
export const NOMBRES_MULTI = {
  desprendimiento: 'Superficie de desprendimiento (cara del diente)', incidencia_p: 'Superficie de incidencia (flanco del diente)',
  incidencia2: 'Segundo destalonado del flanco (abre el espacio para la viruta)', garganta: 'Fondo del espacio entre dientes (alojamiento de la viruta)', faja: 'Faja guía (margen cilíndrico)', canal: 'Canal helicoidal (evacua la viruta)',
  cuerpo: 'Cuerpo', mango: 'Mango', chaflan: 'Chaflán de entrada (filo de entrada)', guia: 'Guía', calibrado: 'Dientes de calibrado',
  pieza: 'Pieza (superficie de trabajo)', pieza_m: 'Pieza: superficie mecanizada', pieza_c: 'Pieza: superficie de corte',
  transversal: 'Filo transversal (núcleo)',
};

// ---------- utilidades de malla con caras rotuladas ----------
class Malla {
  constructor() { this.t = {}; }
  tri(lab, a, b, c) { (this.t[lab] ||= []).push(a, b, c); }
  quad(lab, a, b, c, d) { this.tri(lab, a, b, c); this.tri(lab, a, c, d); }
  build(opts = {}) {
    const labs = Object.keys(this.t), pos = [], nor = [], geo = new THREE.BufferGeometry();
    let start = 0;
    labs.forEach((lab, li) => {
      const L = this.t[lab];
      for (let i = 0; i < L.length; i += 3) {
        const [a, b, c] = [L[i], L[i + 1], L[i + 2]];
        const n = V().subVectors(b, a).cross(V().subVectors(c, a)).normalize();
        for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
      }
      geo.addGroup(start, L.length, li); start += L.length;
    });
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const hl = opts.highlight || [];
    const mats = labs.map(lab => {
      const on = hl.includes(lab), op0 = opts.opacity ?? 1, op = hl.length && !on ? Math.min(op0, 0.3) : op0;
      let c = COL_MULTI[lab] ?? COL.cuerpo; if (opts.uniform != null && !['desprendimiento', 'incidencia_p', 'faja', 'chaflan'].includes(lab)) c = opts.uniform;
      return new THREE.MeshStandardMaterial({ color: c, metalness: opts.metal ?? 0.25, roughness: 0.55, side: THREE.DoubleSide, emissive: on ? 0x5a3a00 : 0,
        transparent: op < 1, opacity: op, depthWrite: op === 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    });
    const mesh = new THREE.Mesh(geo, mats); mesh.userData.labels = labs;
    const g = new THREE.Group(); g.add(mesh);
    if (opts.aristas !== false) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, opts.umbral ?? 25), new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.5 })));
    g.userData.mesh = mesh; return g;
  }
}
// prisma: contorno 2D (con agujeros opcionales) extruido entre w0 y w1; toW(u, v, w) -> V
function prisma(M, loops, labs, w0, w1, toW, capLab = 'cuerpo') {
  loops.forEach((loop, li) => loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length], lab = labs[li][i];
    M.quad(lab, toW(a[0], a[1], w0), toW(b[0], b[1], w0), toW(b[0], b[1], w1), toW(a[0], a[1], w1));
  }));
  const outer = loops[0].map(p => new THREE.Vector2(p[0], p[1])), holes = loops.slice(1).map(l => l.map(p => new THREE.Vector2(p[0], p[1])));
  const all = [...loops[0], ...loops.slice(1).flat()];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, holes)) {
    M.tri(capLab, toW(...all[a], w0), toW(...all[b], w0), toW(...all[c], w0));
    M.tri(capLab, toW(...all[a], w1), toW(...all[b], w1), toW(...all[c], w1));
  }
}
// revolución de un perfil (x, r) alrededor del eje X, por tramos rotulados
function revolucion(M, prof, labs, n, toW) {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [x0, r0] = prof[i], [x1, r1] = prof[i + 1], lab = labs[i];
    for (let k = 0; k < n; k++) {
      const a = 2 * Math.PI * k / n, b = 2 * Math.PI * (k + 1) / n;
      const P = (x, r, t) => toW(x, r * Math.cos(t), r * Math.sin(t));
      M.quad(lab, P(x0, r0, a), P(x1, r1, a), P(x1, r1, b), P(x0, r0, b));
    }
  }
}
const lineInt = (p, d, q, e) => { const den = d[0] * e[1] - d[1] * e[0]; const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; };

// ---------- perfiles de dientes ----------
// Dientes en línea (sierra, brocha): avance de corte hacia −u, dientes hacia −v, puntas sobre v = y(i)
export function perfilLineal(n, P, al, ga, H, yTip = () => 0, land = 0) {
  const pts = [], labs = [];
  const dR = [Math.sin(ga), Math.cos(ga)], dF = [Math.cos(al), Math.sin(al)];
  for (let i = 0; i < n; i++) {
    const tip = [i * P, yTip(i)], nxt = [(i + 1) * P, yTip(i + 1)];
    const L0 = land > 0 ? [tip[0] + land, tip[1]] : tip;
    let g = lineInt(L0, dF, nxt, dR);
    const top = tip[1] + H;
    if (i === n - 1) g = [tip[0] + P * 0.6, tip[1] + P * 0.6 * Math.tan(al)];
    pts.push(tip); labs.push(land > 0 ? 'faja' : 'incidencia_p');
    if (land > 0) { pts.push(L0); labs.push('incidencia_p'); }
    if (i < n - 1 && g[1] > top) {
      const a = lineInt(L0, dF, [0, top], [1, 0]), b = lineInt(nxt, dR, [0, top], [1, 0]);
      pts.push(a); labs.push('garganta'); pts.push(b); labs.push('desprendimiento');
    } else { pts.push(g); labs.push(i < n - 1 ? 'desprendimiento' : 'cuerpo'); }
  }
  return { pts, labs };
}
// Dientes en círculo (fresa, escariador): centro (0,0), radio R, z dientes, giro horario en (u, v)
export function perfilCircular(z, R, al, ga, prof, faja = 0) {
  const pts = [], labs = [], dT = 2 * Math.PI / z;
  const tipAt = th => [R * Math.cos(th), R * Math.sin(th)];
  for (let i = 0; i < z; i++) {
    const th = -Math.PI / 2 + i * dT;                       // recorrido antihorario: punta, flanco, garganta, cara del siguiente
    const tip = tipAt(th), tin = [-Math.cos(th), -Math.sin(th)];      // hacia el centro
    const tf = [-Math.sin(th), Math.cos(th)];                          // hacia atrás del diente (antihorario)
    // faja: arco de radio R detrás de la punta
    const thF = th + faja / R;
    const F = tipAt(thF);
    const tinF = [-Math.cos(thF), -Math.sin(thF)], tfF = [-Math.sin(thF), Math.cos(thF)];
    const dF1 = [tfF[0] * Math.cos(al) + tinF[0] * Math.sin(al), tfF[1] * Math.cos(al) + tinF[1] * Math.sin(al)];
    // flanco: franja de ancho lf con α y después un segundo destalonado (α + 25°) que abre el espacio para la viruta
    const lf = Math.min(1.6, R * dT * 0.22), F2 = [F[0] + dF1[0] * lf, F[1] + dF1[1] * lf];
    const a2 = al + 25 * D2R, dF = [tfF[0] * Math.cos(a2) + tinF[0] * Math.sin(a2), tfF[1] * Math.cos(a2) + tinF[1] * Math.sin(a2)];
    const th2 = th + dT, tip2 = tipAt(th2), tin2 = [-Math.cos(th2), -Math.sin(th2)], tb2 = [Math.sin(th2), -Math.cos(th2)];
    const dR2 = [tin2[0] * Math.cos(ga) - tb2[0] * Math.sin(ga), tin2[1] * Math.cos(ga) - tb2[1] * Math.sin(ga)];
    let g = lineInt(F2, dF, tip2, dR2);
    const rmin = R - prof;
    pts.push(tip); labs.push(faja > 0 ? 'faja' : 'incidencia_p');
    if (faja > 0) { const N = 3; for (let k = 1; k <= N; k++) { pts.push(tipAt(th + faja / R * k / N)); labs.push(k < N ? 'faja' : 'incidencia_p'); } }
    pts.push(F2); labs.push('incidencia2');
    const cut = (p, d) => { // intersección recta–círculo rmin (la más cercana a p, hacia adelante)
      const b = p[0] * d[0] + p[1] * d[1], c = p[0] * p[0] + p[1] * p[1] - rmin * rmin, q = Math.sqrt(Math.max(0, b * b - c));
      const t1 = -b - q, t2 = -b + q, tt = t1 > 0 ? t1 : t2; return [p[0] + d[0] * tt, p[1] + d[1] * tt];
    };
    // fondo del diente: la cara del diente siguiente baja hasta el radio de fondo (rmin) y el dorso del
    // diente actual se une a ella con una curva suave (garganta), como en las fresas reales
    const B = cut(tip2, dR2);
    if (Math.hypot(...g) >= rmin && Math.hypot(g[0] - F2[0], g[1] - F2[1]) < Math.hypot(B[0] - F2[0], B[1] - F2[1]) * 0.98) {
      // la recta del destalonado corta la cara antes de llegar al fondo: igual se profundiza con la garganta
    }
    const ctrl = [F2[0] + dF[0] * Math.hypot(B[0] - F2[0], B[1] - F2[1]) * 0.55, F2[1] + dF[1] * Math.hypot(B[0] - F2[0], B[1] - F2[1]) * 0.55];
    const NB = 9;
    for (let k = 1; k < NB; k++) {
      const t = k / NB, u = 1 - t;
      const q = [u * u * F2[0] + 2 * u * t * ctrl[0] + t * t * B[0], u * u * F2[1] + 2 * u * t * ctrl[1] + t * t * B[1]];
      // no salir por encima de la circunferencia de las puntas
      const rq = Math.hypot(...q); if (rq > R - 0.2) { q[0] *= (R - 0.2) / rq; q[1] *= (R - 0.2) / rq; }
      pts.push(q); labs.push('garganta');
    }
    pts.push(B); labs.push('desprendimiento');
  }
  return { pts, labs };
}

// ---------- modelos ----------
function sierra(p, capas, out) {
  const al = p.alpha * D2R, ga = p.gamma * D2R, P = p.pasoS, n = 11, t = 1.4, Hb = 14;
  const { pts, labs } = perfilLineal(n, P, al, ga, P * 0.55);
  const x0 = -5 * P;
  const loop = [...pts.map(q => [q[0] + x0, q[1]]), [(n - 1) * P + x0 + P * 0.6, Hb], [x0 - P * 0.6, Hb], [x0 - P * 0.6, 0]];
  const lb = [...labs, 'cuerpo', 'cuerpo', 'cuerpo', 'incidencia_p'];
  const M = new Malla(); prisma(M, [loop], [lb], -t / 2, t / 2, (u, v, w) => V(u, w, v));
  out.tool = M;
  // pieza con la ranura (entalla)
  if (capas.pieza) {
    const W = new Malla(), xa = x0 - P * 3, xb = x0 + n * P + P * 2, k = t / 2 + 0.15;
    const blk = (y0, y1, z0, z1, lab) => prisma(W, [[[xa, z0], [xb, z0], [xb, z1], [xa, z1]]], [['pieza', 'pieza', lab, 'pieza']], y0, y1, (u, v, w) => V(u, w, v), 'pieza');
    blk(-12, -k, -14, 7, 'pieza'); blk(k, 12, -14, 7, 'pieza'); blk(-k, k, -14, 0, 'pieza_c');
    out.pieza = W;
  }
  const C = V(0, t / 2 + 0.05, 0);
  out.cuna = { C, ref: V(0, 0, 1), corte: V(1, 0, 0), rake: V(Math.sin(ga), 0, Math.cos(ga)), flank: V(Math.cos(al), 0, Math.sin(al)), r: P * 0.45, normal: V(0, 1, 0) };
  out.vc = { from: V(8, 2, 9), dir: V(-1, 0, 0), label: 'movimiento de corte (vc)' };
  out.av = { from: V(-8, 2, 12), dir: V(0, 0, -1), label: 'avance' };
  out.refLbl = 'plano de referencia ⟂ vc';
  out.cam = { target: V(0, 0, 4), dir: V(0.3, -1, 0.35), dist: 58, lado: V(0, -1, 0.0001) };
}

function fresa(p, capas, out) {
  const al = p.alpha * D2R, ga = p.gamma * D2R, R = p.D / 2, z = p.z, Bw = p.ancho, ae = p.ae;
  const { pts, labs } = perfilCircular(z, R, al, ga, Math.min(R * 0.3, 2 * Math.PI * R / z * 0.42));
  const hole = Array.from({ length: 40 }, (_, k) => { const a = -2 * Math.PI * k / 40; return [R * 0.3 * Math.cos(a), R * 0.3 * Math.sin(a)]; });
  const M = new Malla();
  const cz = R; // eje de la fresa a la altura z = R sobre la superficie mecanizada
  prisma(M, [pts, hole], [labs, hole.map(() => 'cuerpo')], -Bw / 2, Bw / 2, (u, v, w) => V(u, w, v + cz));
  out.tool = M;
  if (capas.pieza) {
    const W = new Malla(), xe = Math.sqrt(R * R - (R - ae) ** 2), xa = -R * 1.8, xb = R * 1.6;
    const arc = Array.from({ length: 16 }, (_, k) => { const x = -xe * k / 15; return [x, cz - Math.sqrt(R * R - x * x)]; });
    const prof = [[xa, -12], [xb, -12], [xb, 0], ...arc, [xa, ae]];
    const lb = ['pieza', 'pieza', 'pieza_m', ...arc.map(() => 'pieza_c').slice(0, -1), 'pieza', 'pieza'];
    prisma(W, [prof], [lb], -Bw / 2 - 4, Bw / 2 + 4, (u, v, w) => V(u, w, v), 'pieza');
    out.pieza = W;
  }
  // diente en corte: el primero (punta en −90°) → ángulo apenas desplazado
  const th = -Math.PI / 2, tip = V(0, Bw / 2 + 0.05, cz - R);
  const tin = V(0, 0, 1), tb = V(-1, 0, 0);       // hacia el centro; dirección de corte (giro horario visto desde +Y... en la vista)
  out.cuna = { C: tip, ref: tin, corte: tb.clone().negate(), rake: tin.clone().multiplyScalar(Math.cos(ga)).add(tb.clone().multiplyScalar(-Math.sin(ga))),
    flank: tb.clone().negate().multiplyScalar(Math.cos(al)).add(tin.clone().multiplyScalar(Math.sin(al))), r: Math.min(5, R * 0.3), normal: V(0, 1, 0) };
  void th;
  out.vc = { from: V(9, Bw / 2 + 2, 1.5), dir: V(-1, 0, 0), label: 'vc (giro de la fresa)' };
  out.av = { from: V(-R * 1.6, Bw / 2 + 4, ae + 3), dir: V(1, 0, 0), label: 'avance de la pieza (fresado en oposición)' };
  out.giro = { c: V(0, Bw / 2 + 1, cz), r: R * 1.12 };
  out.refLbl = 'plano de referencia (pasa por el eje)';
  out.cam = { target: V(0, 0, R * 0.7), dir: V(0.45, 1, 0.35), dist: p.D * 2.4 };
}

function escariador(p, capas, out) {
  const al = p.alpha * D2R, ga = p.gamma * D2R, R = p.D / 2, z = p.z, Lc = p.Lc, kc = p.kchaf * D2R, f = p.faja;
  const { pts, labs } = perfilCircular(z, R, al, ga, R * 0.28, f);
  const M = new Malla();
  const loopRev = pts, labRev = labs;
  // eje a lo largo de X; la punta (chaflán) en x = 0 y el cuerpo hacia +X
  const lc = Math.min(R * 0.4, 1.6), L = Lc;
  const toW = s => (u, v, w) => V(w, u * s(w), v * s(w));
  const sc = w => (w >= lc ? 1 : (R - (lc - w) * Math.tan(Math.PI / 2 - kc)) / R);
  const slices = [0, lc * 0.5, lc, L];
  for (let k = 0; k + 1 < slices.length; k++) {
    const w0 = slices[k], w1 = slices[k + 1];
    loopRev.forEach((a, i) => {
      const b = loopRev[(i + 1) % loopRev.length], lab = w1 <= lc + 1e-9 && ['faja', 'incidencia_p'].includes(labRev[i]) ? 'chaflan' : labRev[i];
      const s0 = sc(w0), s1 = sc(w1);
      M.quad(lab, V(w0, a[0] * s0, a[1] * s0), V(w0, b[0] * s0, b[1] * s0), V(w1, b[0] * s1, b[1] * s1), V(w1, a[0] * s1, a[1] * s1));
    });
  }
  const outer = loopRev.map(q => new THREE.Vector2(q[0], q[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, [])) { const s = sc(0); M.tri('chaflan', V(0, loopRev[a][0] * s, loopRev[a][1] * s), V(0, loopRev[b][0] * s, loopRev[b][1] * s), V(0, loopRev[c][0] * s, loopRev[c][1] * s)); }
  revolucion(M, [[L, R * 0.62], [L + 2, R * 0.62], [L + 2, R * 0.7], [L + 30, R * 0.7], [L + 30, 0]], ['cuerpo', 'mango', 'mango', 'mango'], 40, (x, y, zz) => V(x, y, zz));
  void toW;
  out.tool = M;
  if (capas.pieza) {
    const W = new Malla(), Rh = R - 0.25, Ro = R + 9;
    revolucion(W, [[-14, Rh], [lc * 0.5, Rh], [lc * 0.5, R], [lc + 4, R]], ['pieza', 'pieza_c', 'pieza_m'], 64, (x, y, zz) => V(x, y, zz));
    revolucion(W, [[lc + 4, R], [lc + 4, Ro], [-14, Ro], [-14, Rh]], ['pieza', 'pieza', 'pieza'], 64, (x, y, zz) => V(x, y, zz));
    out.pieza = W;
  }
  // cuña en el diente superior, sección x = L/2 (plano ⟂ al filo recto)
  const th = -Math.PI / 2; void th;
  const C = V(L * 0.55, 0, -R);
  const tin = V(0, 0, 1), tb = V(0, -1, 0);
  out.cuna = { C, ref: tin, corte: tb.clone().negate(), rake: tin.clone().multiplyScalar(Math.cos(ga)).add(tb.clone().multiplyScalar(-Math.sin(ga))),
    flank: tb.clone().negate().multiplyScalar(Math.cos(al)).add(tin.clone().multiplyScalar(Math.sin(al))), r: Math.min(3, R * 0.45), normal: V(1, 0, 0) };
  out.vc = { from: V(L * 0.55, 6, -R - 1.5), dir: V(0, -1, 0), label: 'vc (giro)' };
  out.av = { from: V(L + 8, 0, R + 5), dir: V(-1, 0, 0), label: 'avance axial' };
  out.refLbl = 'plano de referencia (pasa por el eje)';
  out.chaflan = { kc: p.kchaf, lc };
  out.cam = { target: V(L * 0.45, 0, 0), dir: V(0.35, 1, 0.55), dist: Math.max(40, L * 2) };
}

export function datosBrocha(p) {
  const Z = Math.round(p.lAct / p.paso) + p.zCal;
  const F = p.PR * (p.inc / 2) * p.nTrab * p.ks;
  const Q = p.A * p.sigma;
  return { Z, F, Q, ok: Q > F };
}
function brocha(p, capas, out) {
  const al = p.alphaB * D2R, ga = p.gammaB * D2R, P = 6, nC = 12, nK = 5, r0 = 8, rise = (p.inc / 2) * (p.exagerar ? 8 : 1), land = 0.6;
  const n = nC + nK;
  const yTip = i => -(r0 + Math.min(i, nC - 1) * rise);       // radio creciente hacia atrás (+u)
  const { pts, labs } = perfilLineal(n, P, al, ga, P * 0.45, yTip, land);
  // perfil (x, r) para revolución: x = u (eje), r = −v
  const prof = [[-30, r0 * 0.6], [-10, r0 * 0.6], [-10, r0 - 0.4], [-0.01, r0 - 0.4], ...pts.map(q => [q[0], -q[1]]), [n * P + 14, r0 + (nC - 1) * rise - 0.4], [n * P + 14, 0]];
  const lbs = ['mango', 'mango', 'guia', 'guia', ...labs.map((l, i) => (pts[i][0] >= nC * P - 1e-6 && l !== 'garganta' && l !== 'desprendimiento') ? 'calibrado' : l), 'guia', 'guia'];
  const M = new Malla(); revolucion(M, prof, lbs, 48, (x, y, zz) => V(x, y, zz));
  out.tool = M;
  if (capas.pieza) {
    const W = new Malla(), xP = 3.5 * P, eP = 2 * P, rIn = r0 - 0.4, rOut = r0 + 3 * rise;
    revolucion(W, [[xP, rIn], [xP + eP * 0.5, rIn], [xP + eP * 0.5, rOut], [xP + eP, rOut], [xP + eP, 22], [xP, 22], [xP, rIn]], ['pieza_c', 'pieza_c', 'pieza_m', 'pieza', 'pieza', 'pieza'], 64, (x, y, zz) => V(x, y, zz));
    out.pieza = W;
  }
  const i = 4, C = V(i * P, 0.05, r0 + i * rise);
  out.cuna = { C, ref: V(0, 0, -1), corte: V(1, 0, 0), rake: V(Math.sin(ga), 0, -Math.cos(ga)), flank: V(Math.cos(al), 0, -Math.sin(al)), r: 2.4, normal: V(0, 1, 0) };
  out.vc = { from: V(-12, 0, r0 + 5), dir: V(-1, 0, 0), label: 'se tracciona del mango (vc)' };
  out.refLbl = 'plano de referencia ⟂ vc';
  out.zonas = { nC, nK, P, r0, rise };
  out.cam = { target: V(n * P * 0.45, 0, 4), dir: V(0.15, -1, 0.45), dist: 105, lado: V(0, -1, 0.0001) };
}

// ---------- broca helicoidal ----------
function broca(p, capas, out) {
  const R = p.D / 2, psi = p.psi * D2R, sig2 = p.sigma / 2 * D2R, al = p.alphaD * D2R, rw = R * 0.16, L = R * 7;
  const NP = 220, NZ = 70;
  // sección: dos labios. r(φ) en coordenadas del perfil (φ = 0: labio)
  const rClear = R - 0.06 * R, wl = 0.22;
  const rProf = ph => {
    let a = ((ph % Math.PI) + Math.PI) % Math.PI;          // simetría de 180°
    // a ∈ [0, π): 0 = cara del labio (desprendimiento), luego faja, despeje, canal y vuelta al labio
    if (a < 0.05) return rw + (R - rw) * (a / 0.05) ** 0.35;  // cara del canal casi radial
    if (a < 0.05 + wl) return R;                              // faja guía
    if (a < 0.95) return rClear;                              // despeje del cuerpo
    const t = (a - 0.95) / (Math.PI - 0.95);                  // canal (cóncavo) hasta el núcleo
    return rw + (rClear - rw) * ((1 + Math.cos(Math.PI * t)) / 2) ** 0.7;
  };
  const lab = (a, clamped) => {
    a = ((a % Math.PI) + Math.PI) % Math.PI;
    if (clamped) return 'incidencia_p';
    if (a < 0.05) return 'desprendimiento';
    if (a < 0.05 + wl) return 'faja';
    if (a < 0.95) return 'cuerpo';
    return 'canal';
  };
  const tw = z => z * Math.tan(psi) / R;                      // giro de la hélice
  const zTip = (r, delta) => r / Math.tan(sig2) + r * delta * Math.tan(al);   // superficie de incidencia (cono + destalonado)
  // columnas en ángulo del PERFIL (no del mundo): así cada cara cae siempre sobre las mismas columnas
  const half = [];
  const seg = (a, b, n) => { for (let k = 0; k < n; k++) half.push(a + (b - a) * k / n); };
  seg(0, 0.05, 10); seg(0.05, 0.05 + wl, 8); seg(0.05 + wl, 0.95, 14); seg(0.95, Math.PI, 34);
  const cols = [...half, ...half.map(a => a + Math.PI)], NC = cols.length;
  const zb = ph => { const a = ph % Math.PI; return zTip(rProf(ph), Math.min(a, 1.2)); };
  const P3 = (rho, ph, z) => { const phi = ph + tw(z); return V(rho * Math.cos(phi), rho * Math.sin(phi), z); };
  const M = new Malla();
  // costado: desde el borde de la punta (z_b) hasta L
  const NZb = 46;
  for (let i = 0; i < NC; i++) {
    const p0 = cols[i], p1 = cols[(i + 1) % NC] + (i + 1 === NC ? 2 * Math.PI : 0);
    const lb = lab(p0 + 1e-4, false);
    for (let j = 0; j < NZb; j++) {
      const t0 = (j / NZb) ** 1.5, t1 = ((j + 1) / NZb) ** 1.5;
      const z00 = zb(p0) + (L - zb(p0)) * t0, z01 = zb(p0) + (L - zb(p0)) * t1, z10 = zb(p1) + (L - zb(p1)) * t0, z11 = zb(p1) + (L - zb(p1)) * t1;
      M.quad(lb, P3(rProf(p0), p0, z00), P3(rProf(p1), p1, z10), P3(rProf(p1), p1, z11), P3(rProf(p0), p0, z01));
    }
  }
  // punta: superficie de incidencia afilada (cono de semiángulo σ/2 con destalonado α) sobre toda la sección
  const K = 10;
  for (let i = 0; i < NC; i++) {
    const p0 = cols[i], p1 = cols[(i + 1) % NC] + (i + 1 === NC ? 2 * Math.PI : 0);
    const salto = (i + 1 === NC) || (i + 1 === half.length);       // pasa por un labio: el destalonado salta
    const a0 = p0 % Math.PI, a1 = salto ? 0 : p1 % Math.PI;
    const r0 = rProf(p0), r1 = rProf(p1);
    for (let k = 0; k < K; k++) {
      const q = (rho, ph, a) => P3(rho, ph, zTip(rho, Math.min(a, 1.2)));
      const A0 = q(r0 * k / K, p0, a0), A1 = q(r0 * (k + 1) / K, p0, a0), B0 = q(r1 * k / K, p1, a1), B1 = q(r1 * (k + 1) / K, p1, a1);
      const enNucleo = r0 * (k + 1) / K <= rw * 1.05;
      if (salto && !enNucleo) continue;
      M.quad(salto ? 'transversal' : 'incidencia_p', A0, B0, B1, A1);
    }
  }
  // tapa superior + mango
  revolucion(M, [[L, R * 0.98], [L + 2, R * 0.98], [L + 22, R * 0.98], [L + 22, 0]], ['cuerpo', 'mango', 'mango'], 48, (x, y, zz) => V(y, zz, x));
  out.tool = M;
  // labios (filos principales) y filo transversal: línea donde la cara del canal toca la superficie de incidencia
  const labios = [0, Math.PI].map(off => cols.filter(c => c >= off - 1e-9 && c <= off + 0.05 + 1e-9).map(c => P3(rProf(c), c, zb(c))));
  out.labios = labios;
  const e1 = labios[0][0], e2 = labios[1][0];
  void NP; void NZ;
  out.transversal = [e1, e2];
  if (capas.pieza) {
    const W = new Malla(), dep = R * 1.2, zb = -dep;
    // agujero en curso: fondo cónico a la altura de los labios, paredes del agujero, bloque
    const prof = [[0, R], [R * 2.2, R], [R * 2.2, R * 2.6], [-R * 3, R * 2.6], [-R * 3, 0]];
    void zb;
    const cono = Array.from({ length: 10 }, (_, k) => { const r = R * k / 9; return [r / Math.tan(sig2), r]; });
    revolucion(W, [...cono, [R * 2.2, R]], [...cono.map(() => 'pieza_c').slice(0, -1), 'pieza_m'], 64, (x, y, zz) => V(y, zz, x));
    revolucion(W, prof.slice(1), ['pieza', 'pieza', 'pieza'], 64, (x, y, zz) => V(y, zz, x));
    out.pieza = W; out.piezaClip = true;
  }
  // cuña en el extremo del labio (periferia), en el plano tangente al cilindro: γ = ψ, α del destalonado
  const Pp = labios[0][labios[0].length - 1], rad = V(Pp.x, Pp.y, 0).normalize(), tang = V(-rad.y, rad.x, 0);
  // giro de corte: la broca gira en sentido que la cara del labio va delante (−tang en nuestra construcción)
  const vdir = tang.clone().negate();
  out.cuna = { C: Pp.clone().add(rad.clone().multiplyScalar(0.05)), ref: V(0, 0, 1), corte: vdir.clone().negate(),
    rake: V(0, 0, 1).multiplyScalar(Math.cos(psi)).add(vdir.clone().negate().multiplyScalar(Math.sin(psi))),
    flank: vdir.clone().negate().multiplyScalar(Math.cos(al)).add(V(0, 0, Math.sin(al))), r: R * 0.55, normal: rad };
  out.vc = { from: Pp.clone().add(vdir.clone().multiplyScalar(-R * 1.4)).add(V(0, 0, R * 0.3)), dir: vdir, label: 'vc (giro)' };
  out.av = { from: V(0, 0, L + 30), dir: V(0, 0, -1), label: 'avance' };
  out.refLbl = 'referencia: paralela al eje';
  out.cam = { target: V(0, 0, R * 2.2), dir: V(1, 0.7, 0.3), dist: p.D * 4.2, lado: V(0.0001, 1, 0) };
}

const GEN = { sierra, fresa, escariador, brocha, broca };

export function construirMulti(prm, capas) {
  const root = new THREE.Group(); const meshes = [];
  const out = {};
  GEN[prm.tipo](prm, capas, out);
  const hl = capas.resaltar || [];
  const g = out.tool.build({ highlight: hl, uniform: capas.superficies ? null : COL.cuerpo });
  root.add(g); meshes.push(g.userData.mesh);
  if (out.pieza) {
    const w = out.pieza.build({ opacity: capas.piezaTransl ? 0.35 : 1, aristas: false, highlight: hl.filter(l => l.startsWith('pieza')) });
    root.add(w); meshes.push(w.userData.mesh);
  }
  const k = out.cuna, A = capas.angulos || {};
  if (k) {
    const ga = prm.tipo === 'broca' ? prm.psi : (prm.tipo === 'brocha' ? prm.gammaB : prm.gamma);
    const al = prm.tipo === 'broca' ? prm.alphaD : (prm.tipo === 'brocha' ? prm.alphaB : prm.alpha);
    root.add(polyline([k.C.clone().sub(k.ref.clone().multiplyScalar(k.r * 0.3)), k.C.clone().add(k.ref.clone().multiplyScalar(k.r * 1.6))], 0xe69500, { dashed: true, depthTest: false }));
    root.add(polyline([k.C.clone().sub(k.corte.clone().multiplyScalar(k.r * 0.3)), k.C.clone().add(k.corte.clone().multiplyScalar(k.r * 1.6))], 0xb5611d, { dashed: true, depthTest: false }));
    if (capas.nombresRef) {
      root.add(label3d(out.refLbl, k.C.clone().add(k.ref.clone().multiplyScalar(k.r * 1.75)), 0xb27300, 'mini'));
      root.add(label3d('superficie de corte (contiene vc)', k.C.clone().add(k.corte.clone().multiplyScalar(k.r * 1.8)), 0xb5611d, 'mini'));
    }
    if (A.gamma) root.add(angleArc(k.C, k.ref, k.rake, k.r, 0xd97706, `γ = ${f1(ga)}°`, { normal: k.normal }));
    if (A.beta) root.add(angleArc(k.C, k.rake, k.flank, k.r * 0.6, 0x0f766e, `β = ${f1(90 - ga - al)}°`, { normal: k.normal }));
    if (A.alpha) root.add(angleArc(k.C, k.corte, k.flank, k.r * 1.25, 0x1d4ed8, `α = ${f1(al)}°`, { normal: k.normal, labelK: 1.3 }));
  }
  if (capas.movimientos) {
    if (out.vc) root.add(arrow(out.vc.from, out.vc.dir, 7, 0xc2410c, out.vc.label));
    if (out.av) root.add(arrow(out.av.from, out.av.dir, 7, 0x047857, out.av.label));
  }
  if (capas.filos && out.labios) {
    out.labios.forEach(L => { for (let i = 0; i + 1 < L.length; i++) root.add(tube(L[i], L[i + 1], 0.06 * prm.D / 2, COL.filoP)); });
    root.add(tube(out.transversal[0], out.transversal[1], 0.06 * prm.D / 2, COL.filoPunta));
  }
  if (capas.nombresSup) {
    const lbl = (t, P, d, c) => root.add(etiquetaGuia(t, P, d, prm.tipo === 'broca' ? prm.D * 0.9 : 7, c, 'cara'));
    if (prm.tipo === 'broca' && out.labios) {
      lbl('Filo principal (labio)', out.labios[0][Math.floor(out.labios[0].length * 0.6)], V(1, -0.6, -0.5), COL.filoP);
      lbl('Filo transversal', out.transversal[0].clone().lerp(out.transversal[1], 0.5), V(-0.6, -1, -0.6), COL.filoPunta);
      const R = prm.D / 2;
      lbl('Faja guía', V(0, 0, R * 3).add(V(R * Math.cos(2.2), R * Math.sin(2.2), 0)), V(-1, 0.4, 0.3), COL_MULTI.faja);
      lbl('Canal helicoidal', V(0, 0, R * 5), V(1, 0.8, 0.4), 0xb07a1a);
    }
  }
  return { root, meshes, out };
}

export function infoMulti(r, prm) {
  const t = prm.tipo;
  const ga = t === 'broca' ? prm.psi : (t === 'brocha' ? prm.gammaB : prm.gamma);
  const al = t === 'broca' ? prm.alphaD : (t === 'brocha' ? prm.alphaB : prm.alpha);
  let h = `<table class="tabla"><tr><th colspan="2">Cuña de un diente</th></tr>
   <tr><td>α incidencia</td><td>${f1(al)}°</td></tr><tr><td>β filo</td><td>${f1(90 - ga - al)}°</td></tr>
   <tr><td>γ desprendimiento${t === 'broca' ? ' (≈ ψ en la periferia)' : ''}</td><td>${f1(ga)}°</td></tr>
   <tr class="suma"><td>α + β + γ</td><td>90°</td></tr>`;
  if (t === 'brocha') {
    const d = datosBrocha(prm);
    h += `<tr><th colspan="2">TP3 ej. 4 (cálculo de la brocha)</th></tr>
     <tr><td>Z = l / paso + dientes de calibrado</td><td>${f0(prm.lAct / prm.paso)} + ${prm.zCal} = ${d.Z}</td></tr>
     <tr><td>F = PR · (Δd/2) · n · ks</td><td>${f0(d.F)} kgf</td></tr>
     <tr><td>Q = A · σt</td><td>${f0(d.Q)} kgf</td></tr>
     <tr class="suma"><td>¿Q > F?</td><td>${d.ok ? 'Sí: resiste' : 'NO resiste'}</td></tr>`;
  }
  if (t === 'fresa') h += `<tr><th colspan="2">Fresa</th></tr><tr><td>Paso angular</td><td>${f1(360 / prm.z)}°</td></tr><tr><td>Arco de contacto (ae ${f1(prm.ae)} mm)</td><td>${f1(Math.acos(1 - 2 * prm.ae / prm.D) * R2D)}°</td></tr>`;
  if (t === 'escariador') h += `<tr><th colspan="2">Escariador</th></tr><tr><td>Ángulo del chaflán de entrada</td><td>${f0(prm.kchaf)}°</td></tr><tr><td>Faja guía</td><td>${f1(prm.faja)} mm</td></tr>`;
  if (t === 'broca') h += `<tr><th colspan="2">Broca</th></tr><tr><td>σ ángulo de punta</td><td>${f0(prm.sigma)}°</td></tr><tr><td>ψ ángulo de hélice</td><td>${f0(prm.psi)}°</td></tr>`;
  h += '</table>';
  const notas = {
    sierra: 'Los dientes se mueven en la dirección de corte (←) y avanzan hacia la pieza (↓). Como en el monofilo, la referencia es perpendicular a la velocidad de corte y la superficie de corte contiene a vc. Cada diente arranca una viruta que se aloja en el espacio entre dientes hasta salir de la pieza.',
    fresa: 'Cada diente es una herramienta monofilo que entra y sale del material en cada vuelta (corte interrumpido). La referencia de cada diente es el plano que pasa por el eje y por el filo; la superficie de corte es tangente a la circunferencia que describe el filo.',
    escariador: 'Herramienta de acabado: arranca muy poco material (décimas de mm). Corta principalmente en el chaflán de entrada; la faja guía cilíndrica (α = 0° sobre su ancho) lo guía y calibra el agujero.',
    brocha: 'Cada diente es un poco más alto que el anterior (subida por diente = Δd/2): los dientes de la parte cónica cortan y los de calibrado (sin subida) dan la medida y el acabado. La sección mínima debe resistir la fuerza de los dientes que trabajan a la vez.',
    broca: 'Los dos filos principales (labios) son la intersección del canal helicoidal (superficie de desprendimiento) con la superficie de incidencia cónica afilada con destalonado. En la periferia, γ ≈ ψ (ángulo de hélice); hacia el centro γ disminuye y en el filo transversal es muy negativo.',
  };
  return h + `<p class="nota">${notas[t]}</p><p class="nota">Diap. 42–43: "muchos de los ángulos definidos para una herramienta de un solo filo, en particular α, β, γ, también caracterizan el corte de los dientes individuales de las herramientas multifilos".</p>`;
}
