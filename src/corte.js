// Mecánica del corte: espesor y ancho de viruta, plano de cizalladura y fuerzas sobre la herramienta.
// Bibliografía de la cátedra: Boothroyd, "Fundamentos del corte de metales" (clase "Mecánica del corte y temperatura"
// y presentación "Ecuaciones para operaciones de mecanizado"); presentación "Geometría de herramientas de corte" (diap. 23–25);
// presentación "Control de viruta" (formas de viruta según λ y κ).
import { V, D2R, R2D } from './geom.js';

// Energía específica de corte ps [GJ/m³ = kN/mm²] leída (aprox.) del gráfico del TP1, pág. 7: ps = k · ac^−0,5
export const PS = {
  aleado: { k: 1.9, n: 'aceros aleados' }, carbono: { k: 1.47, n: 'aceros al carbono' }, fundicion: { k: 1.1, n: 'fundiciones' },
  cuprosa: { k: 0.7, n: 'aleaciones cuprosas' }, aluminio: { k: 0.45, n: 'aleaciones de aluminio' },
};
export const psDe = (grupo, ac) => PS[grupo].k / Math.sqrt(Math.max(0.01, ac));
export function grupoMaterial(id = '') {
  if (/^(al$|alpuro|alal|mg|plast|goma|aisl)/.test(id)) return 'aluminio';
  if (/laton|bronce|cobre/.test(id)) return 'cuprosa';
  if (/fund|baquel|porc/.test(id)) return 'fundicion';
  if (/aca|inox|tratado|monel|niquel/.test(id)) return 'aleado';
  return 'carbono';
}
export const esFragil = id => /fund_gris|^fundicion|baquel|porc/.test(id || '');

const PHI_REF = 45 + 10 / 2 - 30 / 2;                       // condición de referencia de ps: γ = 10°, ρ = 30°

// φ de Merchant (2φ + ρ − γ = 90°) y de Lee–Shaffer (φ + ρ − γ = 45°)
export const phiMerchant = (gamma, rho) => Math.max(5, Math.min(62, 45 + gamma / 2 - rho / 2));
export const phiLee = (gamma, rho) => 45 + gamma - rho;

// T: herramienta construida (nR, ángulos medidos, vectores); prm: a, p, rho, pieza
export function mecanica(T, prm) {
  const m = T.meas, a = prm.a ?? 0.3, p = prm.p ?? 3, rho = prm.rho ?? 30;
  const k = m.kappa * D2R, g = m.gamma * D2R, lam = m.lambda * D2R;
  const h = a * Math.sin(k), b = p / Math.sin(k), Ac = a * p;
  const phi = phiMerchant(m.gamma, rho), ph = phi * D2R;
  const rc = Math.sin(ph) / Math.cos(ph - g), hc = h / rc;    // relación de corte y espesor de la viruta
  const grupo = grupoMaterial(prm.pieza);
  const ps = psDe(grupo, h);
  const corr = Math.tan(PHI_REF * D2R) / Math.tan(ph);        // Merchant: Fc ∝ cotg φ
  const Fc = ps * 1000 * Ac * corr;                           // N
  // dirección: normal y fricción sobre la cara de desprendimiento (la viruta sale desviada λ: Stabler)
  const ref = referenciaCara(T);
  const flujo = ref.u.clone().multiplyScalar(Math.cos(lam)).add(ref.e.clone().multiplyScalar(Math.sin(lam))).normalize();
  const tg = Math.tan(rho * D2R);
  const N = Fc / Math.max(0.05, ref.n.z - flujo.z * tg), F = N * tg;
  const vN = ref.n.clone().multiplyScalar(-N), vF = flujo.clone().multiplyScalar(F);
  const R = vN.clone().add(vF);                               // resultante SOBRE la herramienta
  return { a, p, rho, h, b, Ac, phi, phiLS: phiLee(m.gamma, rho), rc, hc, ps, grupo, corr, Fc, Fa: R.x, Fr: -R.y, N, F, vN, vF, R, Rmod: R.length(), flujo, ref,
    recrecido: phiLee(m.gamma, rho) <= 5 };
}

// Base sobre la cara: e = filo principal (de la punta hacia atrás), u = normal al filo dentro de la cara, n = normal saliente
export function referenciaCara(T) {
  const fp = T.head.faces.find(f => f.label === 'incidencia_p');
  const n = T.nR.clone();
  const e = V().crossVectors(n, fp.n).normalize(); if (e.dot(T.d1h) < 0) e.negate();
  const u = V().crossVectors(n, e).normalize(); if (u.dot(T.o1) < 0) u.negate();
  return { e, u, n };
}

// Forma de la viruta (presentación "Control de viruta")
export function formaViruta(T, prm) {
  const m = T.meas;
  if (esFragil(prm.pieza)) return { id: 'discontinua', nombre: 'viruta discontinua', por: 'material frágil: se fractura en la zona de deformación primaria' };
  if (T.p.rompe) return { id: 'arqueada', nombre: 'viruta arqueada (fragmentada)', por: 'el rompevirutas la obliga a curvarse más que en su formación natural' };
  const l0 = Math.abs(m.lambda) < 0.75, k90 = Math.abs(m.kappa - 90) < 2.5;
  if (l0) return k90 ? { id: 'espiral', nombre: 'viruta en espiral plana', por: 'λ = 0° y κ ≈ 90°' } : { id: 'espiral', nombre: 'viruta en espiral cónica', por: 'λ = 0° y κ ≠ 90°' };
  return { id: 'helice', nombre: k90 ? 'viruta helicoidal' : 'viruta helicoidal cónica', por: `λ ≠ 0°: ${m.lambda > 0 ? 'positivo, se aleja de la pieza' : 'negativo, va hacia la pieza'}` };
}
export { R2D };
