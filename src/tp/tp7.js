// TP7 · Muelas abrasivas: selección (6 problemas)
import { THREE, V, C, n2, tabla, F, muela, microMuela, ESTR, caja, label3d, flecha3 } from './kit.js';
import { rectificado } from './escenas.js';

const poner = (o, t) => `<p><button class="btn" onclick='__visor.set(${JSON.stringify(o)})'>${t}</button></p>`;
const cod = p => `${p.abr}${p.grano}${p.grado}${p.estr}V`;
const GR = [16, 24, 30, 36, 46, 60, 80, 100, 120], CM = [{ sep: 'Muela' }, { k: 'abr', label: 'Abrasivo', tipo: 'select', opciones: [['A', 'A · alúmina (alundum)'], ['C', 'C · carburo de silicio (carborundum)']] }, { k: 'grano', label: 'Grano', tipo: 'select', num: true, opciones: GR.map(g => [g, `${g} · ${ESTR.grano(g)}`]) }, { k: 'grado', label: 'Grado (dureza)', tipo: 'select', opciones: 'FGHIJKLMNOPQRST'.split('').map(l => [l, `${l} · ${ESTR.grado(l)}`]) }, { k: 'estr', label: 'Estructura', step: 1, unidad: '', rango: () => [1, 14], intervalo: p => ESTR.estr(p.estr), explica: 'Número bajo: granos juntos (cerrada). Número alto: más poros, que alojan la viruta y el refrigerante.' }];
const CAP = [{ k: 'pieza', label: 'Pieza', color: '#8fc0e8' }, { k: 'hta', label: 'Muela', color: '#d8d2c4' }, { k: 'micro', label: 'Estructura de la muela ampliada', color: '#b5542b' }, { k: 'maquina', label: 'Máquina (sujeción)', color: '#5b6573' }, { k: 'mov', label: 'Movimientos', color: '#c2410c' }, { k: 'cotas', label: 'Cotas', color: '#374151' }], CD = { pieza: true, hta: true, micro: true, maquina: true, mov: true, cotas: true };
const leer = p => tabla([[cod(p)], [p.abr, p.abr === 'A' ? 'alúmina (óxido de aluminio): aceros' : 'carburo de silicio: fundición, no ferrosos'], [String(p.grano), `grano ${ESTR.grano(p.grano)} (≈ ${n2(25.4 / p.grano, 2)} mm)`], [p.grado, `grado: ${ESTR.grado(p.grado)}`], [String(p.estr), `estructura ${ESTR.estr(p.estr)}`], ['V', 'aglomerante vitrificado']]);
const reglas = '<p class="nota">Reglas de selección: material duro → muela blanda (los granos gastados se desprenden y aparecen filos nuevos); material blando → muela más dura; más superficie de contacto → muela más blanda y porosa.</p>';
const ext = (o, mat) => ({ cam: { t: V(150, 70, 75), d: V(-0.4, -1, 0.45), dist: 960 }, construir: (p, c) => { const x = rectificado({ tipo: 'ext', Dm: 250, bm: 25, dm: 127, Dw: 60, Lw: 300, pasos: 5, sobre: 1.6, microL: 110, microP: V(160, 90, 225), ...o, ...p }, c); if (c.cotas) x.root.add(label3d(mat, V(230, 0, 48), 0x2d6a9f, 'cara')); return x; } });

export const TP7 = [
{
  id: 'tp7-1', titulo: '1 · Interpretar A46K8V', sub: 'qué muela es y para qué sirve',
  enunciado: () => `<h4>TP7 · Problema 1</h4><p>Identificar según el código normalizado la muela <b>A46K8V</b> e indicar su uso posible: tipo de material y dureza, velocidad de la pieza y de la muela, condiciones de calentamiento.</p><p>Mirá la estructura ampliada y cambiá cada símbolo para ver qué significa.</p>`,
  defecto: { abr: 'A', grano: 46, grado: 'K', estr: 8 }, controles: CM, ...ext({}, 'acero'),
  solucion: p => `<h4>Lectura del código</h4>${leer({ abr: 'A', grano: 46, grado: 'K', estr: 8 })}<h4>Uso posible</h4><p><b>Aceros</b> hasta 52 HRC, recocidos o bonificados, en rectificado cilíndrico exterior (tabla 11.5):</p>${tabla([['v muela', '28 a 33 m/s'], ['v pieza', '30 m/min'], ['profundidad desbaste / acabado', '0,05 / 0,01 mm'], ['avance lateral', 'b/2 y b/6 por vuelta']])}<h4>Calentamiento</h4><p>El grado blando renueva los granos y calienta poco, pero la estructura 8 es relativamente cerrada: conviene <b>refrigeración abundante</b> para no quemar ni fisurar la superficie.</p>${cod(p) !== 'A46K8V' ? poner({ abr: 'A', grano: 46, grado: 'K', estr: 8 }, 'Volver a A46K8V ▸') : ''}`,
},
{
  id: 'tp7-2', titulo: '2 · C46J9V en magnesio', sub: 'aleación laminada en caliente',
  enunciado: () => `<h4>TP7 · Problema 2</h4><p>Identificar la muela <b>C46J9V</b>, empleada para rectificar una pieza de <b>aleación de magnesio</b> laminada en caliente.</p>`,
  defecto: { abr: 'C', grano: 46, grado: 'J', estr: 9 }, controles: CM, ...ext({}, 'aleación de magnesio'),
  solucion: () => `<h4>Lectura del código</h4>${leer({ abr: 'C', grano: 46, grado: 'J', estr: 9 })}<h4>Por qué sirve para magnesio</h4><ul><li>El <b>carburo de silicio</b> es más agudo: corta bien los materiales blandos no ferrosos.</li><li>La <b>estructura 9</b> deja poros donde entra la viruta blanda, que tiende a <b>embotar</b> la muela.</li></ul><h4>Condiciones (tabla, 40–90 HB)</h4>${tabla([['v muela', '28 a 33 m/s'], ['v pieza', '45 m/min'], ['profundidad desbaste / acabado', '0,05 / 0,01 mm'], ['avance lateral', 'b/3 y b/6 por vuelta']])}<p class="nota">La viruta fina de magnesio es inflamable: extracción de polvo y refrigerante adecuado.</p>`,
},
{
  id: 'tp7-3', titulo: '3 · Cilíndrico exterior, 65 HRC', sub: 'acero al carbono cementado',
  enunciado: () => `<h4>TP7 · Problema 3</h4><p>Seleccionar la muela para el <b>rectificado cilíndrico exterior</b> de acero al carbono <b>cementado, 65 HRC</b>, con muela a 30 m/s y pieza a 20 m/min. Indicar también el <b>avance axial de acabado</b> si la muela es de 250 × 25 × 127 mm.</p>`,
  defecto: { abr: 'C', grano: 24, grado: 'P', estr: 5 }, controles: CM, ...ext({}, 'acero cementado 65 HRC'),
  solucion: () => `<h4>Muela: A46JV</h4><ul><li><b>A</b>: alúmina, para aceros.</li><li><b>46</b>: grano medio.</li><li><b>J</b>: blanda, porque el material es <b>muy duro</b> (65 HRC): los granos gastados se desprenden y no queman la superficie.</li><li><b>V</b>: vitrificado.</li></ul><h4>Avance axial de acabado</h4>${F('s = b/8 = 25/8 ≈ <b>3,1 mm por vuelta de la pieza</b>, con 0,01 mm de profundidad')}<h4>Revoluciones de la muela</h4>${F(`n = v/(π·D) = 30/(π·0,25) = ${n2(30 / Math.PI / 0.25, 1)} rps ≈ <b>${n2(30 / Math.PI / 0.25 * 60, 0)} rpm</b>`)}${reglas}${poner({ abr: 'A', grano: 46, grado: 'J', estr: 8 }, 'Poner esta muela en el dibujo ▸')}<p class="nota">La tabla no fija la estructura; en el dibujo se usa 8.</p>`,
},
{
  id: 'tp7-4', titulo: '4 · Cilíndrico interior, Ø60', sub: 'acero aleado templado',
  enunciado: p => `<h4>TP7 · Problema 4</h4><p>Seleccionar la muela para el <b>rectificado cilíndrico interior</b> de un agujero de <b>Ø60 mm</b> en acero aleado templado de 18 mm de espesor. Muela a 28 m/s, pieza a 45 m/min. Justificar, y establecer <b>diámetro y espesor</b> según IRAM 27510.</p>`,
  defecto: { abr: 'A', grano: 24, grado: 'P', estr: 5, Dm: 30 }, controles: [...CM, { k: 'Dm', label: 'Ø de la muela', tipo: 'select', num: true, opciones: [[20, '20 mm'], [30, '30 mm'], [40, '40 mm'], [50, '50 mm']] }],
  cam: { t: V(25, -5, 35), d: V(0.8, -0.75, 0.6), dist: 440 }, capas: [...CAP, { k: 'corte', label: 'Pieza en corte (ver el interior)' }], capasDefecto: { ...CD, corte: true },
  construir: (p, c) => { const x = rectificado({ tipo: 'int', Di: 60, espesor: 18, bm: { 20: 20, 30: 20, 40: 25, 50: 25 }[p.Dm], dm: { 20: 6, 30: 10, 40: 13, 50: 16 }[p.Dm], microL: 45, microP: V(20, 25, 112), ...p }, c); x.info = tabla([['Con esta muela'], ['Ø muela / Ø agujero', n2(p.Dm / 60 * 100, 0) + ' %'], ['n para 28 m/s', n2(28 / Math.PI / (p.Dm / 1000) * 60, 0) + ' rpm']]); return x; },
  solucion: () => `<h4>Muela: A60KV de 50 × 25 × 16 mm</h4><ul><li><b>A</b>: alúmina, para acero.</li><li><b>60</b>: más fino que en exterior, para la terminación.</li><li><b>K</b>: blanda, por el material templado y porque en interiores el <b>contacto es grande</b>.</li><li><b>V</b>: vitrificado.</li></ul><h4>Dimensiones</h4><p>Diámetro lo más grande que entre (≈ 0,8 del agujero: 48 mm → <b>50</b>) para no necesitar tantas vueltas; espesor 25 mm, mayor que los 18 mm de la pieza; agujero 16 mm (tabla IV).</p>${F(`n = 28/(π·0,05) ≈ <b>${n2(28 / Math.PI / 0.05 * 60, 0)} rpm</b>`)}${tabla([['profundidad desbaste / acabado', '0,01 / 0,005 mm'], ['avance lateral', 'b/3 y b/6 por vuelta']])}${reglas}${poner({ abr: 'A', grano: 60, grado: 'K', estr: 8, Dm: 50 }, 'Poner esta muela en el dibujo ▸')}<p class="nota">La profundidad es menor que en exterior: el eje portamuela trabaja en voladizo y se flexiona.</p>`,
},
{
  id: 'tp7-5', titulo: '5 · Plano tangencial, 60 HRC', sub: 'acero aleado cementado',
  enunciado: () => `<h4>TP7 · Problema 5</h4><p>Seleccionar la muela para el <b>rectificado plano tangencial</b> de acero aleado <b>cementado, 60 HRC</b>, con muela a 30 m/s y mesa a 15 m/min. Justificar la elección.</p>`,
  defecto: { abr: 'C', grano: 24, grado: 'P', estr: 5 }, controles: CM, cam: { t: V(40, 0, 110), d: V(-0.5, -1, 0.4), dist: 900 },
  construir: (p, c) => rectificado({ tipo: 'plano', Dm: 250, bm: 25, dm: 76, L: 220, B: 90, microL: 95, microP: V(225, 0, 160), ...p }, c),
  solucion: () => `<h4>Muela: A46IV</h4><ul><li><b>A</b>: alúmina, para acero.</li><li><b>46</b>: grano medio.</li><li><b>I</b>: más blanda que la J del cilíndrico exterior: el material es duro y en plano el <b>arco de contacto es mayor</b>, así que hay más riesgo de quemado.</li><li><b>V</b>: vitrificado.</li></ul><h4>Condiciones</h4>${tabla([['v muela', '30 m/s'], ['v mesa', '15 m/min'], ['profundidad desbaste / acabado', '0,08 / 0,01 mm'], ['avance transversal', 'b/10 por carrera']])}${reglas}${poner({ abr: 'A', grano: 46, grado: 'I', estr: 8 }, 'Poner esta muela en el dibujo ▸')}`,
},
{
  id: 'tp7-6', titulo: '6 · A36Q5V o C46J7V', sub: '¿cuál para aluminio?',
  enunciado: () => `<h4>TP7 · Problema 6</h4><p>Considerar las muelas <b>A36Q5V</b> y <b>C46J7V</b>. Indicar y fundamentar cuál usarías para rectificar una pieza de <b>aluminio</b>. ¿Cuál tiene el <b>grano más pequeño</b>?</p><p>Las dos estructuras están ampliadas a la misma escala.</p>`,
  defecto: {}, controles: [], capas: [{ k: 'muelas', label: 'Muelas' }, { k: 'micro', label: 'Estructuras ampliadas (misma escala)', color: '#b5542b' }, { k: 'pieza', label: 'Pieza de aluminio', color: '#8fc0e8' }, { k: 'mov', label: 'Nombres' }], capasDefecto: { muelas: true, micro: true, pieza: true, mov: true },
  cam: { t: V(0, 0, 130), d: V(-0.1, -1, 0.3), dist: 860 },
  construir(p, c) {
    const root = new THREE.Group(), gs = [];
    for (const [s, q] of [[-1, { abr: 'A', grano: 36, grado: 'Q', estr: 5 }], [1, { abr: 'C', grano: 46, grado: 'J', estr: 7 }]]) {
      const g = new THREE.Group(); g.position.x = s * 130; root.add(g); const m = muela(160, 25, 51, q.abr, q.grano); m.rotation.z = Math.PI / 2; m.position.z = 80; if (c.muelas) { g.add(m); gs.push(m); }
      if (c.micro) g.add(microMuela(V(0, -30, 235), 110, q)); if (c.mov) g.add(label3d(`<b>${cod(q)}</b>`, V(0, -40, 80), 0x111827, 'cara'));
      if (c.pieza) { g.add(caja(-95, 95, -30, 30, -30, 0, 0xc9d3dd, 'Pieza de aluminio')); if (c.mov) g.add(flecha3(V(-60, -50, -12), V(1, 0, 0), 60, 0x1d4ed8, 'mesa', { r: 1.4 })); }
    }
    const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
    return { root, meshes, anim: d => gs.forEach(m => { m.children.forEach(() => 0); m.rotation.order = 'ZYX'; m.rotation.x = d * 1.5; }) };
  },
  solucion: () => `<h4>Para aluminio: C46J7V</h4>${tabla([['', 'A36Q5V → C46J7V'], ['Abrasivo', 'alúmina → carburo de silicio'], ['Grano', '36 → 46'], ['Grado', 'Q, dura → J, blanda'], ['Estructura', '5, cerrada → 7, menos cerrada']])}<ul><li>El <b>carburo de silicio</b> es el abrasivo para no ferrosos blandos.</li><li>El grado <b>blando</b> suelta los granos antes de que el aluminio los empaste.</li><li>La estructura <b>más abierta</b> da lugar a la viruta.</li><li>La A36Q5V, dura y cerrada, se <b>embotaría</b> enseguida.</li></ul><h4>Grano más pequeño</h4><p>El <b>46</b> (≈ ${n2(25.4 / 46)} mm) es más chico que el 36 (≈ ${n2(25.4 / 36)} mm): el número es la cantidad de mallas por pulgada del tamiz, a mayor número, grano más fino.</p>`,
}];
TP7.forEach(m => { m.capas ??= CAP; m.capasDefecto ??= CD; });
void C;
