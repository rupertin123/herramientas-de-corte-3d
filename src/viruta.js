// Viruta 3D: capa sin deformar (a × p), plano de cizalladura y viruta que desliza por la cara y se enrolla.
// La geometría sale de los filos REALES del sólido: si cambia cualquier ángulo, R, a, p o ρ, cambia la viruta.
import * as THREE from 'three';
import { V, D2R } from './geom.js';
import { formaViruta } from './corte.js';

// Perfil activo del filo en planta, ordenado desde el filo principal hacia el secundario
export function perfilFilo(T) {
  const pts = [...T.edges.main, ...T.edges.nose, ...T.edges.flat, ...T.edges.sec].flat();
  const c = T.d1h.clone().add(T.d2h).normalize().multiplyScalar(9);
  const ref = Math.atan2(-c.y, -c.x);                           // dirección centro → punta
  const ang = q => { let w = Math.atan2(q.y - c.y, q.x - c.x) - ref; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; return w; };
  const l = pts.map(q => ({ q, w: ang(q) })).sort((a, b) => b.w - a.w).map(o => o.q);
  return l.filter((q, i) => !i || q.distanceTo(l[i - 1]) > 1e-5);
}

// x del filo principal (lado −1) o secundario (lado +1) a la altura y
export function xEn(perfil, y, lado) {
  let it = 0; perfil.forEach((q, i) => { if (q.y > perfil[it].y + 1e-9) it = i; });
  const rama = lado < 0 ? perfil.slice(0, it + 1).reverse() : perfil.slice(it);
  for (let i = 0; i + 1 < rama.length; i++) {
    const a = rama[i], b = rama[i + 1];
    if (y <= a.y + 1e-9 && y >= b.y - 1e-9) return Math.abs(a.y - b.y) < 1e-9 ? a.x : a.x + (b.x - a.x) * (a.y - y) / (a.y - b.y);
  }
  const n = rama.length; if (n < 2) return rama[0].x;
  const a = rama[n - 2], b = rama[n - 1]; return b.x + (b.x - a.x) * (b.y - y) / Math.max(1e-6, a.y - b.y);
}

// Sección de viruta sin deformar por rodajas horizontales: [y, x filo, x superficie anterior]
export function seccion(T, p, av) {
  const pf = perfilFilo(T), y0 = T.yMax - p, N = 26, s = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = y0 + p * (1 - (1 - t) ** 2);           // más rodajas cerca de la punta
    const xl = xEn(pf, y, -1), xs = xEn(pf, y, 1);
    s.push([y, xl, Math.max(xl, Math.min(xl + av, xs))]);
  }
  return s;
}

const malla = (pos, idx, mat) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
};
export const matV = (color, op = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide, transparent: op < 1, opacity: op, depthWrite: op === 1, ...extra });

// Capa que todavía no llegó al filo: se barre alrededor del eje de la pieza con el paso de la hélice del avance
export function capaSinDeformar(sec, mc, yAx, av, opts = {}) {
  const th1 = opts.th1 ?? 1.25, NT = 34, ctg = 1 / Math.tan(mc.phi * D2R), o1 = mc.o1;
  const pos = [], idx = [], M = sec.length;
  const fila = j => {
    for (const [y, xl, xr] of sec) for (const x of [xl, xr]) {
      const r = yAx - y, n = (x - xl) * o1.x;                   // espesor medido normal al filo
      const th0 = Math.max(0, n) * ctg / r, th = th0 + (th1 - th0) * j / NT;
      pos.push(x - av * th / (2 * Math.PI), yAx - r * Math.cos(th), r * Math.sin(th));
    }
  };
  for (let j = 0; j <= NT; j++) fila(j);
  const W = 2 * M, q = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j < NT; j++) for (let i = 0; i + 1 < M; i++) {
    const A = j * W + 2 * i, B = A + 2, C = B + W, D = A + W;
    q(A, B, C, D); q(A + 1, D + 1, C + 1, B + 1);
    if (i === 0) q(A, D, D + 1, A + 1);
  }
  for (const j of [0, NT]) for (let i = 0; i + 1 < M; i++) { const A = j * W + 2 * i; q(A, A + 1, A + 3, A + 2); }
  return malla(pos, idx, matV(0xf08a3c, opts.op ?? 0.9, { emissive: 0x3a1500 }));
}

// Plano de cizalladura: del filo a la superficie libre de la capa
export function planoCizalla(T, sec, mc) {
  const ctg = 1 / Math.tan(mc.phi * D2R), pos = [], idx = [];
  sec.forEach(([y, xl, xr], i) => {
    const z = zCara(T, xl, y);
    pos.push(xl, y, z, xr, y, z + (xr - xl) * mc.o1.x * ctg);
    if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  });
  const m = malla(pos, idx, new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthTest: false }));
  m.renderOrder = 8; return m;
}
export const zCara = (T, x, y) => -(T.nR.x * x + T.nR.y * y) / T.nR.z;

// Radio de enrollamiento. Con rompevirutas de escalón: R = L²/2H + H/2 (predicción de la clase, Boothroyd). Sin él, tendencia
// cualitativa: γ grande ⇒ la viruta se curva menos (diap. 14), γ negativo ⇒ se cierra.
export function radioViruta(T, prm, mc, hc) {
  const libre = Math.max(3.4, 5.6 + 0.16 * T.meas.gamma);
  if (T.p.rompe) {
    const L = Math.max(0.8, (T.p.rLn ?? 3) - 2 * mc.h), H = T.p.rDn ?? 0.5;
    return Math.max(hc * 1.5, Math.min(0.75 * libre, L * L / (2 * H) + H / 2));
  }
  return Math.max(libre, hc * 2.2);
}

export function virutaSalida(T, prm, sec, mc, E) {
  const { e, u, n } = mc.ref, forma = formaViruta(T, prm);
  // Estaciones a lo ancho: para cada posición a lo largo del filo, punto de arranque sobre la cara y espesor
  const poli = [...sec.map(s => [s[1], s[0]]), ...sec.slice().reverse().map(s => [s[2], s[0]])]
    .map(([x, y]) => [x * T.d1h.x + y * T.d1h.y, x * mc.o1.x + y * mc.o1.y]);
  const es = poli.map(q => q[0]), eMin = Math.min(...es), eMax = Math.max(...es), NS = 16, est = [];
  for (let i = 0; i <= NS; i++) {
    const ee = eMin + (eMax - eMin) * (0.002 + 0.996 * i / NS); let lo = 1e9, hi = -1e9;
    for (let k = 0; k < poli.length; k++) {
      const A = poli[k], B = poli[(k + 1) % poli.length];
      if ((A[0] - ee) * (B[0] - ee) <= 0 && Math.abs(A[0] - B[0]) > 1e-12) { const v = A[1] + (B[1] - A[1]) * (ee - A[0]) / (B[0] - A[0]); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    }
    if (hi < lo) continue;
    const x = ee * T.d1h.x + lo * mc.o1.x, y = ee * T.d1h.y + lo * mc.o1.y;
    est.push({ P: V(x, y, zCara(T, x, y)), t: Math.max(0.004, (hi - lo) / mc.rc), w: (ee - eMin) / Math.max(1e-6, eMax - eMin) });
  }
  const b = eMax - eMin, hc = Math.max(...est.map(s => s.t)), R0 = radioViruta(T, prm, mc, hc);
  const lc = Math.min(R0 * 0.6, Math.max(0.6, 1.6 * hc));                       // longitud de contacto con la cara
  const deriva = Math.tan(T.meas.lambda * D2R), paso = Math.abs(deriva) * 2 * Math.PI * R0;
  const aprieta = Math.max(0, 1 - paso / (1.1 * b));                            // espiral si no hay hélice
  const cono = forma.id === 'discontinua' ? 0 : 0.3 * Math.max(-0.2, Math.cos(T.meas.kappa * D2R));
  const vueltas = { espiral: 1.7, helice: 2.6, arqueada: 1.55, discontinua: 0.42 }[forma.id];
  // línea media por integración de la curvatura
  const ds = 0.12, cam = [{ d: 0, h: 0, psi: 0, l: 0 }]; let psi = 0, s = 0;
  while (psi < vueltas * 2 * Math.PI && cam.length < 900) {
    const c = cam[cam.length - 1];
    const R = Math.max(hc * 1.25, R0 - aprieta * 1.35 * hc * psi / (2 * Math.PI));
    if (s > lc) psi += ds / R;
    cam.push({ d: c.d + Math.cos(psi) * ds, h: c.h + Math.sin(psi) * ds, psi, l: c.l + deriva * ds }); s += ds;
  }
  const Ltot = s;
  const en = q => { const x = Math.max(0, Math.min(cam.length - 1.001, q / ds)), i = Math.floor(x), f = x - i, A = cam[i], B = cam[i + 1]; return { d: A.d + (B.d - A.d) * f, h: A.h + (B.h - A.h) * f, psi: A.psi + (B.psi - A.psi) * f, l: A.l + (B.l - A.l) * f }; };
  const cg = 1 / Math.tan(mc.phi * D2R), g = T.meas.gamma * D2R, s0k = mc.rc * (Math.cos(g) - cg * Math.sin(g));   // corrimiento del arranque de la cara libre
  // tramos (la viruta se corta en pedazos si es arqueada o discontinua)
  const largo = forma.id === 'arqueada' ? 1.5 * Math.PI * R0 : forma.id === 'discontinua' ? Math.max(0.55, 1.5 * hc) : 1e9;
  const tramos = []; for (let q = largo < 1e8 ? -largo : 0; q < Ltot - 0.2; q += largo) tramos.push([q, Math.min(Ltot, q + largo * (forma.id === 'arqueada' ? 0.9 : 0.72)), largo < 1e8]);
  const lam = Math.max(0.35, 0.9 * hc);                                         // paso de las láminas de cizalladura
  const g3 = new THREE.Group(), partes = [];
  const punto = (st, q, top, fase, out) => {
    const sq = top ? q + s0k * st.t * Math.max(0, 1 - q / (2.2 * hc)) : q;
    const c = en(Math.max(0, sq)), fr = Math.max(0, sq < 0 ? sq : 0), k = 1 + cono * (st.w - 0.3) * Math.min(1, q / (3 * lc));
    let t = 0;
    if (top) { const z = ((q + fase) / lam) % 1; t = st.t * (1 - 0.2 * z * Math.min(1, q / hc)); }
    const cp = Math.cos(c.psi), sp = Math.sin(c.psi), D = c.d * k + fr - sp * t, H = c.h * k + cp * t + 0.015, L = c.l;
    out.push(st.P.x + u.x * D + n.x * H + e.x * L, st.P.y + u.y * D + n.y * H + e.y * L, st.P.z + u.z * D + n.z * H + e.z * L);
  };
  const col = 0xe9a15b, azul = 0x8fa3b8;
  tramos.forEach(([q0, q1, partida]) => {
    const NL = Math.max(3, Math.min(150, Math.ceil((q1 - q0) / Math.min(0.2, lam / 3)))), M = est.length, W = 2 * M, idx = [], colr = [];
    const q4 = (a, b2, c, d) => idx.push(a, b2, c, a, c, d);
    for (let j = 0; j < NL; j++) for (let i = 0; i + 1 < M; i++) {
      const A = j * W + 2 * i, B = A + 2, C = B + W, D = A + W;
      q4(A, D, C, B); q4(A + 1, B + 1, C + 1, D + 1);
      if (i === 0) q4(A, A + 1, D + 1, D); if (i + 2 === M) q4(B, C, C + 1, B + 1);
    }
    for (const j of [0, NL]) for (let i = 0; i + 1 < M; i++) { const A = j * W + 2 * i; q4(A, A + 2, A + 3, A + 1); }
    const C1 = new THREE.Color(col), C2 = new THREE.Color(azul);
    for (let j = 0; j <= NL; j++) for (let i = 0; i < M; i++) { const f = Math.min(1, (q0 + (q1 - q0) * j / NL) / (Ltot * 0.9)) * 0.55, c = C1.clone().lerp(C2, f); colr.push(c.r * 0.92, c.g * 0.86, c.b * 0.8, c.r, c.g, c.b); }
    const mesh = malla(new Float32Array((NL + 1) * W * 3), idx, matV(0xffffff, 1, { vertexColors: true, flatShading: true, roughness: 0.42, metalness: 0.35 }));
    mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    mesh.userData.labels = ['viruta']; mesh.geometry.clearGroups(); mesh.geometry.addGroup(0, Infinity, 0); mesh.material = [mesh.material]; mesh.frustumCulled = false;
    const act = fase => {
      const out = [], corre = partida ? fase % largo : 0;
      for (let j = 0; j <= NL; j++) { const q = Math.min(Ltot, Math.max(0, q0 + corre + (q1 - q0) * j / NL)); for (const st of est) { punto(st, q, false, 0, out); punto(st, q, true, partida ? 0 : lam * 1000 - (fase % lam), out); } }
      const at = mesh.geometry.attributes.position; at.array.set(out); at.needsUpdate = true;
    };
    act(0); mesh.geometry.computeVertexNormals(); g3.add(mesh); partes.push({ mesh, act });
  });
  const med = est[Math.floor(est.length * 0.55)], cM = en(Ltot * 0.35);
  const centro = med.P.clone().addScaledVector(u, cM.d).addScaledVector(n, cM.h).addScaledVector(e, cM.l);
  // corte de la viruta por el plano de la sección A-A (perpendicular al filo)
  const corte = () => {
    const st = med, pos = [], idx = [], fin = forma.id === 'discontinua' ? largo * 0.84 : Math.min(Ltot, 2 * Math.PI * R0 * 1.1), N = 90;
    for (let i = 0; i <= N; i++) { const o = []; punto(st, fin * i / N, false, 0, o); punto(st, fin * i / N, true, 0, o); const a = V(o[0], o[1], o[2]), b = V(o[3], o[4], o[5]); for (const w of [a, b]) { w.addScaledVector(T.d1h, -V().subVectors(w, st.P).dot(T.d1h)); pos.push(w.x, w.y, w.z); } if (i) { const k = 2 * i - 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    return malla(pos, idx, new THREE.MeshBasicMaterial({ color: 0xf3b87a, side: THREE.DoubleSide }));
  };
  const maxH = Math.max(...cam.map(c => c.h));
  const arriba = med.P.clone().addScaledVector(u, R0 * 0.3).addScaledVector(n, maxH + 0.8).addScaledVector(e, cam[cam.length - 1].l * 0.4);
  return { corte, grupo: g3, meshes: partes.map(q => q.mesh), forma, R0, hcDib: hc, centro, arriba, med, anim: fase => partes.forEach(q => q.act(fase)) , E };
}
