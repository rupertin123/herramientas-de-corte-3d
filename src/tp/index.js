// Registro de las escenas de los trabajos prácticos como modelos del visor
import { V } from '../geom.js';
import { TP1 } from './tp1.js';
import { TP3 } from './tp3.js';
import { TP4 } from './tp4.js';
import { TP7 } from './tp7.js';

export const GRUPOS_TP = [
  { id: 'tp1', titulo: 'TP1 · Ecuaciones de mecanizado' }, { id: 'tp3', titulo: 'TP3 · Formas de herramientas' },
  { id: 'tp4', titulo: 'TP4 · Selección de herramientas' }, { id: 'tp7', titulo: 'TP7 · Muelas abrasivas' },
];
const env = (m, grupo) => {
  const cam = q => typeof m.cam === 'function' ? m.cam(q) : m.cam;
  const camaras = m.camaras || {
    iso: { nombre: 'Vista general', dir: x => cam(x.prm).d, dist: x => cam(x.prm).dist, target: x => cam(x.prm).t },
    frente: { nombre: 'De frente', dir: V(0, -1, 0.02), dist: x => cam(x.prm).dist, target: x => cam(x.prm).t },
    planta: { nombre: 'Desde arriba', dir: V(0, -0.0001, 1), dist: x => cam(x.prm).dist, target: x => cam(x.prm).t, up: V(0, 1, 0) },
    lado: { nombre: 'De costado', dir: V(1, -0.02, 0.02), dist: x => cam(x.prm).dist, target: x => cam(x.prm).t },
    ...(m.det ? { det: m.det } : {}),
  };
  return { ...m, grupo, camaras, enunciado: true, presets: m.controles.length ? [{ nombre: 'Volver a los datos del comienzo', prm: m.defecto }] : [],
    construir(p, c) { const x = m.construir(p, c); return { ...x, prm: { ...p }, enunciado: m.enunciado(p), solucion: m.solucion(p) }; } };
};
export const MODELOS_TP = [...TP1.map(m => env(m, 'tp1')), ...TP3.map(m => env(m, 'tp3')), ...TP4.map(m => env(m, 'tp4')), ...TP7.map(m => env(m, 'tp7'))];
