// Herramienta monofilo paramétrica (cuchilla de torno) definida con los ángulos de la cátedra.
// Todos los ángulos en grados. Unidades: mm.
import * as THREE from 'three';
import { V, D2R, R2D, hs, hsND, polyhedron, sharedEdges } from './geom.js';

export const DEF_MONOFILO = {
  alpha: 8, alpha2: 8, gamma: 14, lambda: 0, kappa: 60, kappa2: 15,
  R: 1.0, planoPunta: false, kappa1: 0, bf: 1.2,
  b: 20, h: 20, L: 110, Lh: 26,
  tipo: 'solida',            // 'solida' | 'soldada'
  tIns: 5, LIns: 13,          // inserto soldado: espesor y largo
  mano: 'derecha',
};

const Z = V(0, 0, 1);

// Construye la herramienta; devuelve cuerpos (poliedros), ejes locales y puntos de interés
export function buildMonofilo(prm) {
  const p = { ...DEF_MONOFILO, ...prm };
  const k = p.kappa * D2R, k2 = p.kappa2 * D2R, lam = p.lambda * D2R, gam = p.gamma * D2R;

  // Direcciones en planta desde la punta teórica (origen)
  const d1h = V(-Math.cos(k), -Math.sin(k), 0);     // filo principal (hacia el lado del avance, -X)
  const d2h = V(Math.cos(k2), -Math.sin(k2), 0);    // filo secundario (hacia la superficie ya mecanizada)
  const m1 = V(-Math.sin(k), Math.cos(k), 0);       // normal saliente en planta del flanco principal
  const m2 = V(Math.sin(k2), Math.cos(k2), 0);      // normal saliente en planta del flanco secundario
  const o1 = m1.clone().negate();                    // hacia el interior de la herramienta

  // Filo principal en 3D: lambda>0 => desciende desde la punta hacia el mango
  const d1 = d1h.clone().multiplyScalar(Math.cos(lam)).add(V(0, 0, -Math.sin(lam)));
  // Traza de la cara de desprendimiento en el plano de definición (gamma>0 => desciende hacia adentro)
  const t1 = o1.clone().multiplyScalar(Math.cos(gam)).add(V(0, 0, -Math.sin(gam)));
  const nR = V().crossVectors(d1, t1).normalize(); if (nR.z < 0) nR.negate();
  const rake = hs(nR, V(), 'desprendimiento');
  const lift = (dirH) => { const z = -nR.dot(dirH) / nR.z; return V(dirH.x, dirH.y, z).normalize(); };
  const zOn = (x, y) => -(nR.x * x + nR.y * y) / nR.z; // altura de la cara de desprendimiento

  // Lista de líneas de soporte en planta (rumbo de la normal saliente, offset c, incidencia, etiqueta)
  const lines = [];
  const lineFrom = (heading, c, alpha, label) => ({ m: V(Math.cos(heading), Math.sin(heading), 0), c, alpha, label });
  const L1 = lineFrom(Math.PI / 2 + k, 0, p.alpha, 'incidencia_p');
  const L2 = lineFrom(Math.PI / 2 - k2, 0, p.alpha2, 'incidencia_s');
  const chain = [L1];
  if (p.planoPunta) {
    const k1 = Math.min(p.kappa1, p.kappa2 - 0.5) * D2R;
    const Lf = lineFrom(Math.PI / 2 - k1, 0, p.alpha2, 'plano_punta');
    const th1 = Math.abs((Math.PI / 2 + k) - (Math.PI / 2 - k1)), th2 = Math.abs((Math.PI / 2 - k1) - (Math.PI / 2 - k2));
    Lf.c = -p.bf / (Math.tan(th1) + Math.tan(th2));
    chain.push(Lf);
  }
  chain.push(L2);

  // Redondeo (radio de punta) entre el filo principal y el siguiente tramo, con facetas tangentes
  const facets = [];
  if (p.R > 0.01) {
    const A = chain[0], B = chain[1];
    // centro: m_A·C = c_A - R ; m_B·C = c_B - R
    const a11 = A.m.x, a12 = A.m.y, a21 = B.m.x, a22 = B.m.y, det = a11 * a22 - a12 * a21;
    const r1 = A.c - p.R, r2 = B.c - p.R;
    const C = V((r1 * a22 - a12 * r2) / det, (a11 * r2 - a21 * r1) / det, 0);
    const hA = Math.atan2(A.m.y, A.m.x), hB = Math.atan2(B.m.y, B.m.x);
    const NF = 14;
    for (let i = 1; i < NF; i++) {
      const hh = hA + (hB - hA) * i / NF;
      const m = V(Math.cos(hh), Math.sin(hh), 0);
      // facetas tangentes en un polígono inscrito-circunscrito: offset al radio exacto
      const alpha = A.alpha + (B.alpha - A.alpha) * i / NF;
      facets.push({ m, c: m.dot(C) + p.R, alpha, label: 'punta' });
    }
    facets.center = C;
  }
  const allLines = [chain[0], ...facets, ...chain.slice(1)];

  // Plano de flanco que contiene la arista (línea de soporte elevada a la cara) e inclinado alfa
  const flankPlane = (Ln) => {
    const eh = V(-Ln.m.y, Ln.m.x, 0);              // dirección de la arista en planta
    const P0 = Ln.m.clone().multiplyScalar(Ln.c); P0.z = zOn(P0.x, P0.y);
    const e3 = lift(eh);
    const a = Ln.alpha * D2R;
    const s = Ln.m.clone().multiplyScalar(-Math.sin(a)).add(V(0, 0, -Math.cos(a))); // baja y se retira
    const n = V().crossVectors(e3, s).normalize(); if (n.dot(Ln.m) < 0) n.negate();
    return hs(n, P0, Ln.label);
  };
  const flanks = allLines.map(flankPlane);

  // Ubicación de la barra respecto de la punta teórica. u = eje del mango en planta (desde la punta hacia atrás),
  // w = transversal. Por defecto u = −Y (mango perpendicular al eje de la pieza).
  const hb = (p.barHeading ?? -90) * D2R;
  const u = V(Math.cos(hb), Math.sin(hb), 0), w = V(-u.y, u.x, 0);
  const [xL, xR] = p.barX ?? [-p.b * 0.62, p.b * 0.38];
  const bar = (yBack) => [
    hsND(w.clone(), xR, 'cuerpo'), hsND(w.clone().negate(), -xL, 'cuerpo'),
    hsND(V(0, 0, -1), p.h, 'base'), hsND(u.clone(), -yBack, 'hombro_c'),
  ];
  const bodies = [];
  const clip = (p.clip || []).map(c => hsND(c.n.clone(), c.d, 'cuerpo'));
  const headPlanes = [rake, ...flanks, ...bar(-p.Lh), ...clip];
  let head;
  if (p.tipo === 'soldada') {
    // Inserto (plaquita soldada): capa superior de espesor tIns paralela a la cara, largo LIns
    const ins = polyhedron([...headPlanes, hsND(nR.clone().negate(), p.tIns, 'asiento'), hsND(u.clone(), p.LIns, 'asiento')]);
    const body1 = polyhedron([...headPlanes.filter(q => q.label !== 'desprendimiento'), hsND(nR.clone(), -p.tIns, 'asiento_c'), rake]);
    const body2 = polyhedron([...headPlanes, hsND(u.clone().negate(), -p.LIns, 'asiento_c'), hsND(nR.clone().negate(), p.tIns, 'x')]);
    bodies.push({ P: ins, role: 'inserto' }, { P: body1, role: 'cuerpo' }, { P: body2, role: 'cuerpo' });
    head = polyhedron(headPlanes);
  } else {
    head = polyhedron(headPlanes);
    if (p.rompe) {
      // Rompevirutas integral de escalón (clase 03): bisel e_n sin tocar junto al filo, rebaje de profundidad
      // d_n hasta la distancia l_n medida desde el filo principal (en planta, ⟂ al filo).
      const en = p.rEn ?? 0.4, ln = Math.max(en + 0.5, p.rLn ?? 3), dn = p.rDn ?? 0.5;
      const o = o1.clone();                       // hacia el interior, ⟂ al filo principal en planta
      const A = polyhedron([...headPlanes, hsND(o.clone(), en, 'x')]);
      const low = hs(nR.clone(), nR.clone().multiplyScalar(-dn), 'rompevirutas');
      const B = polyhedron([...headPlanes.filter(q => q.label !== 'desprendimiento'), low, hsND(o.clone().negate(), -(en + 0.003), 'x'), hsND(o.clone(), ln - 0.003, 'x')]);
      const C = polyhedron([...headPlanes, hsND(o.clone().negate(), -ln, 'x')]);
      // pared del escalón: cara de C en s = ln por encima del fondo
      C.faces.forEach(f => { if (f.label === 'x' && Math.abs(f.n.dot(o) + 1) < 1e-6) f.label = 'rompevirutas'; });
      A.faces.forEach(f => { if (f.label === 'x' && Math.abs(f.n.dot(o) - 1) < 1e-6) f.label = 'rompevirutas'; });
      bodies.push({ P: A, role: 'herramienta' }, { P: B, role: 'herramienta' }, { P: C, role: 'herramienta' });
      head.partes = [A, B, C];
    } else bodies.push({ P: head, role: 'herramienta' });
  }
  // Mango: altura superior = la mayor altura de la cabeza en su cara trasera (o 0)
  let zTop = 0;
  head.verts.forEach(v => { if (Math.abs(u.dot(v) - p.Lh) < 1e-6 && v.z > zTop) zTop = v.z; });
  const shank = polyhedron([
    hsND(w.clone(), xR, 'cuerpo'), hsND(w.clone().negate(), -xL, 'cuerpo'), hsND(V(0, 0, -1), p.h, 'base'),
    hsND(V(0, 0, 1), zTop, 'cuerpo'), hsND(u.clone().negate(), -p.Lh, 'hombro'), hsND(u.clone(), p.L, 'cuerpo'), ...clip,
  ]);
  bodies.push({ P: shank, role: 'mango' });

  // Aristas cortantes
  const isFlankP = l => l === 'incidencia_p', isFlankS = l => l === 'incidencia_s';
  const edgesMain = sharedEdges(head, 'desprendimiento', isFlankP);
  const edgesSec = sharedEdges(head, 'desprendimiento', isFlankS);
  const edgesNose = sharedEdges(head, 'desprendimiento', l => l === 'punta');
  const edgesFlat = sharedEdges(head, 'desprendimiento', l => l === 'plano_punta');

  // Punto más avanzado (toca la superficie mecanizada): máximo y de las aristas
  let yMax = -1e9, tipReal = V();
  [...edgesMain, ...edgesSec, ...edgesNose, ...edgesFlat].flat().forEach(q => { if (q.y > yMax) { yMax = q.y; tipReal = q.clone(); } });

  // Punto Q para la sección A-A (plano de definición) sobre el filo principal y Qb sobre el secundario
  const pickOnEdge = (segs, ref, dist) => {
    if (!segs.length) return null;
    const s = segs[0];
    // extremo más cercano a la punta
    const [a, b] = s[0].distanceTo(ref) < s[1].distanceTo(ref) ? [s[0], s[1]] : [s[1], s[0]];
    const len = a.distanceTo(b);
    return a.clone().lerp(b, Math.min(0.8, dist / len));
  };
  const lenMain = edgesMain.length ? edgesMain[0][0].distanceTo(edgesMain[0][1]) : 0;
  const Q = pickOnEdge(edgesMain, tipReal, Math.min(7, 0.6 * lenMain)) || V();
  const Qb = pickOnEdge(edgesSec, tipReal, 3.0) || V();

  // Medición de control sobre el sólido (sistema herramienta en mano)
  const meas = measureAngles(head, { d1h, d2h, m1, m2 });

  return {
    p, bodies, head, nR, d1h, d2h, m1, m2, o1, d1: lift(d1h), d2: lift(d2h), t1,
    edges: { main: edgesMain, sec: edgesSec, nose: edgesNose, flat: edgesFlat },
    tip: V(0, 0, 0), tipReal, yMax, Q, Qb, meas, xL, xR, zTop, u, w,
  };
}

// Mide α, β, γ (plano de definición), λ (plano de filo), κ, κ', ε (plano de referencia), α' sobre el sólido
export function measureAngles(P, f) {
  const face = lab => P.faces.find(q => q.label === lab);
  const fr = face('desprendimiento'), fp = face('incidencia_p'), fs = face('incidencia_s');
  if (!fr || !fp) return null;
  const cl = x => Math.max(-1, Math.min(1, x));
  // filo principal = intersección cara ∩ flanco principal; plano de definición ⟂ a su proyección
  const e = V().crossVectors(fr.n, fp.n).normalize(); if (e.dot(f.d1h) < 0) e.negate();
  const eh = V(e.x, e.y, 0).normalize();
  let o1 = V(-eh.y, eh.x, 0); if (o1.dot(f.m1) > 0) o1.negate();      // hacia el interior
  const nDef = eh.clone();
  const tr = V().crossVectors(nDef, fr.n).normalize(); if (tr.dot(o1) < 0) tr.negate();
  const sp = V().crossVectors(nDef, fp.n).normalize(); if (sp.z > 0) sp.negate();
  const gamma = Math.atan2(-tr.z, tr.dot(o1)) * R2D;
  const alpha = Math.atan2(sp.dot(o1), -sp.z) * R2D;
  const beta = Math.acos(cl(tr.dot(sp))) * R2D;
  const lambda = Math.atan2(-e.z, Math.hypot(e.x, e.y)) * R2D;
  const kappa = Math.acos(cl(eh.dot(V(-1, 0, 0)))) * R2D;
  let kappa2 = null, alpha2 = null;
  if (fs) {
    const e2 = V().crossVectors(fr.n, fs.n).normalize(); if (e2.dot(f.d2h) < 0) e2.negate();
    const e2h = V(e2.x, e2.y, 0).normalize();
    let o2 = V(-e2h.y, e2h.x, 0); if (o2.dot(f.m2) > 0) o2.negate();
    kappa2 = Math.acos(cl(e2h.dot(V(1, 0, 0)))) * R2D;
    const s2 = V().crossVectors(e2h, fs.n).normalize(); if (s2.z > 0) s2.negate();
    alpha2 = Math.atan2(s2.dot(o2), -s2.z) * R2D;
  }
  return { alpha, beta, gamma, lambda, kappa, kappa2, alpha2, eps: kappa2 != null ? 180 - kappa - kappa2 : null };
}
