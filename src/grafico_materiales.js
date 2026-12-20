// Gráficos: cómo los materiales de herramienta y pieza condicionan los ángulos.
import { rangos, tablaComparativa } from './materiales.js';

const f = x => (Math.round(x * 10) / 10).toLocaleString('es-AR');

export function graficoMateriales(prm, meas) {
  const R = rangos(prm);
  const beta = [90 - R.alpha[1] - R.gamma[1], 90 - R.alpha[0] - R.gamma[0]];
  const filas = [
    { s: 'α', gen: [2, 15], val: R.alpha, act: meas.alpha, esc: [0, 20], col: '#1d4ed8' },
    { s: 'γ', gen: [-6, 30], val: R.gamma, act: meas.gamma, esc: [-15, 42], col: '#d97706' },
    { s: 'β', gen: [45, 94], val: beta, act: meas.beta, esc: [30, 110], col: '#0f766e' },
    { s: 'λ', gen: [-10, 10], val: R.lambda, act: meas.lambda, esc: [-15, 15], col: '#be185d' },
    { s: 'ε', gen: [35, 90], val: R.eps, act: meas.eps, esc: [25, 110], col: '#7c3aed' },
  ];
  const W = 300, x0 = 26, x1 = W - 52, h = 26;
  let svg = `<svg viewBox="0 0 ${W} ${filas.length * h + 22}" class="gmat" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<text x="${x0}" y="11" font-size="10" fill="#6b7280">gris: general · color: válido aquí · ▼ actual</text>`;
  filas.forEach((r, i) => {
    const y = 20 + i * h, X = v => x0 + (x1 - x0) * (v - r.esc[0]) / (r.esc[1] - r.esc[0]);
    svg += `<text x="4" y="${y + 13}" font-size="14" font-weight="700" fill="${r.col}">${r.s}</text>`;
    svg += `<rect x="${X(r.gen[0])}" y="${y + 6}" width="${Math.max(2, X(r.gen[1]) - X(r.gen[0]))}" height="9" fill="#d1d5db" rx="2"/>`;
    svg += `<rect x="${X(r.val[0])}" y="${y + 4}" width="${Math.max(3, X(r.val[1]) - X(r.val[0]))}" height="13" fill="${r.col}" fill-opacity="0.75" rx="2"/>`;
    const ok = r.act >= r.val[0] - 0.05 && r.act <= r.val[1] + 0.05;
    svg += `<path d="M${X(r.act) - 5},${y} L${X(r.act) + 5},${y} L${X(r.act)},${y + 7} z" fill="${ok ? '#111' : '#dc2626'}"/>`;
    svg += `<text x="${x1 + 6}" y="${y + 14}" font-size="10.5" fill="#111">${f(r.val[0])}…${f(r.val[1])}°</text>`;
    if (r.esc[0] < 0 && r.esc[1] > 0) svg += `<line x1="${X(0)}" x2="${X(0)}" y1="${y + 2}" y2="${y + 19}" stroke="#6b7280" stroke-dasharray="2 2"/>`;
  });
  svg += '</svg>';

  // Comparativo: γ (barras) para todas las piezas de la diap. 13 con la herramienta elegida
  const T = tablaComparativa(prm.htaMat === 'hss' ? 'hss' : 'md');
  const W2 = 300, rowH = 13, xa = 132, xb = W2 - 8, esc = [-5, 42];
  const X2 = v => xa + (xb - xa) * (v - esc[0]) / (esc[1] - esc[0]);
  let svg2 = `<svg viewBox="0 0 ${W2} ${T.length * rowH + 30}" class="gmat" xmlns="http://www.w3.org/2000/svg">`;
  svg2 += `<text x="4" y="11" font-size="10.5" font-weight="600" fill="#374151">γ según la pieza (diap. 13) · ${prm.htaMat === 'hss' ? 'acero rápido' : 'metal duro'}</text>`;
  [0, 10, 20, 30, 40].forEach(v => { svg2 += `<line x1="${X2(v)}" x2="${X2(v)}" y1="16" y2="${T.length * rowH + 18}" stroke="#e5e7eb"/><text x="${X2(v)}" y="${T.length * rowH + 28}" font-size="9" text-anchor="middle" fill="#6b7280">${v}°</text>`; });
  T.forEach((p, i) => {
    const y = 18 + i * rowH, sel = p.id === prm.pieza;
    svg2 += `<text x="4" y="${y + 9}" font-size="9.5" fill="${sel ? '#b45309' : '#374151'}" font-weight="${sel ? 700 : 400}">${p.nombre}</text>`;
    if (p.d) {
      const g = p.d.g;
      svg2 += `<rect x="${X2(g[0]) - (g[0] === g[1] ? 1.5 : 0)}" y="${y + 2}" width="${Math.max(3, X2(g[1]) - X2(g[0]))}" height="9" fill="${sel ? '#d97706' : '#fcd34d'}" rx="2"/>`;
    } else svg2 += `<text x="${xa + 2}" y="${y + 9}" font-size="9" fill="#9ca3af">sin dato</text>`;
  });
  svg2 += '</svg>';

  // Materiales de herramienta: dureza en caliente ↔ tenacidad (Unidad 4, clase 04: del diamante, el más duro y menos tenaz, al HSS)
  const ORD = [['hss', 'Acero rápido (HSS)'], ['md', 'Metal duro'], ['mdr', 'Metal duro recubierto'], ['cermet', 'Cermet'], ['ceramica', 'Cerámica'], ['cbn', 'CBN'], ['pcd', 'Diamante PCD']];
  const W3 = 300, r3 = 14, xL = 120, xR = W3 - 10;
  let svg3 = `<svg viewBox="0 0 ${W3} ${ORD.length * r3 + 40}" class="gmat" xmlns="http://www.w3.org/2000/svg">`;
  svg3 += `<text x="4" y="11" font-size="10.5" font-weight="600" fill="#374151">Material de la herramienta (Unidad 4)</text>`;
  ORD.forEach(([k, n], i) => {
    const y = 18 + i * r3, sel = k === prm.htaMat, t = i / (ORD.length - 1);
    svg3 += `<text x="4" y="${y + 10}" font-size="9.5" fill="${sel ? '#b45309' : '#374151'}" font-weight="${sel ? 700 : 400}">${n}</text>`;
    const wD = (xR - xL) * (0.25 + 0.75 * t), wT = (xR - xL) * (1 - 0.8 * t);
    svg3 += `<rect x="${xL}" y="${y + 1}" width="${wD}" height="5" fill="${sel ? '#b91c1c' : '#fca5a5'}" rx="1"/>`;
    svg3 += `<rect x="${xL}" y="${y + 6.5}" width="${wT}" height="5" fill="${sel ? '#1d4ed8' : '#93c5fd'}" rx="1"/>`;
  });
  const yl = 22 + ORD.length * r3;
  svg3 += `<rect x="${xL}" y="${yl}" width="9" height="6" fill="#b91c1c"/><text x="${xL + 12}" y="${yl + 6}" font-size="9" fill="#374151">dureza en caliente, desgaste, costo</text>`;
  svg3 += `<rect x="${xL}" y="${yl + 10}" width="9" height="6" fill="#1d4ed8"/><text x="${xL + 12}" y="${yl + 16}" font-size="9" fill="#374151">tenacidad ⇒ admite α y γ mayores</text>`;
  svg3 += '</svg>';

  return `<div class="cond">
    <div class="ctit">Cómo condicionan los materiales</div>${svg}
    ${R.avisos.map(a => `<p class="aviso">⚠ ${a}</p>`).join('')}
    <ul class="motivos">${R.motivos.map(m => `<li>${m}</li>`).join('')}</ul>
    <details><summary>Reglas de la cátedra</summary><ul class="motivos">${R.reglas.map(m => `<li>${m}</li>`).join('')}</ul></details>
    ${svg2}
    ${svg3}
    <p class="nota" style="font-size:11px;color:#6b7280">Orden cualitativo de la clase 04 (las barras no son valores medidos). HSS y metal duro superan el 50 % del consumo: el práctico se hace con ellos.</p>
  </div>`;
}
