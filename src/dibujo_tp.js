// Flechas gruesas (fuerzas, movimientos) y cotas 3D
import * as THREE from 'three';
import { V } from './geom.js';
import { polyline, label3d } from './draw3d.js';

export function flecha3(P0, dir, len, color, txt, opts = {}) {
  const g = new THREE.Group(), d = dir.clone().normalize(), r = opts.r ?? 0.22, hc = Math.min(len * 0.45, r * 7);
  const mat = new THREE.MeshBasicMaterial({ color, depthTest: opts.depthTest ?? false, transparent: true });
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(0.01, len - hc), 12), mat); c.position.copy(P0).addScaledVector(d, (len - hc) / 2);
  const k = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, hc, 16), mat); k.position.copy(P0).addScaledVector(d, len - hc / 2);
  for (const m of [c, k]) { m.quaternion.copy(q); m.renderOrder = 10; g.add(m); }
  if (txt) g.add(label3d(txt, P0.clone().addScaledVector(d, len + r * (opts.sep ?? 6)), color, opts.cls ?? 'cara'));
  return g;
}

// Cota entre A y B desplazada off en la dirección n
export function cota(A, B, n, off, txt, color = 0x374151) {
  const g = new THREE.Group(), u = n.clone().normalize(), a = A.clone().addScaledVector(u, off), b = B.clone().addScaledVector(u, off), L = a.distanceTo(b);
  const o = { depthTest: false, renderOrder: 9 };
  g.add(polyline([A, A.clone().addScaledVector(u, off * 1.12)], color, o), polyline([B, B.clone().addScaledVector(u, off * 1.12)], color, o), polyline([a, b], color, o));
  const d = V().subVectors(b, a).normalize(), s = Math.min(L * 0.25, Math.abs(off) * 0.16);
  for (const [P, k] of [[a, 1], [b, -1]]) for (const j of [1, -1]) g.add(polyline([P, P.clone().addScaledVector(d, k * s).addScaledVector(u, j * s * 0.4)], color, o));
  g.add(label3d(txt, a.clone().lerp(b, 0.5).addScaledVector(u, Math.abs(off) * 0.12 * Math.sign(off)), color, 'cota'));
  return g;
}
