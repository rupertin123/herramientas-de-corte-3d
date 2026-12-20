// Escena: inserto fijado mecánicamente (plaquita ISO + asiento + portaherramientas)
import * as THREE from 'three';
import { V } from './geom.js';
import { construirMonofilo, infoMonofilo } from './escena_monofilo.js';
import { buildPlaquita, codigoISO, FORMAS, INCIDENCIAS, MANGOS } from './plaquita.js';
import { etiquetaGuia } from './draw3d.js';
import { graficoMateriales } from './grafico_materiales.js';

export function construirPlaquita(prm, capas) {
  const r = construirMonofilo(prm, capas, buildPlaquita);
  const T = r.T;
  // sujetador (tornillo / palanca) a través del agujero central
  const su = T.sujecion;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(su.r, su.r, 0.6, 32), new THREE.MeshStandardMaterial({ color: 0x1f2328, metalness: 0.5, roughness: 0.4 }));
  cyl.position.copy(su.top); cyl.quaternion.setFromUnitVectors(V(0, 1, 0), su.n);
  r.root.add(cyl);
  if (capas.etiquetas) {
    const cen = v => { const c = V(); v.forEach(q => c.add(q)); return c.divideScalar(v.length); };
    const cIns = cen(T.bodies[0].P.verts), cSh = cen(T.bodies[1].P.verts), cPo = cen(T.bodies[3].P.verts);
    r.root.add(etiquetaGuia('Inserto (plaquita)', cIns.clone().add(V(2, -3, 2)), V(0.6, -0.3, 1), 9, 0x374151, 'cara'));
    r.root.add(etiquetaGuia('Asiento (soporta el inserto)', cSh.clone().add(V(4, -2, 0)), V(1, -0.2, -0.2), 12, 0x111827, 'cara'));
    r.root.add(etiquetaGuia('Sujetador mecánico', su.top.clone(), V(0.4, -1, 1), 10, 0x111827, 'cara'));
    r.root.add(etiquetaGuia('Portaherramientas', V(cPo.x + 8, -40, cPo.z + 4), V(0.5, -0.2, 1), 8, 0x4b5563, 'cara'));
  }
  return r;
}

export function infoPlaquita(r, prm) {
  const c = codigoISO(prm), F = FORMAS[prm.forma], T = r.T;
  const neg = prm.inc === 'N', [, tam, esp, rad] = c.plaq.split(' ');
  const mg = prm.mango || '2020K', MG = MANGOS[mg];
  const f1 = x => String(Math.round(x * 100) / 100).replace('.', ',');
  return `<table class="tabla">
    <tr><th colspan="2">Plaquita ${c.plaq}</th></tr>
    <tr><td>${prm.forma}: forma</td><td>${F.nombre} → ε = ${F.eps}°</td></tr>
    <tr><td>${prm.inc}: incidencia propia</td><td>${INCIDENCIAS[prm.inc]}° ${neg ? '(negativa)' : '(positiva)'}</td></tr>
    <tr><td>M: tolerancia</td><td>clase M</td></tr>
    <tr><td>${neg ? 'G' : 'T'}: tipo</td><td>${neg ? 'agujero + rompevirutas en las 2 caras (doble cara)' : 'agujero avellanado + rompevirutas'}</td></tr>
    <tr><td>${tam}: tamaño</td><td>largo del filo ≈ ${f1(c.l)} mm (IC ${f1(c.ic)} mm)</td></tr>
    <tr><td>${esp}: espesor</td><td>${f1(c.s)} mm</td></tr>
    <tr><td>${rad}: radio de punta</td><td>${f1(prm.re)} mm (se lee con coma: ${rad[0]},${rad[1]})</td></tr>
    <tr><th colspan="2">Portaherramientas ${c.port}</th></tr>
    <tr><td>${neg ? 'P' : 'S'}: sujeción</td><td>${neg ? 'por el agujero (palanca o brida)' : 'por tornillo'}</td></tr>
    <tr><td>${prm.forma}: forma</td><td>debe coincidir con la 1.ª letra de la plaquita</td></tr>
    <tr><td>${prm.estilo}: estilo</td><td>κ = ${T.kappa}°</td></tr>
    <tr><td>${prm.inc}: incidencia</td><td>la de la plaquita</td></tr>
    <tr><td>${prm.mano === 'L' ? 'L' : 'R'}: mano</td><td>${prm.mano === 'L' ? 'izquierda' : 'derecha'} (se pide R o L)</td></tr>
    <tr><td>${mg.slice(0, 4)}: h × b</td><td>${MG.h} × ${MG.b} mm: en desbaste, la mayor h posible (más rígido, menos vibración)</td></tr>
    <tr><td>${mg[4]}: largo</td><td>${MG.L} mm</td></tr>
    <tr><td>${tam}: tamaño</td><td>el de la plaquita</td></tr>
  </table>
  <p class="nota">${neg ? 'Plaquita <b>negativa</b> (incidencia propia 0°): el portaherramientas la inclina γ y λ negativos para que aparezca α. Tiene el doble de filos (usa las dos caras) y un filo más robusto. El rompevirutas moldeado puede hacer que el γ real sea positivo (geometría "PR" del TP4: "geometría positiva" sobre plaquita negativa).' : 'Plaquita <b>positiva</b>: la incidencia está rectificada en la plaquita, que se monta casi horizontal. Corta con menos fuerza; adecuada para piezas esbeltas, interiores y acabado (TP4 prob. 2: CCMT en mandrinado).'}</p>
  <details><summary>Cómo se elige (TP4, clase 05)</summary><ol class="motivos">
    <li>Sistema según la operación: exterior desbaste a acabado → plaquitas negativas con agujero; interior y perfilado → positivas con tornillo; tronzado/ranurado y roscado tienen los suyos.</li>
    <li>Página del catálogo según material (P azul acero, M amarillo inoxidable, K rojo fundición) y operación.</li>
    <li>Forma: en desbaste, el mayor ε protege el filo (C 80°, S 90°, W 80°; la redonda es la más robusta).</li>
    <li>Tamaño según ap y avance: que los datos caigan dentro del rango y lejos de los extremos; entre las que sirven, la más chica (más barata).</li>
    <li>Radio de punta grande en desbaste fuerte; reducirlo si hay vibraciones.</li>
    <li>Calidad según condiciones (favorables / normales / difíciles): sin la calidad (p. ej. GC4015 = metal duro recubierto) la herramienta no queda definida para el pedido.</li>
    <li>Portaherramientas según forma, κ y tamaño de la plaquita; verificar las direcciones de avance que admite.</li>
  </ol></details>`
    + graficoMateriales(prm, T.meas) + infoMonofilo(r, prm);
}
