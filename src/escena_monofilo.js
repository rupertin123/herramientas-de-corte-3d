// Escena: herramienta monofilo (sólida HSS o con inserto soldado) con planos, filos y ángulos de la cátedra.
import * as THREE from 'three';
import { V, D2R, R2D, section, hull2, polyhedron } from './geom.js';
import { buildMonofilo } from './monofilo.js';
import { COL, meshFromPoly, tube, polyline, angleArc, label3d, planeQuad, arrow, etiquetaGuia } from './draw3d.js';
import { mecanica, formaViruta, PS } from './corte.js';
import { perfilFilo, xEn, seccion, capaSinDeformar, planoCizalla, virutaSalida, zCara } from './viruta.js';
import { flecha3, cota } from './dibujo_tp.js';

const f1 = x => ((Math.round(x * 10) / 10) + 0).toLocaleString('es-AR');

// Superficie de revolución con paso de hélice: perfil [[x, r]...], corrida −paso·θ/2π (el avance de la herramienta)
export function revHelice(perfil, yAx, paso, mat, lab, th0 = 0, th1 = 2 * Math.PI, NT = 96) {
  const M = perfil.length, pos = [], idx = [];
  for (let j = 0; j <= NT; j++) {
    const th = th0 + (th1 - th0) * j / NT, dx = -paso * th / (2 * Math.PI), c = Math.cos(th), s = Math.sin(th);
    for (const [x, r, fijo] of perfil) pos.push(x + (fijo ? 0 : dx), yAx - r * c, r * s);
  }
  for (let j = 0; j < NT; j++) for (let i = 0; i + 1 < M; i++) { const A = j * M + i; idx.push(A, A + 1, A + M + 1, A, A + M + 1, A + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.addGroup(0, Infinity, 0); const m = new THREE.Mesh(g, [mat]); m.userData.labels = [lab]; return m;
}

// Pieza cilíndrica con eje X. La superficie de corte es una hélice de paso a: por eso el avance se ve como un escalón en el
// filo y como surcos en la superficie mecanizada (av = avance dibujado = a × ampliación).
export function pieza(T, prm, capas, av = 0.9) {
  const g = new THREE.Group();
  const Rm = prm.Rm ?? 13, p = prm.p ?? 3, yAx = T.yMax + Rm, L = 26;
  const pf = perfilFilo(T), xTip = T.tipReal.x, y0 = T.yMax - p, xE = xEn(pf, y0, -1);
  const op = capas.piezaTransl ? 0.38 : 1, hlist = capas.resaltar || [];
  const mk = (col, lab) => {
    const on = hlist.includes(lab), o = hlist.length && !on ? Math.min(op, 0.22) : (on ? Math.max(op, 0.75) : op);
    return new THREE.MeshStandardMaterial({ color: col, emissive: on ? 0x6a2a00 : 0, transparent: o < 1, opacity: o, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.15, depthWrite: o === 1 });
  };
  // superficie de corte: huella del filo a una vuelta (a la altura del filo está corrida +a)
  const corte = []; for (let i = 0; i <= 30; i++) { const t = i / 30, y = y0 + p * (1 - (1 - t) ** 2); corte.push([Math.max(xEn(pf, y, -1), -1e9) + av, yAx - y]); }
  // superficie mecanizada: surcos que deja la punta en cada vuelta (dependen de a, R, κ y κ')
  const mec = [], fx = x => {                                   // altura y del filo en la abscisa x (lado secundario y punta)
    let m = -1e9; for (let i = 0; i + 1 < pf.length; i++) { const A = pf[i], B = pf[i + 1]; const lo = Math.min(A.x, B.x), hi = Math.max(A.x, B.x); if (x >= lo - 1e-9 && x <= hi + 1e-9 && hi > lo) m = Math.max(m, A.y + (B.y - A.y) * (x - A.x) / (B.x - A.x)); }
    return m;
  };
  const nS = av > 0.14 ? Math.min(40, Math.floor(16 / av)) : 0, xr0 = xTip + av;
  if (nS) {
    const K = 8;
    for (let k = 0; k < nS; k++) for (let i = 0; i < K; i++) { const d = av * i / K; mec.push([xr0 + k * av + d, yAx - Math.max(fx(xTip + d), fx(xTip + d - av))]); }
    const xf = xr0 + nS * av; mec.push([xf, Rm]); if (xf < xTip + L) mec.push([xTip + L, Rm]);
  } else mec.push([xr0, Rm], [xTip + L, Rm]);
  const xFin = mec[mec.length - 1][0];
  const cut = revHelice(corte, yAx, av, mk(0xe8a06a, 'sup_corte'), 'sup_corte');
  const machined = revHelice([...mec.slice(0, -1), [xFin, mec[mec.length - 1][1], 1], [xFin, 0.01, 1]], yAx, av, mk(0x9fc3df, 'sup_mecanizada'), 'sup_mecanizada');
  const uncut = revHelice([[xE + av, Rm + p], [xE - L, Rm + p, 1], [xE - L, 0.01, 1]], yAx, av, mk(0xb9b9b0, 'sup_trabajo'), 'sup_trabajo');
  g.userData.meshes = [machined, uncut, cut]; g.add(machined, uncut, cut);
  if (capas.etiquetas) {
    g.add(etiquetaGuia('Superficie mecanizada<br><small>(trabajada)</small>', V(xTip + L * 0.6, yAx, Rm), V(0.2, 0, 1), 7, 0x2d6a9f, 'sup'));
    g.add(etiquetaGuia('Superficie de trabajo<br><small>(a mecanizar)</small>', V(xE - L * 0.6, yAx, Rm + p), V(-0.2, 0, 1), 7, 0x6b6b60, 'sup'));
    const ang = 1.75, rr = Rm + p * 0.5;
    g.add(etiquetaGuia('Superficie de corte', V((xTip + xE) / 2, yAx - rr * Math.cos(ang), rr * Math.sin(ang)), V(-0.1, -0.2, 1), 8, 0xb5611d, 'sup'));
  }
  g.add(polyline([V(xE - L - 6, yAx, 0), V(xTip + L + 6, yAx, 0)], 0x555555, { dashed: true, dash: 3, gap: 1.5 }));
  // marcas de giro (para la animación)
  const marcas = new THREE.Group();
  for (let i = 0; i < 3; i++) { const th = i * 2 * Math.PI / 3, r = Rm + p + 0.05; marcas.add(polyline([V(xE - L, -r * Math.cos(th), r * Math.sin(th)), V(xE - 0.5, -r * Math.cos(th), r * Math.sin(th))], 0x6b6b60, { opacity: 0.8 })); marcas.add(polyline([V(xE - L, 0, 0), V(xE - L, -r * Math.cos(th), r * Math.sin(th))], 0x6b6b60)); }
  marcas.position.y = yAx; g.add(marcas);
  Object.assign(g.userData, { yAx, Rm, p, xTip, xEnd: xE, marcas });
  return g;
}

export function construirMonofilo(prm, capas, builder = buildMonofilo) {
  const T = builder(prm);
  const root = new THREE.Group();
  const meshes = [];
  // Cuerpos
  for (const b of T.bodies) {
    const opts = {};
    if (!capas.superficies) opts.uniform = 0xb0b4ba;
    if (b.role === 'inserto') { opts.uniform = capas.superficies ? undefined : 0x5a5f66; opts.metal = 0.15; }
    if (b.role === 'cuerpo' || b.role === 'mango') { opts.uniform = b.role === 'mango' ? 0xa9adb3 : 0x9aa0a6; }
    if (b.role === 'herramienta' && capas.superficies) opts.uniform = undefined;
    if (b.role === 'inserto' && capas.superficies) { opts.uniform = 0x5a5f66; opts.keepFaces = true; }
    if (b.role === 'inserto_m') { opts.uniform = 0x5a5f66; opts.keepFaces = !!capas.superficies; opts.metal = 0.2; }
    if (b.role === 'asiento') { opts.uniform = 0x34383d; }
    if (capas.htaTransl) opts.opacity = 0.45;
    opts.highlight = (capas.resaltar || []).filter(l => !l.startsWith('sup_'));
    if ((capas.resaltar || []).length && !opts.highlight.length) opts.highlight = ['__ninguna__'];
    const m = meshFromPoly(b.P, opts);
    m.userData.mesh.userData.role = b.role;
    root.add(m); meshes.push(m.userData.mesh);
  }
  // Filos
  if (capas.filos) {
    const r = 0.13;
    T.edges.main.forEach(([a, b]) => root.add(tube(a, b, r, COL.filoP)));
    T.edges.sec.forEach(([a, b]) => root.add(tube(a, b, r, COL.filoS)));
    T.edges.nose.forEach(([a, b]) => root.add(tube(a, b, r, COL.filoPunta)));
    T.edges.flat.forEach(([a, b]) => root.add(tube(a, b, r, COL.plano_punta)));
    if (capas.etiquetas) {
      const mid = s => s[0].clone().lerp(s[1], 0.55);
      if (T.edges.main[0]) root.add(label3d('Filo principal', T.edges.main[0][0].clone().lerp(T.edges.main[0][1], 0.5).add(V(-1.5, -1.5, -2.5)), COL.filoP, 'filo'));
      if (T.edges.sec[0]) root.add(label3d('Filo secundario', mid(T.edges.sec[0]).add(V(1.0, 0.8, 1.2)), COL.filoS, 'filo'));
      if (!capas.nombresSup && T.edges.nose.length && T.p.R > 0.01) root.add(label3d('Punta (R)', T.tipReal.clone().add(V(2.2, 1.2, 2.6)), COL.filoPunta, 'filo'));
    }
  }
  // Nombres de las superficies de la herramienta (con línea guía)
  if (capas.nombresSup) {
    const cara = lab => T.head.faces.filter(f => f.label === lab);
    const cen = f => { const c = V(); f.idx.forEach(i => c.add(T.head.verts[i])); return c.divideScalar(f.idx.length); };
    const ancla = (lab, cerca) => {
      const fs = cara(lab); if (!fs.length) return null;
      // punto de la cara entre su centroide y el punto "cerca" (para quedar junto a la punta)
      const f = fs[Math.floor(fs.length / 2)]; const c = cen(f);
      if (!cerca) return { p: c, n: f.n };
      const q = c.clone().lerp(cerca, 0.55); const d = f.n.dot(q) - f.plane.d; q.addScaledVector(f.n, -d);
      return { p: q, n: f.n };
    };
    const items = [
      ['desprendimiento', 'Superficie de desprendimiento<br><small>(cara)</small>', T.Q.clone().add(T.o1.clone().multiplyScalar(4)), V(0.2, -0.3, 1), 9],
      ['incidencia_p', 'Superficie de incidencia<br><small>(flanco principal)</small>', T.Q.clone().add(V(0, 0, -6)), null, 11],
      ['incidencia_s', 'Superficie de incidencia secundaria<br><small>(flanco secundario)</small>', T.Qb.clone().add(V(0, 0, -5)), T.m2.clone().add(V(0.9, -0.2, -0.5)), 14],
      ['punta', 'Radio de punta', T.tipReal, V(0.6, 0.2, 0.6), 6],
      ['plano_punta', 'Plano de punta', T.tipReal, V(0.7, 0.4, 0.4), 6],
    ];
    for (const [lab, txt, cerca, dir, dist] of items) {
      const a = ancla(lab, cerca); if (!a) continue;
      const d = dir || a.n.clone().add(V(0, 0, -0.3));
      root.add(etiquetaGuia(txt, a.p, d, dist, COL[lab], 'cara'));
    }
  }
  // Pieza
  let P = null;
  const av = (prm.a ?? 0.3) * (prm.ampl ?? 3);                 // avance dibujado (ampliado para que se vea)
  if (capas.pieza) { P = pieza(T, prm, capas, av); root.add(P); meshes.push(...P.userData.meshes); }

  const nDef = T.d1h.clone();          // normal del plano de definición
  const Q = T.Q, Qb = T.Qb;
  const o1 = T.o1, o2 = T.m2.clone().negate();
  const tr = V().crossVectors(nDef, T.head.faces.find(f => f.label === 'desprendimiento').n).normalize(); if (tr.dot(o1) < 0) tr.negate();
  const fp = T.head.faces.find(f => f.label === 'incidencia_p');
  const sp = V().crossVectors(nDef, fp.n).normalize(); if (sp.z > 0) sp.negate();
  const fs = T.head.faces.find(f => f.label === 'incidencia_s');
  const s2 = fs ? V().crossVectors(T.d2h, fs.n).normalize() : null; if (s2 && s2.z > 0) s2.negate();
  const eMain = V().crossVectors(T.head.faces.find(f => f.label === 'desprendimiento').n, fp.n).normalize(); if (eMain.dot(T.d1h) < 0) eMain.negate();

  // Planos de la cátedra
  const S = 16;
  if (capas.planoRef) root.add(planeQuad(T.tip.clone(), V(1, 0, 0), V(0, 1, 0), S * 1.6, S * 1.4, COL.planoRef, 'Plano de referencia (3)', { offset: [-2, -4], labelPos: V(-14, -13, 0) }));
  if (capas.planoFilo) root.add(planeQuad(Q.clone(), T.d1h.clone(), V(0, 0, 1), S * 1.4, S, COL.planoFilo, 'Plano de filo (2)', { offset: [0, -2], labelPos: Q.clone().add(T.d1h.clone().multiplyScalar(8)).add(V(0, 0, -9)) }));
  if (capas.planoDef) root.add(planeQuad(Q.clone(), o1.clone(), V(0, 0, 1), S * 1.2, S, COL.planoDef, 'Plano de definición (1)<br><small>sección A-A</small>', { offset: [2, -2], labelPos: Q.clone().add(o1.clone().multiplyScalar(10)).add(V(0, 0, 6.5)) }));
  if (capas.planoB && fs) root.add(planeQuad(Qb.clone(), o2.clone(), V(0, 0, 1), S * 0.8, S * 0.7, COL.planoB, 'Sección B-B (⟂ filo secundario)', { offset: [1, -1] }));

  // Ángulos
  const A = capas.angulos;
  const val = T.meas;
  const conA = A.alpha || A.beta || A.gamma;
  if (conA) {
    // trazas en el plano de definición: plano de referencia (horizontal) y superficie de corte / plano de filo (vertical)
    if (A.gamma) root.add(polyline([Q.clone(), Q.clone().add(o1.clone().multiplyScalar(9))], COL.planoRef, { dashed: true, depthTest: false }));
    if (A.alpha) {
      root.add(polyline([Q.clone().add(V(0, 0, 2)), Q.clone().add(V(0, 0, -10))], 0xb5611d, { depthTest: false, renderOrder: 6 }));
      if (capas.refPieza) root.add(label3d('traza de la superficie de corte<br><small>(= plano de filo)</small>', Q.clone().add(V(0, 0, -12)).add(o1.clone().multiplyScalar(-5)), 0xb5611d, 'mini'));
    }
    if (A.gamma) {
      const neg = val.gamma < -0.05, cG = neg ? 0x9d174d : 0xd97706;
      root.add(angleArc(Q, o1, tr, neg ? 8 : 4.6, cG, `γ = ${f1(val.gamma)}°${neg ? ' <small>(negativo: la cara sube)</small>' : ''}`, { normal: nDef, labelK: neg ? 1.25 : 1.45 }));
    }
    if (A.beta) root.add(angleArc(Q, tr, sp, 2.8, 0x0f766e, `β = ${f1(val.beta)}°`, { normal: nDef }));
    if (A.alpha) root.add(angleArc(Q, V(0, 0, -1), sp, 6.2, 0x1d4ed8, `α = ${f1(val.alpha)}°`, { normal: nDef, labelK: 1.25 }));
    for (const P of (T.head.partes || [T.head])) {
      const sec = section(P, nDef, Q);
      if (sec.length > 2) root.add(polyline([...sec, sec[0]], COL.planoDef, { depthTest: false, renderOrder: 6 }));
    }
  }
  if (A.kappa || A.kappa2 || A.eps) {
    const z0 = 0.05, tp = V(0, 0, z0);
    if (capas.refPieza) {
      // generatriz real de la superficie trabajada (sobre la pieza, a la altura del eje) y su paralela por la punta teórica
      root.add(polyline([V(-16, T.yMax, z0), V(16, T.yMax, z0)], 0x2d6a9f, { depthTest: false, renderOrder: 6 }));
      root.add(label3d('generatriz de la superficie trabajada', V(13, T.yMax + 1.2, z0), 0x2d6a9f, 'mini'));
    }
    root.add(polyline([V(-14, 0, z0), V(10, 0, z0)], 0x333333, { dashed: true, depthTest: false }));
    // prolongación de los filos hasta la punta teórica (si hay radio)
    if (T.p.R > 0.01 || T.p.planoPunta) {
      root.add(polyline([tp, tp.clone().add(T.d1h.clone().multiplyScalar(6))], COL.filoP, { dashed: true, depthTest: false, dash: 0.5, gap: 0.4 }));
      root.add(polyline([tp, tp.clone().add(T.d2h.clone().multiplyScalar(6))], COL.filoS, { dashed: true, depthTest: false, dash: 0.5, gap: 0.4 }));
    }
    if (A.kappa) root.add(angleArc(tp, V(-1, 0, 0), T.d1h, 5.5, 0xb91c1c, `κ = ${f1(val.kappa)}°`, { normal: V(0, 0, 1) }));
    if (A.kappa2) root.add(angleArc(tp, V(1, 0, 0), T.d2h, 5.5, 0x15803d, `κ' = ${f1(val.kappa2)}°`, { normal: V(0, 0, 1) }));
    if (A.eps) root.add(angleArc(tp, T.d1h, T.d2h, 3.0, 0x7c3aed, `ε = ${f1(val.eps)}°`, { normal: V(0, 0, 1) }));
  }
  if (A.lambda) {
    const c = T.tip.clone();
    root.add(polyline([c, c.clone().add(T.d1h.clone().multiplyScalar(12))], COL.planoRef, { dashed: true, depthTest: false }));
    root.add(angleArc(c, T.d1h, eMain, 10, 0xbe185d, `λ = ${f1(val.lambda)}°`, { normal: V().crossVectors(T.d1h, V(0, 0, 1)) }));
  }
  if (A.alpha2 && fs) {
    root.add(polyline([Qb.clone().add(V(0, 0, 1.5)), Qb.clone().add(V(0, 0, -8))], 0x2d6a9f, { depthTest: false, renderOrder: 6 }));
    if (capas.refPieza) root.add(label3d('plano ⟂ al de referencia por el filo secundario<br><small>(≈ superficie trabajada)</small>', Qb.clone().add(V(1, 0, -9.5)), 0x2d6a9f, 'mini'));
    root.add(angleArc(Qb, V(0, 0, -1), s2, 5.5, 0x0e7490, `α' = ${f1(val.alpha2)}°`, { normal: T.d2h, labelK: 1.3 }));
    const sec = section(T.head, T.d2h, Qb);
    if (sec.length > 2) root.add(polyline([...sec, sec[0]], COL.planoB, { depthTest: false, renderOrder: 6 }));
  }
  // Movimientos
  if (capas.movimientos) {
    const tp = T.tipReal.clone();
    const vc = arrow(tp.clone().add(V(0.6, 0.3, 14)), V(0, 0, -1), 9, 0xc2410c, '');
    vc.add(label3d('v<sub>c</sub> (dirección de corte)', tp.clone().add(V(0.6, 0.3, 15.5)), 0xc2410c, 'flecha'));
    root.add(vc);
    root.add(arrow(V(14, -12, 0), V(-1, 0, 0), 8, 0x1d4ed8, 'a (avance)'));
    root.add(arrow(V(-17, -9, 0), V(0, 1, 0), 6, 0x047857, 'p (profundidad)'));
  }
  // Viruta, sección sin deformar, cizalladura y fuerzas
  const mc = mecanica(T, prm); mc.o1 = T.o1;
  const p = prm.p ?? 3, E = prm.ampl ?? 3, yAx = T.yMax + (prm.Rm ?? 13);
  const sec = seccion(T, p, av), med = sec[Math.floor(sec.length * 0.38)];
  const medP = V((med[1] + med[2]) / 2, med[0], 0), medF = V(med[1], med[0], zCara(T, med[1], med[0]));
  const animar = [];
  let vir = null;
  if (capas.viruta) {
    const capa = capaSinDeformar(sec, mc, yAx, av); root.add(capa);
    vir = virutaSalida(T, prm, sec, mc, E); root.add(vir.grupo); meshes.push(...vir.meshes);
    animar.push(d => vir.anim(d * mc.rc));                      // la viruta sale más lenta que vc: v viruta = vc · r
    if (capas.etiquetas) root.add(etiquetaGuia(`<b>${vir.forma.nombre}</b><br><small>${vir.forma.por}</small>`, vir.centro, V(0.25, -0.5, 1), 9, 0x9a4a12, 'sup'));
  }
  if (P) animar.push(d => { P.userData.marcas.rotation.x = d / (P.userData.Rm + p); });
  if (capas.cizalla) {
    root.add(planoCizalla(T, sec, mc));
    root.add(etiquetaGuia(`plano de cizalladura φ = ${f1(mc.phi)}°<br><small>viruta ${f1(1 / mc.rc)} veces más gruesa que la capa</small>`, medF.clone().add(V((med[2] - med[1]) * 0.6, 0, (med[2] - med[1]) * 0.6 * T.o1.x / Math.tan(mc.phi * D2R))), V(-1, -0.15, 0.75), 11, 0xb91c1c, 'mini'));
  }
  if (capas.seccion) {
    const zs = 0.02, cont = [...sec.map(q => V(q[1], q[0], zs)), ...sec.slice().reverse().map(q => V(q[2], q[0], zs))];
    root.add(areaPlana(cont, 0xfacc15, 0.75), polyline([...cont, cont[0]], 0x92400e, { depthTest: false, renderOrder: 9 }));
    const s0 = sec[0], k = val.kappa * D2R;
    root.add(cota(V(s0[1], s0[0], zs), V(s0[2], s0[0], zs), V(0, -1, 0), 1.6, `a = ${f2(prm.a ?? 0.3)} mm/v${E > 1 ? ` <small>(×${E})</small>` : ''}`, 0x1d4ed8));
    root.add(cota(V(Math.min(s0[1], T.tipReal.x) - 0.2, s0[0], zs), V(Math.min(s0[1], T.tipReal.x) - 0.2, T.yMax, zs), V(-1, 0, 0), 4.5, `p = ${f2(p)} mm`, 0x047857));
    void k; void medP;
    root.add(etiquetaGuia(`h = a·sen κ = ${f2(mc.h)} mm<br>b = p/sen κ = ${f2(mc.b)} mm`, V((med[1] + med[2]) / 2, med[0], zs), V(0.9, -0.75, 0.1), 8.5, 0x92400e, 'mini'));
  }
  if (capas.dirViruta) root.add(flecha3(medF.clone().addScaledVector(T.nR, 0.4), mc.flujo, 9, 0x6b21a8, 'salida de la viruta'));
  if (capas.fuerzas) dibujarFuerzas(root, capas.fuerzas, mc, medF.clone().addScaledVector(mc.flujo, 0.4));
  // Desgaste (clase 09, ISO 3685): franja de flanco VB sobre la sup. de incidencia y cráter sobre la de desprendimiento
  if (prm.desgaste && T.edges.main.length) {
    const D = desgasteDatos(prm, val);
    const E = D.exag;
    const ptsM = T.edges.main.flat(); const dT = q => q.distanceTo(T.tipReal);
    const near = ptsM.reduce((m, q) => dT(q) < dT(m) ? q : m), far = ptsM.reduce((m, q) => dT(q) > dT(m) ? q : m);
    const yCut = T.yMax - (prm.p ?? 3);
    const tEnd = Math.min(1, Math.max(0.05, (near.y - yCut) / Math.max(1e-6, near.y - far.y)));
    const eu = V().subVectors(far, near).normalize();
    const perp = (v) => { const r = v.clone().sub(eu.clone().multiplyScalar(v.dot(eu))); return r.normalize(); };
    const fl = perp(sp), rk = perp(tr);
    const strip = (pts, col, op) => {
      const g = new THREE.BufferGeometry(); const arr = [];
      for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; arr.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...b.toArray(), ...d.toArray(), ...c.toArray()); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthTest: true, polygonOffset: true, polygonOffsetFactor: -4 }));
      m.renderOrder = 7; return m;
    };
    const N = 40, P0 = near, len = near.distanceTo(far) * tEnd;
    const flk = [], cra = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, P = P0.clone().add(eu.clone().multiplyScalar(len * t));
      const w = D.ancho(t) * E;
      flk.push([P.clone().add(fl.clone().multiplyScalar(0.02)), P.clone().add(fl.clone().multiplyScalar(w + 0.02))]);
      if (t > 0.12 && t < 0.92) cra.push([P.clone().add(rk.clone().multiplyScalar(D.KF * E)).add(T.nR.clone().multiplyScalar(0.03)), P.clone().add(rk.clone().multiplyScalar(D.KB * E)).add(T.nR.clone().multiplyScalar(0.03))]);
    }
    root.add(strip(flk, 0xe4e4e7, 0.95)); root.add(strip(cra, 0x7c2d12, 0.75));
    const pm = P0.clone().add(eu.clone().multiplyScalar(len * 0.5));
    root.add(label3d(`Desgaste de flanco V<sub>B</sub> = ${f2(D.VB)} mm<br><small>(sobre la sup. de incidencia · ×${E})</small>`, pm.clone().add(fl.clone().multiplyScalar(D.VB * E + 3)).add(V(0, -2, 0)), 0x3f3f46, 'mini'));
    root.add(label3d(`Cráter K<sub>T</sub> = ${f2(D.KT)} mm<br><small>(sobre la sup. de desprendimiento)</small>`, pm.clone().add(rk.clone().multiplyScalar(D.KB * E + 2.5)).add(V(0, 0, 2)), 0x7c2d12, 'mini'));
  }
  if (capas.corteAA) cortarAA(root, T, capas, { vir, sec, med, medF: vir ? vir.med.P.clone() : medF, yAx, av, p, mc });
  return { root, T, meshes, pieza: P, mc, vir, Pc: medF, anim: d => animar.forEach(f => f(d)), vecs: { tr, sp, s2, eMain, o1, o2, nDef } };
}

// Corte del modelo por el plano de definición (A-A), a la altura del tramo de filo que trabaja
function cortarAA(root, T, capas, { vir, medF, yAx, av, p, mc }) {
  const n = T.d1h.clone(), o1 = T.o1, C = medF.clone(), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, C);
  root.traverse(o => { if (o.isMesh || o.isLine || o.isLineSegments) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.depthTest) m.clippingPlanes = [pl]; }); });
  const q = (t, z) => V(C.x + o1.x * t, C.y + o1.y * t, z), cap = (pts, col) => {
    const sh = new THREE.Shape(pts.map(w => new THREE.Vector2(w[0], w[1]))), g = new THREE.ShapeGeometry(sh), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const w = q(a.getX(i), a.getY(i)); a.setXYZ(i, w.x, w.y, w.z); }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); root.add(m);
    root.add(polyline([...pts, pts[0]].map(w => q(w[0], w[1])), 0x1f2937));
  };
  // herramienta (todas las partes convexas)
  for (const b of T.bodies) for (const P of (b.P.partes || [b.P])) { const sc = section(P, n, C); if (sc.length > 2) cap(sc.map(w => [V().subVectors(w, C).dot(o1), w.z]), b.role === 'mango' || b.role === 'asiento' ? 0x9aa1ab : 0xf6cf7a); }
  if (!capas.pieza) { if (vir) root.add(vir.corte()); return; }
  // pieza: superficie de corte vista en la sección (se curva por el radio de la pieza) y capa sin deformar
  const r0 = yAx - C.y, tz = z => (Math.sqrt(r0 * r0 + z * z) - r0) * -o1.y * -1, zs = [], hd = av * o1.x, ctg = 1 / Math.tan(mc.phi * D2R);
  const bor = z => -Math.abs(tz(z));
  for (let i = 0; i <= 24; i++) zs.push(-9 + 21 * i / 24);
  cap([...zs.map(z => [bor(z), z]), [-9, 12], [-9, -9]], 0xbcd3e6);
  const zc = C.z, up = []; for (let i = 0; i <= 12; i++) up.push(zc + (12 - zc) * i / 12);
  cap([...up.map(z => [bor(z), z]), ...up.slice().reverse().map(z => [bor(z) + hd, Math.max(z, zc + hd * ctg)])], 0xf39a55);
  if (vir) root.add(vir.corte());
  void p;
}

export function areaPlana(pts, color, op) {
  const sh = new THREE.Shape(pts.map(q => new THREE.Vector2(q.x, q.y))), g = new THREE.ShapeGeometry(sh);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthTest: false })); m.position.z = pts[0].z; m.renderOrder = 8; return m;
}

// Fuerzas SOBRE la herramienta. Escala lineal y fija (1 mm de flecha = 190 N) para poder comparar al mover los controles.
export const ESC_F = 1 / 190;
export const N0 = x => Math.round(x).toLocaleString('es-AR');
export function dibujarFuerzas(root, F, mc, P0, esc = ESC_F) {
  const L = f => Math.sign(f) * Math.max(0.8, Math.min(42, Math.abs(f) * esc));
  const f = (v, mod, col, txt) => { if (Math.abs(mod) > 3) root.add(flecha3(P0, v.clone().multiplyScalar(Math.sign(mod)), Math.abs(L(mod)), col, `${txt} = ${N0(mod)} N`)); };
  if (F.Fc) f(V(0, 0, -1), mc.Fc, 0xc2410c, 'F<sub>c</sub> corte');
  if (F.Fa) f(V(1, 0, 0), mc.Fa, 0x1d4ed8, 'F<sub>a</sub> avance');
  if (F.Fr) f(V(0, -1, 0), mc.Fr, 0x047857, 'F<sub>r</sub> penetración');
  if (F.R) {
    f(mc.R.clone().normalize(), mc.Rmod, 0x111827, '<b>R</b> resultante');
    const X = V(L(mc.Fa), 0, 0), Y = V(0, -L(mc.Fr), 0), Z = V(0, 0, -L(mc.Fc)), O = P0, s = (...v) => v.reduce((a, q) => a.add(q), O.clone());
    if (F.Fc && F.Fa && F.Fr) for (const l of [[s(X), s(X, Y), s(Y)], [s(Z), s(X, Z), s(X, Y, Z), s(Y, Z), s(Z)], [s(X), s(X, Z)], [s(Y), s(Y, Z)], [s(X, Y), s(X, Y, Z)]]) root.add(polyline(l, 0x6b7280, { dashed: true, depthTest: false, dash: 0.8, gap: 0.6 }));
  }
  if (F.N) f(mc.vN.clone().normalize(), mc.N, 0x7c3aed, 'N normal a la cara');
  if (F.F) f(mc.vF.clone().normalize(), mc.F, 0xbe185d, 'F fricción de la viruta');
}

export function tablaMecanica(mc) {
  const r = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  return `<table class="tabla"><tr><th colspan="2">Formación de la viruta (Merchant)</th></tr>
   ${r('φ = 45° + γ/2 − ρ/2', f1(mc.phi) + '°')}${r('φ según Lee–Shaffer = 45° + γ − ρ', f1(mc.phiLS) + '°')}
   ${r('relación de corte r = sen φ / cos(φ − γ)', f2(mc.rc))}${r('espesor de la viruta h / r', f2(mc.hc) + ' mm')}
   <tr><th colspan="2">Fuerzas sobre la herramienta (estimadas)</th></tr>
   ${r('p<sub>s</sub> (gráfico TP1, ' + PS[mc.grupo].n + ')', f1(mc.ps) + ' GJ/m³')}${r('F<sub>c</sub> corte (tangencial)', N0(mc.Fc) + ' N')}
   ${r('F<sub>a</sub> oposición al avance', N0(mc.Fa) + ' N')}${r('F<sub>r</sub> oposición a la penetración', N0(mc.Fr) + ' N')}
   <tr class="suma"><td>R resultante</td><td>${N0(mc.Rmod)} N</td></tr>
   ${r('N normal · F fricción en la cara', `${N0(mc.N)} · ${N0(mc.F)} N`)}</table>
   <details><summary>Cómo se calculan</summary><ul class="motivos"><li>F<sub>c</sub> = p<sub>s</sub>·a·p, con p<sub>s</sub> leído del gráfico del TP1 para el espesor h (efecto tamaño), y corregido por cotg φ (Merchant) respecto de γ = 10° y ρ = 30°.</li><li>La dirección sale de equilibrar la normal N y la fricción F = N·tg ρ sobre la cara real del sólido. Con λ = 0 da F<sub>t</sub> = F<sub>c</sub>·tg(ρ − γ), que se reparte en F<sub>a</sub> = F<sub>t</sub>·sen κ y F<sub>r</sub> = F<sub>t</sub>·cos κ: con κ = 90° y λ = 0°, F<sub>r</sub> = 0 (diap. 24).</li><li>Son valores para comparar tendencias, no para dimensionar. La diap. 24 llama F<sub>t</sub> a la fuerza cortante; acá es F<sub>c</sub>, como en la clase de mecánica del corte.</li></ul></details>`;
}

// Comparación antes → ahora al mover un control
export function comparar(a, b) {
  const fila = (n, x, y, u, d = 2) => { const dif = y - x, t = Math.abs(dif) < 0.004 * Math.max(1e-6, Math.abs(x)) + 1e-4; const g = v => (+v.toFixed(d)).toLocaleString('es-AR'); return `<tr class="${t ? 'igual' : dif > 0 ? 'sube' : 'baja'}"><td>${n}</td><td>${g(x)}</td><td>${g(y)} ${u}</td><td>${t ? '=' : dif > 0 ? '▲' : '▼'}</td></tr>`; };
  return `<table class="cmp"><tr><th></th><th>antes</th><th>ahora</th><th></th></tr>${fila('h espesor sin deformar', a.h, b.h, 'mm', 3)}${fila('b ancho', a.b, b.b, 'mm')}${fila('φ cizalladura', a.phi, b.phi, '°', 1)}${fila('espesor de viruta', a.hc, b.hc, 'mm', 3)}${fila('F<sub>c</sub> corte', a.Fc, b.Fc, 'N', 0)}${fila('F<sub>a</sub> avance', a.Fa, b.Fa, 'N', 0)}${fila('F<sub>r</sub> penetración', a.Fr, b.Fr, 'N', 0)}</table>`;
}


// Datos de desgaste (clase 09): NB desgaste radial ⇒ VB = NB·cotg α; zonas C (punta), B (uniforme), N (muesca)
export function desgasteDatos(prm, val) {
  const NB = prm.NB ?? 0.05, al = Math.max(1, val.alpha) * D2R, a = prm.a ?? 0.3;
  const VB = NB / Math.tan(al);
  const KB = 2.5 * a, KM = 0.6 * KB, KF = Math.max(0.02, 2 * KM - KB), KT = Math.min(0.06 + 0.3 * a, 0.25) * Math.min(1, NB / 0.1);
  // perfil a lo largo del filo (t = 0 punta … 1 profundidad de pasada): C en la punta, B uniforme, N muesca
  const ancho = t => VB * (1 + 0.3 * Math.exp(-((t / 0.09) ** 2)) + 0.6 * Math.exp(-(((t - 0.95) / 0.035) ** 2)));
  return { NB, VB, VBC: 1.3 * VB, VBN: 1.6 * VB, KB, KM, KF, KT, ancho, exag: prm.exag ?? 3 };
}

// Panel de datos con las relaciones de la cátedra
const f2 = x => (Math.round(x * 1000) / 1000).toLocaleString('es-AR');
export function infoMonofilo(res, prm) {
  const { T } = res; const m = T.meas;
  const a = prm.a ?? 0.3, p = prm.p ?? 3;
  const h = a * Math.sin(m.kappa * D2R), bb = p / Math.sin(m.kappa * D2R);
  const Rt = T.p.R > 0 ? (a * a) / (8 * T.p.R) * 1000 : null;
  return tablaMecanica(res.mc) + `
  <table class="tabla">
   <tr><th colspan="2">Medido sobre el sólido</th></tr>
   <tr><td>α incidencia</td><td>${f1(m.alpha)}°</td></tr>
   <tr><td>β filo</td><td>${f1(m.beta)}°</td></tr>
   <tr><td>γ desprendimiento</td><td>${f1(m.gamma)}°</td></tr>
   <tr class="suma"><td>α + β + γ</td><td>${f1(m.alpha + m.beta + m.gamma)}°</td></tr>
   <tr><td>λ inclinación</td><td>${f1(m.lambda)}°</td></tr>
   <tr><td>κ situación</td><td>${f1(m.kappa)}°</td></tr>
   <tr><td>ε punta</td><td>${f1(m.eps)}°</td></tr>
   <tr><td>κ' situación sec.</td><td>${f1(m.kappa2)}°</td></tr>
   <tr class="suma"><td>κ + ε + κ'</td><td>${f1(m.kappa + m.eps + m.kappa2)}°</td></tr>
   <tr><td>α' incidencia frontal</td><td>${f1(m.alpha2)}°</td></tr>
   <tr><td>R radio de punta</td><td>${f1(T.p.R)} mm</td></tr>
  </table>
  <table class="tabla">
   <tr><th colspan="2">Corte con a = ${a.toLocaleString('es-AR')} mm/v, p = ${p.toLocaleString('es-AR')} mm</th></tr>
   <tr><td>Sección S = a·p</td><td>${(a * p).toFixed(2).replace('.', ',')} mm²</td></tr>
   <tr><td>Espesor h = a·sen κ</td><td>${h.toFixed(3).replace('.', ',')} mm</td></tr>
   <tr><td>Ancho b = p / sen κ</td><td>${bb.toFixed(2).replace('.', ',')} mm</td></tr>
   ${Rt != null ? `<tr><td>Rug. máx = a²/(8R)</td><td>${Rt.toFixed(1).replace('.', ',')} µm</td></tr>` : ''}
   <tr><td>R HSS = mayor(4a, p/4)</td><td>${f1(Math.max(4 * a, p / 4))} mm</td></tr>
   <tr><td>R M. duro = mayor(2a, p/8)</td><td>${f1(Math.max(2 * a, p / 8))} mm</td></tr>
   ${prm.planoPunta ? (() => { const k1 = (prm.kappa1 ?? 5) * D2R, b1 = prm.bf ?? 1.2, ap1 = Math.min(p, b1 * Math.sin(k1)), S = a * p, S1 = a * ap1;
     return `<tr><th colspan="2">Plano de punta (TP3 ej. 3)</th></tr>
     <tr><td>e₂ = a·sen κ (filo principal)</td><td>${f2(a * Math.sin(m.kappa * D2R))} mm</td></tr>
     <tr><td>e₁ = a·sen κ₁ (plano de punta)</td><td>${f2(a * Math.sin(k1))} mm</td></tr>
     <tr><td>ap₁ = b·sen κ₁</td><td>${f2(ap1)} mm</td></tr>
     <tr><td>S = a·p · S₁ = a·ap₁</td><td>${f2(S)} · ${f2(S1)} mm²</td></tr>
     <tr><td>S₂ = S − S₁ · S₁/S</td><td>${f2(S - S1)} mm² · ${Math.round(100 * S1 / S)} %</td></tr>
     <tr><td>b recomendado (2a blandos … 3a duros)</td><td>${f2(2 * a)} … ${f2(3 * a)} mm</td></tr>`; })() : ''}
  </table>`;
}
