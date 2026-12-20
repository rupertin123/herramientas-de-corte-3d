// Motor geométrico: poliedros convexos por intersección de semiespacios, secciones y proyecciones.
// Convención de ejes (sistema "herramienta en mano" de la cátedra):
//   X = eje de la pieza (generatriz). Avance longitudinal hacia -X.
//   Y = dirección radial (avance en profundidad); el mango de la herramienta va hacia -Y.
//   Z = vertical; la velocidad de corte en la punta es -Z (la pieza baja sobre la cara).
//   Plano de referencia (plano 3) = plano XY por la punta (z = 0).
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const D2R = Math.PI / 180, R2D = 180 / Math.PI;

// semiespacio n·x <= d  (n normal saliente)
export function hs(n, p, label = 'otra') {
  const nn = n.clone().normalize();
  return { n: nn, d: nn.dot(p), label };
}
export function hsND(n, d, label = 'otra') {
  const L = n.length();
  return { n: n.clone().divideScalar(L), d: d / L, label };
}

// Intersección de semiespacios -> {verts, faces:[{label, idx:[..], n}]}
export function polyhedron(planes, scale = 100) {
  const eps = 1e-7 * scale, verts = [];
  const N = planes.length;
  const c = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t3 = new THREE.Vector3();
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const a = planes[i], b = planes[j];
    t1.crossVectors(b.n, a.n);
    if (t1.lengthSq() < 1e-14) continue;
    for (let k = j + 1; k < N; k++) {
      const g = planes[k];
      const njk = t2.crossVectors(b.n, g.n);
      const det = a.n.dot(njk);
      if (Math.abs(det) < 1e-10) continue;
      const nki = t3.crossVectors(g.n, a.n), nij = c.crossVectors(a.n, b.n);
      const x = njk.clone().multiplyScalar(a.d).add(nki.clone().multiplyScalar(b.d)).add(nij.clone().multiplyScalar(g.d)).divideScalar(det);
      let ok = true;
      for (let m = 0; m < N; m++) if (planes[m].n.dot(x) > planes[m].d + 10 * eps) { ok = false; break; }
      if (!ok) continue;
      if (verts.some(v => v.distanceToSquared(x) < (100 * eps) ** 2)) continue;
      verts.push(x);
    }
  }
  const faces = [];
  for (const p of planes) {
    const idx = [];
    verts.forEach((v, i) => { if (Math.abs(p.n.dot(v) - p.d) < 100 * eps) idx.push(i); });
    if (idx.length < 3) continue;
    const cen = V(); idx.forEach(i => cen.add(verts[i])); cen.divideScalar(idx.length);
    const u = V().subVectors(verts[idx[0]], cen).normalize(); const w = V().crossVectors(p.n, u);
    idx.sort((i, j) => {
      const a = V().subVectors(verts[i], cen), b = V().subVectors(verts[j], cen);
      return Math.atan2(a.dot(w), a.dot(u)) - Math.atan2(b.dot(w), b.dot(u));
    });
    // área mínima para descartar caras degeneradas
    let area = 0;
    for (let q = 1; q < idx.length - 1; q++) area += V().subVectors(verts[idx[q]], verts[idx[0]]).cross(V().subVectors(verts[idx[q + 1]], verts[idx[0]])).dot(p.n) / 2;
    if (Math.abs(area) < 1e-6 * scale * scale * 1e-3) continue;
    faces.push({ label: p.label, idx, n: p.n.clone(), plane: p });
  }
  return { verts, faces };
}

// Geometría three.js con un grupo por etiqueta de cara
export function polyToGeometry(P, labelOrder) {
  const pos = [], nor = [], groups = new Map();
  const byLabel = {};
  P.faces.forEach(f => { (byLabel[f.label] ||= []).push(f); });
  const labels = labelOrder ? labelOrder.filter(l => byLabel[l]).concat(Object.keys(byLabel).filter(l => !labelOrder.includes(l))) : Object.keys(byLabel);
  const geo = new THREE.BufferGeometry();
  let start = 0;
  const labelIndex = [];
  labels.forEach((lab, li) => {
    let count = 0;
    for (const f of byLabel[lab]) {
      for (let q = 1; q < f.idx.length - 1; q++) {
        for (const i of [f.idx[0], f.idx[q], f.idx[q + 1]]) { const v = P.verts[i]; pos.push(v.x, v.y, v.z); nor.push(f.n.x, f.n.y, f.n.z); }
        count += 3;
      }
    }
    geo.addGroup(start, count, li); start += count; labelIndex.push(lab);
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.userData.labels = labelIndex;
  return geo;
}

// Aristas del poliedro (pares de vértices consecutivos en caras), sin repetir
export function polyEdges(P) {
  const set = new Map();
  for (const f of P.faces) for (let q = 0; q < f.idx.length; q++) {
    const a = f.idx[q], b = f.idx[(q + 1) % f.idx.length];
    const key = a < b ? a + '_' + b : b + '_' + a;
    if (!set.has(key)) set.set(key, { a, b, labels: [f.label] }); else set.get(key).labels.push(f.label);
  }
  return [...set.values()];
}

// Aristas compartidas entre una cara con etiqueta A y otra con etiqueta B
export function sharedEdges(P, A, B) {
  return polyEdges(P).filter(e => e.labels.includes(A) && e.labels.some(l => (typeof B === 'function' ? B(l) : l === B)))
    .map(e => [P.verts[e.a], P.verts[e.b]]);
}

// Sección del poliedro por el plano (n, punto p) -> polígono 3D ordenado
export function section(P, n, p) {
  n = n.clone().normalize(); const d = n.dot(p);
  const pts = [];
  for (const e of polyEdges(P)) {
    const A = P.verts[e.a], B = P.verts[e.b];
    const sa = n.dot(A) - d, sb = n.dot(B) - d;
    if (Math.abs(sa) < 1e-9) pts.push(A.clone());
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) pts.push(A.clone().lerp(B, sa / (sa - sb)));
  }
  const uniq = [];
  pts.forEach(q => { if (!uniq.some(u => u.distanceToSquared(q) < 1e-10)) uniq.push(q); });
  if (uniq.length < 3) return [];
  const cen = V(); uniq.forEach(q => cen.add(q)); cen.divideScalar(uniq.length);
  const u = V().subVectors(uniq[0], cen).normalize(), w = V().crossVectors(n, u);
  uniq.sort((a, b) => Math.atan2(V().subVectors(a, cen).dot(w), V().subVectors(a, cen).dot(u)) - Math.atan2(V().subVectors(b, cen).dot(w), V().subVectors(b, cen).dot(u)));
  return uniq;
}

// Envolvente convexa 2D (monotone chain); pts [[x,y],...]
export function hull2(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// Base ortonormal de un plano: devuelve funciones de proyección 3D->2D
export function planeBasis(u, w, origin = V()) {
  return {
    to2: (q) => { const r = V().subVectors(q, origin); return [r.dot(u), r.dot(w)]; },
    to3: (x, y) => origin.clone().add(u.clone().multiplyScalar(x)).add(w.clone().multiplyScalar(y)),
    u, w, origin,
  };
}

// Rotación de un vector alrededor de un eje (grados)
export function rot(v, axis, deg) { return v.clone().applyAxisAngle(axis.clone().normalize(), deg * D2R); }

export function angleBetween(a, b) { return Math.acos(Math.max(-1, Math.min(1, a.clone().normalize().dot(b.clone().normalize())))) * R2D; }
