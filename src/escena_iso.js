// Herramientas de tornear en posición de trabajo normalizadas según ISO (diap. 40 de la cátedra).
// Cada cuchilla se construye con el mismo generador monofilo en el "marco de avance"
// (avance −X, material del lado +Y) y luego se lleva a su posición real de trabajo
// con una rotación alrededor de Z (y una simetría cuando hace falta).
import * as THREE from 'three';
import { V, D2R, hull2 } from './geom.js';
import { buildMonofilo } from './monofilo.js';
import { meshFromPoly, polyline, angleArc, label3d, arrow, etiquetaGuia, tube, COL } from './draw3d.js';
import { pieza } from './escena_monofilo.js';

const f1 = x => ((Math.round(x * 10) / 10) + 0).toLocaleString('es-AR');
const BASE = { alpha: 8, alpha2: 8, gamma: 12, lambda: 0, R: 0.8, b: 16, h: 16, Lh: 18 };
const rbInt = 14;
const clipInterior = [20, 40, 60, 80, -20, -40, -60, -80].map(g => {
  const n = V(0, Math.cos(g * D2R), Math.sin(g * D2R));
  return { n, d: rbInt - 0.25 - rbInt * Math.cos(g * D2R) };
});

export const TIPOS_ISO = {
  iso1: { n: 1, nombre: 'Cuchilla recta', modo: 'ext', op: 'Cilindrado (desbaste)', avance: '← longitudinal',
    prm: { kappa: 45, kappa2: 45, L: 80 }, path: [],
    nota: 'Mango recto y extremo con el filo principal inclinado. κ = 45° es "el ángulo clásico" de la clase: entrada gradual, viruta más delgada (h = a·sen κ) y punta robusta (ε = 90°).' },
  iso2: { n: 2, nombre: 'Cuchilla con mango acodado', modo: 'ext', op: 'Cilindrado o chaflanes', avance: '← longitudinal',
    prm: { kappa: 45, kappa2: 45, barHeading: -45, barX: [-16, 0.3], L: 30 }, path: [[0, -62]],
    nota: 'La cabeza está acodada 45° respecto del mango: el filo, perpendicular a la cabeza, queda a κ = 45° del avance. Según la posición de la arista puede cilindrar o hacer chaflanes.' },
  iso3: { n: 3, nombre: 'Cuchilla de esquina escalonada', modo: 'ext', op: 'Cilindrado (←) y refrentado (↓)', avance: '← y ↓',
    prm: { kappa: 90, kappa2: 8, R: 0.4, barX: [-0.3, 11], L: 30 }, path: [[5, -8], [5, -62]], pw: 16,
    nota: 'Cabeza escalonada (desplazada respecto del mango) con la punta en la esquina: con κ ≈ 90° cilindra hasta un resalto y, avanzando hacia afuera, refrenta el resalto.' },
  iso4: { n: 4, nombre: 'Cuchilla plana', modo: 'ext', op: 'Cilindrado de acabado', avance: '← longitudinal',
    prm: { kappa: 45, kappa2: 45, R: 0, planoPunta: true, kappa1: 0, bf: 8, b: 20, barX: [-10, 10], L: 80 }, path: [], Rm: 18, pp: 1,
    nota: 'Extremo ancho y plano, paralelo al eje (κ₁ = 0° en el tramo plano): alisa la superficie como el "plano de punta" del TP3, ej. 3, pero mucho más largo. Se usa en acabado con avances grandes.' },
  iso5: { n: 5, nombre: 'Cuchilla frontal escalonada', modo: 'frente', espejo: true, theta: -90, op: 'Refrentado', avance: '↑ radial (hacia el eje)',
    prm: { kappa: 75, kappa2: 15, barHeading: 0, barX: [-16, 0], L: 30 }, path: [[7, -8], [7, -62]], pw: 16,
    nota: 'Avanza en dirección radial (transversal): la generatriz de la superficie trabajada es ahora un radio de la cara frontal, y κ se mide respecto de esa dirección.' },
  iso6: { n: 6, nombre: 'Cuchilla lateral escalonada', modo: 'ext', op: 'Cilindrado', avance: '← longitudinal',
    prm: { kappa: 90, kappa2: 15, R: 0.6, barX: [-0.3, 12], L: 30 }, path: [[10, -12], [10, -62]], pw: 16,
    nota: 'Cabeza desplazada lateralmente respecto del mango; filo principal a κ ≈ 90° del avance para cilindrar contra resaltos.' },
  iso7: { n: 7, nombre: 'Cuchilla de tronzar', modo: 'tronzar', theta: -90, op: 'Tronzado / ranurado', avance: '↑ radial (hacia el eje)',
    prm: { kappa: 90, kappa2: 3, alpha: 6, alpha2: 3, gamma: 8, R: 0.2, b: 4, h: 18, barHeading: 0, barX: [-4, 0], L: 26, Lh: 22 }, path: [[0, -60]], pw: 12,
    nota: 'Hoja angosta que avanza radialmente hasta el eje. El filo principal es el frente, paralelo al eje (κ = 90°), y los costados tienen una pequeña incidencia (κ\' ≈ 1–3°) para no rozar las paredes de la ranura. Altura de la punta: TP3, complemento 5.' },
  iso8: { n: 8, nombre: 'Cuchilla de interiores', modo: 'int', op: 'Cilindrado interior (agujero de fondo cónico)', avance: '← longitudinal',
    prm: { kappa: 75, kappa2: 15, alpha: 12, alpha2: 12, R: 0.4, b: 8, h: 8, barHeading: 0, barX: [-8, 0.3], L: 60, Lh: 14, clip: clipInterior }, path: [],
    nota: 'Mango paralelo al eje que entra en el agujero. Con κ < 90° el filo secundario deja un fondo cónico. En interiores α suele ser mayor (la superficie es cóncava) y el efecto de la altura de la punta se invierte.' },
  iso9: { n: 9, nombre: 'Cuchilla de esquinas interiores', modo: 'int', op: 'Interiores con fondo plano (cilindra y refrenta el fondo)', avance: '← y ↑',
    prm: { kappa: 93, kappa2: 7, alpha: 12, alpha2: 12, R: 0.4, b: 8, h: 8, barHeading: 0, barX: [-8, 0.3], L: 60, Lh: 14, clip: clipInterior }, path: [],
    nota: 'Igual que la ISO 8 pero con κ ≥ 90°: llega a la esquina y deja el fondo plano (fondo de perforación plano).' },
  forma: { n: '—', nombre: 'Cuchilla de forma: roscar', modo: 'ext', op: 'Roscado (rosca métrica 60°)', avance: '← según el paso',
    prm: { kappa: 60, kappa2: 60, R: 0.1, gamma: 0, b: 16, barX: [-8, 8], L: 80 }, path: [], pp: 2,
    nota: 'Herramienta de forma: su ángulo de punta reproduce el perfil normalizado (ε = 60° en rosca métrica). γ = 0° para no deformar el perfil. Como el avance es el paso, φ = arctg(paso / πD) es grande: α debe superar φ (clase).' },
};

// Transformación marco de avance → mundo
function mkM(t) {
  const m = new THREE.Matrix4().makeRotationZ((t.theta ?? 0) * D2R);
  if (t.espejo) m.multiply(new THREE.Matrix4().makeScale(1, -1, 1));
  return m;
}

export function construirCuchilla(t, prmUser) {
  const prm = { ...BASE, ...t.prm, ...prmUser };
  const T = buildMonofilo(prm);
  const M = mkM(t);
  const u = T.u, w = T.w;
  const zMid = (T.zTop - prm.h) / 2;
  const P0 = u.clone().multiplyScalar(prm.L - 0.5).add(w.clone().multiplyScalar((T.xL + T.xR) / 2)).setZ(zMid).applyMatrix4(M);
  const pts = [P0, ...(t.path || []).map(([dx, dy]) => P0.clone().add(V(dx, dy, 0)))];
  return { T, M, prm, pts, hBox: T.zTop + prm.h, zMid };
}

function cajaMango(A, B, ancho, alto, zMid) {
  const d = V().subVectors(B, A); d.z = 0; const len = d.length();
  const geo = new THREE.BoxGeometry(len + ancho * 0.5, ancho, alto);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COL.cuerpo, metalness: 0.25, roughness: 0.55 }));
  m.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, zMid);
  m.rotation.z = Math.atan2(d.y, d.x);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.55 }));
  e.position.copy(m.position); e.rotation.copy(m.rotation);
  m.userData.labels = ['cuerpo']; geo.clearGroups(); geo.addGroup(0, Infinity, 0); m.material = [m.material];
  const g = new THREE.Group(); g.add(m, e); g.userData.mesh = m; return g;
}

function latheX(prof, col, op, lab, yAx) {
  const geo = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(r, x)), 90);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, transparent: op < 1, opacity: op, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.1, depthWrite: op === 1 }));
  m.rotation.z = -Math.PI / 2; m.position.set(0, yAx, 0);
  m.userData.labels = [lab]; geo.clearGroups(); geo.addGroup(0, Infinity, 0); m.material = [m.material];
  return m;
}

export function construirISO(prm, capas) {
  const t = TIPOS_ISO[prm.tipo];
  const root = new THREE.Group(); const meshes = [];
  const c = construirCuchilla(t, { gamma: prm.gamma ?? t.prm.gamma ?? BASE.gamma });
  const { T, M } = c;
  const gT = new THREE.Group(); gT.matrixAutoUpdate = false; gT.matrix.copy(M);
  for (const b of T.bodies) {
    const m = meshFromPoly(b.P, capas.superficies ? {} : { uniform: COL.cuerpo });
    gT.add(m); meshes.push(m.userData.mesh);
  }
  root.add(gT);
  for (let i = 0; i + 1 < c.pts.length; i++) { const bx = cajaMango(c.pts[i], c.pts[i + 1], t.pw ?? c.prm.b, c.hBox, c.zMid); root.add(bx); meshes.push(bx.userData.mesh); }
  // filos
  if (capas.filos) {
    const add = (segs, col) => segs.forEach(([a, b]) => root.add(tube(a.clone().applyMatrix4(M), b.clone().applyMatrix4(M), 0.18, col)));
    add(T.edges.main, COL.filoP); add(T.edges.sec, COL.filoS); add(T.edges.nose, COL.filoPunta); add(T.edges.flat, COL.plano_punta);
  }
  // pieza
  const op = capas.piezaTransl ? 0.4 : 0.85;
  const feed = V(-1, 0, 0).applyMatrix4(M).normalize();
  if (capas.pieza) {
    if (t.modo === 'ext') {
      const pz = pieza(T, { Rm: t.Rm ?? 16, p: t.pp ?? 3 }, { ...capas, etiquetas: capas.nombresSup });
      root.add(pz); meshes.push(...pz.userData.meshes);
    } else if (t.modo === 'int') {
      const p = 2, xe = -p / Math.tan(Math.max(30, Math.min(89, T.meas.kappa)) * D2R);
      const yAx = T.yMax - rbInt;
      const mk = (prof, col, lab) => { const m = latheX(prof, col, op, lab, yAx); root.add(m); meshes.push(m); return m; };
      mk([[40, rbInt], [T.tipReal.x, rbInt]], 0x9fc3df, 'sup_mecanizada');
      mk([[T.tipReal.x, rbInt], [xe, rbInt - p]], 0xe8a06a, 'sup_corte');
      mk([[xe, rbInt - p], [-34, rbInt - p], [-40, 0]], 0xb9b9b0, 'sup_trabajo');
      const ext = latheX([[40, rbInt + 14], [-40, rbInt + 14]], 0xcfd8e3, 0.25, 'sup_trabajo', yAx); root.add(ext);
      root.add(polyline([V(-50, yAx, 0), V(70, yAx, 0)], 0x555555, { dashed: true, dash: 3, gap: 1.5 }));
      if (capas.nombresSup) {
        root.add(etiquetaGuia('Agujero mecanizado', V(25, yAx + rbInt * 0.7, rbInt * 0.7), V(0.2, 0.3, 1), 8, 0x2d6a9f, 'sup'));
        root.add(etiquetaGuia('Agujero a mecanizar', V(-25, yAx + (rbInt - p) * 0.7, (rbInt - p) * 0.7), V(-0.2, 0.3, 1), 8, 0x6b6b60, 'sup'));
      }
    } else if (t.modo === 'tronzar') {
      const Rs = 26, dep = 9, xa = Math.min(...T.bodies[0].P.verts.map(v => v.clone().applyMatrix4(M).x)), xb = 0;
      const yAx = Rs - dep;
      const m = latheX([[-45, 0], [-45, Rs], [xa, Rs], [xa, Rs - dep], [xb, Rs - dep], [xb, Rs], [40, Rs], [40, 0]], 0x9fc3df, op, 'sup_trabajo', yAx);
      root.add(m); meshes.push(m);
      const fondo = latheX([[xa, Rs - dep], [xb, Rs - dep]], 0xe8a06a, Math.max(op, 0.9), 'sup_corte', yAx); root.add(fondo); meshes.push(fondo);
      root.add(polyline([V(-55, yAx, 0), V(50, yAx, 0)], 0x555555, { dashed: true, dash: 3, gap: 1.5 }));
      if (capas.nombresSup) root.add(etiquetaGuia('Fondo de la ranura<br><small>(superficie de corte)</small>', V((xa + xb) / 2, yAx - (Rs - dep) * 0.6, (Rs - dep) * 0.8), V(0, -0.4, 1), 12, 0xb5611d, 'sup'));
    } else if (t.modo === 'frente') {
      const Rs = 30, rt = 14, p = 2, yAx = rt;
      const m1 = latheX([[-50, 0], [-50, Rs], [0, Rs], [0, rt]], 0x9fc3df, op, 'sup_mecanizada', yAx);
      const m2 = latheX([[0, rt], [p, rt - 1]], 0xe8a06a, Math.max(op, 0.9), 'sup_corte', yAx);
      const m3 = latheX([[p, rt - 1], [p, 0]], 0xb9b9b0, op, 'sup_trabajo', yAx);
      root.add(m1, m2, m3); meshes.push(m1, m2, m3);
      root.add(polyline([V(-60, yAx, 0), V(30, yAx, 0)], 0x555555, { dashed: true, dash: 3, gap: 1.5 }));
      if (capas.nombresSup) {
        root.add(etiquetaGuia('Cara frontal ya refrentada', V(0, yAx - Rs * 0.75, Rs * 0.55), V(0.6, -0.3, 1), 10, 0x2d6a9f, 'sup'));
        root.add(etiquetaGuia('Cara a refrentar (espesor p)', V(p, yAx - rt * 0.4, rt * 0.6), V(1, 0, 0.8), 10, 0x6b6b60, 'sup'));
      }
    }
  }
  // avance, generatriz y ángulos en el plano de referencia
  const tip = V(0, 0, 0.05);
  root.add(arrow(tip.clone().add(feed.clone().multiplyScalar(-26)).add(V(0, 0, 6)), feed, 12, 0x047857, `avance ${t.avance}`));
  if (capas.angulos) {
    const d1 = T.d1h.clone().transformDirection(M), d2 = T.d2h.clone().transformDirection(M);
    root.add(polyline([tip.clone().add(feed.clone().multiplyScalar(14)), tip.clone().add(feed.clone().multiplyScalar(-14))], 0x2d6a9f, { dashed: true, depthTest: false }));
    root.add(label3d('generatriz (dirección del avance)', tip.clone().add(feed.clone().multiplyScalar(15)), 0x2d6a9f, 'mini'));
    root.add(angleArc(tip, feed, d1, 6.5, 0xb91c1c, `κ = ${f1(T.meas.kappa)}°`, { normal: V(0, 0, 1) }));
    root.add(angleArc(tip, feed.clone().negate(), d2, 6.5, 0x15803d, `κ' = ${f1(T.meas.kappa2)}°`, { normal: V(0, 0, 1) }));
    root.add(angleArc(tip, d1, d2, 3.5, 0x7c3aed, `ε = ${f1(T.meas.eps)}°`, { normal: V(0, 0, 1) }));
  }
  if (capas.nombres) root.add(label3d(`ISO ${t.n} · ${t.nombre}`, c.pts[c.pts.length - 1].clone().add(V(0, -4, -c.hBox)), 0x111111, 'cara'));
  if (prm.mano === 'izquierda') root.scale.x = -1;
  return { root, meshes, T, t, M };
}

export function infoISO(r, prm) {
  const t = r.t, m = r.T.meas;
  const det = JSON.stringify({ kappa: Math.round(m.kappa), kappa2: Math.round(m.kappa2), gamma: Math.round(m.gamma), alpha: Math.round(m.alpha), alpha2: Math.round(m.alpha2), lambda: Math.round(m.lambda), R: r.T.p.R, planoPunta: !!r.T.p.planoPunta, kappa1: r.T.p.kappa1 ?? 0, bf: r.T.p.bf ?? 1.2 }).replace(/"/g, '&quot;');
  return `<table class="tabla">
   <tr><th colspan="2">ISO ${t.n} · ${t.nombre}</th></tr>
   <tr><td>Operación</td><td>${t.op}</td></tr>
   <tr><td>Avance</td><td>${t.avance}</td></tr>
   <tr><td>κ situación</td><td>${f1(m.kappa)}°</td></tr>
   <tr><td>κ' situación sec.</td><td>${f1(m.kappa2)}°</td></tr>
   <tr><td>ε punta</td><td>${f1(m.eps)}°</td></tr>
   <tr class="suma"><td>κ + ε + κ'</td><td>${f1(m.kappa + m.eps + m.kappa2)}°</td></tr>
   <tr><td>α · β · γ</td><td>${f1(m.alpha)}° · ${f1(m.beta)}° · ${f1(m.gamma)}°</td></tr>
   <tr><td>λ · α'</td><td>${f1(m.lambda)}° · ${f1(m.alpha2)}°</td></tr>
  </table>
  <p class="nota">${t.nota}</p>
  <p class="nota">Valores de κ, κ' y ε orientativos para la forma de la figura de la cátedra; la norma fija la forma y las dimensiones del mango, los ángulos α y γ y la disposición de la placa de corte.</p>
  <p class="nota"><b>Corte a la derecha / a la izquierda</b> (clase): mirando la herramienta de frente (desde la punta), si el filo principal queda a la derecha del observador la herramienta es de corte a la derecha.</p>
  <p><button class="btn" onclick="__visor.cargar('cuchilla-hss'); __visor.set(JSON.parse(this.dataset.p))" data-p="${det}">Estudiar esta geometría en detalle (secciones, α, β, γ, λ) ▸</button></p>`;
}
