// Escena "herramienta en trabajo": altura de la punta respecto del centro (δ) y avance (φ).
// Cuchilla de filo paralelo al eje (tronzar/ranurar, avance radial), como en la diap. 38 y el TP3.
import * as THREE from 'three';
import { V, D2R, R2D, hsND, polyhedron } from './geom.js';
import { meshFromPoly, polyline, angleArc, label3d, planeQuad, arrow, etiquetaGuia, COL } from './draw3d.js';

const f1 = x => ((Math.round(x * 100) / 100) + 0).toLocaleString('es-AR');
const f2 = x => ((Math.round(x * 1000) / 1000) + 0).toLocaleString('es-AR');

function calc(p) {
  const R = p.D / 2, h = p.h;
  const delta = Math.asin(Math.max(-0.99, Math.min(0.99, h / R))) * R2D;
  const phi = p.conAvance ? Math.atan(p.a / (Math.PI * p.D)) * R2D : 0;
  return { R, delta, phi, ge: p.gamma + delta + phi, ae: p.alpha - delta - phi };
}

export function construirTrabajo(p, capas) {
  const root = new THREE.Group(); const meshes = [];
  const c = calc(p), R = c.R, w = 4, H = 14, L = 60;
  // marco: eje de la pieza en (x, 0, 0); la punta en (x, yTip, h)
  const yTip = -Math.sqrt(R * R - p.h * p.h);
  const tip = V(0, yTip, p.h);
  const g = p.gamma * D2R, a = p.alpha * D2R;
  // herramienta "en mano": cara con γ respecto de la horizontal, flanco con α respecto de la vertical
  const P = polyhedron([
    hsND(V(0, -Math.sin(g), Math.cos(g)), V(0, -Math.sin(g), Math.cos(g)).dot(tip), 'desprendimiento'),
    hsND(V(0, Math.cos(a), -Math.sin(a)), V(0, Math.cos(a), -Math.sin(a)).dot(tip), 'incidencia_p'),
    hsND(V(1, 0, 0), w / 2, 'cuerpo'), hsND(V(-1, 0, 0), w / 2, 'cuerpo'),
    hsND(V(0, 0, -1), -(p.h - H), 'base'), hsND(V(0, -1, 0), -(yTip - L), 'cuerpo'),
  ]);
  const m = meshFromPoly(P, capas.superficies ? {} : { uniform: 0xb0b4ba }); root.add(m); meshes.push(m.userData.mesh);
  // pieza
  const op = 0.45;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 26, 120, 1, false), new THREE.MeshStandardMaterial({ color: 0x9fc3df, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
  cyl.rotation.z = Math.PI / 2; cyl.position.set(-9, 0, 0); root.add(cyl);
  cyl.userData.labels = ['sup_corte']; cyl.material = [cyl.material]; cyl.geometry.clearGroups(); cyl.geometry.addGroup(0, Infinity, 0); meshes.push(cyl);
  root.add(polyline([V(-26, 0, 0), V(8, 0, 0)], 0x555555, { dashed: true, dash: 3, gap: 1.5 }));
  root.add(label3d('eje de la pieza', V(-24, 0, 1.2), 0x555555, 'mini'));
  // planos: referencia de la herramienta (horizontal) y efectivo (por la punta y el eje)
  const radial = V(0, -yTip, -p.h).normalize();                         // de la punta hacia el eje
  if (capas.planoRef) root.add(planeQuad(tip.clone(), V(1, 0, 0), V(0, 1, 0), 12, 18, COL.planoRef, 'Plano de referencia de la herramienta', { offset: [0, -5], labelPos: tip.clone().add(V(-6, -13, 0)) }));
  if (capas.planoEf) root.add(planeQuad(tip.clone(), V(1, 0, 0), radial.clone(), 12, 22, 0x7c3aed, 'Plano de referencia efectivo<br><small>(pasa por el eje de la pieza)</small>', { offset: [0, 4], labelPos: tip.clone().add(radial.clone().multiplyScalar(14)).add(V(-6, 0, 0)) }));
  // ángulos en el plano x = w/2 + 0.05 (cara lateral)
  const x0 = w / 2 + 0.05, T0 = tip.clone().setX(x0);
  const back = V(0, -1, 0), down = V(0, 0, -1);
  const tr = V(0, -Math.cos(g), -Math.sin(g)), sp = V(0, -Math.sin(a), -Math.cos(a));
  const refEf = radial.clone().negate();                                 // prolongación radial hacia la herramienta
  const vcEf = V(0, -radial.z, radial.y).normalize(); if (vcEf.z > 0) vcEf.negate();
  const phiR = c.phi * D2R;
  const vcRes = vcEf.clone().applyAxisAngle(V(1, 0, 0), -phiR);            // inclinada por el avance radial
  const A = capas.angulos;
  if (A.gamma) root.add(angleArc(T0, back, tr, 5, 0xd97706, `γ = ${f1(p.gamma)}°`, { normal: V(1, 0, 0) }));
  if (A.alpha) root.add(angleArc(T0, down, sp, 7, 0x1d4ed8, `α = ${f1(p.alpha)}°`, { normal: V(1, 0, 0) }));
  if (A.gammaE) root.add(angleArc(T0.clone().add(V(0.05, 0, 0)), refEf, tr, 8.5, 0xb45309, `γe = ${f1(c.ge)}°`, { normal: V(1, 0, 0) }));
  if (A.alphaE) root.add(angleArc(T0.clone().add(V(0.05, 0, 0)), vcRes, sp, 10.5, 0x1e40af, `αe = ${f1(c.ae)}°`, { normal: V(1, 0, 0) }));
  root.add(polyline([T0, T0.clone().add(back.clone().multiplyScalar(14))], COL.planoRef, { dashed: true, depthTest: false }));
  root.add(polyline([T0, T0.clone().add(refEf.clone().multiplyScalar(14))], 0x7c3aed, { dashed: true, depthTest: false }));
  root.add(polyline([T0.clone().add(vcRes.clone().multiplyScalar(-6)), T0.clone().add(vcRes.clone().multiplyScalar(13))], 0xc2410c, { dashed: true, depthTest: false }));
  root.add(label3d(p.conAvance ? 'dirección de corte efectiva (con avance)' : 'dirección de corte (tangente)', T0.clone().add(vcRes.clone().multiplyScalar(14)), 0xc2410c, 'mini'));
  if (A.delta && Math.abs(c.delta) > 0.01) {
    const ax = V(x0, 0, 0);
    root.add(polyline([ax, T0], 0x7c3aed, { depthTest: false }));
    root.add(angleArc(ax, V(0, -1, 0), V().subVectors(T0, ax), Math.min(R * 0.5, 20), 0x7c3aed, `δ = ${f1(c.delta)}°`, { normal: V(1, 0, 0) }));
  }
  if (capas.movimientos) {
    root.add(arrow(tip.clone().add(V(0, -24, 3)), V(0, 1, 0), 8, 0x047857, 'avance radial a'));
  }
  if (capas.nombresSup) {
    root.add(etiquetaGuia('Superficie de desprendimiento', tip.clone().add(V(0, -6, -Math.tan(g) * 6 + 0.1)), V(0.3, -0.3, 1), 6, COL.desprendimiento, 'cara'));
    root.add(etiquetaGuia('Superficie de incidencia', tip.clone().add(V(-w / 2 - 0.02, -Math.tan(a) * 4, -4)), V(-1, 0.1, -0.3), 7, COL.incidencia_p, 'cara'));
  }
  return { root, meshes, c };
}

export function infoTrabajo(r, p) {
  const c = r.c;
  const filo = c.ae <= 0 ? '<p class="aviso">⚠ αe ≤ 0: el flanco roza la pieza (condición de trabajo α > φ + δ).</p>' : '';
  return `${filo}<table class="tabla">
    <tr><th colspan="2">Herramienta en trabajo</th></tr>
    <tr><td>δ = arcsen(h / R)</td><td>${f1(c.delta)}°</td></tr>
    <tr><td>φ = arctg(a / πD)</td><td>${f2(c.phi)}°</td></tr>
    <tr class="suma"><td>γe = γ + δ + φ</td><td>${f1(c.ge)}°</td></tr>
    <tr class="suma"><td>αe = α − δ − φ</td><td>${f1(c.ae)}°</td></tr>
    <tr><td>β (no cambia)</td><td>${f1(90 - p.alpha - p.gamma)}°</td></tr>
    <tr><th colspan="2">TP3 ej. 1 (resolución con estos datos)</th></tr>
    <tr><td>α a afilar para αe = ${p.aeObj}°</td><td>${f1(p.aeObj + c.delta + c.phi)}°</td></tr>
  </table>
  <p class="nota">Punta <b>sobre</b> el centro: el plano de referencia efectivo gira δ ⇒ γe = γ + δ y αe = α − δ. Punta <b>bajo</b> el centro: al revés (γe = γ − δ, αe = α + δ). β no cambia porque es un ángulo propio de la herramienta. El avance inclina la dirección de corte efectiva: ↑a ⇒ ↑γe, ↓αe (diap. 37).</p>`;
}
