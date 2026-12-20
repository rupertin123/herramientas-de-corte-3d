// TP4 · Material de la herramienta: selección de útil y porta útil (4 problemas)
import { THREE, V, D2R, C, n2, tabla, Revolucion, caja, cil, prisma, circ, plato, giro, flecha3, cota, label3d, rulo, codigoISO, herramientaISO, mat, bordes } from './kit.js';
import { torno, planeado, capasDe, defDe } from './escenas.js';
import { FORMAS } from '../plaquita.js';

const r = (k, label, min, max, step, unidad, extra = {}) => ({ k, label, step, dec: step < 0.1 ? 2 : step < 1 ? 1 : 0, unidad: unidad ? ' ' + unidad : '', rango: () => [min, max], ...extra });
const poner = (o, t) => `<p><button class="btn" onclick='__visor.set(${JSON.stringify(o)})'>${t}</button></p>`;
const CAT = '<p class="nota">Fuente de los códigos: guía CoroKey (Sandvik, 1998) provista con el TP. Es <b>una</b> selección posible: hay otras válidas.</p>';

// hoja de ranurar / roscar: perfil de la punta en planta (punta en el origen, mango hacia −Y)
function hoja(perfil, nombre, col = C.ins, w = 8) {
  const g = new THREE.Group(), m = prisma(perfil, 4, col, nombre); m.position.z = -4; const y1 = Math.min(...perfil.map(q => q[1]));
  const xs = perfil.map(q => q[0]), xm = (Math.min(...xs) + Math.max(...xs)) / 2, h = caja(xm - w / 2 * 0.55, xm + w / 2 * 0.55, y1 - 14, y1 + 1, -14, -0.5, 0x59636f, 'Portaherramientas'), k = caja(xm - 12.5, xm + 12.5, y1 - 110, y1 - 12, -26, -0.5, 0x59636f, 'Portaherramientas');
  g.add(m, h, k); g.userData = { meshes: [m, h, k], codigo: {} }; return g;
}
const recta = w => [[0, 0], [w, 0], [w, -9], [0, -9]].map(q => [q[0], q[1]]), redonda = w => [...circ(w / 2, 16, w / 2, -w / 2, 0, Math.PI), [0, -10], [w, -10]].reverse();
const vee = (p, ang, pl) => { const t = Math.tan(ang * D2R), h = p / 2 / t * 0.95; return [[-pl / 2, 0], [pl / 2, 0], [pl / 2 + h * t, -h], [pl / 2 + h * t, -10], [-pl / 2 - h * t, -10], [-pl / 2 - h * t, -h]]; };

// Superficie roscada: r = raíz + altura del filete en fase helicoidal
function roscaMesh(x0, x1, rExt, h, paso, entradas, tipo) {
  const nx = Math.min(520, Math.ceil((x1 - x0) / paso * 10)), NT = 60, pos = [], idx = [], avz = paso * entradas;
  const f = q => { q -= Math.floor(q); if (tipo === 'tr') { const a = Math.abs(q - 0.5) * 2; return a < 0.366 ? 1 : a > 0.634 ? 0 : (0.634 - a) / 0.268; } return 1 - Math.abs(q - 0.5) * 2; };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= NT; j++) { const x = x0 + (x1 - x0) * i / nx, t = 2 * Math.PI * j / NT, q = rExt - h + h * f((x - avz * t / (2 * Math.PI)) / paso); pos.push(x, q * Math.cos(t), q * Math.sin(t)); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j; idx.push(a, a + 1, a + NT + 2, a, a + NT + 2, a + NT + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.addGroup(0, Infinity, 0);
  const m = new THREE.Mesh(g, [mat(0x9fd0f0, 1, { metalness: 0.35, roughness: 0.4 })]); m.userData = { nombre: 'Rosca', labels: ['x_rosca'] }; return m;
}

// ---------- Problema 4: operaciones del eje (x = 0 en el extremo izquierdo del plano) ----------
const PERF_D = [[240, 5], [239, 6], [224, 6], [223.999, 7], [223, 7], [203, 8], [190, 8], [189.999, 9], [180, 9], [179.999, 10], [153.001, 10], [153, 13], [122, 13], [120.6, 13.6], [120, 15], [119.999, 24]], PERF_I = [[0, 6.5], [2, 8.5], [16, 8.5], [16.001, 11], [57, 11], [58.4, 11.6], [59, 13], [59.001, 24]];
const cd = (x1, r0, r1) => ({ tipo: 'cil', nombre: 'Desbaste', x0: 240, x1, r0, r1, kappa: 89, w: (240 - x1) / 100 }), ci = (x1, r0, r1) => ({ tipo: 'cil', nombre: 'Desbaste', x0: 0, x1, r0, r1, kappa: 89, w: x1 / 100 });
const OPS = [
  { n: '1 · Desbaste, lado derecho', h: 'desb', p: [cd(59, 25, 24), cd(121, 24, 20), cd(121, 20, 16.5), cd(121, 16.5, 14), cd(154, 14, 11), cd(204, 11, 9), cd(224, 9, 7)], util: 'CNMG 12 04 08-PR, GC4015', porta: 'PCLNR 2525M12', nota: 'forma C (80°): filo fuerte y κ = 95° para cilindrar y refrentar con la misma herramienta' },
  { n: '2 · Acabado, lado derecho', h: 'acab', p: [{ tipo: 'perfil', nombre: 'Acabado del perfil', pts: PERF_D }], util: 'DNMG 11 04 04-PF, GC4015', porta: 'PDJNR 2525M11', nota: 'la punta de 55° y κ = 93° permiten copiar el cono y los hombros R2; radio 0,4 para la terminación' },
  { n: '3 · Garganta R2 (detalle B)', h: 'garg', p: [{ tipo: 'ranura', nombre: 'Garganta R2', xa: 153, xb: 157, r0: 10, r1: 8, radio: 2, w: 1 }], util: 'N123G2-0400-RM, GC4025 (forma redonda, ancho 4)', porta: 'C4-RF123G20-27060B', nota: 'da la salida del disco de rectificar junto al hombro' },
  { n: '4 · Roscas M18×1 y M12×1', h: 'rm', p: [{ tipo: 'cil', nombre: 'Rosca M18×1', x0: 190, x1: 180, r0: 9, r1: 8.39, kappa: 89 }, { tipo: 'cil', nombre: 'Rosca M12×1', x0: 239, x1: 224, r0: 6, r1: 5.39, kappa: 89 }], util: 'R166.0G-16MM01-100, GC1020', porta: 'R166.4FG-2525-16', nota: 'perfil completo, paso 1 mm, 5 pasadas' },
  { n: '5 · Rosca trapezoidal Tr 48×8', h: 'rt', p: [{ tipo: 'cil', nombre: 'Rosca Tr 48×8, dos entradas', x0: 120, x1: 59, r0: 24, r1: 19.5, kappa: 89, w: 2 }], util: 'R166.0G-27TR01-800', porta: 'R166.0FG-4040-27', nota: 'perfil de 30°, paso 8, profundidad 4,57 mm en 19 pasadas, una entrada después de la otra' },
  { n: '6 · Desbaste, lado izquierdo', h: 'desb', izq: 1, p: [ci(58, 24, 20), ci(58, 20, 16), ci(58, 16, 12), ci(15, 12, 9.5)], util: 'CNMG 12 04 08-PR, GC4015', porta: 'PCLNR 2525M12', nota: 'se da vuelta la pieza: acá se ve la herramienta espejada para no girar el dibujo' },
  { n: '7 · Acabado, lado izquierdo', h: 'acab', izq: 1, p: [{ tipo: 'perfil', nombre: 'Acabado del perfil', pts: PERF_I }], util: 'DNMG 11 04 04-PF, GC4015', porta: 'PDJNR 2525M11', nota: 'deja sobrematerial para rectificar Ø17' },
  { n: '8 · Ranuras de 2 mm (detalle A)', h: 'ran', p: [{ tipo: 'ranura', nombre: 'Ranura del aro de seguridad', xa: 4, xb: 6, r0: 8.5, r1: 7.5 }, { tipo: 'ranura', nombre: 'Salida del rectificado', xa: 14, xb: 16, r0: 8.5, r1: 7.5 }], util: 'N123E2-0200-0002-GM, GC4025', porta: 'C4-RF123E15-27055B', nota: 'ranurado radial, ancho 2 mm, f ≈ 0,06 mm/rev' },
];

export const TP4 = [
{
  id: 'tp4-1', titulo: '1 · Desbaste exterior', sub: '500 piezas de acero HB 180',
  enunciado: () => `<h4>TP4 · Problema 1</h4><p>Mecanizado exterior de <b>desbaste</b> de 500 piezas (alta productividad): acero al carbono HB 180, Ø60 × 400 mm, a<sub>p</sub> = 5 mm, f = 0,7 mm/vuelta, corte continuo.</p><p>Seleccionar la <b>plaquita</b> (código ISO) e indicar: sistema de sujeción, portaplaquitas, forma, tamaño, radio de punta, geometría y material.</p><p>Probá distintas plaquitas y portaherramientas con los controles.</p>`,
  defecto: { forma: 'D', re: 0.8, ic: 12.7, mango: '2020K' },
  controles: [{ k: 'forma', label: 'Forma de la plaquita', tipo: 'select', opciones: ['C', 'D', 'V', 'T', 'S'].map(k => [k, FORMAS[k].nombre]) }, { k: 'ic', label: 'Tamaño (círculo inscripto)', tipo: 'select', num: true, opciones: [[9.525, '9,525 mm'], [12.7, '12,7 mm'], [15.875, '15,875 mm'], [19.05, '19,05 mm']] }, { k: 're', label: 'Radio de punta', tipo: 'select', num: true, opciones: [[0.4, '0,4 mm (04)'], [0.8, '0,8 mm (08)'], [1.2, '1,2 mm (12)'], [1.6, '1,6 mm (16)'], [2.4, '2,4 mm (24)']] }, { k: 'mango', label: 'Mango h × b', tipo: 'select', opciones: [['2020K', '20 × 20'], ['2525M', '25 × 25'], ['3225P', '32 × 25'], ['3232P', '32 × 32']] }],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas', 'lupa'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: () => ({ t: V(205, -30, 0), d: V(0.3, -1, 0.75), dist: 690 }), det: { nombre: 'Acercarse a la herramienta', dir: V(-0.6, -0.8, 0.8), dist: 150, target: x => V(260, -35, 0) },
  construir(p, c) {
    const est = FORMAS[p.forma].estilos[0], q = { forma: p.forma, estilo: est[0], inc: 'N', re: p.re, ic: p.ic, mango: p.mango }, co = codigoISO(q);
    const x = torno({ L0: 400, inicial: [[-10, 30], [400, 30]], pasadas: [{ tipo: 'cil', nombre: 'Desbaste', x0: 400, x1: 30, r0: 30, r1: 25, kappa: est[1] }], hta: q, plato: { x: -10, r: 34, agarre: 30, rp: 30 }, contra: { x: 400, d: 24 }, giroX: 90, giroR: 42, rv: 8, av: 5,
      cotas: () => { const g = new THREE.Group(); g.add(cota(V(0, 0, -30), V(400, 0, -30), V(0, 0, -1), 24, '400 mm'), cota(V(50, 0, -30), V(50, 0, 30), V(0, 1, 0), 50, 'Ø60')); return g; }, lupa: { P: V(250, 0, 110), f: 0.7, ap: 5, k: est[1], esc: 9 } }, c);
    const ok1 = co.l * 2 / 3 >= 5, fm = { 0.4: 0.28, 0.8: 0.55, 1.2: 0.8, 1.6: 1.1, 2.4: 1.7 }[p.re];
    x.info = tabla([['Tu elección'], ['Plaquita', co.plaq], ['Portaherramientas', co.port], ['ε · κ', `${FORMAS[p.forma].eps}° · ${est[1]}°`], ['largo del filo', n2(co.l, 1) + ' mm'], ['¿a<sub>p</sub> = 5 entra en 2/3 del filo?', ok1 ? 'sí' : 'no: filo corto'], ['¿el radio admite f = 0,7?', fm >= 0.7 ? 'sí' : `no: hasta ≈ ${n2(fm)}`]]) + '<p class="nota">Reglas orientativas: usar hasta 2/3 del filo y f ≤ 0,7·r<sub>ε</sub> aprox. Mandan los rangos del catálogo.</p>'; return x;
  },
  solucion: () => `<h4>Plaquita: CNMG 16 06 24-PR, calidad GC4015</h4>${tabla([['a) Sujeción', 'P: por palanca, en el agujero (T-MAX P)'], ['b) Portaplaquitas', 'PCLNR 3225P16 (o 3232P16)'], ['c) Forma', 'C: rombo de 80°; κ = 95°'], ['d) Tamaño', '16: filo ≈ 16 mm · 06: espesor 6,35 mm'], ['e) Radio', '24: 2,4 mm'], ['f) Geometría', 'PR: acero, desbaste'], ['g) Material', 'GC4015: metal duro recubierto']])}<h4>Por qué</h4><ul><li><b>ε = 80°</b>: punta robusta para desbaste, y a la vez permite cilindrar y refrentar.</li><li><b>Tamaño 16</b>: a<sub>p</sub> = 5 y f = 0,7 quedan lejos de los extremos del rango del catálogo.</li><li><b>Radio grande</b>: soporta el avance alto.</li><li><b>GC4015</b>: corte continuo, condiciones favorables y alta productividad.</li><li><b>Mango 32 × 25</b>: el más rígido posible, menos vibración.</li></ul>${poner({ forma: 'C', ic: 15.875, re: 2.4, mango: '3225P' }, 'Poner esta herramienta en el dibujo ▸')}${CAT}`,
},
{
  id: 'tp4-2', titulo: '2 · Mandrinado intermitente', sub: 'agujero Ø23 en fundición HB 260',
  enunciado: () => `<h4>TP4 · Problema 2</h4><p>Pieza de <b>fundición gris HB 260</b>. Mecanizado <b>interior</b> con a<sub>p</sub> = 3 mm y f = 0,3 mm/rev, <b>corte intermitente</b>, en un agujero de <b>Ø23 mm</b>. Seleccionar la herramienta según código ISO e indicar la forma de plaquita más conveniente por el ángulo de la punta y la tenacidad del filo.</p><p>Probá las barras: la herramienta tiene que <b>entrar en el agujero</b>.</p>`,
  defecto: { barra: 20, forma: 'D' },
  controles: [{ k: 'barra', label: 'Barra de mandrinar', tipo: 'select', num: true, opciones: [[12, 'Ø12 (agujero mínimo 16)'], [16, 'Ø16 (agujero mínimo 20)'], [20, 'Ø20 (agujero mínimo 25)'], [25, 'Ø25 (agujero mínimo 32)']] }, { k: 'forma', label: 'Forma de la plaquita', tipo: 'select', opciones: [['C', 'C · 80°'], ['D', 'D · 55°'], ['T', 'T · 60°']] }],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'corte'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'corte'],
  cam: () => ({ t: V(45, 0, 0), d: V(0.75, -0.65, 0.7), dist: 235 }),
  construir(p, c) {
    const root = new THREE.Group(), gira = new THREE.Group(), L = 50, r0 = 11.5, r1 = 14.5, Dm = { 12: 16, 16: 20, 20: 25, 25: 32 }[p.barra], f = { 12: 9, 16: 11, 20: 13, 25: 17 }[p.barra], eps = { C: 80, D: 55, T: 60 }[p.forma], l = { C: 9.7, D: 11.6, T: 11 }[p.forma] * (p.barra < 14 ? 0.66 : 1); root.add(gira);
    const rv = new Revolucion('Pieza de fundición', { th0: c.corte ? 0.5 * Math.PI - 0.2 : 0, th1: c.corte ? 1.95 * Math.PI : 2 * Math.PI, colInt: C.mec }); if (c.pieza) { gira.add(rv.g); const k = caja(0, L, -r1 - 4, -r0 + 0.1, -3, 3, 0x374151, 'Chavetero: el filo entra y sale en cada vuelta (corte intermitente)'); k.rotation.x = 2.6; gira.add(k); }
    if (c.maquina) gira.add(plato(-8, 22, 0, 30));
    const H = new THREE.Group(); root.add(H); const yb = -r0 + 0 + (f - 0) - 0, R = p.barra / 2, yc = -r1 + f;            // centro de la barra respecto del eje de la pieza
    const a1 = Math.PI - 95 * D2R, pt = (a, d) => [d * Math.cos(a), d * Math.sin(a)], d1 = Math.PI - a1, v1 = [-Math.cos(95 * D2R), Math.sin(95 * D2R)], v2a = 95 - 0 - eps, v2 = [-Math.cos((95 + eps) * D2R), Math.sin((95 + eps) * D2R)]; void yb; void pt; void d1; void v2a;
    const ins = prisma(p.forma === 'T' ? [[0, 0], v1.map(q => q * l), v2.map(q => q * l)] : [[0, 0], v1.map(q => q * l), [v1[0] * l + v2[0] * l, v1[1] * l + v2[1] * l], v2.map(q => q * l)], 3.97, C.ins, 'Plaquita'); ins.position.set(0, -r1, -3.97); H.add(ins);
    const bar = cil(V(3, yc, -1), V(110, yc, -1), R, 0x59636f, 'Barra de mandrinar'); const cab = cil(V(-0.6, yc + 0.4, -3.2), V(4, yc + 0.2, -2), R * 0.72, 0x59636f, 'Barra de mandrinar'); if (c.hta) H.add(bar, cab); else ins.visible = false;
    const v = rulo(2.2, 3, 0.5, 0.45), vg = new THREE.Group(); for (let i = 0; i < 4; i++) { const q = v.clone(); q.position.set(3 + i * 4, -r1 + 3 + i % 2 * 3, 2 + i % 3); q.rotation.x = i; vg.add(q); } if (c.viruta) H.add(vg);
    if (c.mov) { root.add(giro(V(L + 4, 0, 0), V(1, 0, 0), 34, 'giro de la pieza (v<sub>c</sub>)', 0xc2410c, 1, 0.5)); H.add(flecha3(V(92, yc, R + 8), V(-1, 0, 0), 24, 0x1d4ed8, 'avance', { r: 0.8 })); }
    if (c.cotas) { root.add(cota(V(L, 0, -r0), V(L, 0, r0), V(0, 1, 0), 34, 'Ø23 antes'), cota(V(0, 0, -r1), V(0, 0, r1), V(0, 1, 0), 34, 'Ø29 después')); H.add(cota(V(75, yc, -1 - R), V(75, yc, -1 + R), V(0, -1, 0), R + 8, `barra Ø${p.barra}`, 0x374151)); }
    const entra = Dm <= 23; let uF = -1;
    const recorrido = (u, d = 0) => { const xt = entra ? L + 6 - (L + 4) * u : L + 8 - 2 * u; H.position.x = xt; if (!c.corte) gira.rotation.x = -d * 1.5; vg.visible = entra && xt < L; if (u === uF) return; uF = u; const x = Math.max(0, Math.min(L, xt)); rv.set(x > 0.01 && x < L ? [[0, 30, C.bruto], [x - 1e-3, 30, C.bruto], [x + 1e-3, 30, C.bruto], [L, 30, C.bruto]] : [[0, 30, C.bruto], [L, 30, C.bruto]], q => q > x ? r1 : r0); };
    recorrido(0.4); const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
    return { root, meshes, recorrido, duracion: 8, aviso: entra ? '' : `La barra Ø${p.barra} necesita un agujero de ${Dm} mm como mínimo: no entra en Ø23.`, info: tabla([['Tu elección'], ['Agujero mínimo de la barra', Dm + ' mm'], ['¿Entra en Ø23?', entra ? 'sí' : 'no'], ['Ángulo de punta ε', eps + '°']]) };
  },
  solucion: () => `<h4>Plaquita: CCMT 09 T3 08-UM, calidad GC4035</h4><h4>Barra: S16R-SCLCR 09-M (Ø16, κ = 95°)</h4><ul><li><b>Barra Ø16</b>: admite agujeros desde 20 mm. La de Ø20 exige 25 mm y la de Ø25, 32 mm: no entran. La de Ø12 entra, pero es menos rígida.</li><li><b>ε = 80° (C)</b>: entre las formas que entran es la de punta más robusta. A mayor ángulo de punta, mayor tenacidad del filo, que es lo que pide un corte <b>intermitente</b>.</li><li><b>Positiva (C = 7°)</b>: menos fuerza, porque la barra trabaja en voladizo.</li><li><b>GC4035</b>: calidad tenaz, para condiciones difíciles (golpes).</li><li><b>Radio 0,8</b>: el mayor disponible sin provocar vibraciones.</li></ul>${poner({ barra: 16, forma: 'C' }, 'Poner esta herramienta en el dibujo ▸')}${CAT}`,
},
{
  id: 'tp4-3', titulo: '3 · Planeado de acero inoxidable', sub: 'fresado frontal, ap 8 mm',
  enunciado: p => `<h4>TP4 · Problema 3</h4><p>Seleccionar la plaquita para un <b>fresado frontal (planeado)</b> de acero <b>inoxidable austenítico</b> HB 180, con a<sub>p</sub> = ${n2(p.ap)} mm, f<sub>z</sub> = ${n2(p.fz)} mm/diente y v<sub>c</sub> = 160 m/min. Indicar el <b>material de la herramienta</b> y su característica fundamental.</p>`,
  defecto: { ap: 8, fz: 0.15, kappa: 90, D: 100 },
  controles: [{ k: 'kappa', label: 'κ de la fresa', tipo: 'select', num: true, opciones: [[90, '90° (escuadrar)'], [75, '75° (planear)'], [45, '45° (planear, ap chico)']] }, r('ap', 'ap profundidad', 1, 9, 0.5, 'mm'), r('fz', 'fz', 0.1, 0.21, 0.01, 'mm')],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: () => ({ t: V(20, 0, 5), d: V(0.6, -1, 0.7), dist: 560 }), det: { nombre: 'Acercarse a las plaquitas', dir: V(0.8, -0.8, 0.15), dist: 190, target: V(30, 0, 5) },
  construir: (p, c) => planeado({ L: 240, B: 75, ap: p.ap, D: 100, z: 6, kappa: p.kappa, fz: p.fz, l: 12.7 }, c),
  solucion: () => `<h4>Plaquita: SPKN 12 03 ED R, calidad 235 (GC235)</h4>${tabla([['S', 'cuadrada, 90°: cuatro filos robustos'], ['P', 'incidencia 11° (positiva): corta con menos fuerza'], ['K · N', 'tolerancia K · sin agujero ni rompevirutas'], ['12 · 03', 'filo 12,7 mm · espesor 3,18 mm'], ['κ', '75°'], ['a<sub>p</sub> máxima', '9 mm → 8 mm verifica'], ['f<sub>z</sub>', '0,18 (0,10–0,21) → 0,15 verifica'], ['v<sub>c</sub>', '210 a 135 m/min → 160 verifica']])}<h4>Material</h4><p><b>GC235: metal duro recubierto</b> con capas TiN-TiC-TiN. Su característica fundamental es la <b>gran tenacidad</b> ("muy robusto"): soporta la entrada y salida de cada diente y la tendencia del inoxidable austenítico a endurecerse y a pegarse al filo.</p><p>Con <b>κ = 75°</b> la viruta es más fina que con 90° para el mismo avance y la entrada en la pieza es más gradual.</p>${poner({ kappa: 75, ap: 8, fz: 0.15 }, 'Poner κ = 75° en el dibujo ▸')}${CAT}`,
},
{
  id: 'tp4-4', titulo: '4 · Tornillo sin fin en torno CNC', sub: 'secuencia de herramientas',
  enunciado: p => `<h4>TP4 · Problema 4</h4><p>Seleccionar las <b>herramientas y los portaherramientas</b> para fabricar en un torno CNC este tornillo sin fin, a partir de una barra de <b>SAE 1045, HB 160</b>:</p><ul><li>rosca trapezoidal de 30°, Tr 48 × 8, <b>dos entradas</b></li><li>zonas de cojinetes Ø17 y Ø20 rectificadas, con entallas para la salida del disco</li><li>ranura para aro de seguridad en el extremo izquierdo</li><li>cono de Ø16 a Ø14 y roscas <b>M18×1</b> y <b>M12×1</b></li></ul><p>Elegí la operación y mirala con ▶. Estás viendo: <b>${OPS[p.op].n}</b>.</p>`,
  defecto: { op: 0 },
  controles: [{ k: 'op', label: 'Operación', tipo: 'select', num: true, opciones: OPS.map((o, i) => [i, o.n]) }],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'], on: ['pieza', 'hta', 'maquina', 'mov', 'cotas'],
  cam: () => ({ t: V(125, -8, 0), d: V(0.15, -1, 0.7), dist: 400 }), det: { nombre: 'Acercarse a la operación', dir: V(0.2, -0.7, 0.9), dist: 130, target: x => V(x.xc, -14, 0) },
  construir(p, c) {
    const o = OPS[p.op], previas = OPS.slice(0, p.op).flatMap(q => q.p), hs = { desb: () => herramientaISO({ forma: 'C', estilo: 'L', re: 0.8, ic: 12.7, mango: '2525M' }), acab: () => herramientaISO({ forma: 'D', estilo: 'J', re: 0.4, ic: 9.525, mango: '2525M' }), garg: () => hoja(redonda(4), 'Plaquita redonda de 4 mm'), ran: () => hoja(recta(2), 'Plaquita de ranurar de 2 mm', C.ins, 4), rm: () => hoja(vee(1.6, 30, 0.12), 'Plaquita de roscar, 60°'), rt: () => hoja(vee(8, 15, 2.6), 'Plaquita de roscar trapezoidal, 30°', C.ins, 14) };
    let h = hs[o.h](); if (o.izq) { const g = new THREE.Group(); h.scale.x = -1; g.add(h); g.userData = { meshes: h.userData.meshes }; h = g; }
    // roscas ya hechas o en curso
    let roscas = []; const ROS = [{ op: 3, i: 0, a: 180, b: 190, r: 9, h: 0.61, P: 1, e: 1, t: 'm' }, { op: 3, i: 1, a: 224, b: 239, r: 6, h: 0.61, P: 1, e: 1, t: 'm' }, { op: 4, i: 0, a: 59, b: 120, r: 24, h: 4.5, P: 8, e: 2, t: 'tr' }];
    const extra = (i, v, gira) => { roscas.forEach(m => { gira.remove(m); m.geometry.dispose(); }); roscas = []; if (!c.pieza) return; for (const q of ROS) { const hecha = p.op > q.op || (p.op === q.op && i > q.i), curso = p.op === q.op && i === q.i; if (!hecha && !curso) continue; const x0 = hecha ? q.a : q.b - (q.b - q.a) * v; if (q.b - x0 < 0.2) continue; const m = roscaMesh(x0, q.b, q.r, q.h, q.P, q.e, q.t); gira.add(m); roscas.push(m); } };
    const x = torno({ L0: 240, inicial: [[0, 25], [240, 25]], previas, pasadas: o.p, hta: h, extra, contra: { x: 239.5, d: 12 }, giroX: 135, giroR: 36, rv: 4, av: 2.5, duracion: Math.min(18, 5 + o.p.length * 1.6), nombre: 'Tornillo sin fin',
      cotas: () => { const g = new THREE.Group(), ct = (a, b, t) => g.add(cota(V(a, 0, -25), V(b, 0, -25), V(0, 0, -1), 14, t)); g.add(cota(V(0, 0, -25), V(240, 0, -25), V(0, 0, -1), 30, '240 mm')); ct(0, 16, '16'); ct(16, 59, '43'); ct(59, 120, '61'); ct(120, 153, '33'); ct(157, 180, '23'); ct(180, 190, '10'); ct(190, 203, '13'); ct(203, 223, '20'); ct(224, 240, '16');
        const no = (xx, rr, t) => g.add(label3d(t, V(xx, 0, rr + 5), 0x1f2937, 'mini')); no(8, 8, 'Ø17 rect.'); no(38, 11, 'Ø22'); no(89, 24, 'Tr 48×8'); no(137, 13, 'Ø26'); no(168, 10, 'Ø20 rect.'); no(185, 15, 'M18×1'); no(213, 8, 'cono'); no(232, 11, 'M12×1'); return g; } }, c);
    if (c.maquina) { const iz = new THREE.Group(); iz.add(cil(V(0.5, 0, 0), V(-11, 0, 0), 5, C.maq2, 'Punto de arrastre', { r2: 0.01 }), cil(V(-11, 0, 0), V(-42, 0, 0), 22, C.maq, 'Punto de arrastre')); iz.children[0].rotation.z += Math.PI; x.root.add(iz); }
    x.xc = (o.p[0].x0 !== undefined ? (o.p[0].x0 + o.p[0].x1) / 2 : o.p[0].xa ?? o.p[0].pts[Math.floor(o.p[0].pts.length / 2)][0]); return x;
  },
  solucion(p) { const o = OPS[p.op];
    return `<h4>Operación que estás viendo</h4>${tabla([[o.n], ['Plaquita', o.util], ['Portaherramientas', o.porta]])}<p>${o.nota[0].toUpperCase() + o.nota.slice(1)}.</p><h4>Secuencia completa</h4><ol>${OPS.map((q, i) => `<li${i === p.op ? ' class="res"' : ''}>${q.n.slice(4)}: ${q.util} + ${q.porta}</li>`).join('')}<li>Rectificado de Ø17 y Ø20 (fuera del torno).</li></ol><h4>Criterios</h4><ul><li>Para HB 160 el catálogo permite subir v<sub>c</sub> con un factor ≈ 1,11 respecto de HB 180.</li><li>En las zonas rectificadas se deja sobrematerial (en clase: 0,5 mm) y en el resto 1 mm para el acabado.</li><li>La rosca de dos entradas se hace en dos series: se desplaza el comienzo un paso.</li></ul><p class="nota"><b>Ojo con "Tr 48 × 8, dos entradas":</b> si 8 es el paso entre filetes, el avance por vuelta es 16 mm (así está dibujada). Si 8 fuera el avance, el paso sería 4 y cambia la plaquita. Conviene consultarlo. Este problema no está resuelto en las clases grabadas.</p>${CAT}`; },
}];
TP4.forEach(m => { m.capas = capasDe(m.ks); m.capasDefecto = defDe(m.ks, m.on); });
