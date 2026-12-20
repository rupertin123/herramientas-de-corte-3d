// Registro de modelos del visor (sólo herramientas de la Unidad 3 – Geometría de herramientas de corte).
import { V } from './geom.js';
import { construirMonofilo, infoMonofilo } from './escena_monofilo.js';
import { rangos, OPC_PIEZA, HERRAMIENTAS, OPERACIONES } from './materiales.js';
import { graficoMateriales } from './grafico_materiales.js';
import { construirPlaquita, infoPlaquita } from './escena_plaquita.js';
import { FORMAS, IC, codigoISO } from './plaquita.js';
import { construirTrabajo, infoTrabajo } from './escena_trabajo.js';
import { construirISO, infoISO, TIPOS_ISO } from './escena_iso.js';
import { construirMulti, infoMulti, NOMBRES_MULTI } from './escena_multi.js';

import { MODELOS_TP, GRUPOS_TP } from './tp/index.js';
export const GRUPOS = [
  { id: 'mono', titulo: 'Herramientas monofilo' },
  { id: 'trabajo', titulo: 'Herramienta en trabajo' },
  { id: 'iso', titulo: 'Herramientas de tornear ISO' },
  { id: 'multi', titulo: 'Herramientas multifilo' },
  ...GRUPOS_TP,
];

const CAPAS_MONO = [
  { tit: 'Herramienta y planos' },
  { k: 'superficies', label: 'Superficies coloreadas' },
  { k: 'filos', label: 'Filos (principal, secundario, punta)', color: '#e0241b' },
  { k: 'planoRef', label: 'Plano de referencia (3)', color: '#e69500' },
  { k: 'planoFilo', label: 'Plano de filo (2)', color: '#d6338a' },
  { k: 'planoDef', label: 'Plano de definición (1) – A-A', color: '#5a4fcf' },
  { k: 'planoB', label: 'Sección B-B (filo secundario)', color: '#0b8f8f' },
  { tit: 'Ángulos' },
  { k: 'angulos', sub: 'alpha', label: 'α incidencia (sección A-A)', color: '#1d4ed8' },
  { k: 'angulos', sub: 'beta', label: 'β filo (sección A-A)', color: '#0f766e' },
  { k: 'angulos', sub: 'gamma', label: 'γ desprendimiento (sección A-A)', color: '#d97706' },
  { k: 'angulos', sub: 'lambda', label: 'λ inclinación (plano de filo)', color: '#be185d' },
  { k: 'angulos', sub: 'kappa', label: 'κ situación (planta)', color: '#b91c1c' },
  { k: 'angulos', sub: 'eps', label: 'ε punta (planta)', color: '#7c3aed' },
  { k: 'angulos', sub: 'kappa2', label: 'κ\' situación secundario (planta)', color: '#15803d' },
  { k: 'angulos', sub: 'alpha2', label: 'α\' incidencia frontal (sección B-B)', color: '#0e7490' },
  { tit: 'Pieza y movimientos' },
  { k: 'refPieza', label: 'Referencias en la pieza (generatriz, traza de la sup. de corte, eje)', color: '#555' },
  { k: 'pieza', label: 'Pieza (superficies de trabajo, corte y mecanizada)', color: '#e8a06a' },
  { k: 'piezaTransl', label: 'Pieza translúcida' },
  { k: 'htaTransl', label: 'Herramienta translúcida' },
  { k: 'movimientos', label: 'Movimientos (vc, avance, profundidad)', color: '#c2410c' },
  { tit: 'Viruta' },
  { k: 'viruta', label: 'Viruta desprendiéndose', color: '#e9a15b' },
  { k: 'seccion', label: 'Sección sin deformar (a, p, h, b)', color: '#facc15' },
  { k: 'cizalla', label: 'Plano de cizalladura φ', color: '#dc2626' },
  { k: 'corteAA', modo: true, label: 'Cortar por la sección A-A (ver la cuña por dentro)' },
  { k: 'dirViruta', label: 'Dirección de salida de la viruta', color: '#6b21a8' },
  { tit: 'Fuerzas sobre la herramienta' },
  { k: 'fuerzas', sub: 'Fc', label: 'Fc corte (tangencial)', color: '#c2410c' },
  { k: 'fuerzas', sub: 'Fa', label: 'Fa oposición al avance', color: '#1d4ed8' },
  { k: 'fuerzas', sub: 'Fr', label: 'Fr oposición a la penetración', color: '#047857' },
  { k: 'fuerzas', sub: 'R', label: 'R resultante', color: '#111827' },
  { k: 'fuerzas', sub: 'N', label: 'N normal a la cara', color: '#7c3aed' },
  { k: 'fuerzas', sub: 'F', label: 'F fricción de la viruta en la cara', color: '#be185d' },
  { tit: 'Nombres' },
  { k: 'nombresSup', label: 'Nombres de las superficies' },
  { k: 'etiquetas', label: 'Nombres de filos y pieza' },
];
const CAPAS_MONO_DEF = {
  superficies: true, filos: true, planoRef: true, planoFilo: false, planoDef: true, planoB: false,
  angulos: { alpha: true, beta: true, gamma: true, lambda: false, kappa: true, eps: true, kappa2: true, alpha2: false }, refPieza: true,
  pieza: true, piezaTransl: true, htaTransl: false, movimientos: false, viruta: true, seccion: false, cizalla: false, corteAA: false, dirViruta: false,
  fuerzas: { Fc: false, Fa: false, Fr: false, R: false, N: false, F: false }, etiquetas: false, nombresSup: false, resaltarSel: '',
};
// Juegos de capas con un clic (ver capasUI en main.js)
const NADA_ANG = { alpha: false, beta: false, gamma: false, lambda: false, kappa: false, eps: false, kappa2: false, alpha2: false };
const NADA_F = { Fc: false, Fa: false, Fr: false, R: false, N: false, F: false };
const BASE_J = { superficies: true, filos: true, planoRef: false, planoFilo: false, planoDef: false, planoB: false, refPieza: false, pieza: true, piezaTransl: true, htaTransl: false, movimientos: false, viruta: false, seccion: false, cizalla: false, corteAA: false, dirViruta: false, etiquetas: false, nombresSup: false, angulos: NADA_ANG, fuerzas: NADA_F };
const JUEGOS_MONO = [
  { nombre: 'Ángulos', capas: { ...BASE_J, planoRef: true, planoDef: true, refPieza: true, angulos: { ...NADA_ANG, alpha: true, beta: true, gamma: true, kappa: true, eps: true, kappa2: true } } },
  { nombre: 'Viruta', cam: 'iso', capas: { ...BASE_J, viruta: true, etiquetas: true } },
  { nombre: 'Corte A-A', cam: 'aa', capas: { ...BASE_J, viruta: true, cizalla: true, corteAA: true, piezaTransl: false, filos: false } },
  { nombre: 'Sección a × p', cam: 'planta', capas: { ...BASE_J, seccion: true, filos: true } },
  { nombre: 'Fuerzas', cam: 'iso', capas: { ...BASE_J, fuerzas: { ...NADA_F, Fc: true, Fa: true, Fr: true, R: true } } },
  { nombre: 'Nombres', capas: { ...BASE_J, viruta: true, etiquetas: true, nombresSup: true } },
];

// Los deslizadores recorren todo el intervalo geométrico; la cátedra recomienda el tramo de la tabla para la combinación elegida.
const G_TODO = p => [-15, Math.max(30, RG(p).gamma[1])], A_TODO = () => [1, 16], L_TODO = () => [-10, 10];
const it = r => `${String(r[0]).replace('.', ',')}° a ${String(r[1]).replace('.', ',')}°`;
const recom = (p, k) => { const r = RG(p)[k], v = p[k], ok = v >= r[0] - 1e-6 && v <= r[1] + 1e-6; return `${ok ? '✓' : '⚠ fuera de lo'} recomendado: ${it(r)}`; };
const aRecom = p => { const r = RG(p); for (const k of ['alpha', 'gamma', 'lambda']) p[k] = Math.min(r[k][1], Math.max(r[k][0], p[k])); p.alpha2 = Math.min(r.alpha[1], Math.max(r.alpha[0], p.alpha2 ?? p.alpha)); };
const MD = p => p.htaMat !== 'hss';
const RG = p => rangos(p);
const kapR = p => { const e = RG(p).eps; return [Math.max(30, 105 - e[1]), 95]; };
const kap2R = p => { const e = RG(p).eps; const lo = Math.max(5, 180 - p.kappa - e[1]), hi = Math.min(75, 180 - p.kappa - e[0]); return lo <= hi ? [lo, hi] : [hi, hi]; };
const RHO = { k: 'rho', label: 'ρ fricción viruta–cara', step: 1, unidad: '°', dec: 0, rango: () => [10, 45], intervalo: p => `μ = tg ρ = ${Math.tan(p.rho * Math.PI / 180).toFixed(2).replace('.', ',')} · Unidad 6`, afecta: ['desprendimiento'],
  explica: 'Es la fricción entre la viruta y la cara de desprendimiento. Según <b>Merchant</b> 2φ + ρ − γ = 90° ⇒ φ = 45° + γ/2 − ρ/2. Al <b>subir ρ</b> el plano de cizalladura se acuesta (φ ↓), la viruta sale <b>más gruesa, más corta y más lenta</b>, y suben la fuerza de corte y sobre todo F<sub>a</sub> y F<sub>r</sub>. Al bajar ρ (buen lubricante, cara pulida) pasa lo contrario. La clase escribe β para este ángulo: no es el β de filo.' };
const AMPL = { k: 'ampl', label: 'ampliar el avance en el dibujo', step: 0.5, unidad: '×', dec: 1, rango: () => [1, 5], intervalo: () => 'sólo agranda el dibujo de a y del espesor de la viruta; los valores son los reales' };
const CTRL_MONO = [
  { sep: 'Condiciones: materiales y operación' },
  { k: 'htaMat', label: 'Herramienta', tipo: 'select', onSet: aRecom, opciones: Object.entries(HERRAMIENTAS).map(([k, h]) => [k, `${h.nombre} · ${h.tenacidad}`]) },
  { k: 'pieza', label: 'Pieza', tipo: 'select', onSet: aRecom, opciones: OPC_PIEZA },
  { k: 'corte', label: 'Corte', tipo: 'select', onSet: aRecom, opciones: [['continuo', 'Continuo'], ['interrumpido', 'Interrumpido (con impactos)']] },
  { k: 'operacion', label: 'Operación', tipo: 'select', onSet: aRecom, opciones: Object.entries(OPERACIONES).map(([k, o]) => [k, o.nombre]) },
  { sep: 'Plano de definición (sección A-A)' },
  { k: 'alpha', label: 'α incidencia', step: 0.5, unidad: '°', dec: 1, rango: A_TODO,
    intervalo: p => recom(p, 'alpha') + ' · general 2° < α < 15°',
    afecta: ['incidencia_p'], explica: 'α inclina la <b>superficie de incidencia (flanco principal)</b> respecto de la <b>superficie de corte</b> de la pieza (plano de filo). Al aumentar α el flanco se aleja de la pieza (menos rozamiento) pero, con γ fijo, β = 90° − α − γ disminuye y el filo se debilita. <b>La viruta y las fuerzas de corte casi no cambian con α</b>: según Merchant dependen de γ y de la fricción. Lo que cambia es el roce del flanco y el desgaste (VB = NB·cotg α).' },
  { k: 'gamma', label: 'γ desprendimiento', step: 0.5, unidad: '°', dec: 1, rango: G_TODO,
    intervalo: p => recom(p, 'gamma') + (MD(p) ? ' · general metal duro −6° a 25°' : ' · general HSS 0° a 30°; negativo sólo en metal duro, cerámica y CBN'),
    afecta: ['desprendimiento'], explica: 'γ inclina la <b>superficie de desprendimiento (cara)</b> respecto del plano de referencia. Como <b>α + β + γ = 90°</b>, con α fijo al subir γ baja β: menos esfuerzo y potencia pero filo más débil. γ negativo: filo robusto que trabaja a compresión.' },
  { k: 'beta', label: 'β filo', step: 0.5, unidad: '°', dec: 1,
    get: p => 90 - p.alpha - p.gamma, set: (p, v) => { p.gamma = +(90 - p.alpha - v).toFixed(3); },
    rango: p => { const g = G_TODO(p); return [90 - p.alpha - g[1], 90 - p.alpha - g[0]]; },
    intervalo: () => 'α + β + γ = 90°: al mover β cambia γ (α queda fijo)',
    afecta: ['desprendimiento'], explica: '<b>α + β + γ = 90°.</b> Con α fijo, un γ grande obliga a un β chico: el filo es más agudo, corta mejor pero se debilita (conduce menos calor y resiste menos). Un β grande da un filo robusto para materiales duros.' },
  { sep: 'Plano de filo' },
  { k: 'lambda', label: 'λ inclinación', step: 0.5, unidad: '°', dec: 1, rango: L_TODO,
    intervalo: p => recom(p, 'lambda') + ' · cátedra: 0° en acabado, hasta ±10°; negativo en materiales duros y frágiles y en corte interrumpido',
    afecta: ['desprendimiento', 'incidencia_p'], explica: 'λ inclina el <b>filo principal</b> (y con él la cara de desprendimiento) dentro del plano de filo. Orienta la salida de la viruta: λ > 0 la aleja de la pieza; λ < 0 la dirige hacia la pieza y protege la punta.' },
  { sep: 'Plano de referencia (planta)' },
  { k: 'kappa', label: 'κ situación', step: 1, unidad: '°', rango: kapR,
    intervalo: () => 'conviene κ < 90°; ejemplos de la cátedra 30°, 45°, 60°, 90°',
    afecta: ['incidencia_p', 'sup_corte'], explica: 'κ gira el <b>filo principal</b> en planta: cambia la <b>superficie de incidencia</b>, la <b>superficie de corte</b> de la pieza (más o menos inclinada), el espesor y el ancho de la viruta y el ángulo de punta ε.' },
  { k: 'kappa2', label: 'κ\' situación secundaria', step: 1, unidad: '°', rango: kap2R,
    intervalo: p => `limitado para que ε = 180° − κ − κ' quede en ${RG(p).eps[0]}°–${RG(p).eps[1]}° (${OPERACIONES[p.operacion].nombre.toLowerCase()})`,
    afecta: ['incidencia_s', 'sup_mecanizada'], explica: 'κ\' gira el <b>filo secundario</b> en planta: cambia la <b>superficie de incidencia secundaria</b> y el acabado de la <b>superficie mecanizada</b> (menor κ\' → mejor acabado). Mirá los surcos de la pieza: son menos profundos cuanto menor es κ\'. En la viruta sólo cambia el borde cercano a la punta.' },
  { k: 'eps', label: 'ε punta', step: 1, unidad: '°',
    get: p => 180 - p.kappa - p.kappa2, set: (p, v) => { p.kappa2 = 180 - p.kappa - v; },
    rango: p => { const e = RG(p).eps; return [Math.max(e[0], 180 - p.kappa - 75), Math.min(e[1], 178 - p.kappa)]; },
    intervalo: p => `κ + ε + κ' = 180°: al mover ε cambia κ' (κ queda fijo) · ${OPERACIONES[p.operacion].nombre.toLowerCase()}: ${RG(p).eps[0]}°–${RG(p).eps[1]}°`,
    afecta: ['incidencia_s', 'punta'], explica: '<b>κ + ε + κ\' = 180°.</b> ε grande (80–90°): punta robusta, que disipa calor, para desbaste. ε chico (35°): más accesibilidad para acabado, pero menor duración por acumulación de calor.' },
  { k: 'R', label: 'R radio de punta', step: 0.1, unidad: ' mm', dec: 1, rango: () => [0, 3],
    intervalo: p => (MD(p) ? `metal duro: R ≈ 2a = ${(2 * p.a).toFixed(1)} mm o p/8 = ${(p.p / 8).toFixed(2)} mm → el mayor: ${Math.max(2 * p.a, p.p / 8).toFixed(2)} mm (placas: 0,2 a 2,4 mm)` : `HSS: R ≈ 4a = ${(4 * p.a).toFixed(1)} mm o p/4 = ${(p.p / 4).toFixed(2)} mm → el mayor: ${Math.max(4 * p.a, p.p / 4).toFixed(2)} mm`).replace(/\./g, ','),
    afecta: ['punta', 'sup_mecanizada'], explica: 'R redondea la <b>punta</b> (enlace entre filos). Mayor R: punta más resistente y mejor acabado (rugosidad ≈ a²/8R), pero más rozamiento y vibraciones.' },
  { k: 'planoPunta', label: 'Plano de punta (wiper, TP3 fig. 4)', tipo: 'check' },
  { k: 'kappa1', label: 'κ₁ del plano de punta', step: 0.5, unidad: '°', dec: 1, rango: () => [0, 10], si: p => p.planoPunta, intervalo: () => 'TP3 fig. 4: 5° a 10°', afecta: ['plano_punta'] },
  { k: 'bf', label: 'largo del plano de punta', step: 0.1, unidad: ' mm', dec: 1, rango: p => [0.5, Math.max(1.6, 3 * p.a)], si: p => p.planoPunta, intervalo: p => `TP3 fig. 4: 0,8 a 1,6 mm · video TP3: 2a (blandos) a 3a (duros), nunca > 3a (vibra) · clase teórica: 1,5 a 2,5 veces el avance = ${(1.5 * p.a).toFixed(2)} a ${(2.5 * p.a).toFixed(2)} mm`.replace(/(\d)\.(\d)/g, '$1,$2'), afecta: ['plano_punta'] },
  { sep: 'Rompevirutas (control de viruta)' },
  { k: 'rompe', label: 'Rompevirutas integral de escalón', tipo: 'check' },
  { k: 'rEn', label: 'eₙ bisel (desde el filo)', step: 0.1, unidad: ' mm', dec: 1, rango: () => [0.1, 1.5], si: p => p.rompe, afecta: ['rompevirutas'],
    explica: 'Franja sin rebajar junto al filo: lo protege. Si es grande, la viruta pasa por encima del escalón sin curvarse.' },
  { k: 'rLn', label: 'lₙ longitud del rompevirutas', step: 0.1, unidad: ' mm', dec: 1, rango: p => [Math.max(1, (p.rEn ?? 0.4) + 0.6), 6], si: p => p.rompe, afecta: ['rompevirutas'],
    explica: 'Distancia desde el filo hasta el escalón. Un lₙ chico da un radio de curvatura de viruta chico ⇒ viruta más partida (para un mismo avance). Avance de transición: con más avance se pasa de viruta continua a fragmentada.' },
  { k: 'rDn', label: 'profundidad del escalón', step: 0.05, unidad: ' mm', dec: 2, rango: () => [0.1, 1.2], si: p => p.rompe, afecta: ['rompevirutas'] },
  { sep: 'Desgaste (clase 09 · ISO 3685)' },
  { k: 'desgaste', label: 'Mostrar desgaste de flanco y cráter', tipo: 'check' },
  { k: 'NB', label: 'NB desgaste radial', step: 0.01, unidad: ' mm', dec: 2, rango: () => [0.01, 0.15], si: p => p.desgaste, afecta: ['incidencia_p'],
    intervalo: p => 'franja de flanco VB = NB·cotg α (clase 09) · fin de vida típico VB ≈ 0,3–0,5 mm',
    explica: 'El flanco se gasta por el roce con la superficie de corte (cara de <b>incidencia</b>); la viruta excava un <b>cráter</b> en la cara de <b>desprendimiento</b>, donde la temperatura es máxima. Para un mismo desgaste radial NB, la franja VB = NB·cotg α es más angosta cuanto mayor es α: probá mover α. Zonas: C en la punta (más carga y temperatura), B uniforme, N muesca a la altura de la superficie de la pieza (capa más dura).' },
  { k: 'exag', label: 'Exagerar el desgaste en 3D', step: 1, unidad: '×', rango: () => [1, 8], si: p => p.desgaste },
  { sep: 'Sección B-B' },
  { k: 'alpha2', label: 'α\' incidencia frontal', step: 0.5, unidad: '°', dec: 1, rango: A_TODO, intervalo: p => 'misma función que α · recomendado: ' + it(RG(p).alpha),
    afecta: ['incidencia_s'], explica: 'α\' inclina la <b>superficie de incidencia secundaria</b> respecto del plano perpendicular al de referencia que pasa por el filo secundario: evita el rozamiento con la superficie ya mecanizada. No cambia la viruta: actúa del lado del filo secundario.' },
  { sep: 'Condiciones de corte' },
  { k: 'a', label: 'a avance', step: 0.05, unidad: ' mm/v', rango: () => [0.05, 1], afecta: ['sup_corte', 'sup_mecanizada'], explica: 'a es lo que avanza la herramienta por vuelta. Cambia el <b>espesor sin deformar h = a·sen κ</b> (no el ancho b): la viruta sale más gruesa, el <b>escalón en la superficie de corte</b> es más alto y los <b>surcos de la superficie mecanizada</b> son más anchos (rugosidad ≈ a²/8R). La fuerza sube, pero menos que en proporción: al crecer h baja p<sub>s</sub> (efecto tamaño).' },
  AMPL,
  { k: 'p', label: 'p profundidad', step: 0.5, unidad: ' mm', dec: 1, rango: () => [0.5, 8], afecta: ['sup_corte', 'sup_trabajo'], explica: 'p es la profundidad de pasada: cambia el tamaño de la <b>superficie de corte</b> y el diámetro de la <b>superficie de trabajo</b>.' },
  RHO,
];


export const OPC_RESALTAR = [['', '— ninguna —'], ['desprendimiento', 'Superficie de desprendimiento'], ['incidencia_p', 'Superficie de incidencia (principal)'],
  ['incidencia_s', 'Superficie de incidencia secundaria'], ['punta', 'Radio de punta'], ['rompevirutas', 'Rompevirutas'], ['sup_corte', 'Superficie de corte (pieza)'],
  ['sup_trabajo', 'Superficie de trabajo (pieza)'], ['sup_mecanizada', 'Superficie mecanizada (pieza)']];
const PRESETS_MONO = [
  { nombre: 'TP3 · Acero sin alear ≤70 kg/mm² · HSS (α8 β68 γ14)', prm: { htaMat: 'hss', pieza: 'ac70_tp3', corte: 'continuo', alpha: 8, gamma: 14 } },
  { nombre: 'TP3 · Acero sin alear ≤70 kg/mm² · metal duro (α5 β75 γ10)', prm: { htaMat: 'md', pieza: 'ac70_tp3', corte: 'continuo', alpha: 5, gamma: 10 } },
  { nombre: 'TP3 ej. 5 b · Fundición gris · HSS (α8 β82 γ0)', prm: { htaMat: 'hss', pieza: 'fund_gris_tp3', corte: 'continuo', alpha: 8, gamma: 0 } },
  { nombre: 'TP3 · Fundición gris · metal duro (α5 β85 γ0)', prm: { htaMat: 'md', pieza: 'fund_gris_tp3', corte: 'continuo', alpha: 5, gamma: 0 } },
  { nombre: 'TP3 · Aluminio puro · HSS (α12 β48 γ30): γ máximo', prm: { htaMat: 'hss', pieza: 'alpuro_tp3', corte: 'continuo', alpha: 12, gamma: 30 } },
  { nombre: 'Diap. 13 · Magnesio · HSS: γ 30–40° (pieza muy blanda)', prm: { htaMat: 'hss', pieza: 'mg', corte: 'continuo', alpha: 13, gamma: 35 } },
  { nombre: 'Diap. 13 · Acero tratado · metal duro: γ 4° (pieza dura)', prm: { htaMat: 'md', pieza: 'ac_tratado', corte: 'continuo', alpha: 7, gamma: 4 } },
  { nombre: 'γ negativo (−10°): la cara sube, filo a compresión', prm: { htaMat: 'md', pieza: 'ac_tratado', corte: 'interrumpido', alpha: 7, gamma: -10, lambda: -6 } },
  { nombre: 'γ muy positivo (+25°): viruta fina, menos fuerza', prm: { alpha: 8, gamma: 25, lambda: 0 } },
  { nombre: 'Metal duro, corte interrumpido: γ y λ negativos', prm: { htaMat: 'md', pieza: 'ac_045', corte: 'interrumpido', alpha: 6, gamma: -6, lambda: -6 } },
  { nombre: 'Clase 09 · desgaste de flanco y cráter (mové α)', prm: { desgaste: true, NB: 0.08, exag: 3, alpha: 8, gamma: 13 } },
  { nombre: 'Cerámica sobre fundición: geometría negativa', prm: { htaMat: 'ceramica', pieza: 'fundicion', corte: 'continuo', alpha: 6, gamma: -6, lambda: -6 } },
  { nombre: 'Cermet en acabado de acero (P01–P20)', prm: { htaMat: 'cermet', pieza: 'ac_045', corte: 'continuo', operacion: 'acabado', alpha: 7, gamma: 8, lambda: 0 } },
  { nombre: 'Diamante (PCD) sobre aleación de aluminio', prm: { htaMat: 'pcd', pieza: 'alal_tp3', corte: 'continuo', operacion: 'acabado', alpha: 10, gamma: 16, lambda: 0 } },
  { nombre: 'Desbaste: ε 90° (κ 60°, κ\' 30°)', prm: { operacion: 'desbaste', kappa: 60, kappa2: 30, R: 1.5 } },
  { nombre: 'Semiacabado: ε 55–60°', prm: { operacion: 'semi', kappa: 75, kappa2: 47, R: 0.8 } },
  { nombre: 'Acabado: ε 35°, λ 0°', prm: { operacion: 'acabado', kappa: 93, kappa2: 52, lambda: 0, R: 0.4 } },
  { nombre: 'κ = 90°, λ = 0 (sin fuerza radial)', prm: { kappa: 90, kappa2: 5, lambda: 0 } },
  { nombre: 'κ = 45° (entrada gradual, viruta fina y ancha)', prm: { operacion: 'desbaste', kappa: 45, kappa2: 45 } },
  { nombre: 'λ positivo (+8°): la viruta se aleja de la pieza', prm: { corte: 'continuo', pieza: 'ac_045', operacion: 'desbaste', lambda: 8 } },
  { nombre: 'λ negativo (−8°): protege la punta', prm: { lambda: -8 } },
  { nombre: 'Con rompevirutas de escalón (eₙ 0,4 · lₙ 3 · 0,5 mm)', prm: { rompe: true, rEn: 0.4, rLn: 3, rDn: 0.5 } },
  { nombre: 'TP3 ej. 3: plano en la punta (κ 60°, κ₁ 7°)', prm: { operacion: 'desbaste', kappa: 60, kappa2: 30, planoPunta: true, kappa1: 7, bf: 1.25, R: 0, a: 0.5, p: 0.6 } },
];

const CAM_MONO = {
  iso: { nombre: 'Isométrica', dir: V(-0.9, -0.9, 0.8), dist: 78, target: V(-1, -3, 0) },
  planta: { nombre: 'Planta (desde arriba)', dir: V(0, -0.0001, 1), dist: 62, target: V(-1, -2, 0), up: V(0, 1, 0) },
  frente: { nombre: 'Desde el operario', dir: V(0, -1, 0.12), dist: 70, target: V(-2, -2, -4) },
  avance: { nombre: 'Desde el lado del avance', dir: V(-1, 0, 0.12), dist: 70, target: V(0, -6, -4) },
  aa: { nombre: 'Mirar la sección A-A', dir: r => r.T.d1h.clone().negate().add(V(0, 0, 0.05)), dist: 42, target: r => (r.Pc || r.T.Q).clone().add(V(0, 0, 3)) },
  viruta: { nombre: 'Mirar la viruta', dir: r => r.T.d1h.clone().negate().multiplyScalar(0.75).add(V(-0.25, -0.35, 0.5)), dist: 46, target: r => r.vir ? r.vir.centro : r.T.Q },
  filo: { nombre: 'Mirar el plano de filo (λ)', dir: r => r.T.m1.clone().add(V(0, 0, 0.04)), dist: 55, target: r => r.T.Q },
};

function modeloMonofilo(id, titulo, sub, tipo, descripcion) {
  return {
    id, grupo: 'mono', titulo, sub,
    descripcion,
    defecto: { htaMat: tipo === 'soldada' ? 'md' : 'hss', pieza: 'ac_045', corte: 'continuo', operacion: 'desbaste', alpha: 8, alpha2: 8, gamma: 13, lambda: 0, kappa: 60, kappa2: 35, R: 1, planoPunta: false, kappa1: 5, bf: 1.2, a: 0.3, p: 3, rho: 30, ampl: 3, desgaste: false, NB: 0.08, exag: 3, rompe: false, rEn: 0.4, rLn: 3, rDn: 0.5, tipo },
    controles: CTRL_MONO, presets: PRESETS_MONO, resaltables: OPC_RESALTAR, capas: CAPAS_MONO, juegos: JUEGOS_MONO, capasDefecto: CAPAS_MONO_DEF, camaras: CAM_MONO,
    construir(prm, capas) {
      if (180 - prm.kappa - prm.kappa2 < 15) throw new Error('ε = 180° − κ − κ\' quedaría menor que 20°');
      const r = construirMonofilo(prm, capas);
      return { ...r, info: graficoMateriales(prm, r.T.meas) + infoMonofilo(r, prm) };
    },
  };
}

const CTRL_PLAQ = [
  { sep: 'Plaquita (inserto) ISO' },
  { k: 'forma', label: 'Forma', tipo: 'select', opciones: Object.entries(FORMAS).map(([k, f]) => [k, f.nombre]) },
  { k: 'inc', label: 'Incidencia propia', tipo: 'select', opciones: [['N', 'N · 0° (negativa)'], ['B', 'B · 5°'], ['C', 'C · 7° (positiva)'], ['P', 'P · 11°']] },
  { k: 'ic', label: 'Tamaño (círculo inscripto)', tipo: 'select', num: true, opciones: p => IC.map(d => { const c = codigoISO({ ...p, ic: d }); return [d, `IC ${String(d).replace('.', ',')} mm → filo ${c.plaq.split(' ')[1]}, espesor ${c.plaq.split(' ')[2]}`]; }) },
  { k: 're', label: 'Radio de punta rε', tipo: 'select', num: true, opciones: [[0.4, '0,4 mm (04)'], [0.8, '0,8 mm (08)'], [1.2, '1,2 mm (12)'], [1.6, '1,6 mm (16)'], [2.4, '2,4 mm (24)']] },
  { sep: 'Portaherramientas' },
  { k: 'estilo', label: 'Estilo (fija κ)', tipo: 'select', opciones: p => FORMAS[p.forma].estilos.map(([e, k]) => [e, `${e} · κ = ${k}°`]) },
  { k: 'mango', label: 'Mango h × b', tipo: 'select', opciones: [['2020K', '20 × 20, largo K (125)'], ['2525M', '25 × 25, largo M (150)'], ['3225P', '32 × 25, largo P (170)'], ['3232P', '32 × 32, largo P (170)']] },
  { k: 'gamA', label: 'γ del asiento', step: 0.5, unidad: '°', dec: 1, rango: () => [-8, 8], intervalo: () => 'negativas: −6° habitual; positivas: 0°',
    afecta: ['desprendimiento', 'incidencia_p', 'incidencia_s'], explica: 'El asiento inclina toda la plaquita: con una plaquita <b>negativa</b> (0° de incidencia propia) un γ del asiento de −6° genera α ≈ 6°. Mirá cómo cambian juntos α, β y γ medidos.' },
  { k: 'lamA', label: 'λ del asiento', step: 0.5, unidad: '°', dec: 1, rango: () => [-8, 8], intervalo: () => 'negativas: −6° habitual',
    afecta: ['desprendimiento', 'incidencia_s'], explica: 'La inclinación λ del asiento genera la incidencia del filo secundario (α\') en plaquitas negativas y orienta la viruta.' },
  { sep: 'Condiciones de corte' },
  { k: 'htaMat', label: 'Material plaquita', tipo: 'select', opciones: [['md', 'Metal duro · intermedia'], ['cermet', 'Cermet · poco tenaz'], ['ceramica', 'Cerámica · frágil'], ['cbn', 'CBN · frágil'], ['pcd', 'Diamante PCD · frágil']] },
  { k: 'pieza', label: 'Pieza', tipo: 'select', opciones: OPC_PIEZA },
  { k: 'corte', label: 'Corte', tipo: 'select', opciones: [['continuo', 'Continuo'], ['interrumpido', 'Interrumpido (con impactos)']] },
  { k: 'operacion', label: 'Operación', tipo: 'select', opciones: Object.entries(OPERACIONES).map(([k, o]) => [k, o.nombre]) },
  { k: 'a', label: 'a avance', step: 0.05, unidad: ' mm/v', rango: () => [0.05, 1], afecta: ['sup_corte', 'sup_mecanizada'], explica: 'a es lo que avanza la herramienta por vuelta. Cambia el <b>espesor sin deformar h = a·sen κ</b> (no el ancho b): la viruta sale más gruesa, el <b>escalón en la superficie de corte</b> es más alto y los <b>surcos de la superficie mecanizada</b> son más anchos (rugosidad ≈ a²/8R). La fuerza sube, pero menos que en proporción: al crecer h baja p<sub>s</sub> (efecto tamaño).' },
  AMPL,
  { k: 'p', label: 'p profundidad', step: 0.5, unidad: ' mm', dec: 1, rango: () => [0.5, 8], afecta: ['sup_corte', 'sup_trabajo'] },
  RHO,
];
const PRESETS_PLAQ = [
  { nombre: 'TP4 prob. 1 · CNMG 16 06 24-PR + PCLNR 3225 P16 (desbaste acero, ap 5, f 0,7)', prm: { forma: 'C', inc: 'N', estilo: 'L', gamA: -6, lamA: -6, re: 2.4, ic: 15.875, mango: '3225P', htaMat: 'md', pieza: 'ac_030', corte: 'continuo', operacion: 'desbaste', a: 0.7, p: 5 } },
  { nombre: 'CNMG + PCLNR (κ 95°): negativa, desbaste y cilindrado', prm: { forma: 'C', inc: 'N', estilo: 'L', gamA: -6, lamA: -6, re: 0.8 } },
  { nombre: 'DNMG + PDJNR (κ 93°): copiado', prm: { forma: 'D', inc: 'N', estilo: 'J', gamA: -6, lamA: -6, re: 0.8 } },
  { nombre: 'VNMG + PVJNR (κ 93°): acabado de perfiles', prm: { forma: 'V', inc: 'N', estilo: 'J', gamA: -6, lamA: -6, re: 0.4 } },
  { nombre: 'SNMG + PSBNR (κ 75°): desbaste pesado', prm: { forma: 'S', inc: 'N', estilo: 'B', gamA: -6, lamA: -6, re: 1.2 } },
  { nombre: 'TNMG + PTGNR (κ 91°)', prm: { forma: 'T', inc: 'N', estilo: 'G', gamA: -6, lamA: -6, re: 0.8 } },
  { nombre: 'CCMT positiva (7°) montada horizontal', prm: { forma: 'C', inc: 'C', estilo: 'L', gamA: 0, lamA: 0, re: 0.4 } },
  { nombre: 'Negativa SIN inclinar: α = 0 → ¡roza la pieza!', prm: { forma: 'C', inc: 'N', estilo: 'L', gamA: 0, lamA: 0 } },
];
const CAM_PLAQ = { ...CAM_MONO, iso: { nombre: 'Isométrica', dir: V(-0.9, -0.9, 0.85), dist: 92, target: V(2, -8, -4) } };

export const MODELOS = [
  modeloMonofilo('cuchilla-hss', 'Cuchilla de acero rápido', 'herramienta sólida (a)', 'solida',
    'Herramienta monofilo sólida, típica del acero rápido (HSS): se afila directamente sobre la barra. Mové los ángulos y mirá cómo cambian las caras, los filos, las secciones y la pieza.'),
  modeloMonofilo('cuchilla-soldada', 'Cuchilla con inserto soldado', 'carburo soldado a la espiga (b)', 'soldada',
    'El inserto de carburo cementado (gris oscuro) está soldado a la espiga de acero. La geometría (α, γ, λ, κ, ε, R) es la misma que la de la herramienta sólida: lo que cambia es el material del extremo cortante.'),
  {
    id: 'plaquita', grupo: 'mono', titulo: 'Portaherramientas con plaquita', sub: 'inserto fijado mecánicamente (c)',
    descripcion: 'La plaquita de metal duro se apoya en un asiento y se fija con un sujetador. Los ángulos de trabajo salen de la forma de la plaquita (ε), del estilo del portaherramientas (κ) y de la inclinación del asiento (γ, λ → α). Todos los valores de la tabla se miden sobre el sólido.',
    defecto: { forma: 'C', inc: 'N', estilo: 'L', re: 0.8, ic: 12.7, mango: '2020K', mano: 'R', gamA: -6, lamA: -6, htaMat: 'md', pieza: 'ac_045', corte: 'continuo', operacion: 'desbaste', a: 0.3, p: 3, rho: 30, ampl: 3, Rm: 14 },
    controles: CTRL_PLAQ, presets: PRESETS_PLAQ, resaltables: OPC_RESALTAR, capas: CAPAS_MONO, juegos: JUEGOS_MONO, capasDefecto: { ...CAPAS_MONO_DEF, planoDef: true }, camaras: CAM_PLAQ,
    construir(prm, capas) {
      const r = construirPlaquita(prm, capas);
      const av = r.T.meas.alpha < 0.5 ? '⚠ α ≈ 0°: el flanco roza la superficie de corte. Una plaquita negativa necesita que el asiento la incline.' : '';
      return { ...r, info: infoPlaquita(r, prm), aviso: av };
    },
  },
  {
    id: 'en-trabajo', grupo: 'trabajo', titulo: 'Altura de la punta y avance', sub: 'sistema "herramienta en trabajo" · TP3 ej. 1',
    descripcion: 'Los ángulos de la herramienta "en mano" se miden respecto del plano de referencia paralelo a su base. En el trabajo, el plano de referencia efectivo pasa por la punta y el eje de la pieza: si la punta está sobre o bajo el centro (h), ese plano gira δ y cambian γ y α efectivos. El avance también inclina la dirección de corte (φ).',
    defecto: { D: 40, h: 2, alpha: 8, gamma: 10, a: 0.3, conAvance: false, aeObj: 7 },
    controles: [
      { sep: 'Pieza y posición de la punta' },
      { k: 'D', label: 'D diámetro de la pieza', step: 5, unidad: ' mm', rango: () => [20, 200], afecta: ['sup_corte'], explica: 'Con la misma altura h, cuanto menor es D mayor es δ = arcsen(2h/D): en piezas chicas la altura de la punta influye mucho más.' },
      { k: 'h', label: 'h altura de la punta', step: 0.1, unidad: ' mm', dec: 1, rango: () => [-5, 5], intervalo: () => '+ sobre el centro · − bajo el centro', afecta: ['desprendimiento', 'incidencia_p'],
        explica: 'Punta <b>sobre</b> el centro: γe = γ + δ (corta "más positivo") y αe = α − δ (puede rozar). Punta <b>bajo</b> el centro: γe = γ − δ y αe = α + δ. TP3 complemento 5: en tronzado montar por encima del centro sí cambia γ. Clase teórica: normalmente la punta va a la altura del eje; en trabajos difíciles ≈2 % de D por encima. Video TP3: en piezas esbeltas ≈1 % de D por encima, para evitar vibraciones y mejorar el acabado. Variaciones de 2° o más en α acortan la vida de la herramienta 20–40 %. En interiores el efecto se invierte.' },
      { sep: 'Ángulos de la herramienta (en mano)' },
      { k: 'alpha', label: 'α incidencia afilado', step: 0.5, unidad: '°', dec: 1, rango: () => [2, 15], afecta: ['incidencia_p'] },
      { k: 'gamma', label: 'γ desprendimiento', step: 0.5, unidad: '°', dec: 1, rango: () => [-6, 30], afecta: ['desprendimiento'] },
      { sep: 'Avance (diap. 37)' },
      { k: 'conAvance', label: 'Considerar el avance (φ)', tipo: 'check' },
      { k: 'a', label: 'a avance', step: 0.05, unidad: ' mm/v', rango: () => [0.05, 2], si: p => p.conAvance },
      { sep: 'TP3 ej. 1' },
      { k: 'aeObj', label: 'αe buscado', step: 0.5, unidad: '°', dec: 1, rango: () => [3, 12] },
    ],
    presets: [
      { nombre: 'Punta 4 mm sobre el centro en D 40 (efecto bien visible)', prm: { D: 40, h: 4, conAvance: false } },
      { nombre: 'TP3 ej. 1: D 150, punta 1,5 mm SOBRE el centro, αe = 7°', prm: { D: 150, h: 1.5, aeObj: 7, conAvance: false } },
      { nombre: 'TP3 ej. 1: D 150, punta 1,5 mm BAJO el centro, αe = 7°', prm: { D: 150, h: -1.5, aeObj: 7, conAvance: false } },
      { nombre: 'Pieza chica (D 20) con la punta 3 mm arriba: ¡roza!', prm: { D: 20, h: 3, alpha: 6, conAvance: false } },
      { nombre: 'Punta en el centro (h = 0): γe = γ, αe = α', prm: { h: 0, conAvance: false } },
      { nombre: 'Avance grande en pieza chica (φ visible)', prm: { D: 20, h: 0, conAvance: true, a: 2 } },
    ],
    capas: [
      { k: 'superficies', label: 'Superficies coloreadas' },
      { k: 'planoRef', label: 'Plano de referencia de la herramienta', color: '#e69500' },
      { k: 'planoEf', label: 'Plano de referencia efectivo', color: '#7c3aed' },
      { k: 'angulos', sub: 'gamma', label: 'γ (en mano)', color: '#d97706' },
      { k: 'angulos', sub: 'gammaE', label: 'γe efectivo', color: '#b45309' },
      { k: 'angulos', sub: 'alpha', label: 'α (en mano)', color: '#1d4ed8' },
      { k: 'angulos', sub: 'alphaE', label: 'αe efectivo', color: '#1e40af' },
      { k: 'angulos', sub: 'delta', label: 'δ (altura de la punta)', color: '#7c3aed' },
      { k: 'movimientos', label: 'Avance' },
      { k: 'nombresSup', label: 'Nombres de las superficies' },
    ],
    capasDefecto: { superficies: true, planoRef: true, planoEf: true, angulos: { gamma: true, gammaE: true, alpha: true, alphaE: true, delta: true }, movimientos: true, nombresSup: true },
    camaras: {
      iso: { nombre: 'Isométrica', dir: V(1.1, -0.9, 0.6), dist: 95, target: r => V(0, -r.c.R - 6, 0) },
      eje: { nombre: 'Según el eje (como la diap. 38)', dir: V(1, 0, 0.0001), dist: 60, target: r => V(0, -r.c.R * 0.9, 0) },
      general: { nombre: 'Pieza completa', dir: V(1, -0.2, 0.1), dist: 300, target: V(0, -40, 0) },
    },
    construir(prm, capas) {
      const r = construirTrabajo(prm, capas);
      return { root: r.root, meshes: r.meshes, c: r.c, info: infoTrabajo(r, prm), aviso: r.c.ae <= 0 ? '⚠ αe ≤ 0: el flanco roza la pieza' : '' };
    },
  },
  {
    id: 'iso-torneado', grupo: 'iso', titulo: 'Cuchillas de tornear ISO 1 a 9', sub: 'en posición de trabajo (diap. 40)',
    descripcion: 'Las herramientas de tornear normalizadas según ISO, cada una en su posición de trabajo sobre la pieza, con la dirección de avance, la generatriz y los ángulos κ, κ\' y ε medidos sobre el sólido. Elegí la cuchilla en "Tipo".',
    defecto: { tipo: 'iso1', mano: 'derecha' },
    controles: [
      { sep: 'Herramienta' },
      { k: 'tipo', label: 'Tipo', tipo: 'select', recam: true, opciones: Object.entries(TIPOS_ISO).map(([k, t]) => [k, (typeof t.n === 'number' ? `ISO ${t.n} · ` : '') + t.nombre]) },
      { k: 'mano', label: 'Mano', tipo: 'select', opciones: [['derecha', 'Corte a la derecha'], ['izquierda', 'Corte a la izquierda (simétrica)']] },
    ],
    presets: Object.entries(TIPOS_ISO).map(([k, t]) => ({ nombre: `${typeof t.n === 'number' ? 'ISO ' + t.n : 'Forma'} · ${t.nombre} → ${t.op}`, prm: { tipo: k } })),
    capas: [
      { k: 'superficies', label: 'Superficies coloreadas' },
      { k: 'filos', label: 'Filos (principal, secundario, punta)', color: '#e0241b' },
      { k: 'angulos', label: 'κ, κ\' y ε en el plano de referencia', color: '#b91c1c' },
      { k: 'pieza', label: 'Pieza' },
      { k: 'piezaTransl', label: 'Pieza translúcida' },
      { k: 'nombresSup', label: 'Nombres de las superficies de la pieza' },
      { k: 'nombres', label: 'Nombre de la herramienta' },
    ],
    capasDefecto: { superficies: true, filos: true, angulos: true, pieza: true, piezaTransl: true, nombresSup: true, nombres: true },
    camaras: {
      iso: { nombre: 'Isométrica', dir: V(-0.75, -1, 0.85), dist: 95, target: V(-2, -6, -4) },
      planta: { nombre: 'Planta (como la diap. 40)', dir: V(0, -0.0001, 1), dist: 150, target: V(0, -25, 0) },
      frente: { nombre: 'Desde el operario', dir: V(0, -1, 0.15), dist: 110, target: V(0, -10, 0) },
    },
    construir(prm, capas) {
      const r = construirISO(prm, capas);
      return { root: r.root, meshes: r.meshes, T: r.T, info: infoISO(r, prm) };
    },
  },
  {
    id: 'multifilo', grupo: 'multi', titulo: 'Herramientas multifilo', sub: 'diap. 42–43 y TP3 ej. 4',
    descripcion: 'Cada diente de una herramienta multifilo es una cuña con los mismos ángulos α, β y γ del monofilo (α + β + γ = 90°). Elegí la herramienta en "Tipo"; los deslizadores cambian la geometría de todos los dientes.',
    defecto: { tipo: 'fresa', alpha: 8, gamma: 12, pasoS: 4, Df: 40, De: 12, Db: 12, z: 12, ancho: 14, ae: 3, Lc: 26, kchaf: 45, faja: 0.3,
      alphaB: 3, gammaB: 10, inc: 0.16, exagerar: true, lAct: 750, paso: 19.95, zCal: 5, PR: 60, nTrab: 7, ks: 160, A: 1257, sigma: 16,
      psi: 30, sigmaP: 118, alphaD: 10 },
    controles: [
      { sep: 'Herramienta' },
      { k: 'tipo', label: 'Tipo', tipo: 'select', recam: true, onSet: p => Object.assign(p, ({ sierra: { alpha: 35, gamma: 2 }, fresa: { alpha: 8, gamma: 12 }, escariador: { alpha: 6, gamma: 3 } })[p.tipo] || {}), opciones: [['sierra', 'Hoja de sierra'], ['fresa', 'Fresa de dientes rectos'], ['broca', 'Broca helicoidal'], ['escariador', 'Escariador recto'], ['brocha', 'Brocha (TP3 ej. 4)']] },
      { sep: 'Cuña de cada diente' },
      { k: 'alpha', label: 'α incidencia', step: 0.5, unidad: '°', dec: 1, si: p => ['sierra', 'fresa', 'escariador'].includes(p.tipo),
        rango: p => p.tipo === 'sierra' ? [5, 40] : p.tipo === 'escariador' ? [3, 12] : [3, 15],
        intervalo: p => ({ sierra: 'orientativo: hojas de sierra 30°–40° (dientes robustos de paso chico)', fresa: 'orientativo: fresas HSS para acero 5°–8°', escariador: 'orientativo: 5°–8°, con faja guía' })[p.tipo],
        afecta: ['incidencia_p'], explica: 'Igual que en el monofilo: evita el roce del flanco del diente con la superficie de corte. Al aumentar α, con γ fijo, disminuye β.' },
      { k: 'gamma', label: 'γ desprendimiento', step: 0.5, unidad: '°', dec: 1, si: p => ['sierra', 'fresa', 'escariador'].includes(p.tipo),
        rango: p => p.tipo === 'sierra' ? [-5, 15] : p.tipo === 'escariador' ? [-5, 10] : [-10, 25],
        intervalo: p => ({ sierra: 'orientativo: 0°–5°', fresa: 'orientativo: 10°–15° acero, mayor en aluminio, 0° o negativo en metal duro', escariador: 'orientativo: 0°–5°' })[p.tipo],
        afecta: ['desprendimiento'], explica: 'Cara del diente respecto de la referencia (perpendicular a vc en la sierra; radial en la fresa y el escariador). Más γ ⇒ menos β ⇒ diente más débil.' },
      { k: 'beta', label: 'β filo (resulta)', step: 0.5, unidad: '°', dec: 1, si: p => ['sierra', 'fresa', 'escariador'].includes(p.tipo), get: p => 90 - p.alpha - p.gamma, set: (p, v) => { p.gamma = 90 - p.alpha - v; },
        rango: p => { const g = p.tipo === 'sierra' ? [-5, 15] : p.tipo === 'escariador' ? [-5, 10] : [-10, 25]; return [90 - p.alpha - g[1], 90 - p.alpha - g[0]]; }, intervalo: () => 'α + β + γ = 90°: al mover β cambia γ (α queda fijo)', afecta: ['desprendimiento', 'incidencia_p'] },
      { k: 'pasoS', label: 'paso de los dientes', step: 0.5, unidad: ' mm', dec: 1, si: p => p.tipo === 'sierra', rango: () => [2, 8], afecta: ['garganta'] },
      { k: 'Df', label: 'D diámetro', step: 1, unidad: ' mm', si: p => p.tipo === 'fresa', rango: () => [25, 80] },
      { k: 'De', label: 'D diámetro', step: 1, unidad: ' mm', si: p => p.tipo === 'escariador', rango: () => [6, 30] },
      { k: 'Db', label: 'D diámetro', step: 1, unidad: ' mm', si: p => p.tipo === 'broca', rango: () => [4, 30] },
      { k: 'z', label: 'z número de dientes', step: 1, unidad: '', si: p => ['fresa', 'escariador'].includes(p.tipo), rango: p => p.tipo === 'fresa' ? [6, 24] : [4, 10], afecta: ['garganta'] },
      { k: 'ancho', label: 'ancho de la fresa', step: 1, unidad: ' mm', si: p => p.tipo === 'fresa', rango: () => [6, 30] },
      { k: 'ae', label: 'profundidad de pasada', step: 0.5, unidad: ' mm', dec: 1, si: p => p.tipo === 'fresa', rango: () => [0.5, 8], afecta: ['pieza_c'] },
      { k: 'faja', label: 'faja guía', step: 0.05, unidad: ' mm', dec: 2, si: p => p.tipo === 'escariador', rango: () => [0, 0.6], afecta: ['faja'] },
      { k: 'kchaf', label: 'ángulo del chaflán de entrada', step: 1, unidad: '°', si: p => p.tipo === 'escariador', rango: () => [15, 60], afecta: ['chaflan'] },
      { k: 'psi', label: 'ψ ángulo de hélice', step: 1, unidad: '°', si: p => p.tipo === 'broca', rango: () => [10, 40], intervalo: () => 'normal ≈ 30°; menor para materiales duros/frágiles, mayor para blandos (aluminio)', afecta: ['desprendimiento', 'canal'],
        explica: 'En la broca la cara de desprendimiento es el canal helicoidal: en la periferia γ ≈ ψ.' },
      { k: 'sigmaP', label: 'σ ángulo de punta', step: 1, unidad: '°', si: p => p.tipo === 'broca', rango: () => [80, 140], intervalo: () => 'normal 118°', afecta: ['incidencia_p'] },
      { k: 'alphaD', label: 'α destalonado del labio', step: 0.5, unidad: '°', dec: 1, si: p => p.tipo === 'broca', rango: () => [4, 16], intervalo: () => 'orientativo 8°–12° en la periferia', afecta: ['incidencia_p'] },
      { k: 'alphaB', label: 'α incidencia', step: 0.5, unidad: '°', dec: 1, si: p => p.tipo === 'brocha', rango: () => [0.5, 6], afecta: ['incidencia_p'] },
      { k: 'gammaB', label: 'γ desprendimiento', step: 0.5, unidad: '°', dec: 1, si: p => p.tipo === 'brocha', rango: () => [0, 20], afecta: ['desprendimiento'] },
      { sep: 'TP3 ej. 4 · datos de la brocha', si: p => p.tipo === 'brocha' },
      { k: 'inc', label: 'Δd incremento entre dientes', step: 0.01, unidad: ' mm', dec: 2, si: p => p.tipo === 'brocha', rango: () => [0.04, 0.3] },
      { k: 'exagerar', label: 'Exagerar la subida por diente (×8) para verla', tipo: 'check', si: p => p.tipo === 'brocha' },
      { k: 'lAct', label: 'l longitud activa', step: 10, unidad: ' mm', si: p => p.tipo === 'brocha', rango: () => [200, 1200] },
      { k: 'paso', label: 'paso de los dientes', step: 0.05, unidad: ' mm', dec: 2, si: p => p.tipo === 'brocha', rango: () => [5, 30] },
      { k: 'nTrab', label: 'n dientes trabajando a la vez', step: 1, unidad: '', si: p => p.tipo === 'brocha', rango: () => [1, 12] },
      { k: 'ks', label: 'ks presión específica', step: 5, unidad: ' kg/mm²', si: p => p.tipo === 'brocha', rango: () => [50, 400] },
    ],
    presets: [
      { nombre: 'Hoja de sierra (diap. 42)', prm: { tipo: 'sierra', alpha: 35, gamma: 2 } },
      { nombre: 'Fresa de dientes rectos HSS para acero', prm: { tipo: 'fresa', alpha: 7, gamma: 12, z: 14 } },
      { nombre: 'Fresa para aluminio (γ grande, pocos dientes)', prm: { tipo: 'fresa', alpha: 10, gamma: 22, z: 8 } },
      { nombre: 'Broca helicoidal normal (σ 118°, ψ 30°)', prm: { tipo: 'broca', psi: 30, sigmaP: 118, alphaD: 10 } },
      { nombre: 'Broca para materiales duros (σ 135°, ψ 15°)', prm: { tipo: 'broca', psi: 15, sigmaP: 135, alphaD: 7 } },
      { nombre: 'Escariador recto (diap. 43)', prm: { tipo: 'escariador', alpha: 6, gamma: 3, z: 6, faja: 0.3 } },
      { nombre: 'TP3 ej. 4: brocha HSS para fundición', prm: { tipo: 'brocha', inc: 0.16, lAct: 750, paso: 19.95, zCal: 5, PR: 60, nTrab: 7, ks: 160, A: 1257, sigma: 16 } },
    ],
    resaltables: [['', '— ninguna —'], ['desprendimiento', 'Superficie de desprendimiento'], ['incidencia_p', 'Superficie de incidencia'], ['garganta', 'Espacio entre dientes'], ['faja', 'Faja guía'], ['canal', 'Canal helicoidal'], ['pieza_c', 'Superficie de corte (pieza)'], ['pieza_m', 'Superficie mecanizada (pieza)']],
    capas: [
      { k: 'superficies', label: 'Superficies coloreadas' },
      { k: 'angulos', sub: 'alpha', label: 'α incidencia', color: '#1d4ed8' },
      { k: 'angulos', sub: 'beta', label: 'β filo', color: '#0f766e' },
      { k: 'angulos', sub: 'gamma', label: 'γ desprendimiento', color: '#d97706' },
      { k: 'nombresRef', label: 'Referencia y superficie de corte' },
      { k: 'filos', label: 'Filos (broca)', color: '#e0241b' },
      { k: 'pieza', label: 'Pieza' },
      { k: 'piezaTransl', label: 'Pieza translúcida' },
      { k: 'movimientos', label: 'Movimientos (vc, avance)' },
      { k: 'nombresSup', label: 'Nombres (broca)' },
    ],
    capasDefecto: { superficies: true, angulos: { alpha: true, beta: true, gamma: true }, nombresRef: true, filos: true, pieza: true, piezaTransl: true, movimientos: true, nombresSup: true, resaltarSel: '' },
    camaras: {
      iso: { nombre: 'Isométrica', dir: r => r.out.cam.dir, dist: r => r.out.cam.dist, target: r => r.out.cam.target },
      lado: { nombre: 'De costado (como la diap.)', dir: r => r.out.cam.lado ?? V(0, 1, 0.0001), dist: r => r.out.cam.dist, target: r => r.out.cam.target },
      cuna: { nombre: 'Acercarse a la cuña', dir: r => r.out.cuna.normal.clone().add(V(0.15, 0.1, 0.1)), dist: 18, target: r => r.out.cuna.C },
    },
    construir(prm, capas) {
      const p = { ...prm, sigma: prm.tipo === 'broca' ? prm.sigmaP : prm.sigma, D: { fresa: prm.Df, escariador: prm.De, broca: prm.Db }[prm.tipo] ?? 20 };
      const r = construirMulti(p, capas);
      return { root: r.root, meshes: r.meshes, out: r.out, nombres: NOMBRES_MULTI, info: infoMulti(r, p) };
    },
  },
  ...MODELOS_TP,
];
