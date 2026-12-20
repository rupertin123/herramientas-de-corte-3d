// Herramienta con inserto fijado mecánicamente (diap. 4 c): plaquita ISO + asiento + portaherramientas.
// La plaquita se construye plana (cara arriba) y luego se inclina con el asiento (γ y λ del portaherramientas).
import * as THREE from 'three';
import { V, D2R, hs, hsND, polyhedron, sharedEdges } from './geom.js';
import { measureAngles } from './monofilo.js';

export const FORMAS = {
  C: { nombre: 'C · rombo 80°', eps: 80, ic: 12.7, tipo: 'rombo', estilos: [['L', 95], ['B', 75]] },
  D: { nombre: 'D · rombo 55°', eps: 55, ic: 12.7, tipo: 'rombo', estilos: [['J', 93], ['N', 62.5]] },
  V: { nombre: 'V · rombo 35°', eps: 35, ic: 9.525, tipo: 'rombo', estilos: [['J', 93], ['V', 72.5]] },
  T: { nombre: 'T · triangular 60°', eps: 60, ic: 12.7, tipo: 'tri', estilos: [['G', 91], ['N', 60]] },
  S: { nombre: 'S · cuadrada 90°', eps: 90, ic: 12.7, tipo: 'rombo', estilos: [['B', 75], ['S', 45]] },
};
export const INCIDENCIAS = { N: 0, B: 5, C: 7, P: 11 };

// Mangos normalizados: h × b (mm) y letra de largo (K 125, M 150, P 170)
export const MANGOS = { '2020K': { h: 20, b: 20, L: 125 }, '2525M': { h: 25, b: 25, L: 150 }, '3225P': { h: 32, b: 25, L: 170 }, '3232P': { h: 32, b: 32, L: 170 } };
export const IC = [9.525, 12.7, 15.875, 19.05];
export function codigoISO(p) {
  const F = FORMAS[p.forma];
  const ic = p.ic || F.ic;
  const l = F.tipo === 'tri' ? ic * Math.sqrt(3) : ic / Math.sin(F.eps * D2R);
  const tam = String(Math.floor(l)).padStart(2, '0');
  const s = ic > 13 ? 6.35 : ic > 10 ? 4.76 : 3.97;                  // espesor: 06 / 04 / 03
  const esp = s > 6 ? '06' : s > 4 ? '04' : '03';
  const rad = String(Math.round(p.re * 10)).padStart(2, '0');
  const neg = p.inc === 'N';
  const plaq = `${p.forma}${p.inc}M${neg ? 'G' : 'T'} ${tam} ${esp} ${rad}`;
  const mg = p.mango || '2020K';
  const port = `${neg ? 'P' : 'S'}${p.forma}${p.estilo}${p.inc}${p.mano === 'L' ? 'L' : 'R'} ${mg.slice(0, 4)} ${mg[4]} ${tam}`;
  return { plaq, port, l, s, ic };
}

export function buildPlaquita(prm) {
  const p = { ...prm };
  const F = FORMAS[p.forma];
  const est = F.estilos.find(e => e[0] === p.estilo) || F.estilos[0];
  const kappa = est[1], eps = F.eps, kappa2 = 180 - kappa - eps;
  const k = kappa * D2R, k2 = kappa2 * D2R;
  const an = INCIDENCIAS[p.inc] * D2R;
  const ts = 3.2, re = p.re;
  const { l, s } = codigoISO(p);

  // --- contorno en planta (marco local, cara superior z = 0) ---
  const d1h = V(-Math.cos(k), -Math.sin(k), 0), d2h = V(Math.cos(k2), -Math.sin(k2), 0);
  const corners = F.tipo === 'tri' ? [V(), d1h.clone().multiplyScalar(l), d2h.clone().multiplyScalar(l)]
    : [V(), d1h.clone().multiplyScalar(l), d1h.clone().multiplyScalar(l).add(d2h.clone().multiplyScalar(l)), d2h.clone().multiplyScalar(l)];
  const cen = V(); corners.forEach(c => cen.add(c)); cen.divideScalar(corners.length);
  // líneas de soporte: cada lado (a -> b) con normal saliente
  const lines = [];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length];
    const t = V().subVectors(b, a).normalize();
    let m = V(t.y, -t.x, 0); if (m.dot(V().subVectors(a, cen)) < 0) m.negate();
    let label = 'flanco_otro';
    if (i === 0) label = 'incidencia_p';                         // lado O -> l·d1h
    if (i === corners.length - 1) label = 'incidencia_s';        // lado l·d2h -> O
    lines.push({ m, c: m.dot(a), label, h: Math.atan2(m.y, m.x) });
  }
  lines.sort((u, w) => u.h - w.h);
  // radios de punta en todas las esquinas
  const all = [];
  for (let i = 0; i < lines.length; i++) {
    const A = lines[i], B = lines[(i + 1) % lines.length];
    all.push(A);
    if (re > 0.01) {
      const det = A.m.x * B.m.y - A.m.y * B.m.x;
      const r1 = A.c - re, r2 = B.c - re;
      const C = V((r1 * B.m.y - A.m.y * r2) / det, (A.m.x * r2 - B.m.x * r1) / det, 0);
      let hA = A.h, hB = B.h; if (hB < hA) hB += 2 * Math.PI;
      const activa = C.length() < l * 0.3;  // esquina en el origen
      const NF = 10;
      for (let j = 1; j < NF; j++) {
        const hh = hA + (hB - hA) * j / NF, m = V(Math.cos(hh), Math.sin(hh), 0);
        all.push({ m, c: m.dot(C) + re, label: activa ? 'punta' : 'flanco_otro' });
      }
    }
  }
  // planos locales de la plaquita (flancos con la incidencia propia de la plaquita)
  const flank = (L, off, a, z0) => {
    const n = L.m.clone().multiplyScalar(Math.cos(a)).add(V(0, 0, -Math.sin(a)));
    const P0 = L.m.clone().multiplyScalar(L.c - off); P0.z = z0;
    return hs(n, P0, L.label);
  };
  const insLocal = [hsND(V(0, 0, 1), 0, 'desprendimiento'), hsND(V(0, 0, -1), s, 'base_ins'), ...all.map(L => flank(L, 0, an, 0))];
  const shimLocal = [hsND(V(0, 0, 1), -s, 'asiento'), hsND(V(0, 0, -1), s + ts, 'asiento'), ...lines.map(L => flank({ ...L, label: 'asiento' }, 0.35, an, -s))];
  // cuerpo del portaherramientas bajo el asiento: retirado de los filos activos 0,8 mm y con 10° de incidencia
  const cuerpoLocal = [hsND(V(0, 0, 1), -(s + ts), 'porta'),
    ...lines.filter(L => L.label.startsWith('incidencia')).map(L => flank({ ...L, label: 'porta' }, 0.9, 10 * D2R, -(s + ts)))];

  // --- inclinación del asiento: lleva la normal de la cara a nR (γ, λ en el sistema herramienta en mano) ---
  const lam = p.lamA * D2R, gam = p.gamA * D2R;
  const o1 = V(Math.sin(k), -Math.cos(k), 0);
  const d1 = d1h.clone().multiplyScalar(Math.cos(lam)).add(V(0, 0, -Math.sin(lam)));
  const t1 = o1.clone().multiplyScalar(Math.cos(gam)).add(V(0, 0, -Math.sin(gam)));
  const nR = V().crossVectors(d1, t1).normalize(); if (nR.z < 0) nR.negate();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nR);
  const rot = pl => ({ n: pl.n.clone().applyQuaternion(q), d: pl.d, label: pl.label });

  const ins = polyhedron(insLocal.map(rot));
  // límites del portaherramientas en el marco de la máquina
  let xmin = 0; ins.verts.forEach(v => { xmin = Math.min(xmin, v.x); });
  let ymin = 0; ins.verts.forEach(v => { ymin = Math.min(ymin, v.y); });
  const MG = MANGOS[p.mango || '2020K'];
  const b = MG.b, h = MG.h, xL = xmin - 0.4, xR = xL + b, Lh = -ymin + 5, L = MG.L;
  const zBase = -h - 1.5;
  const caja = [hsND(V(1, 0, 0), xR, 'porta'), hsND(V(-1, 0, 0), -xL, 'porta'), hsND(V(0, 0, -1), -zBase, 'porta_base')];
  const shim = polyhedron(shimLocal.map(rot));
  const cuerpo = polyhedron([...cuerpoLocal.map(rot), ...caja, hsND(V(0, -1, 0), Lh, 'porta')]);
  let zTop = -s - ts; cuerpo.verts.forEach(v => { if (Math.abs(v.y + Lh) < 1e-6) zTop = Math.max(zTop, v.z); });
  const mango = polyhedron([...caja, hsND(V(0, 0, 1), zTop, 'porta'), hsND(V(0, 1, 0), -Lh, 'porta'), hsND(V(0, -1, 0), L, 'porta')]);
  // sujeción: tornillo / palanca por el agujero central (cosmético)
  const cIns = V(); ins.verts.forEach(v => cIns.add(v)); cIns.divideScalar(ins.verts.length);
  const top = cIns.clone().add(nR.clone().multiplyScalar(s / 2));

  // aristas y medición
  const edgesMain = sharedEdges(ins, 'desprendimiento', l2 => l2 === 'incidencia_p');
  const edgesSec = sharedEdges(ins, 'desprendimiento', l2 => l2 === 'incidencia_s');
  const edgesNose = sharedEdges(ins, 'desprendimiento', l2 => l2 === 'punta');
  // dirección real del filo principal en planta
  const eM = edgesMain[0];
  const pick = (seg, dir) => { const v = V().subVectors(seg[1], seg[0]); if (v.dot(dir) < 0) v.negate(); return V(v.x, v.y, 0).normalize(); };
  const D1 = eM ? pick(eM, d1h) : d1h, D2 = edgesSec[0] ? pick(edgesSec[0], d2h) : d2h;
  const M1 = V(D1.y, -D1.x, 0); if (M1.dot(V().subVectors(V(), cen)) < 0 && M1.dot(V(-1, 0, 0).add(V(0, 1, 0))) < 0) M1.negate();
  const m1 = V(-Math.sin(k), Math.cos(k), 0), m2 = V(Math.sin(k2), Math.cos(k2), 0);
  const M1f = M1.dot(m1) < 0 ? M1.negate() : M1;
  const M2 = V(D2.y, -D2.x, 0); const M2f = M2.dot(m2) < 0 ? M2.negate() : M2;
  let yMax = -1e9, tipReal = V();
  [...edgesMain, ...edgesSec, ...edgesNose].flat().forEach(v => { if (v.y > yMax) { yMax = v.y; tipReal = v.clone(); } });
  const pickOnEdge = (segs, ref, dist) => {
    if (!segs.length) return V();
    const sg = segs[0]; const [a, bb] = sg[0].distanceTo(ref) < sg[1].distanceTo(ref) ? [sg[0], sg[1]] : [sg[1], sg[0]];
    return a.clone().lerp(bb, Math.min(0.6, dist / a.distanceTo(bb)));
  };
  const Q = pickOnEdge(edgesMain, tipReal, 5), Qb = pickOnEdge(edgesSec, tipReal, 3);
  const meas = measureAngles(ins, { d1h: D1, d2h: D2, m1: M1f, m2: M2f });
  return {
    p: { ...p, R: re, Lh: Lh + 2 }, kappa, kappa2, eps, l,
    bodies: [{ P: ins, role: 'inserto_m' }, { P: shim, role: 'asiento' }, { P: cuerpo, role: 'mango' }, { P: mango, role: 'mango' }],
    head: ins, nR, d1h: D1, d2h: D2, m1: M1f, m2: M2f, o1: M1f.clone().negate(),
    edges: { main: edgesMain, sec: edgesSec, nose: edgesNose, flat: [] },
    tip: V(), tipReal, yMax, Q, Qb, meas, sujecion: { top, n: nR, r: F.ic * 0.2 },
  };
}
