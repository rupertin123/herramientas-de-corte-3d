// Ayudas de dibujo 3D: arcos de ángulos, sectores, planos translúcidos, tubos para filos, etiquetas.
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { V, polyToGeometry } from './geom.js';

export const COL = {
  desprendimiento: 0xf2b134, incidencia_p: 0x3d7fd9, incidencia_s: 0x39a96b, punta: 0x9b6fd6,
  plano_punta: 0xd65f9b, cuerpo: 0xa9adb3, base: 0x8e9298, hombro: 0x9fa3a9, hombro_c: 0x9fa3a9,
  asiento: 0x777777, asiento_c: 0x8e9298, x: 0x8e9298, otra: 0xa9adb3, inserto: 0x5a5f66,
  filoP: 0xe0241b, filoS: 0x13a10e, filoPunta: 0x7b2cbf,
  rompevirutas: 0x8d6e63, planoRef: 0xe69500, planoFilo: 0xd6338a, planoDef: 0x5a4fcf, planoB: 0x0b8f8f,
};

export const NOMBRE_CARA = {
  desprendimiento: 'Cara o superficie de desprendimiento',
  incidencia_p: 'Flanco principal (superficie de incidencia principal)',
  incidencia_s: 'Flanco secundario (superficie de incidencia secundaria)',
  punta: 'Punta (radio de punta R)', plano_punta: 'Plano de punta (wiper)',
  cuerpo: 'Cuerpo o vástago (mango)', base: 'Base de la herramienta', hombro: 'Hombro', hombro_c: 'Hombro',
  rompevirutas: 'Rompevirutas (escalón tallado en la cara de desprendimiento)', asiento: 'Asiento de la plaquita', asiento_c: 'Cuerpo (asiento)', x: 'Cuerpo',
};

export function meshFromPoly(P, opts = {}) {
  const order = ['desprendimiento', 'incidencia_p', 'incidencia_s', 'punta', 'plano_punta', 'rompevirutas'];
  const geo = polyToGeometry(P, order);
  const mats = geo.userData.labels.map(lab => {
    let c = COL[lab] ?? COL.otra;
    if (opts.uniform != null && !(opts.keepFaces && order.includes(lab))) c = opts.uniform;
    const hl = opts.highlight && opts.highlight.length;
    const on = hl && opts.highlight.includes(lab);
    const op = hl && !on ? Math.min(opts.opacity ?? 1, 0.32) : (opts.opacity ?? 1);
    return new THREE.MeshStandardMaterial({
      color: c, metalness: opts.metal ?? 0.25, roughness: 0.55, side: THREE.FrontSide,
      emissive: on ? 0x5a3a00 : 0x000000,
      transparent: op < 1, opacity: op, depthWrite: op === 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
  });
  const mesh = new THREE.Mesh(geo, mats);
  mesh.userData.labels = geo.userData.labels;
  // contorno de aristas
  const pos = [];
  for (const f of P.faces) for (let q = 0; q < f.idx.length; q++) {
    const a = P.verts[f.idx[q]], b = P.verts[f.idx[(q + 1) % f.idx.length]];
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.55 }));
  const g = new THREE.Group(); g.add(mesh, lines); g.userData.mesh = mesh;
  return g;
}

export function tube(a, b, r, color) {
  const dir = V().subVectors(b, a), len = dir.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 10, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return m;
}

export function polyline(pts, color, opts = {}) {
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = opts.dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: opts.dash ?? 1.2, gapSize: opts.gap ?? 0.8, depthTest: opts.depthTest ?? true })
    : new THREE.LineBasicMaterial({ color, depthTest: opts.depthTest ?? true, transparent: true, opacity: opts.opacity ?? 1 });
  const l = new THREE.Line(g, mat);
  if (opts.dashed) l.computeLineDistances();
  l.renderOrder = opts.renderOrder ?? 0;
  return l;
}

// Arco de ángulo con sector translúcido: centro C, vectores unitarios a -> b (en su plano), radio r
export function angleArc(C, a, b, r, color, label, opts = {}) {
  const g = new THREE.Group();
  const an = a.clone().normalize(), bn = b.clone().normalize();
  let n = V().crossVectors(an, bn);
  const ang = Math.atan2(n.length(), an.dot(bn));
  if (n.length() < 1e-9) n = opts.normal ? opts.normal.clone() : V(0, 0, 1);
  n.normalize();
  const pts = [], N = Math.max(8, Math.ceil(ang * 30));
  for (let i = 0; i <= N; i++) pts.push(C.clone().add(an.clone().applyAxisAngle(n, ang * i / N).multiplyScalar(r)));
  g.add(polyline(pts, color, { depthTest: false, renderOrder: 5 }));
  // sector
  const sp = [C.clone(), ...pts];
  const idx = []; for (let i = 1; i < sp.length - 1; i++) idx.push(0, i, i + 1);
  const sg = new THREE.BufferGeometry().setFromPoints(sp); sg.setIndex(idx);
  const sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
  sm.renderOrder = 4; g.add(sm);
  // rayos
  g.add(polyline([C, C.clone().add(an.clone().multiplyScalar(r * 1.25))], color, { depthTest: false, renderOrder: 5 }));
  g.add(polyline([C, C.clone().add(bn.clone().multiplyScalar(r * 1.25))], color, { depthTest: false, renderOrder: 5 }));
  if (label) {
    const mid = an.clone().applyAxisAngle(n, ang / 2).multiplyScalar(r * (opts.labelK ?? 1.45));
    g.add(label3d(label, C.clone().add(mid), color, opts.cls));
  }
  return g;
}

export function label3d(html, pos, color = 0x222222, cls = '') {
  const div = document.createElement('div');
  div.className = 'lbl3d ' + cls;
  div.innerHTML = html;
  div.style.color = '#' + new THREE.Color(color).getHexString();
  const o = new CSS2DObject(div); o.position.copy(pos);
  return o;
}

// Plano translúcido rectangular centrado en C, generado por u, w (unitarios), tamaño su x sw
export function planeQuad(C, u, w, su, sw, color, label, opts = {}) {
  const g = new THREE.Group();
  const p = (a, b) => C.clone().add(u.clone().multiplyScalar(a)).add(w.clone().multiplyScalar(b));
  const o = opts.offset ?? [0, 0];
  const c = [p(-su / 2 + o[0], -sw / 2 + o[1]), p(su / 2 + o[0], -sw / 2 + o[1]), p(su / 2 + o[0], sw / 2 + o[1]), p(-su / 2 + o[0], sw / 2 + o[1])];
  const geo = new THREE.BufferGeometry().setFromPoints(c); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opts.opacity ?? 0.16, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 2; g.add(m);
  g.add(polyline([...c, c[0]], color, { opacity: 0.9 }));
  if (label) g.add(label3d(label, opts.labelPos ?? c[2].clone().lerp(c[3], 0.15), color, 'plano'));
  return g;
}

export function arrow(from, dir, len, color, label) {
  const g = new THREE.Group();
  const a = new THREE.ArrowHelper(dir.clone().normalize(), from, len, color, Math.min(2.5, len * 0.25), Math.min(1.4, len * 0.14));
  g.add(a);
  if (label) g.add(label3d(label, from.clone().add(dir.clone().normalize().multiplyScalar(len * 1.12)), color, 'flecha'));
  return g;
}

export function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
  });
}

// Etiqueta con línea guía: punto de anclaje A sobre la superficie, desplazada según dir
export function etiquetaGuia(html, A, dir, dist, color, cls = 'cara') {
  const g = new THREE.Group();
  const B = A.clone().add(dir.clone().normalize().multiplyScalar(dist));
  g.add(polyline([A, B], color, { depthTest: false, renderOrder: 7 }));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  dot.position.copy(A); dot.renderOrder = 7; g.add(dot);
  g.add(label3d(html, B, color, cls));
  return g;
}
