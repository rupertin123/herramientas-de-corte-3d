// Escenas genéricas usadas por varios problemas: torneado, fresado frontal, rectificado.
import { THREE, V, D2R, C, n2, Revolucion, perfilTorneado, etapa, plato, contrapunto, herramientaISO, rulo, giro, flecha3, cota, label3d, caja, cil, prisma, circ, muela, microMuela, lupaSeccion } from './kit.js';

export const CAPAS_TP = [
  { k: 'pieza', label: 'Pieza', color: '#8fc0e8' }, { k: 'hta', label: 'Herramienta', color: '#d9a520' }, { k: 'maquina', label: 'Máquina (sujeción)', color: '#5b6573' },
  { k: 'viruta', label: 'Viruta', color: '#e9a15b' }, { k: 'mov', label: 'Movimientos de corte y avance', color: '#c2410c' }, { k: 'fuerza', label: 'Fuerza de corte sobre la herramienta', color: '#111827' },
  { k: 'cotas', label: 'Cotas', color: '#374151' }, { k: 'lupa', label: 'Sección de la viruta ampliada', color: '#facc15' }, { k: 'corte', label: 'Pieza en corte (ver el interior)' },
];
export const capasDe = ks => CAPAS_TP.filter(c => ks.includes(c.k));
export const defDe = (ks, on) => Object.fromEntries(ks.map(k => [k, on.includes(k)]));

// Torneado exterior / refrentado / interior. cfg: {L0, inicial, ri, pasadas, hta(prm ISO)|grupo, plato:{x,r,agarre,rp}, contra, cotas(g), f, ap}
export function torno(cfg, capas) {
  const root = new THREE.Group(), meshes = [], gira = new THREE.Group(); root.add(gira);
  const rv = new Revolucion(cfg.nombre ?? 'Pieza', { th1: capas.corte ? 1.5 * Math.PI : 2 * Math.PI, th0: capas.corte ? Math.PI * 0 : 0, ...(cfg.rev || {}) });
  if (capas.corte) { rv.o.th0 = cfg.th0 ?? 0.0; rv.o.th1 = rv.o.th0 + 1.5 * Math.PI; }
  if (cfg.pasadas.some(p => p.tipo === 'frente')) rv.o.tapa = C.bruto;
  if (capas.pieza) gira.add(rv.g);
  if (capas.maquina) { if (cfg.plato) gira.add(plato(cfg.plato.x, cfg.plato.r, cfg.plato.agarre, cfg.plato.rp)); if (cfg.contra) root.add(contrapunto(cfg.contra.x, cfg.contra.d)); }
  const H = new THREE.Group(); root.add(H);
  const htas = (cfg.htas || [cfg.hta]).map(h => { const g = h.isGroup ? h : herramientaISO(h); H.add(g); meshes.push(...(g.userData.meshes || [])); return g; });
  const esc = cfg.esc ?? 1;
  const vir = rulo(cfg.rv ?? 5 * esc, cfg.av ?? 5 * esc, 0.8 * esc, 1.5, 1.5 * esc), gv = new THREE.Group(); gv.add(vir); vir.rotation.z = cfg.virRot ?? 0; if (capas.viruta) H.add(gv);
  if (capas.fuerza) H.add(flecha3(V(0, 0, 0), V(0, 0, -1), 22 * esc, 0xc2410c, 'F<sub>c</sub>', { r: 0.6 * esc }));
  const flAv = new THREE.Group(); if (capas.mov) { H.add(flAv); }
  if (capas.mov) root.add(giro(V(cfg.giroX ?? cfg.L0 * 0.55, 0, 0), V(1, 0, 0), cfg.giroR, 'giro de la pieza (v<sub>c</sub>)', 0xc2410c, 1, 0.9, cfg.giroE ?? 1));
  if (capas.cotas && cfg.cotas) root.add(cfg.cotas());
  if (capas.lupa && cfg.lupa) root.add(lupaSeccion(cfg.lupa.P, cfg.lupa.f, cfg.lupa.ap, cfg.lupa.k, cfg.lupa.esc));
  let ult = -1, uF = null;
  const recorrido = (u, d = 0) => {
    const [i, v] = etapa(cfg.pasadas, u), p = cfg.pasadas[i], pv = cfg.previas || [], { perfil, punta } = perfilTorneado(cfg.inicial, [...pv, ...cfg.pasadas], pv.length + i, v); if (cfg.extra) cfg.extra(i, v, gira);
    if (u !== uF) { rv.set(perfil, cfg.ri ?? 0); uF = u; if (gv.children.length) gv.children[0].scale.x = p.x1 > p.x0 ? -1 : 1; }
    H.position.set(punta[0], (cfg.lado ?? -1) * punta[1], 0);
    htas.forEach((h, k) => { h.visible = capas.hta && k === (p.h ?? 0); });
    gv.visible = !['retorno'].includes(p.tipo) && v > 0 && v < 1;
    if (!capas.corte) gira.rotation.x = -d * 1.6;
    if (i !== ult && capas.mov) { ult = i; flAv.children.slice().forEach(q => { q.traverse(o => { if (o.element) o.element.remove(); }); flAv.remove(q); }); const dir = p.tipo === 'frente' || p.tipo === 'ranura' ? V(0, p.r1 < p.r0 ? 1 : -1, 0) : V(Math.sign((p.x1 ?? p.pts?.[p.pts.length - 1][0]) - (p.x0 ?? p.pts?.[0][0])), 0, 0); flAv.add(flecha3(V(dir.y ? 14 * esc : 0, -24 * esc, 10 * esc), dir, 18 * esc, 0x1d4ed8, p.tipo === 'retorno' ? 'retorno' : 'avance', { r: 0.6 * esc })); }
  };
  meshes.push(...[rv].map(r => r.mesh).filter(Boolean));
  recorrido(0.35);
  if (rv.mesh) meshes.push(rv.mesh);
  root.traverse(o => { if (o.isMesh && o.userData.nombre && !meshes.includes(o)) meshes.push(o); });
  return { root, meshes, recorrido, duracion: cfg.duracion ?? 9, txtRecorrido: u => { const [i, v] = etapa(cfg.pasadas, u); return `${cfg.pasadas[i].nombre ?? 'Pasada'} · ${Math.round(v * 100)} %`; } };
}

// Fresa frontal con plaquitas: eje Z, cara inferior en z = 0
export function fresaFrontal(D, z, ap, kappa, l = 12) {
  const g = new THREE.Group(), R = D / 2, k = kappa * D2R, hC = Math.max(ap * 1.4, 14);
  g.add(cil(V(0, 0, 1.2), V(0, 0, hC), R * 0.86, 0x59636f, 'Cuerpo de la fresa', { r2: R * 0.9 }), cil(V(0, 0, hC), V(0, 0, hC + 22), R * 0.9, 0x59636f, 'Cuerpo de la fresa', { r2: R * 0.55 }), cil(V(0, 0, hC + 22), V(0, 0, hC + 75), R * 0.5, C.maq, 'Husillo'));
  const ins = [];
  for (let i = 0; i < z; i++) { // plaquita: placa en el plano radial; el filo principal forma κ con la superficie fresada
    const q = new THREE.Group(), c = Math.cos(k), s = Math.sin(k), tip = [R, 0], A = [R + 0, 0], B = [R + l * c, l * s];
    const m = prisma([tip, B, [B[0] - l * s, B[1] + l * c * 0 + 0.001 + l * c * 0.2], [A[0] - l * s, A[1] + 0.35]].map(w => [w[0], w[1]]), 3.2, C.ins, 'Plaquita', 'xz'); void A;
    q.add(m); q.rotation.z = i * 2 * Math.PI / z; g.add(q); ins.push(q);
  }
  g.userData.ins = ins; return g;
}
// Fresado frontal de una placa L × B
export function planeado(cfg, capas) {
  const { L, B, ap, D, z, kappa, H = 40 } = cfg, root = new THREE.Group(), R = D / 2, w = new THREE.Group(); root.add(w);
  if (capas.maquina) { w.add(caja(-30, L + 30, -B / 2 - 45, B / 2 + 45, -H - 26, -H, C.maq, 'Mesa de la fresadora')); for (const s of [-1, 1]) w.add(caja(L * 0.08, L * 0.92, s * B / 2, s * (B / 2 + 14), -H, -H * 0.35, C.maq2, 'Mordaza')); }
  if (capas.pieza) w.add(caja(0, L, -B / 2, B / 2, -H, 0, C.mec, 'Pieza: superficie fresada'));
  const top = new THREE.Group(); if (capas.pieza) w.add(top);
  const F = fresaFrontal(D, z, ap, kappa, cfg.l ?? 12); if (capas.hta) root.add(F);
  if (capas.mov) { root.add(giro(V(0, 0, ap + 46), V(0, 0, 1), R * 1.15, 'giro de la fresa (v<sub>c</sub>)', 0xc2410c, 1, 3.6, 0.8)); }
  const flA = new THREE.Group(); if (capas.mov) { flA.add(flecha3(V(L * 0.55, -B / 2 - 30, 8), V(-1, 0, 0), 45, 0x1d4ed8, 'avance de la mesa (v<sub>f</sub>)', { r: 1.1 })); root.add(flA); }
  if (capas.cotas) { w.add(cota(V(0, -B / 2, -H), V(L, -B / 2, -H), V(0, -1, 0), 62, `${n2(L)} mm`), cota(V(L, -B / 2, -H), V(L, B / 2, -H), V(1, 0, 0), 46, `${n2(B)} mm`), cota(V(L, B / 2, 0), V(L, B / 2, ap), V(1, 0, 0), 16, `a<sub>p</sub> = ${n2(ap)}`, 0x047857)); F.add(cota(V(-R, 0, ap + 30), V(R, 0, ap + 30), V(0, 1, 0), R * 1.25, `Ø${n2(D)} · z = ${z}`, 0x92400e)); }
  const gv = new THREE.Group(); if (capas.viruta) { for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, v = rulo(3.2, ap, 0.5, 0.55); v.rotation.set(0, -Math.PI / 2, 0); v.position.set(R * Math.cos(a) + 9 + 4 * (i % 2), R * Math.sin(a), ap + 6 + 5 * (i % 3)); gv.add(v); } root.add(gv); }
  // espesor de viruta: huella de dos dientes consecutivos (ampliada)
  if (capas.lupa) { const e = cfg.escF ?? 40, f = cfg.fz * e, g = new THREE.Group(), n = 26, P = (a, r, dx) => V(r * Math.cos(a) - dx, r * Math.sin(a), ap + 0.6), am = Math.asin(Math.min(1, B / D)), v = [], ix = []; for (let i = 0; i <= n; i++) { const a = -am + 2 * am * i / n; v.push(P(a, R, 0), P(a, R, -f)); if (i) { const k = 2 * i - 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } } const G = new THREE.BufferGeometry().setFromPoints(v); G.setIndex(ix); const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.85 })); m.renderOrder = 8; g.add(m, cota(V(R, 0, ap + 0.7), V(R + f, 0, ap + 0.7), V(0, 0, 1), 10, `f<sub>z</sub> = ${n2(cfg.fz)} mm <small>(dibujado ×${e})</small>`, 0x92400e)); root.add(g); }
  let uF = -1;
  const recorrido = (u, d = 0) => {
    const x = -R + (L + 2 * R) * u; w.position.x = -x; F.rotation.z = d * 1.3; flA.position.x = 0;       // x: posición del eje sobre la pieza
    if (u !== uF && capas.pieza) { uF = u; top.children.slice().forEach(q => { q.geometry.dispose(); top.remove(q); });
      const am = Math.min(R, B / 2), fr = y => x + Math.sqrt(Math.max(0, R * R - y * y)), pts = []; let algo = false;
      for (let i = 0; i <= 24; i++) { const y = -am + 2 * am * i / 24, xx = Math.max(0, Math.min(L, fr(y))); if (xx < L - 1e-3) algo = true; pts.push([xx, y * (B / 2) / am]); }
      if (algo) top.add(prisma([...pts, [L, B / 2], [L, -B / 2]], ap, C.bruto, 'Pieza: superficie a fresar')); }
    gv.visible = u > 0.02 && u < 0.98;
  };
  const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
  return { root, meshes, recorrido, duracion: 9, txtRecorrido: u => `${u < R * 2 / (L + 2 * R) * 0.5 ? 'entrada' : u > 1 - R / (L + 2 * R) ? 'salida' : 'fresado'} · ${Math.round(u * 100)} %` };
}

// Rectificado. tipo: 'ext' (cilíndrico exterior entre puntas), 'int' (interior), 'plano' (tangencial)
export function rectificado(cfg, capas) {
  const { tipo, Dm, bm, dm, Dw = 50, Lw = 300 } = cfg, root = new THREE.Group(), p = { abr: cfg.abr, grano: cfg.grano, grado: cfg.grado, estr: cfg.estr };
  const M = muela(Dm, bm, dm, p.abr, p.grano), gM = new THREE.Group(); gM.add(M); const w = new THREE.Group(); root.add(w);
  const esc = cfg.esc ?? Dm / 100; let recorrido, P0;
  if (capas.hta) root.add(gM);
  const pas = cfg.pasos ?? 4;
  if (tipo === 'plano') {
    gM.rotation.z = Math.PI / 2; const L = cfg.L ?? 200, B = cfg.B ?? 80, H = 30; gM.position.set(0, 0, Dm / 2); P0 = V(0, 0, 0);
    if (capas.pieza) w.add(caja(-L / 2, L / 2, -B / 2, B / 2, -H, 0, C.mec, 'Pieza (superficie rectificada)'));
    if (capas.maquina) w.add(caja(-L * 0.8, L * 0.8, -B, B, -H - 25, -H, C.maq, 'Mesa con plato magnético'));
    if (capas.mov) root.add(giro(V(0, -bm * 1.2, Dm / 2), V(0, -1, 0), Dm * 0.56, `giro de la muela (v<sub>m</sub>)`, 0xc2410c, 1, 2.2, 0.8), flecha3(V(-Dm * 0.7, -B * 1.1, 4), V(1, 0, 0), Dm * 0.4, 0x1d4ed8, 'vaivén de la mesa (v<sub>p</sub>)', { r: esc * 0.9 }), flecha3(V(Dm * 0.45, -B * 0.2, 10), V(0, 1, 0), Dm * 0.25, 0x047857, 'avance transversal', { r: esc * 0.9 }));
    recorrido = (u, d = 0) => { const s = u * 8, fr = s % 2; w.position.x = (fr < 1 ? -1 + 2 * fr : 3 - 2 * fr) * (L / 2 + Dm * 0.18); w.position.y = (B / 2) * (1 - 2 * u) * 0.8; M.rotation.x = d * 2.2; };
  } else if (tipo === 'int') {
    const Di = cfg.Di, e = cfg.espesor, rI = Di / 2, off = rI - Dm / 2; P0 = V(0, -rI, 0); gM.position.set(0, -off, 0);
    const rv = new Revolucion('Pieza (agujero rectificado)', { th0: capas.corte ? 0.5 * Math.PI - 0.35 : 0, th1: capas.corte ? 2 * Math.PI - 0.35 : 2 * Math.PI, colInt: C.mec }); rv.set([[-e / 2, Di * 0.95, C.bruto], [e / 2, Di * 0.95, C.bruto]], rI); if (capas.pieza) w.add(rv.g);
    if (capas.maquina) { root.add(cil(V(bm * 0.6, -off, 0), V(bm + 75, -off, 0), dm * 0.42, C.maq2, 'Eje portamuela (en voladizo)')); w.add(plato(-e / 2 - 6, Di * 0.62, 12, Di * 0.95)); }
    if (capas.mov) root.add(giro(V(bm * 0.9, -off, 0), V(1, 0, 0), Dm * 0.62, 'giro de la muela (v<sub>m</sub>)', 0xc2410c, 1, 0.4), giro(V(e / 2 + 2, 0, 0), V(1, 0, 0), Di * 0.85, 'giro de la pieza (v<sub>p</sub>)', 0x1d4ed8, -1, 2.4), flecha3(V(bm + 25, -off, Dm * 0.4), V(-1, 0, 0), 18, 0x047857, 'vaivén axial', { r: 0.7 }));
    if (capas.cotas) root.add(cota(V(e / 2, 0, -rI), V(e / 2, 0, rI), V(1, 0, 0), 20, `Ø${n2(Di)}`), cota(V(-e / 2, 0, Di * 0.95), V(e / 2, 0, Di * 0.95), V(0, 0, 1), 8, `${n2(e)} mm`));
    recorrido = (u, d = 0) => { gM.position.x = Math.sin(u * 6 * Math.PI) * e * 0.35; M.rotation.x = d * 3; if (!capas.corte) w.rotation.x = -d * 0.5; };
  } else {
    const yM = Dw / 2 + Dm / 2; gM.position.set(0, yM, 0); P0 = V(0, Dw / 2, 0);
    const rv = new Revolucion('Pieza'); if (capas.pieza) w.add(rv.g); const r1 = Dw / 2, sob = cfg.sobre ?? 1.2;
    rv.set([[0, r1, C.mec], [Lw, r1, C.mec]]);
    if (capas.maquina) { root.add(contrapunto(Lw, Dw * 0.9)); const g = contrapunto(0, Dw * 0.9); g.rotation.y = Math.PI; root.add(g); w.add(caja(-2 - 0, 14, Dw / 2, Dw * 0.95, -6, 6, C.maq2, 'Perro de arrastre')); }
    if (capas.mov) root.add(giro(V(Lw * 0.85, 0, 0), V(1, 0, 0), Dw * 0.85, 'giro de la pieza (v<sub>p</sub>)', 0x1d4ed8, 1, 3.6));
    const gA = new THREE.Group(); if (capas.mov) { gA.add(giro(V(-bm * 0.9, yM, 0), V(1, 0, 0), Dm * 0.54, 'giro de la muela (v<sub>m</sub>)', 0xc2410c, 1, 0.2, 0.7), flecha3(V(bm * 0.8, Dw * 0.3, Dw * 0.8), V(1, 0, 0), Lw * 0.18, 0x047857, 'avance axial (vaivén)', { r: esc * 0.5 })); root.add(gA); }
    if (capas.cotas) root.add(cota(V(0, 0, -Dw / 2), V(Lw, 0, -Dw / 2), V(0, 0, -1), Dw * 0.7, `${n2(Lw)} mm`), cota(V(Lw * 0.6, 0, -Dw / 2), V(Lw * 0.6, 0, Dw / 2), V(0, -1, 0), Dw * 0.9, `Ø${n2(Dw)}`));
    let uF = -1;
    recorrido = (u, d = 0) => { const s = u * pas * 2, ida = s % 2, x = (ida < 1 ? ida : 2 - ida) * Lw; gM.position.x = gA.position.x = x; M.rotation.x = d * 2; w.rotation.x = -d * 0.6;
      if (u !== uF) { uF = u; const q = Math.floor(s / 2) / pas, q2 = Math.min(1, q + 1 / pas), A = r1 + sob * (1 - q), B = r1 + sob * (1 - q2), xr = ida < 1 ? x : Lw; gM.position.y = yM + (B - r1); rv.set(xr <= 0.01 ? [[0, A, C.bruto], [Lw, A, C.bruto]] : xr >= Lw - 0.01 ? [[0, B, C.mec], [Lw, B, C.mec]] : [[0, B, C.mec], [xr, B, C.mec], [xr + 0.01, A, C.bruto], [Lw, A, C.bruto]]); } };
  }
  if (capas.micro) { const L = cfg.microL ?? Dm * 0.5, P = cfg.microP ?? V(0, 0, Dm); const m = microMuela(P, L, p, !capas.oculto); root.add(m); }
  if (capas.cotas) { const g = new THREE.Group(); g.add(label3d(`muela ${n2(Dm)} × ${n2(bm)} × ${n2(dm)}`, V(0, 0, 0), 0x374151, 'cota')); g.position.copy(tipo === 'plano' ? V(-bm, 0, Dm * 0.3) : V(-bm * 0.6, 0, Dm * 0.36)); gM.add(g); }
  recorrido(0.35);
  const meshes = []; root.traverse(o => { if (o.isMesh && o.userData.nombre) meshes.push(o); });
  return { root, meshes, recorrido, duracion: 14, P0, txtRecorrido: cfg.txt };
}
