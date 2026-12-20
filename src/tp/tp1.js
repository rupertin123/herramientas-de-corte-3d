// TP1 · Ecuaciones para las operaciones de mecanizado (9 problemas)
import { THREE, V, D2R, C, n2, tabla, F, caja, cil, prisma, circ, giro, flecha3, cota, label3d, rulo } from './kit.js';
import { torno, planeado, rectificado, capasDe, defDe } from './escenas.js';
import { construirMulti } from '../escena_multi.js';
import { psDe } from '../corte.js';

const PI = Math.PI;
const r = (k, label, min, max, step, unidad, extra = {}) => ({ k, label, step, dec: step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0, unidad: unidad ? ' ' + unidad : '', rango: () => [min, max], ...extra });
const seg = t => t < 90 ? `${n2(t, 1)} s` : `${n2(t / 60, 2)} min (${n2(t, 0)} s)`;
const ver = (kappa, a, p, txt = 'Ver esta viruta en detalle (cuchilla con los mismos κ, a y p) ▸') => `<p><button class="btn" onclick='__visor.cargar("cuchilla-soldada");__visor.set(${JSON.stringify({ operacion: 'desbaste', kappa, kappa2: Math.max(5, Math.min(75, 95 - kappa)), a, p, R: 0.8, pieza: 'ac_045', gamma: 10, alpha: 6 })})'>${txt}</button></p>`;
const fijo = '<p class="nota">Los deslizadores recalculan la resolución con los datos que elijas.</p>';

export const TP1 = [
{
  id: 'tp1-1', titulo: '1 · Cilindrado: desbaste y acabado', sub: 'tiempo y potencia',
  enunciado: p => `<h4>TP1 · Problema 1</h4><p>Pieza de <b>acero al carbono</b>, Ø${n2(p.D)} mm, longitud a mecanizar ${n2(p.L)} mm, κ = ${p.k}°. Calcular el <b>tiempo de mecanizado</b> y la <b>potencia</b> de:</p><ul><li>a) desbaste: p = 6 mm, f = 0,5 mm/rev, v<sub>c</sub> = 190 m/min</li><li>b) acabado: p = 0,5 mm, f = 0,10 mm/rev, v<sub>c</sub> = 300 m/min</li></ul><p>Elegí el caso en "Operación".</p>`,
  defecto: { caso: 'a', D: 70, L: 210, k: 45, ap: 6, f: 0.5, vc: 190 },
  controles: [{ k: 'caso', label: 'Operación', tipo: 'select', opciones: [['a', 'a) Desbaste'], ['b', 'b) Acabado']], onSet: p => Object.assign(p, p.caso === 'a' ? { ap: 6, f: 0.5, vc: 190 } : { ap: 0.5, f: 0.1, vc: 300 }) },
    r('D', 'Ø pieza', 30, 120, 1, 'mm'), r('L', 'longitud a mecanizar', 80, 300, 5, 'mm'), { k: 'k', label: 'κ situación', tipo: 'select', num: true, opciones: [[45, '45°'], [75, '75°'], [95, '95°']] }, r('ap', 'p profundidad', 0.5, 8, 0.5, 'mm'), r('f', 'f avance', 0.05, 0.8, 0.05, 'mm/rev'), r('vc', 'vc velocidad de corte', 50, 400, 5, 'm/min')],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas', 'lupa'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'],
  cam: p => ({ t: V(p.L * 0.5, -20, 0), d: V(0.35, -1, 0.62), dist: p.L * 2.5 + 80 }),
  construir(p, c) {
    const R = p.D / 2, est = { 45: ['S', 'S'], 75: ['S', 'B'], 95: ['C', 'L'] }[p.k];
    return torno({ L0: p.L, inicial: [[-30, R], [p.L, R]], pasadas: [{ tipo: 'cil', nombre: p.caso === 'a' ? 'Desbaste' : 'Acabado', x0: p.L, x1: 0, r0: R, r1: R - p.ap, kappa: p.k }], hta: { forma: est[0], estilo: est[1], re: p.caso === 'a' ? 1.2 : 0.8 },
      plato: { x: -8, r: R, agarre: 0, rp: R }, contra: { x: p.L, d: R * 0.7 }, giroX: p.L * 0.8, giroR: R * 1.25, rv: 8, av: Math.max(2, p.ap),
      cotas: () => { const g = new THREE.Group(); g.add(cota(V(0, 0, -R), V(p.L, 0, -R), V(0, 0, -1), 26, `L = ${n2(p.L)} mm`), cota(V(p.L * 0.06, 0, -R), V(p.L * 0.06, 0, R), V(0, 1, 0), R * 1.5, `Ø${n2(p.D)}`)); return g; },
      lupa: { P: V(p.L * 0.72, 0, R * 3.2), f: p.f, ap: p.ap, k: p.k, esc: 40 / p.ap } }, c);
  },
  solucion(p) {
    const n = 1000 * p.vc / (PI * p.D), tm = p.L / (p.f * n) * 60, dm = p.D - 2 * p.ap, Zw = PI * p.f * p.ap * (n / 60) * (dm + p.ap), ac = p.f * Math.sin(p.k * D2R), ps = psDe('carbono', ac);
    return `<h4>1. Revoluciones</h4>${F(`n = 1000·v<sub>c</sub> / (π·d) = 1000·${n2(p.vc)} / (π·${n2(p.D)}) = <b>${n2(n, 0)} rpm</b>`)}<h4>2. Tiempo de mecanizado</h4>${F(`t<sub>m</sub> = l<sub>w</sub> / (f·n) = ${n2(p.L)} / (${n2(p.f)}·${n2(n, 0)}) = <b>${seg(tm)}</b>`)}
    <h4>3. Volumen removido por unidad de tiempo</h4>${F(`Z<sub>w</sub> = π·f·a<sub>p</sub>·n·(d<sub>m</sub> + a<sub>p</sub>), con d<sub>m</sub> = ${n2(dm)} mm y n = ${n2(n / 60, 1)} rps`)}${F(`Z<sub>w</sub> = <b>${n2(Zw, 0)} mm³/s</b>`)}
    <h4>4. Energía específica y potencia</h4>${F(`a<sub>c</sub> = f·sen κ = ${n2(ac, 3)} mm → gráfico p<sub>s</sub>–a<sub>c</sub>, aceros al carbono: p<sub>s</sub> ≈ ${n2(ps, 1)} GJ/m³`)}${F(`P<sub>m</sub> = p<sub>s</sub>·Z<sub>w</sub> ≈ <b>${n2(ps * Zw / 1000, 1)} kW</b>`)}
    <p>El acabado remueve mucho menos material, pero <b>gasta más energía por mm³</b>: la viruta es más fina y p<sub>s</sub> sube (efecto tamaño). Por eso su tiempo es mayor aunque la potencia sea chica.</p><p class="nota">p<sub>s</sub> se lee de un gráfico logarítmico: una diferencia de ±10 % es normal. El acabado se calcula sobre Ø${n2(p.D)}, como en la clase de consulta.</p>${ver(Math.min(95, p.k), p.f, p.ap)}${fijo}`;
  },
},
{
  id: 'tp1-2', titulo: '2 · Refrentado de una brida', sub: 'n máxima y tiempo',
  enunciado: p => `<h4>TP1 · Problema 2</h4><p>Se refrenta en un torno una <b>brida</b> de d<sub>e</sub> = ${n2(p.De)} mm y d<sub>i</sub> = ${n2(p.Di)} mm con una plaquita <b>CNMG 09 03 04-PM</b>.</p><ul><li>¿Qué <b>n</b> adoptar para que v<sub>c</sub> no supere el máximo que admite la plaquita?</li><li>¿Cuál es el <b>tiempo de mecanizado</b>?</li><li>¿Cuál es la <b>cantidad máxima de metal removido</b> por unidad de tiempo con la profundidad máxima?</li></ul>`,
  defecto: { De: 220, Di: 140, f: 0.2, ap: 4, vc: 335 },
  controles: [r('De', 'd exterior', 160, 300, 5, 'mm'), r('Di', 'd interior', 40, 150, 5, 'mm'), r('f', 'f avance', 0.1, 0.3, 0.01, 'mm/rev', { intervalo: () => 'catálogo CNMG 09 03 04-PM: 0,20 (0,10–0,30)' }), r('ap', 'p profundidad', 0.4, 4, 0.2, 'mm', { intervalo: () => 'catálogo: 0,4 a 4 mm' }), r('vc', 'vc máxima', 255, 335, 5, 'm/min', { intervalo: () => 'catálogo: 335 (f 0,1) · 295 (f 0,2) · 255 (f 0,3)' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas', 'corte'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: p => ({ t: V(10, -p.De * 0.15, 0), d: V(1, -0.75, 0.55), dist: p.De * 2.7 }),
  construir(p, c) {
    const R = p.De / 2, e = 32;
    return torno({ L0: e, inicial: [[0, R], [e, R]], ri: p.Di / 2, pasadas: [{ tipo: 'frente', nombre: 'Refrentado', xf: e - p.ap, r0: R, r1: p.Di / 2 }], hta: { forma: 'C', estilo: 'L', re: 0.4, ic: 9.525, mango: '2525M' },
      plato: { x: -22, r: R * 0.75, agarre: 36, rp: R }, giroX: e + 3, giroR: R * 1.12, giroE: 0.7, rv: 9, av: 5, virRot: -PI / 2,
      cotas: () => { const g = new THREE.Group(); g.add(cota(V(e + 2, 0, -R), V(e + 2, 0, R), V(1, 0, 0), 40, `d<sub>e</sub> = ${n2(p.De)}`), cota(V(e + 1, 0, -p.Di / 2), V(e + 1, 0, p.Di / 2), V(1, 0, 0), 16, `d<sub>i</sub> = ${n2(p.Di)}`)); return g; } }, c);
  },
  solucion(p) {
    const n = 1000 * p.vc / (PI * p.De), tm = (p.De - p.Di) / (2 * p.f * n) * 60, Z = PI * p.f * p.ap * n * p.De;
    return `<h4>1. Datos de la plaquita</h4><p>CNMG 09 03 04-PM: f = 0,20 (0,10–0,30) mm/rev, a<sub>p</sub> = 0,4 a 4 mm, v<sub>c</sub> máxima = 335 m/min.</p><h4>2. Revoluciones</h4><p>La velocidad es máxima en el <b>diámetro exterior</b>:</p>${F(`n = 1000·${n2(p.vc)} / (π·${n2(p.De)}) = <b>${n2(n, 0)} rpm</b>`)}<h4>3. Tiempo</h4><p>La herramienta recorre el radio, no el diámetro:</p>${F(`t<sub>m</sub> = (d<sub>e</sub> − d<sub>i</sub>) / (2·f·n) = ${n2(p.De - p.Di)} / (2·${n2(p.f)}·${n2(n, 0)}) = <b>${seg(tm)}</b>`)}<h4>4. Metal removido máximo</h4>${F(`Z<sub>w máx</sub> = π·f·a<sub>p</sub>·n·d<sub>e</sub> = <b>${n2(Z, 0)} mm³/min</b> ≈ ${n2(Z / 60, 0)} mm³/s`)}<p>Con n constante, v<sub>c</sub> y Z<sub>w</sub> <b>bajan al acercarse al centro</b>: al llegar a d<sub>i</sub> la velocidad es ${n2(p.vc * p.Di / p.De, 0)} m/min.</p><p class="nota">335 m/min es el valor del catálogo para el avance mínimo (0,10). Para f = 0,20 el valor central es 295 m/min; el problema pide "el máximo aceptado".</p>${fijo}`;
  },
},
{
  id: 'tp1-3', titulo: '3 · Lote de 200 barras', sub: 'desbaste a máxima potencia',
  enunciado: p => `<h4>TP1 · Problema 3</h4><p>Tornear <b>${n2(p.N)} barras</b> de Ø80 × 300 mm hasta <b>Ø65 en 150 mm</b> de longitud. Desbaste a máxima potencia y un ligero acabado a 1500 rpm. Motor de ${n2(p.P)} kW, eficiencia ${n2(p.eta)} %. Energía específica 2,73 GJ/m³; regreso de la herramienta 1 s; cambio de pieza 120 s. Plaquita <b>DNMG 11 04 04-PM</b>.</p><ul><li>a) Tiempo total de producción del lote.</li><li>b) Velocidad media de corte en desbaste y en acabado.</li></ul>`,
  defecto: { N: 200, P: 20, eta: 70, ps: 2.73, f: 0.3, fa: 0.1, apa: 0.5 },
  controles: [r('N', 'barras del lote', 10, 500, 10, ''), r('P', 'potencia del motor', 5, 40, 1, 'kW'), r('eta', 'eficiencia', 50, 95, 5, '%'), r('ps', 'ps energía específica', 1, 5, 0.01, 'GJ/m³'), r('f', 'f en desbaste', 0.1, 0.3, 0.01, 'mm/rev', { intervalo: () => 'catálogo DNMG 11 04 04-PM: 0,1–0,3' }), r('fa', 'f en acabado', 0.05, 0.3, 0.01, 'mm/rev'), r('apa', 'p de acabado', 0.5, 1.5, 0.1, 'mm', { intervalo: () => 'catálogo: ap de 0,4 a 5 mm' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: () => ({ t: V(185, -15, 0), d: V(0.35, -1, 0.6), dist: 520 }),
  construir(p, c) {
    const ad = (7.5 - p.apa) / 2, R1 = 40 - ad, R2 = 40 - 2 * ad, q = { x0: 300, x1: 150, kappa: 90 };
    const ret = (r1) => ({ tipo: 'retorno', nombre: 'Regreso de la herramienta', x0: 150, x1: 300, r1, sep: 4, w: 0.25 });
    return torno({ L0: 300, inicial: [[60, 40], [300, 40]], pasadas: [{ ...q, nombre: 'Desbaste 1', r0: 40, r1: R1 }, ret(R1), { ...q, nombre: 'Desbaste 2', r0: R1, r1: R2 }, ret(R2), { ...q, nombre: 'Acabado', r0: R2, r1: 32.5, w: 1.6 }], hta: { forma: 'D', estilo: 'J', re: 0.4, ic: 9.525 }, duracion: 20,
      plato: { x: 60, r: 40, agarre: 30, rp: 40 }, giroX: 130, giroR: 52, rv: 8, av: 4,
      cotas: () => { const g = new THREE.Group(); g.add(cota(V(150, 0, -40), V(300, 0, -40), V(0, 0, -1), 24, '150 mm'), cota(V(110, 0, -40), V(110, 0, 40), V(0, 1, 0), 62, 'Ø80'), cota(V(285, 0, -32.5), V(285, 0, 32.5), V(0, 1, 0), 62, 'Ø65 final')); return g; } }, c);
  },
  solucion(p) {
    const Pm = p.P * p.eta / 100, Z = Pm * 1000 / p.ps, ad = (7.5 - p.apa) / 2, d1 = 80 - 2 * ad, d2 = d1 - 2 * ad, n1 = Z / (PI * p.f * ad * (d1 + ad)), n2r = Z / (PI * p.f * ad * (d2 + ad)), t1 = 150 / (p.f * n1), t2 = 150 / (p.f * n2r), t3 = 150 / (p.fa * 25), tc = t1 + t2 + t3, tt = tc + 3 + 120;
    const vm = (n, D, d) => PI * n * 60 * (D + d) / 2 / 1000;
    return `<h4>1. Potencia disponible en el corte</h4>${F(`P<sub>m</sub> = ${n2(p.P)}·${n2(p.eta / 100)} = ${n2(Pm, 1)} kW → Z<sub>w</sub> = P<sub>m</sub>/p<sub>s</sub> = <b>${n2(Z, 0)} mm³/s</b>`)}
    <h4>2. Pasadas</h4><p>Hay que bajar 7,5 mm de radio y la plaquita admite hasta 5 mm: <b>2 desbastes de ${n2(ad)} mm + 1 acabado de ${n2(p.apa)} mm</b>.</p>
    <h4>3. Revoluciones y tiempos</h4>${F('n = Z<sub>w</sub> / [π·f·a<sub>p</sub>·(d<sub>m</sub> + a<sub>p</sub>)] · t<sub>m</sub> = l<sub>w</sub>/(f·n)')}${tabla([['Desbaste 1 (Ø80 → Ø' + n2(d1) + ')', `${n2(n1, 1)} rps · ${n2(t1, 1)} s`], ['Desbaste 2 (Ø' + n2(d1) + ' → Ø' + n2(d2) + ')', `${n2(n2r, 1)} rps · ${n2(t2, 1)} s`], ['Acabado (1500 rpm, f ' + n2(p.fa) + ')', `25 rps · ${n2(t3, 1)} s`], ['Corte por pieza', `${n2(tc, 0)} s`], ['Regresos (3 × 1 s) + cambio', '123 s'], ['Total por pieza', `${n2(tt, 0)} s`]])}
    <h4>a) Lote</h4>${F(`${n2(p.N)} · ${n2(tt, 0)} s = <b>${n2(p.N * tt, 0)} s ≈ ${n2(p.N * tt / 3600, 1)} h</b>`)}<h4>b) Velocidades medias</h4>${F(`v<sub>m</sub> = π·n·(d<sub>w</sub> + d<sub>m</sub>)/2 → desbaste <b>${n2(vm(n1, 80, d1), 0)}</b> y <b>${n2(vm(n2r, d1, d2), 0)} m/min</b>; acabado <b>${n2(vm(25, d2, 65), 0)} m/min</b>`)}<p>Más de la mitad del tiempo por pieza no es corte: es montar y desmontar.</p>${fijo}`;
  },
},
{
  id: 'tp1-4', titulo: '4 · Disco en torno vertical', sub: 'la potencia cae hacia el centro',
  enunciado: () => `<h4>TP1 · Problema 4</h4><p>Un disco de <b>Ø1 m</b> con agujero central de 400 mm se refrenta <b>de afuera hacia adentro</b> en un torno vertical de 12 kW. p = 6 mm, p<sub>s</sub> = 3,5·10⁹ J/m³.</p><ul><li>a) Tiempo de mecanizado.</li><li>b) Potencia al comienzo.</li><li>c) Potencia justo antes de terminar.</li></ul>`,
  defecto: { De: 1000, Di: 400, ap: 6, ps: 3.5, n: 0.5, f: 0.25 },
  controles: [r('De', 'd exterior', 600, 1400, 20, 'mm'), r('Di', 'd interior', 100, 600, 20, 'mm'), r('ap', 'p profundidad', 1, 10, 0.5, 'mm'), r('ps', 'ps energía específica', 1, 6, 0.1, 'GJ/m³'), r('n', 'n', 0.1, 2, 0.05, 'rps', { intervalo: () => 'clase de consulta: 0,5 rps' }), r('f', 'f avance', 0.05, 1, 0.05, 'mm/rev', { intervalo: () => 'clase de consulta: 0,25 mm/rev' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas', 'corte'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: p => ({ t: V(0, 0, 60), d: V(0.55, -1, 0.75), dist: p.De * 2.5 }),
  construir(p, c) {
    const R = p.De / 2, e = 110, k = 4, big = { forma: 'C', estilo: 'L', re: 1.6, ic: 19.05, mango: '3232P' };
    const x = torno({ L0: e, inicial: [[0, R], [e, R]], ri: p.Di / 2, pasadas: [{ tipo: 'frente', nombre: 'Refrentado', xf: e - Math.max(p.ap, 2), r0: R, r1: p.Di / 2 }], hta: big, esc: k, plato: null, giroX: e + 8, giroR: R * 1.1, giroE: 0.5, rv: 22, av: 12, virRot: -PI / 2 }, c);
    // torno vertical: el eje de giro (X) pasa a ser vertical y la herramienta baja desde arriba
    const g = new THREE.Group(); g.add(x.root); x.root.rotation.y = -PI / 2; const H = x.root;
    H.traverse(o => { if (o.userData.codigo) { o.scale.setScalar(2.2); } });
    if (c.maquina) { g.add(cil(V(0, 0, -70), V(0, 0, 0), R * 1.12, C.maq, 'Plato horizontal del torno vertical'), cil(V(0, 0, -190), V(0, 0, -70), R * 0.8, C.maq2, 'Base')); for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.add(caja(R, R * 1.1, -40, 40, 0, 60, C.maq2, 'Garra')); q.rotation.z = i * 2 * PI / 3 + 0.6; g.add(q); } }
    if (c.cotas) g.add(cota(V(-R, 0, e), V(R, 0, e), V(0, 1, 0.25), R * 1.25, `Ø${n2(p.De)}`), cota(V(-p.Di / 2, 0, e), V(p.Di / 2, 0, e), V(0, 1, 0.25), p.Di * 0.62, `Ø${n2(p.Di)}`));
    const lab = new THREE.Group(); g.add(lab);
    return { ...x, root: g, txtRecorrido: (u, sol) => { const d = p.De + (p.Di - p.De) * u; return sol ? `Ø ${n2(d, 0)} mm · P = ${n2(p.ps * PI * p.f * p.ap * p.n * d / 1000, 2)} kW` : `Ø ${n2(d, 0)} mm`; } };
  },
  solucion(p) {
    const t = (p.De - p.Di) / (2 * p.f * p.n), P = d => p.ps * PI * p.f * p.ap * p.n * d / 1000;
    return `<h4>Datos elegidos</h4><p>n = ${n2(p.n)} rps y f = ${n2(p.f)} mm/rev (valores usados en la clase de consulta, dentro de los orientativos de la tabla 1-1).</p><h4>a) Tiempo</h4>${F(`t<sub>m</sub> = (d<sub>e</sub> − d<sub>i</sub>) / (2·f·n) = ${n2(p.De - p.Di)} / (2·${n2(p.f)}·${n2(p.n)}) = <b>${n2(t, 0)} s ≈ ${n2(t / 60, 1)} min</b>`)}<h4>b) Potencia al comienzo (Ø${n2(p.De)})</h4>${F(`P = p<sub>s</sub>·π·f·a<sub>p</sub>·n·d = <b>${n2(P(p.De), 2)} kW</b>${P(p.De) > 12 ? ' ⚠ supera los 12 kW del torno' : ' (menor que 12 kW: verifica)'}`)}<h4>c) Potencia al terminar (Ø${n2(p.Di)})</h4>${F(`P = <b>${n2(P(p.Di), 2)} kW</b>`)}<p>Con n constante, la velocidad de corte, y por lo tanto Z<sub>w</sub> y la potencia, son <b>proporcionales al diámetro</b>. Mirá el valor debajo del dibujo mientras avanza.</p>${fijo}`;
  },
},
{
  id: 'tp1-5', titulo: '5 · Limadora: 800 piezas', sub: 'dobles carreras',
  enunciado: p => `<h4>TP1 · Problema 5</h4><p>En una <b>limadora de 4 kW</b> se mecanizan ${n2(p.N)} piezas de acero de 80 kg/mm², de 160 × 100 mm, con p = ${n2(p.ap)} mm y herramienta de <b>acero rápido</b>, en una sola operación con terminación aceptable.</p><ul><li>a) Tiempo total de las ${n2(p.N)} piezas.</li><li>b) Metal removido por unidad de tiempo.</li></ul>`,
  defecto: { N: 800, L: 160, B: 100, ap: 5, f: 0.4, n: 28 },
  controles: [r('N', 'piezas', 1, 1000, 1, ''), r('L', 'largo', 60, 300, 10, 'mm'), r('B', 'ancho', 40, 200, 10, 'mm'), r('ap', 'p profundidad', 1, 8, 0.5, 'mm'), r('f', 'f avance por doble carrera', 0.05, 0.75, 0.05, 'mm', { intervalo: () => 'tabla: 0,05 a 0,75' }), { k: 'n', label: 'n dobles carreras/min', tipo: 'select', num: true, opciones: [[28, '28 (tabla 149.2 para v ≈ 12 y carrera 200)'], [40, '40'], [52, '52'], [20, '20']] }],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: p => ({ t: V(p.L / 2, 0, 10), d: V(-0.55, -1, 0.75), dist: p.L * 3.4 }),
  construir(p, c) {
    const root = new THREE.Group(), { L, B, ap } = p, H = 45, w = new THREE.Group(); root.add(w); const NS = 14, dy = B / NS;
    const cajaU = (col, nom) => { const m = caja(0, 1, 0, 1, 0, 1, col, nom); m.position.set(0, 0, 0); return m; }, pon = (m, x0, x1, y0, y1, z0, z1) => { m.visible = x1 - x0 > 0.01 && y1 - y0 > 0.01; m.scale.set(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), z1 - z0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); };
    const base = caja(0, L, 0, B, -H, 0, C.mec, 'Pieza: superficie limada'), cru = cajaU(C.bruto, 'Pieza: superficie a limar'), fila = cajaU(C.corte, 'Franja que se está cortando'); if (c.pieza) w.add(base, cru, fila);
    if (c.maquina) w.add(caja(-40, L + 40, -35, B + 35, -H - 30, -H, C.maq, 'Mesa de la limadora'), caja(L * 0.1, L * 0.9, -18, 0, -H, -14, C.maq2, 'Mordaza'), caja(L * 0.1, L * 0.9, B, B + 18, -H, -14, C.maq2, 'Mordaza'));
    const T = new THREE.Group(); root.add(T); // punta en el origen, corta hacia +X
    const cu = prisma([[0, 0], [-20 * Math.cos(0.2), 20 * Math.sin(0.2) + 30], [-20, 75], [0, 75], [-2.5 + 8, 26]].map(q => [q[0] * 1, q[1]]).reverse(), 14, 0x8a6d3b, 'Cuchilla de acero rápido', 'xz'); cu.position.y = -7; if (c.hta) T.add(cu);
    if (c.maquina) T.add(caja(-32, 6, -26, 26, 62, 108, C.maq2, 'Portaherramientas (charnela)'), caja(-250, -30, -32, 32, 78, 130, C.maq, 'Carnero'));
    const v = rulo(7, 5, 0.8, 1.2); v.rotation.z = -PI / 2; v.position.set(3, 2, 2); if (c.viruta) T.add(v);
    if (c.fuerza) T.add(flecha3(V(0, 0, 0), V(-1, 0, 0), 45, 0xc2410c, 'F<sub>c</sub>', { r: 1.2 }));
    if (c.mov) { root.add(flecha3(V(-40, -B * 0.5, 70), V(1, 0, 0), 60, 0xc2410c, 'carrera de trabajo (v<sub>c</sub>)', { r: 1.1 }), flecha3(V(60, -B * 0.5, 90), V(-1, 0, 0), 60, 0x6b7280, 'retorno en vacío', { r: 0.8 }), flecha3(V(L + 25, B * 0.75, 12), V(0, -1, 0), 40, 0x1d4ed8, 'avance de la mesa f', { r: 1.1 })); }
    if (c.cotas) w.add(cota(V(0, 0, -H), V(L, 0, -H), V(0, -1, 0), 50, `${n2(L)} mm`), cota(V(L, 0, -H), V(L, B, -H), V(1, 0, 0), 55, `${n2(B)} mm`), cota(V(-20, 0, ap), V(L + 20, 0, ap), V(0, -1, 0.9), 60, `carrera = ${n2(L)} + 20 + 20 = ${n2(L + 40)} mm`, 0xc2410c));
    const recorrido = u => {
      const s = Math.min(NS - 1e-6, u * NS), i = Math.floor(s), q = s - i, ida = q < 0.62, xt = ida ? -20 + (L + 40) * q / 0.62 : L + 20 - (L + 40) * (q - 0.62) / 0.38, y0 = i * dy, y1 = y0 + dy;
      w.position.y = -(i + (ida ? 0 : (q - 0.62) / 0.38)) * dy; pon(cru, 0, L, y1, B, 0, ap); pon(fila, ida ? Math.max(0, Math.min(L, xt)) : L, L, y0, y1, 0, ap); if (u >= 1) { cru.visible = fila.visible = false; }
      T.position.set(xt, dy / 2, ida ? 0 : 6 + ap); T.rotation.y = 0; v.visible = ida && xt > 2 && xt < L;
    };
    const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
    return { root, meshes, recorrido, duracion: 22, txtRecorrido: u => `franja ${Math.min(NS, Math.floor(u * NS) + 1)} de ${NS} <small>(avance dibujado ampliado)</small>` };
  },
  solucion(p) {
    const c = p.L + 40, t = p.B / (p.f * p.n);
    return `<h4>1. Carrera</h4>${F(`l = ${n2(p.L)} + 20 + 20 = <b>${n2(c)} mm</b> (entrada y salida)`)}<h4>2. Velocidad y dobles carreras</h4><p>Tabla 149.1: acero de 80 kg/mm² con acero rápido → v ≈ 12 m/min. Tabla 149.2: la máquina da <b>${p.n} dobles carreras/min</b>.</p>${F(`v<sub>real</sub> ≈ 10,2 m/min con 28 dobles carreras y 200 mm (tabla 149.2)`)}<h4>3. Tiempo</h4>${F(`t<sub>m</sub> = b / (f·n) = ${n2(p.B)} / (${n2(p.f)}·${p.n}) = <b>${n2(t, 2)} min</b> por pieza`)}${F(`lote = ${n2(p.N)} · ${n2(t, 2)} = ${n2(p.N * t, 0)} min ≈ <b>${n2(p.N * t / 60, 0)} h</b>`)}<p class="nota">En la clase se redondeó a 9 min por pieza: 7200 min = 120 h.</p><h4>4. Metal removido durante el corte</h4>${F(`Z<sub>w</sub> = f·a<sub>p</sub>·v = ${n2(p.f)}·${n2(p.ap)}·10.200 = <b>${n2(p.f * p.ap * 10200, 0)} mm³/min</b>`)}<p class="nota">v = 10,2 m/min es el valor de la tabla para 28 dobles carreras; si cambiás n, releé la velocidad en la tabla.</p>${fijo}`;
  },
},
{
  id: 'tp1-6', titulo: '6 · Taladrado con mecha helicoidal', sub: 'fundición gris',
  enunciado: p => `<h4>TP1 · Problema 6</h4><p>En una pieza de <b>fundición gris de 20 kg/mm²</b> se hace un agujero de Ø${n2(p.D)} mm y ${n2(p.L)} mm de largo con mecha helicoidal de <b>acero rápido</b>.</p><ul><li>a) Tiempo necesario.</li><li>b) Cantidad máxima de metal removido por unidad de tiempo.</li></ul>`,
  defecto: { D: 15, L: 65, f: 0.3, v: 21 },
  controles: [r('D', 'Ø agujero', 6, 30, 1, 'mm'), r('L', 'longitud', 20, 120, 5, 'mm'), r('f', 's avance', 0.05, 0.6, 0.01, 'mm/rev', { intervalo: () => 'tabla 89.1, Ø15, fundición hasta 22 kg/mm²: 0,30' }), r('v', 'v velocidad', 5, 40, 1, 'm/min', { intervalo: () => 'tabla 89.1: 21' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'fuerza', 'cotas'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas'],
  cam: p => ({ t: V(0, 0, 5), d: V(0.45, -1, 0.4), dist: 190 + p.L * 2.1 }),
  construir(p, c) {
    const root = new THREE.Group(), R = p.D / 2, W = 45, Lp = p.L, Z0 = Lp / 2, hp = R / Math.tan(59 * D2R);
    // media pieza, cortada por el plano del eje (y = 0); la mitad de atrás es y > 0
    const arr = prisma([[-W, 0], [-R, 0], ...circ(R, 24, 0, 0, PI, 0).slice(1, -1), [R, 0], [W, 0], [W, W], [-W, W]], 1, C.bruto, 'Pieza de fundición (cortada por la mitad)'), aba = prisma([[-W, 0], [W, 0], [W, W], [-W, W]], 1, C.bruto, 'Pieza de fundición (cortada por la mitad)');
    const pared = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 40, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: C.mec, side: THREE.DoubleSide })); pared.rotation.x = PI / 2; pared.geometry.translate(0, 0.5, 0);
    const fondo = new THREE.Mesh(new THREE.ConeGeometry(R, hp, 40, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: C.corte, side: THREE.DoubleSide })); fondo.rotation.x = -PI / 2; if (c.pieza) root.add(arr, aba, pared, fondo);
    if (c.maquina) root.add(caja(-W - 30, W + 30, -30, W + 30, -Z0 - 24, -Z0 - 4, C.maq, 'Mesa de la taladradora'), caja(-W, -W + 18, 2, W, -Z0 - 4, -Z0, C.maq2, 'Paralela'), caja(W - 18, W, 2, W, -Z0 - 4, -Z0, C.maq2, 'Paralela'));
    const B = construirMulti({ tipo: 'broca', D: p.D, psi: 30, sigma: 118, alphaD: 10 }, { superficies: true, angulos: {}, pieza: false }), br = new THREE.Group(), gi = new THREE.Group(); gi.add(B.root); br.add(gi); if (c.hta) root.add(br);
    const LB = R * 7 + 22; if (Lp + 10 > R * 7) B.root.scale.z = (Lp + 16) / (R * 7);
    const Lz = LB * B.root.scale.z; if (c.maquina) gi.add(cil(V(0, 0, Lz - 10), V(0, 0, Lz + 26), Math.max(14, R * 1.8), C.maq2, 'Mandril portabrocas'), cil(V(0, 0, Lz + 26), V(0, 0, Lz + 62), 11, C.maq, 'Husillo'));
    if (c.mov) br.add(giro(V(0, 0, Lz + 40), V(0, 0, 1), 26, 'giro de la mecha (v)', 0xc2410c, 1, 3.4), flecha3(V(34, 0, Lz + 24), V(0, 0, -1), 26, 0x1d4ed8, 'avance s', { r: 0.9 }));
    if (c.fuerza) br.add(flecha3(V(0, 0, 0), V(0, 0, 1), 26, 0xc2410c, 'fuerza de avance', { r: 0.9 }));
    if (c.cotas) root.add(cota(V(W, 0, -Z0), V(W, 0, Z0), V(1, 0, 0), 16, `${n2(p.L)} mm`), cota(V(-R, 0, Z0), V(R, 0, Z0), V(0, -1, 0.2), 22, `Ø${n2(p.D)}`));
    const vg = new THREE.Group(); for (let i = 0; i < 9; i++) { const q = rulo(2 + i % 3 * 0.5, 1.6, 0.4, 0.35); const a = i * 2.2; q.position.set((R + 4 + i % 4 * 3) * Math.cos(a), Math.abs((R + 5) * Math.sin(a)) + 1, Z0 + 0.3); q.rotation.set(0, 0, a); vg.add(q); } if (c.viruta) root.add(vg);
    const recorrido = (u, d = 0) => { const prof = -hp - 6 + (Lp + 2 * hp + 10) * u, zt = Z0 - prof, zc = Math.max(-Z0, Math.min(Z0, zt + hp)), h = Z0 - zc; br.position.z = zt; gi.rotation.z = -d * 2.2;
      for (const m of [arr, pared]) { m.visible = h > 0.05; } arr.scale.z = Math.max(0.01, h); arr.position.z = zc; aba.visible = 2 * Z0 - h > 0.05; aba.scale.z = Math.max(0.01, 2 * Z0 - h); aba.position.z = -Z0; pared.scale.y = Math.max(0.01, h); pared.position.set(0, 0, zc); fondo.position.z = zc - hp / 2 + 0.05; fondo.visible = h > 0.05 && zc - hp > -Z0; vg.visible = h > 2; };
    const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); }); if (B.meshes) meshes.push(...B.meshes);
    return { root, meshes, recorrido, duracion: 9, txtRecorrido: u => `Taladrado · ${Math.round(u * 100)} %` };
  },
  solucion(p) {
    const n = 1000 * p.v / (PI * p.D), t = p.L / (p.f * n) * 60, Z = PI / 4 * p.D ** 2 * p.f * n;
    return `<h4>1. Tabla 89.1</h4><p>Fundición gris hasta 22 kg/mm², Ø15 mm, acero rápido: s = 0,30 mm/rev y v = 21 m/min.</p><h4>2. Revoluciones</h4>${F(`n = 1000·v/(π·d) = <b>${n2(n, 0)} rpm</b>`)}<h4>a) Tiempo</h4>${F(`t<sub>m</sub> = l<sub>w</sub>/(f·n) = ${n2(p.L)}/(${n2(p.f)}·${n2(n, 0)}) = <b>${seg(t)}</b>`)}<h4>b) Metal removido</h4>${F(`Z<sub>w</sub> = (π/4)·d²·f·n = <b>${n2(Z, 0)} mm³/min</b>`)}<p>La mecha tiene <b>dos filos</b>: cada uno corta f/2, por eso el espesor de viruta es a<sub>c</sub> = (f/2)·sen κ = ${n2(p.f / 2 * Math.sin(59 * D2R), 3)} mm, con κ = 59° (punta de 118°). La fundición da viruta discontinua.</p><p class="nota">No se suma el recorrido de la punta (≈ ${n2(p.D / 2 / Math.tan(59 * D2R), 1)} mm). Si lo agregás, el tiempo sube a ${seg((p.L + p.D / 2 / Math.tan(59 * D2R)) / (p.f * n) * 60)}.</p>${fijo}`;
  },
},
{
  id: 'tp1-7', titulo: '7 · Fresa cilíndrica', sub: 'desbaste de acero aleado',
  enunciado: p => `<h4>TP1 · Problema 7</h4><p>Placa de 100 × 50 mm de <b>acero aleado recocido de 74 kg/mm²</b>, con fresa cilíndrica de Ø${n2(p.D)} mm y ${p.z} dientes. Desbastado con profundidad ${n2(p.ae)} mm. Velocidades de la máquina: 37-49-64-86-113-147-197-260 rpm.</p><ul><li>a) Metal removido máximo.</li><li>b) Espesor de viruta no deformada.</li><li>c) Tiempo de mecanizado.</li></ul>`,
  defecto: { D: 90, z: 20, ae: 4, n: 49, vf: 80 },
  controles: [r('D', 'Ø fresa', 50, 120, 5, 'mm'), r('z', 'N dientes', 6, 24, 2, ''), r('ae', 'ae profundidad', 1, 10, 0.5, 'mm'), { k: 'n', label: 'n de la máquina', tipo: 'select', num: true, opciones: [37, 49, 64, 86, 113, 147, 197, 260].map(x => [x, x + ' rpm']) }, r('vf', "s' avance de la mesa", 20, 200, 5, 'mm/min', { intervalo: () => 'tabla 130.1, fresa cilíndrica, desbastado: 80 (v = 14 m/min)' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'],
  cam: p => ({ t: V(0, 0, 12), d: V(-0.45, -1, 0.5), dist: 330 }),
  construir(p, c) {
    const root = new THREE.Group(), R = p.D / 2, L = 100, B = 50, H = 35, w = new THREE.Group(); root.add(w);
    const fr = construirMulti({ tipo: 'fresa', alpha: 7, gamma: 12, D: p.D, z: p.z, ancho: 62, ae: p.ae }, { superficies: true, angulos: {}, pieza: false }), pv = new THREE.Group(); fr.root.position.z = -R; pv.add(fr.root); pv.position.z = R; if (c.hta) root.add(pv);
    if (c.maquina) { pv.add(cil(V(0, -75, 0), V(0, 75, 0), R * 0.3, C.maq2, 'Árbol portafresa'), cil(V(0, -44, 0), V(0, -32, 0), R * 0.45, C.maq, 'Anillo separador'), cil(V(0, 32, 0), V(0, 44, 0), R * 0.45, C.maq, 'Anillo separador')); w.add(caja(-30, L + 30, -B, B, -H - 25, -H, C.maq, 'Mesa de la fresadora')); for (const s of [-1, 1]) w.add(caja(8, L - 8, s * B / 2, s * (B / 2 + 14), -H, -8, C.maq2, 'Mordaza')); }
    let m = null, uF = -1; const hta = p.ae, xe = Math.sqrt(Math.max(0, R * R - (R - hta) ** 2));
    if (c.mov) root.add(giro(V(0, -48, R), V(0, -1, 0), R * 1.1, 'giro de la fresa (v)', 0xc2410c, -1, 3.9, 0.9), flecha3(V(-95, -B, 14), V(1, 0, 0), 42, 0x1d4ed8, "avance de la mesa s'", { r: 1.1 }));
    if (c.cotas) w.add(cota(V(0, -B / 2, -H), V(L, -B / 2, -H), V(0, -1, 0), 46, '100 mm'), cota(V(L, -B / 2, -H), V(L, B / 2, -H), V(1, 0, 0), 42, '50 mm'), cota(V(0, -B / 2, 0), V(0, -B / 2, p.ae), V(-1, 0, 0), 14, `a<sub>e</sub> = ${n2(p.ae)}`, 0x047857));
    if (c.lupa) { // viruta en "coma" entre dos dientes, ampliada
      const g = new THREE.Group(), fz = p.vf / (p.z * p.n), e = Math.min(120, 8 / fz), f = fz * e, am = Math.acos(1 - p.ae / R), v = [], ix = [], n = 24; for (let i = 0; i <= n; i++) { const a = am * i / n, x = -R * Math.sin(a), z = R - R * Math.cos(a); v.push(V(x, -33, z), V(x + 0 - f * Math.sin(a) * Math.sin(a) * 1.0 - 0, -33, z + f * Math.sin(a) * Math.cos(a))); if (i) { const k = 2 * i - 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
      const G = new THREE.BufferGeometry().setFromPoints(v); G.setIndex(ix); const q = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.9 })); q.renderOrder = 8; g.add(q, label3d(`viruta sin deformar de un diente <small>(espesor ×${n2(e, 0)})</small>`, V(-xe - 8, -33, p.ae + 14), 0x92400e, 'mini')); root.add(g); }
    const vg = new THREE.Group(); for (let i = 0; i < 6; i++) { const q = rulo(2.6, 9, 0.4, 0.5); q.rotation.z = PI / 2; q.position.set(-xe - 6 - i % 3 * 7, -18 + i * 7, p.ae + 3 + i % 2 * 5); vg.add(q); } if (c.viruta) root.add(vg);
    const recorrido = (u, d = 0) => { const x = -xe + (L + xe) * u; w.position.x = -(L - x); // x: material ya fresado medido desde el extremo derecho
      pv.rotation.y = d * 0.9; if (u === uF || !c.pieza) return; uF = u; if (m) { w.remove(m); m.geometry.dispose(); }
      const X0 = L - x, arc = []; for (let i = 0; i <= 14; i++) { const t = i / 14, xx = X0 - xe * t, z = R - Math.sqrt(Math.max(0, R * R - (xx - X0) ** 2)); if (xx >= 0 && xx <= L) arc.push([xx, z]); }
      const pf = u >= 1 ? [[0, -H], [L, -H], [L, 0], [0, 0]] : [[0, -H], [L, -H], ...(X0 < L ? [[L, 0]] : [[L, arc.length ? arc[0][1] : p.ae]]), ...arc, ...(X0 - xe > 0 ? [[0, p.ae]] : [])]; m = prisma(pf, B, C.mec, 'Placa de acero aleado', 'xz'); m.position.y = -B / 2; w.add(m); vg.visible = u > 0.03 && u < 0.97; };
    recorrido(0.4); const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
    return { root, meshes: [...meshes, ...(fr.meshes || [])], recorrido, duracion: 10, txtRecorrido: u => `Fresado · ${Math.round(u * 100)} %` };
  },
  solucion(p) {
    const no = 1000 * 14 / (PI * p.D), Z = p.ae * 50 * p.vf, h = 2 * p.vf / (p.z * p.n) * Math.sqrt(p.ae / p.D), en = Math.sqrt(p.ae * (p.D - p.ae)), t = (100 + en) / p.vf;
    return `<h4>1. Tabla 130.1</h4><p>Fresa cilíndrica, acero aleado recocido hasta 75 kg/mm², desbastado: v = 14 m/min, s' = 80 mm/min.</p>${F(`n = 1000·14/(π·${n2(p.D)}) = ${n2(no, 1)} → la máquina ofrece <b>${p.n === 49 ? '49 rpm' : `49 rpm (elegiste ${p.n})`}</b>`)}<h4>a) Metal removido</h4>${F(`Z<sub>w</sub> = a<sub>e</sub>·a<sub>p</sub>·v<sub>f</sub> = ${n2(p.ae)}·50·${n2(p.vf)} = <b>${n2(Z, 0)} mm³/min</b>`)}<h4>b) Espesor máximo de viruta</h4>${F(`a<sub>c máx</sub> = [2·v<sub>f</sub>/(N·n)]·√(a<sub>e</sub>/d<sub>t</sub>) = <b>${n2(h, 3)} mm</b>`)}<p>La viruta tiene forma de coma: empieza en cero y llega al máximo a la salida (fresado en oposición).</p><h4>c) Tiempo</h4>${F(`t<sub>m</sub> = [l<sub>w</sub> + √(a<sub>e</sub>·(d<sub>t</sub> − a<sub>e</sub>))]/v<sub>f</sub> = (100 + ${n2(en, 1)})/${n2(p.vf)} = <b>${seg(t * 60)}</b>`)}<p class="nota">Cálculo propio con las tablas de la hoja: no se resolvió en las clases grabadas.</p>${fijo}`;
  },
},
{
  id: 'tp1-8', titulo: '8 · Fresado frontal', sub: 'CoroMill R290.90',
  enunciado: p => `<h4>TP1 · Problema 8</h4><p>Fresado frontal de una pieza de <b>acero de baja aleación</b> de ${n2(p.L)} × ${n2(p.B)} mm, con p = ${n2(p.ap)} mm. Fresa CoroMill R290.90 con plaquitas R290.92-12 T3 08PPM-WM GC-A.</p><ul><li>a) Espesor máximo de viruta no deformada.</li><li>b) Metal removido máximo.</li><li>c) Tiempo de mecanizado.</li></ul>`,
  defecto: { L: 300, B: 50, ap: 5, D: 80, fz: 0.17, vc: 210 },
  controles: [r('L', 'largo', 100, 400, 10, 'mm'), r('B', 'ancho', 20, 50, 5, 'mm'), r('ap', 'p profundidad', 1, 10, 0.5, 'mm'), { k: 'D', label: 'Fresa', tipo: 'select', num: true, opciones: [[63, 'Ø63 · 5 plaquitas'], [80, 'Ø80 · 6 plaquitas'], [100, 'Ø100 · 7 plaquitas'], [125, 'Ø125 · 8 plaquitas']] }, r('fz', 'fz avance por diente', 0.1, 0.2, 0.01, 'mm', { intervalo: () => 'catálogo: 0,17 (0,10–0,20)' }), r('vc', 'vc', 200, 250, 5, 'm/min', { intervalo: () => 'catálogo: 210 (250–200)' })],
  ks: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'], on: ['pieza', 'hta', 'maquina', 'viruta', 'mov', 'cotas', 'lupa'],
  cam: p => ({ t: V(30, 0, 10), d: V(0.6, -1, 0.75), dist: 520 }),
  construir: (p, c) => planeado({ ...p, z: { 63: 5, 80: 6, 100: 7, 125: 8 }[p.D], kappa: 90 }, c),
  solucion(p) {
    const z = { 63: 5, 80: 6, 100: 7, 125: 8 }[p.D], n = 1000 * p.vc / (PI * p.D), vf = p.fz * z * n, t = (p.L + p.D) / vf;
    return `<h4>1. Elección de la fresa</h4><p>El ancho es ${n2(p.B)} mm: conviene una fresa algo mayor que la pieza. Se propone <b>Ø${p.D} con ${z} plaquitas</b> (paso normal). Catálogo: f<sub>z</sub> = ${n2(p.fz)} mm, v<sub>c</sub> = ${n2(p.vc)} m/min.</p>${F(`n = 1000·${n2(p.vc)}/(π·${p.D}) = ${n2(n, 0)} rpm → v<sub>f</sub> = f<sub>z</sub>·N·n = ${n2(vf, 0)} mm/min`)}<h4>a) Espesor máximo</h4>${F(`a<sub>c máx</sub> = v<sub>f</sub>/(N·n)·sen κ = f<sub>z</sub> = <b>${n2(p.fz)} mm</b> (κ = 90°)`)}<h4>b) Metal removido</h4>${F(`Z<sub>w</sub> = a<sub>p</sub>·a<sub>e</sub>·v<sub>f</sub> = ${n2(p.ap)}·${n2(p.B)}·${n2(vf, 0)} = <b>${n2(p.ap * p.B * vf, 0)} mm³/min</b>`)}<h4>c) Tiempo</h4>${F(`t<sub>m</sub> = (l<sub>w</sub> + d<sub>t</sub>)/v<sub>f</sub> = (${n2(p.L)} + ${p.D})/${n2(vf, 0)} = <b>${seg(t * 60)}</b>`)}<p class="nota">El enunciado no fija el diámetro: con otra fresa cambian n, v<sub>f</sub> y el tiempo (probalo en "Fresa"). Cálculo propio, no resuelto en las clases grabadas.</p>${fijo}`;
  },
},
{
  id: 'tp1-9', titulo: '9 · Rectificado cilíndrico', sub: 'eje de acero aleado',
  enunciado: p => `<h4>TP1 · Problema 9</h4><p>Rectificar un eje de <b>acero aleado</b> hasta Ø49,6 mm × 300 mm, con una muela de 400 × 50 × 127 mm. El avance en profundidad se da <b>en cada doble carrera</b>.</p><ul><li>a) Tiempo total.</li><li>b) Metal removido máximo en desbastado y en terminado.</li></ul><p class="nota">El enunciado no da el sobrematerial ni el avance en profundidad: acá son supuestos que podés cambiar.</p>`,
  defecto: { at1: 0.15, at2: 0.05, f1: 0.05, f2: 0.01, v1: 14, v2: 11, s1: 0.667, s2: 0.333, nc: 2 },
  controles: [{ sep: 'Supuestos (no están en el enunciado)' }, r('at1', 'sobrematerial desbaste (radio)', 0.05, 0.4, 0.05, 'mm'), r('at2', 'sobrematerial acabado (radio)', 0.01, 0.1, 0.01, 'mm'), r('f1', 'f desbaste por doble carrera', 0.01, 0.05, 0.005, 'mm'), r('f2', 'f acabado por doble carrera', 0.005, 0.02, 0.005, 'mm'), r('nc', 'dobles carreras de chisporroteo', 0, 5, 1, ''), { sep: 'Tablas 173.2 y 173.3' }, r('v1', 'v pieza, desbaste', 12, 16, 1, 'm/min', { intervalo: () => 'templado 14–16 · blando 12–15' }), r('v2', 'v pieza, afinado', 9, 12, 1, 'm/min', { intervalo: () => '9–12' }), r('s1', 'avance lateral desbaste', 0.66, 0.75, 0.01, '× b', { intervalo: () => '2/3 a 3/4 del ancho por vuelta' }), r('s2', 'avance lateral afinado', 0.25, 0.34, 0.01, '× b', { intervalo: () => '1/4 a 1/3' })],
  ks: ['pieza', 'hta', 'maquina', 'mov', 'cotas'], on: ['pieza', 'hta', 'maquina', 'mov', 'cotas'],
  cam: () => ({ t: V(150, 110, 10), d: V(-0.35, -1, 0.55), dist: 980 }),
  construir: (p, c) => rectificado({ tipo: 'ext', Dm: 400, bm: 50, dm: 127, Dw: 49.6, Lw: 300, abr: 'A', grano: 46, grado: 'K', estr: 8, sobre: 2, pasos: 4, txt: u => `pasada ${Math.min(4, Math.floor(u * 4) + 1)} de 4 <small>(sobrematerial dibujado ampliado)</small>` }, c),
  solucion(p) {
    const D1 = 49.6 + 2 * (p.at1 + p.at2), D2 = 49.6 + 2 * p.at2, q = (v, d, s, at, f) => { const n = 1000 * v / (PI * d), vt = s * 50 * n, nr = vt / 600; return { n, vt, nr, t: at / (f * nr), Z: PI * f * d * vt }; }, a = q(p.v1, D1, p.s1, p.at1, p.f1), b = q(p.v2, D2, p.s2, p.at2, p.f2), ts = p.nc / b.nr;
    return `<h4>1. Datos</h4><p>Ø inicial supuesto = ${n2(D1)} mm. Cada doble carrera recorre 2 × 300 = 600 mm.</p><h4>2. Cinemática</h4>${tabla([['Desbastado'], ['n pieza = 1000·v/(π·d)', `${n2(a.n, 0)} rpm`], ['v<sub>trav</sub> = avance lateral·n', `${n2(a.vt, 0)} mm/min`], ['dobles carreras/min n<sub>r</sub>', n2(a.nr, 2)], ['t = a<sub>t</sub>/(f·n<sub>r</sub>)', `${n2(a.t, 2)} min`], ['Terminado'], ['n pieza', `${n2(b.n, 0)} rpm`], ['v<sub>trav</sub>', `${n2(b.vt, 0)} mm/min`], ['n<sub>r</sub>', n2(b.nr, 2)], ['t = a<sub>t</sub>/(f·n<sub>r</sub>)', `${n2(b.t, 2)} min`], ['Chisporroteo (sin avance)', `${n2(ts, 2)} min`]])}<h4>a) Tiempo total</h4>${F(`t = ${n2(a.t, 2)} + ${n2(b.t, 2)} + ${n2(ts, 2)} = <b>${n2(a.t + b.t + ts, 1)} min</b>`)}<h4>b) Metal removido máximo</h4>${F(`Z<sub>w</sub> = π·f·d<sub>w</sub>·v<sub>trav</sub> → desbastado <b>${n2(a.Z, 0)}</b> y terminado <b>${n2(b.Z, 0)} mm³/min</b>`)}<p class="nota">Como la profundidad avanza una vez por <b>doble</b> carrera, no va el factor 2 de la fórmula general t = a<sub>t</sub>/(2·f·n<sub>r</sub>), que supone avance en cada carrera simple. El resultado depende de los supuestos: confirmalos con la cátedra.</p>${fijo}`;
  },
}];
TP1.forEach(m => { m.capas = capasDe(m.ks); m.capasDefecto = defDe(m.ks, m.on); });
