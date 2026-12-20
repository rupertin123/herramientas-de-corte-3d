// Relación ángulos ↔ materiales según la cátedra.
// Fuentes: presentación 17 (diap. 10–17, 30, tabla de la diap. 13), TP3 (tabla de valores prácticos)
// y Unidad 4 "Materiales para herramientas de corte" (presentación + clase grabada 04).

export const HERRAMIENTAS = {
  hss: { nombre: 'Acero rápido (HSS)', tenacidad: 'tenaz', col: 'hss',
    nota: 'Muy tenaz: admite ángulos de incidencia y desprendimiento grandes, rinde a baja vc y en corte intermitente, se reafila con piedra. 63–68 HRC en frío, 55–59 HRC a 500–550 °C (Unidad 4).' },
  md: { nombre: 'Metal duro (carburo)', tenacidad: 'intermedia', col: 'md',
    nota: 'Carburos (WC, TiC, TaC, NbC) unidos por cobalto: más carburo ⇒ más resistente al desgaste, más cobalto ⇒ más tenaz. Duro hasta ≈900 °C, baja resistencia al choque ⇒ ángulos menores que el HSS; γ negativo en corte interrumpido (diap. 16; Unidad 4). Recubierto (TiN, TiC, Al₂O₃): primera elección, P05–P40, M10–M25, K01–K25.' },
  cermet: { nombre: 'Cermet (TiC + Ni/Co)', tenacidad: 'poco tenaz', col: 'md', soloAcabado: true, sinInterrumpido: true,
    nota: 'Frágil, más resistente al desgaste que el carburo de wolframio: para acabado (P01–P20) a vc alta, con avance y profundidad pequeños, en trabajos estables y sin corte interrumpido (Unidad 4).' },
  ceramica: { nombre: 'Cerámica', tenacidad: 'frágil', col: 'md', negativo: true, sinInterrumpido: true,
    nota: 'Dura y frágil: "ángulo negativo de ataque", trabaja a compresión; no usar en corte intermitente; sensible al choque térmico ⇒ en seco o con refrigeración abundante. Las de nitruro de silicio no sirven para acero (afinidad química con el hierro) (Unidad 4, diap. 16).',
    aplica: ['fundicion', 'ac_tratado', 'fund_gris_tp3', 'fund_mal_tp3'] },
  cbn: { nombre: 'Nitruro de boro cúbico (CBN)', tenacidad: 'frágil', col: 'md', negativo: true,
    nota: '"Filos resistentes por geometría negativa" que implican fuerzas de corte elevadas: requiere máquina rígida y potente; vc moderadamente alta y avance pequeño; para piezas duras > 48 HRC que antes se rectificaban (Unidad 4).',
    aplica: ['ac_tratado', 'ac_090', 'aca100_tp3'] },
  pcd: { nombre: 'Diamante policristalino (PCD)', tenacidad: 'frágil', col: 'md', sinInterrumpido: true, noFerroso: true,
    nota: 'El más duro y el menos tenaz: cualquier golpe o vibración lo rompe; acabado y semiacabado con avance y profundidad muy pequeños, con refrigerante y sin cortes interrumpidos. NO para materiales ferrosos (afinidad con el carbono): cobre, bronce, latón, aluminio-silicio, plásticos, compuestos (Unidad 4).',
    aplica: ['al', 'laton', 'bronce', 'bronce_f', 'cobre', 'mg', 'plast', 'baquel', 'cobre_tp3', 'laton_tp3', 'alpuro_tp3', 'alal_tp3', 'mg_tp3', 'aisl_tp3', 'goma_tp3'] },
};

// Tabla de la diap. 13 (γ y α en grados) — [min, max]; null = sin dato
// clase: blando/dúctil, intermedio, duro, frágil (para la explicación)
export const PIEZAS = [
  { id: 'al', nombre: 'Aleaciones de aluminio', clase: 'blando y dúctil', hss: { g: [15, 20], a: [10, 12] }, md: { g: [10, 15], a: [10, 12] } },
  { id: 'laton', nombre: 'Latón', clase: 'blando, viruta corta', hss: { g: [0, 10], a: [6, 8] }, md: { g: [5, 15], a: [5, 8] } },
  { id: 'bronce', nombre: 'Bronce de mediana dureza', clase: 'intermedio', hss: { g: [0, 5], a: [10, 12] }, md: { g: [0, 6], a: [5, 8] } },
  { id: 'bronce_f', nombre: 'Bronce fosforoso', clase: 'intermedio', hss: { g: [5, 10], a: [10, 12] }, md: null },
  { id: 'fundicion', nombre: 'Fundición', clase: 'frágil (viruta fraccionada)', hss: { g: [0, 10], a: [8, 8] }, md: { g: [0, 6], a: [6, 7] } },
  { id: 'cobre', nombre: 'Cobre', clase: 'muy blando y dúctil', hss: { g: [15, 18], a: [10, 12] }, md: { g: [15, 20], a: [6, 8] } },
  { id: 'mg', nombre: 'Magnesio', clase: 'muy blando', hss: { g: [30, 40], a: [12, 14] }, md: { g: [8, 10], a: [8, 8] } },
  { id: 'monel', nombre: 'Metal Monel', clase: 'tenaz', hss: { g: [8, 10], a: [8, 10] }, md: { g: [5, 10], a: [6, 8] } },
  { id: 'niquel', nombre: 'Níquel', clase: 'tenaz', hss: { g: [8, 8], a: [10, 10] }, md: null },
  { id: 'plast', nombre: 'Materias plásticas', clase: 'blando', hss: { g: [10, 15], a: [10, 12] }, md: { g: [20, 25], a: [10, 12] } },
  { id: 'baquel', nombre: 'Baquelita', clase: 'frágil', hss: { g: [0, 0], a: [8, 8] }, md: null },
  { id: 'ac_030', nombre: 'Acero hasta 0,30 % C', clase: 'blando y dúctil', hss: { g: [15, 20], a: [8, 10] }, md: { g: [10, 14], a: [5, 6] } },
  { id: 'ac_045', nombre: 'Acero 0,30 a 0,45 % C', clase: 'intermedio', hss: { g: [12, 15], a: [8, 10] }, md: { g: [8, 12], a: [6, 8] } },
  { id: 'ac_090', nombre: 'Acero hasta 0,90 % C', clase: 'duro', hss: { g: [2, 8], a: [8, 10] }, md: { g: [4, 6], a: [6, 8] } },
  { id: 'ac_tratado', nombre: 'Acero tratado', clase: 'duro', hss: { g: [6, 6], a: [8, 8] }, md: { g: [4, 4], a: [6, 8] } },
  { id: 'ac_inox', nombre: 'Acero inoxidable', clase: 'tenaz, se endurece', hss: { g: [5, 12], a: [8, 8] }, md: { g: [8, 12], a: [8, 8] } },
];

// Tabla del TP3 (valores puntuales α/β/γ) — se usan como ±2° alrededor del valor
export const PIEZAS_TP3 = [
  { id: 'ac70_tp3', nombre: 'Acero sin alear hasta 70 kg/mm²', clase: 'intermedio', hss: [8, 68, 14], md: [5, 75, 10] },
  { id: 'acm50_tp3', nombre: 'Acero moldeado hasta 50 kg/mm²', clase: 'intermedio', hss: [8, 72, 10], md: [5, 79, 6] },
  { id: 'aca85_tp3', nombre: 'Acero aleado hasta 85 kg/mm²', clase: 'intermedio', hss: [8, 68, 14], md: [5, 75, 10] },
  { id: 'aca100_tp3', nombre: 'Acero aleado hasta 100 kg/mm²', clase: 'duro', hss: [8, 72, 10], md: [5, 77, 8] },
  { id: 'fund_mal_tp3', nombre: 'Fundición maleable', clase: 'intermedio', hss: [8, 72, 10], md: [5, 75, 10] },
  { id: 'fund_gris_tp3', nombre: 'Fundición gris', clase: 'frágil', hss: [8, 82, 0], md: [5, 85, 0] },
  { id: 'cobre_tp3', nombre: 'Cobre', clase: 'muy blando y dúctil', hss: [8, 64, 18], md: [8, 64, 18] },
  { id: 'laton_tp3', nombre: 'Latón ordinario, latón rojo, fundición de bronce', clase: 'blando, viruta corta', hss: [8, 82, 0], md: [5, 79, 6] },
  { id: 'alpuro_tp3', nombre: 'Aluminio puro', clase: 'muy blando y dúctil', hss: [12, 48, 30], md: [12, 48, 30] },
  { id: 'alal_tp3', nombre: 'Aleaciones de aluminio para fundir y forjar', clase: 'blando', hss: [12, 64, 14], md: [12, 60, 18] },
  { id: 'mg_tp3', nombre: 'Aleaciones de magnesio', clase: 'blando', hss: [8, 76, 6], md: [5, 79, 6] },
  { id: 'aisl_tp3', nombre: 'Materiales prensados aislantes (Novotex, baquelita)', clase: 'frágil', hss: [12, 64, 14], md: [12, 64, 14] },
  { id: 'goma_tp3', nombre: 'Goma dura, papel duro', clase: 'blando', hss: [12, 68, 10], md: [12, 68, 10] },
  { id: 'porc_tp3', nombre: 'Porcelana', clase: 'muy duro y frágil', hss: null, md: [5, 85, 0] },
];

export const OPERACIONES = {
  desbaste: { nombre: 'Desbaste', eps: [80, 90], lam: [-10, 10] },
  semi: { nombre: 'Desbaste ligero / semiacabado', eps: [55, 60], lam: [-10, 10] },
  acabado: { nombre: 'Acabado', eps: [35, 40], lam: [-2, 2] },
};

export const OPC_PIEZA = [
  ...PIEZAS.map(p => [p.id, p.nombre + ' · diap. 13']),
  ...PIEZAS_TP3.map(p => [p.id, p.nombre + ' · TP3']),
];

const GEN = { a: [2, 15], g: [-15, 40], l: [-10, 10] };

// Devuelve los intervalos válidos para la combinación elegida y los motivos
export function rangos(prm) {
  const H = HERRAMIENTAS[prm.htaMat] || HERRAMIENTAS.hss;
  const col = H.col;
  const motivos = [], avisos = [];
  let a, g, fuente;
  const P13 = PIEZAS.find(p => p.id === prm.pieza);
  const PTP = PIEZAS_TP3.find(p => p.id === prm.pieza);
  const pz = P13 || PTP || PIEZAS[12];
  const ens = r => r[0] === r[1] ? [r[0] - 1, r[1] + 1] : r.slice();
  if (P13) {
    const d = P13[col] || P13.hss;
    if (!P13[col]) avisos.push(`La tabla no tiene valores de ${H.nombre} para ${P13.nombre}: se muestran los de HSS.`);
    a = ens(d.a); g = ens(d.g); fuente = 'tabla de la diap. 13';
    if (d.a[0] === d.a[1] || d.g[0] === d.g[1]) motivos.push('Cuando la tabla da un valor único se permite ±1°.');
  } else {
    const d = PTP[col] || PTP.md;
    if (!PTP[col]) avisos.push(`El TP3 no da valores de ${H.nombre} para ${PTP.nombre}.`);
    a = [d[0] - 2, d[0] + 2]; g = [d[2] - 2, d[2] + 2]; fuente = `tabla del TP3 (α ${d[0]}°, β ${d[1]}°, γ ${d[2]}°, ±2°)`;
  }
  motivos.push(`Pieza: <b>${pz.nombre}</b> (${pz.clase}) · herramienta: <b>${H.nombre}</b> (${H.tenacidad}). Valores de la ${fuente}.`);
  // Herramientas frágiles: geometría negativa
  if (H.negativo) {
    g = [-8, -4]; a = [5, 8];
    motivos.push(`${H.nombre}: ${H.nota} <i>(la cátedra dice "negativos"; −8° a −4° son valores típicos de catálogo)</i>`);
  } else motivos.push(`${H.nombre}: ${H.nota}`);
  if (H.aplica && !H.aplica.includes(pz.id)) avisos.push(H.noFerroso ? `${H.nombre} no se usa en materiales ferrosos: el carbono del diamante reacciona con el hierro (Unidad 4).` : `La cátedra no recomienda ${H.nombre} para ${pz.nombre}.`);
  if (H.sinInterrumpido && prm.corte === 'interrumpido') avisos.push(`${H.nombre} no admite corte interrumpido: se astilla (Unidad 4). Usar metal duro con γ negativo o HSS.`);
  if (H.soloAcabado && prm.operacion === 'desbaste') avisos.push(`${H.nombre} es para acabado con avance y profundidad pequeños, no para desbaste (Unidad 4).`);
  let lam = (OPERACIONES[prm.operacion] || OPERACIONES.desbaste).lam.slice();
  if (prm.corte === 'interrumpido') {
    if (prm.htaMat === 'md') { g = [-6, Math.min(0, g[1])]; motivos.push('Corte interrumpido con metal duro: γ negativo, el filo trabaja a compresión (diap. 16).'); }
    if (prm.htaMat === 'hss') motivos.push('Corte interrumpido con HSS: el HSS es tenaz y soporta el impacto con γ positivo.');
    lam = [lam[0], Math.min(0, lam[1])];
    motivos.push('Corte interrumpido: λ negativo protege la punta; el primer contacto no es en la punta (diap. 21).');
  }
  if (/duro|frágil/.test(pz.clase) && prm.operacion !== 'acabado') { lam = [lam[0], Math.min(0, lam[1])]; motivos.push('Material duro o frágil: λ negativo (diap. 18).'); }
  if (prm.operacion === 'acabado') motivos.push('Acabado: λ ≈ 0° (diap. 18) y ε pequeño ≈ 35° (diap. 30).');
  const eps = (OPERACIONES[prm.operacion] || OPERACIONES.desbaste).eps;
  // reglas cualitativas para explicar
  const reglas = [
    'α y γ <b>aumentan</b> al aumentar la tenacidad de la herramienta y al disminuir la resistencia de la pieza (diap. 10 y 15).',
    'α <b>disminuye</b> si la herramienta es poco tenaz o si la fuerza de corte es grande (diap. 12).',
    'γ <b>disminuye</b> si aumenta la fragilidad de la herramienta, la dureza de la pieza o el avance (diap. 15).',
    'β = 90° − α − γ: mayor para materiales duros, menor para materiales blandos (diap. 17).',
  ];
  return { alpha: a, gamma: g, lambda: lam, eps, motivos, avisos, reglas, pieza: pz, hta: H };
}

// Para el gráfico comparativo: γ y α de todas las piezas de la diap. 13 para el material de herramienta elegido
export function tablaComparativa(htaMat) {
  const col = (HERRAMIENTAS[htaMat] || HERRAMIENTAS.hss).col;
  return PIEZAS.map(p => ({ id: p.id, nombre: p.nombre, clase: p.clase, d: p[col] }));
}
