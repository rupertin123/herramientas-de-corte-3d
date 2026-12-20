import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { V } from './geom.js';
import { disposeGroup, NOMBRE_CARA } from './draw3d.js';
import { MODELOS, GRUPOS } from './modelos.js';
import { DEFINICIONES, TEXTO_ANGULOS } from './definiciones.js';
import { comparar } from './escena_monofilo.js';

const $ = s => document.querySelector(s);
const view = $('#vista3d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.localClippingEnabled = true;
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
view.appendChild(renderer.domElement);
const css = new CSS2DRenderer(); css.domElement.className = 'css2d'; view.appendChild(css.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4f5f7);
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 5000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.12;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(-40, -60, 90); scene.add(dl);
const dl2 = new THREE.DirectionalLight(0xffffff, 0.7); dl2.position.set(60, 40, 30); scene.add(dl2);
const ejes = new THREE.Group(); scene.add(ejes);

let actual = null, res = null, contenido = new THREE.Group(); scene.add(contenido);
const estado = { prm: {}, capas: {} };

function resize() {
  const r = view.getBoundingClientRect();
  renderer.setSize(r.width, r.height); css.setSize(r.width, r.height);
  camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ---------- menú de modelos ----------
function menu() {
  const nav = $('#menu'); nav.innerHTML = '';
  for (const g of GRUPOS) {
    const h = document.createElement('div'); h.className = 'grupo'; h.textContent = g.titulo; nav.appendChild(h);
    for (const m of MODELOS.filter(x => x.grupo === g.id)) {
      const b = document.createElement('button'); b.className = 'item'; b.dataset.id = m.id;
      b.innerHTML = `<span>${m.titulo}</span>${m.sub ? `<small>${m.sub}</small>` : ''}`;
      b.onclick = () => cargar(m.id); nav.appendChild(b);
    }
  }
}

// ---------- controles ----------
function controlesUI() {
  const box = $('#controles'); box.innerHTML = '';
  box.previousElementSibling.style.display = actual.controles.length ? '' : 'none';
  if (actual.presets && actual.presets.length) {
    const sel = document.createElement('select'); sel.className = 'presets';
    sel.innerHTML = `<option value="">${actual.enunciado ? '— Datos del problema —' : '— Ejemplos / valores de la cátedra —'}</option>` + actual.presets.map((p, i) => `<option value="${i}">${p.nombre}</option>`).join('');
    sel.onchange = () => { if (sel.value === '') return; Object.assign(estado.prm, actual.presets[+sel.value].prm); controlesUI(); actualizar(); };
    box.appendChild(sel);
  }
  for (const c of actual.controles) {
    if (c.sep && c.si && !c.si(estado.prm)) continue;
    if (c.sep) { const d = document.createElement('div'); d.className = 'sep'; d.textContent = c.sep; box.appendChild(d); continue; }
    if (c.si && !c.si(estado.prm)) continue;
    const row = document.createElement('label'); row.className = 'ctl';
    const v = estado.prm[c.k];
    if (c.tipo === 'check') {
      row.innerHTML = `<input type="checkbox" ${v ? 'checked' : ''}> <span>${c.label}</span>`;
      row.querySelector('input').onchange = e => { estado.prm[c.k] = e.target.checked; controlesUI(); actualizar(); };
    } else if (c.tipo === 'select') {
      const ops = typeof c.opciones === 'function' ? c.opciones(estado.prm) : c.opciones;
      if (!ops.some(o => String(o[0]) === String(v))) estado.prm[c.k] = ops[0][0];
      row.innerHTML = `<span>${c.label}</span><select>${ops.map(o => `<option value="${o[0]}" ${String(o[0]) === String(estado.prm[c.k]) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
      row.querySelector('select').onchange = e => { estado.prm[c.k] = c.num ? +e.target.value : e.target.value; if (c.onSet) c.onSet(estado.prm); controlesUI(); actualizar(); if (c.recam) camara('iso'); };
    } else {
      const [mn, mx] = c.rango ? c.rango(estado.prm) : [c.min, c.max];
      const v0 = getV(c);
      if (v0 < mn) setV(c, mn);
      if (v0 > mx) setV(c, mx);
      const v2 = getV(c);
      row.className = 'ctl rango';
      row.innerHTML = `<span class="nom">${c.label}</span><input type="range" min="${mn}" max="${mx}" step="${c.step ?? 1}" value="${v2}"><output>${fmt(v2, c)}</output>` +
        `<button class="play" title="Barrer todo el intervalo">▶</button>` +
        `<small class="int">${fmt(mn, c)} … ${fmt(mx, c)}${c.intervalo ? ' · ' + c.intervalo(estado.prm) : ''}</small>`;
      const inp = row.querySelector('input'), out = row.querySelector('output'), play = row.querySelector('.play');
      const marcar = () => {
        if (cmpBase && cmpBase.k !== c.k) cmpBase = null;
        if (!cmpBase) cmpBase = { k: c.k, mc: res && res.mc, txt: c.explica || '' };
        estado.resaltarTemp = c.afecta || null; mostrarExplica();
      };
      inp.oninput = () => { detenerBarrido(); marcar(); setV(c, +inp.value); out.textContent = fmt(+inp.value, c); refrescarDependientes(c.k); actualizar(true); };
      inp.onchange = () => { soltar(); };
      play.onclick = () => { if (barrido && barrido.k === c.k) { detenerBarrido(); return; } iniciarBarrido(c, inp, out, mn, mx, play); marcar(); };
      row.dataset.k = c.k;
    }
    if (c.ayuda) row.title = c.ayuda;
    box.appendChild(row);
  }
}
const getV = c => c.get ? c.get(estado.prm) : estado.prm[c.k];
const setV = (c, v) => { if (c.set) c.set(estado.prm, v); else estado.prm[c.k] = v; };
// sliders cuyo rango depende de otros parámetros (p. ej. κ' depende de κ)
function refrescarDependientes(k) {
  for (const c of actual.controles) {
    if ((!c.rango && !c.get) || c.k === k) continue;
    const row = document.querySelector(`.ctl[data-k="${c.k}"]`); if (!row) continue;
    const [mn, mx] = c.rango(estado.prm); const inp = row.querySelector('input');
    let v = Math.min(mx, Math.max(mn, getV(c)));
    if (Math.abs(v - getV(c)) > 1e-9) setV(c, v);
    inp.min = mn; inp.max = mx; inp.value = v;
    row.querySelector('output').textContent = fmt(v, c);
    row.querySelector('.int').textContent = `${fmt(mn, c)} … ${fmt(mx, c)}${c.intervalo ? ' · ' + c.intervalo(estado.prm) : ''}`;
  }
}
// cuadro con la explicación del parámetro y la comparación antes → ahora
let cmpBase = null;
function mostrarExplica() {
  if (!cmpBase) { $('#explica').style.display = 'none'; return; }
  const t = cmpBase.txt + (cmpBase.mc && res && res.mc ? comparar(cmpBase.mc, res.mc) : '');
  $('#explica').innerHTML = t; $('#explica').style.display = t ? 'block' : 'none';
}
let barrido = null, tSoltar = null;
function soltar() { clearTimeout(tSoltar); tSoltar = setTimeout(() => { if (!barrido) { estado.resaltarTemp = null; cmpBase = null; mostrarExplica(); actualizar(); } }, 6000); actualizar(); }
function iniciarBarrido(c, inp, out, mn, mx, btn) {
  detenerBarrido();
  const t0 = performance.now(), per = 7000;
  barrido = { k: c.k, btn, id: 0 };
  btn.textContent = '■'; btn.classList.add('activo');
  const paso = now => {
    if (!barrido || barrido.k !== c.k) return;
    const ph = ((now - t0) % per) / per; const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
    let v = mn + (mx - mn) * u; const st = c.step ?? 1; v = Math.round(v / st) * st;
    if (Math.abs(v - getV(c)) > 1e-9) { setV(c, +v.toFixed(4)); inp.value = v; out.textContent = fmt(v, c); refrescarDependientes(c.k); reconstruir(); }
    barrido.id = requestAnimationFrame(paso);
  };
  barrido.id = requestAnimationFrame(paso);
}
function detenerBarrido() {
  if (!barrido) return;
  cancelAnimationFrame(barrido.id); barrido.btn.textContent = '▶'; barrido.btn.classList.remove('activo'); barrido = null; soltar();
}
const fmt = (v, c) => (typeof v === 'number' ? (+v.toFixed(c.dec ?? (c.step < 1 ? 2 : 0))).toLocaleString('es-AR') : v) + (c.unidad ?? '');

function capasUI() {
  const box = $('#capas'); box.innerHTML = '';
  if (actual.resaltables) {
    const row = document.createElement('label'); row.className = 'ctl';
    row.innerHTML = `<span>Resaltar</span><select>${actual.resaltables.map(o => `<option value="${o[0]}" ${o[0] === estado.capas.resaltarSel ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
    row.querySelector('select').onchange = e => { estado.capas.resaltarSel = e.target.value; actualizar(); };
    box.appendChild(row);
  }
  if (actual.juegos) {
    const d = document.createElement('div'); d.className = 'botones';
    for (const q of actual.juegos) { const b = document.createElement('button'); b.textContent = q.nombre; b.title = 'Ver sólo estas capas'; b.onclick = () => juego(q); d.appendChild(b); }
    box.appendChild(d);
  }
  let tit = null;
  for (const c of actual.capas) {
    if (c.tit) { tit = document.createElement('div'); tit.className = 'captit'; tit.innerHTML = `<span>${c.tit}</span>`; box.appendChild(tit); continue; }
    const row = document.createElement('label'); row.className = 'capa';
    const v = getCapa(c);
    row.innerHTML = `<input type="checkbox" ${v ? 'checked' : ''}> <i style="background:${c.color ?? 'transparent'}"></i><span>${c.label}</span>`;
    row.querySelector('input').onchange = e => { setCapa(c, e.target.checked); actualizar(); };
    box.appendChild(row);
  }
}
const getCapa = c => c.sub ? estado.capas[c.k][c.sub] : estado.capas[c.k];
const setCapa = (c, v) => { if (c.sub) estado.capas[c.k][c.sub] = v; else estado.capas[c.k] = v; };
function todasCapas(v) { for (const c of actual.capas) if (!c.tit && !(v && c.modo)) setCapa(c, v); capasUI(); actualizar(); }
function juego(q) { Object.assign(estado.capas, structuredClone(q.capas)); capasUI(); actualizar(); if (q.cam) camara(q.cam); }
$('#capTodas').onclick = () => todasCapas(true);
$('#capNinguna').onclick = () => todasCapas(false);
$('#menuBtn').onclick = () => document.body.classList.toggle('conmenu');

// ---------- animación ----------
// Modelos de herramienta: corte continuo (res.anim(distancia)). Problemas: recorrido 0…1 (res.recorrido(u)).
const reloj = { on: false, u: 0, d: 0, ult: 0 };
function repro() {
  const hay = res && (res.recorrido || res.anim);
  $('#repro').style.display = hay ? 'flex' : 'none'; if (!hay) return;
  $('#play').textContent = reloj.on ? '❚❚ Pausar' : res.recorrido ? '▶ Mecanizar' : '▶ Animar el corte';
  $('#prog').style.display = res.recorrido ? 'block' : 'none'; $('#prog').value = Math.round(reloj.u * 1000);
  $('#progTxt').innerHTML = res.recorrido ? (res.txtRecorrido ? res.txtRecorrido(reloj.u, estado.sol) : `${Math.round(reloj.u * 100)} %`) : 'velocidad de la viruta = v<sub>c</sub> · r';
}
function aplicarAnim() { if (!res) return; if (res.recorrido) res.recorrido(reloj.u, reloj.d); else if (res.anim) res.anim(reloj.d); }
$('#play').onclick = () => { reloj.on = !reloj.on; if (reloj.on && res.recorrido && reloj.u >= 1) reloj.u = 0; repro(); };
$('#prog').oninput = e => { reloj.on = false; reloj.u = +e.target.value / 1000; aplicarAnim(); repro(); };

// ---------- construcción ----------
let pendiente = false;
function actualizar(rapido = false) {
  if (rapido) { if (pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; reconstruir(); }); return; }
  reconstruir();
}
function reconstruir() {
  disposeGroup(contenido); scene.remove(contenido);
  // limpiar etiquetas HTML que hayan quedado
  css.domElement.querySelectorAll('.lbl3d').forEach(e => e.remove());
  contenido = new THREE.Group(); scene.add(contenido);
  try {
    estado.capas.resaltar = estado.resaltarTemp || (estado.capas.resaltarSel ? [estado.capas.resaltarSel] : []);
    res = actual.construir(estado.prm, estado.capas);
  } catch (err) { console.error(err); $('#aviso').textContent = 'Combinación de valores no válida: ' + err.message; return; }
  $('#aviso').textContent = res.aviso || '';
  contenido.add(res.root);
  $('#info').innerHTML = res.info || ''; $('#tInfo').style.display = res.info ? '' : 'none';
  $('#solucion').innerHTML = (res.solucion || '') + (res.solucion && PROPIAS.test(actual.id) ? '<p class="nota"><b>Resolución propia</b>, hecha con la bibliografía y no corregida por la cátedra: puede haber otras respuestas válidas.</p>' : '');
  if (res.enunciado || actual.enunciado) $('#enunciado').innerHTML = res.enunciado || actual.enunciado;
  if (cmpBase) mostrarExplica();
  aplicarAnim(); repro();
}

function camara(nombre) {
  const cfg = (actual.camaras || {})[nombre] || actual.camaras.iso;
  const t = (typeof cfg.target === 'function' ? cfg.target(res) : cfg.target ?? V(0, 0, 0)).clone();
  const dir = (typeof cfg.dir === 'function' ? cfg.dir(res) : cfg.dir).clone().normalize();
  camera.position.copy(t).addScaledVector(dir, (typeof cfg.dist === 'function' ? cfg.dist(res) : cfg.dist) ?? 80);
  camera.up.copy(cfg.up ?? V(0, 0, 1));
  controls.target.copy(t); controls.update();
}

function verSol(v) { $('#solucion').style.display = v ? 'block' : 'none'; $('#verSol').textContent = v ? 'Ocultar resolución' : 'Ver resolución'; estado.sol = v; if (res) repro(); }
$('#verSol').onclick = () => verSol(!estado.sol);

const PROPIAS = /^(tp1-[6-9]|tp4-4|tp7-\d)$/;
let tDesc = 0;
for (const s of ['#vista3d', '#lado']) $(s).addEventListener('pointerdown', () => $('#descripcion').classList.add('oculta'));
function cargar(id) {
  detenerBarrido(); clearTimeout(tSoltar); estado.resaltarTemp = null; cmpBase = null; mostrarExplica();
  reloj.on = false; reloj.u = 0.35; reloj.d = 0; document.body.classList.remove('conmenu');
  actual = MODELOS.find(m => m.id === id) || MODELOS[0];
  document.querySelectorAll('#menu .item').forEach(b => b.classList.toggle('activo', b.dataset.id === actual.id));
  estado.prm = structuredClone(actual.defecto);
  estado.capas = structuredClone(actual.capasDefecto);
  $('#titulo').innerHTML = actual.titulo + (actual.sub ? ` <small>${actual.sub}</small>` : '');
  $('#descripcion').innerHTML = actual.descripcion || ''; $('#descripcion').classList.toggle('oculta', !actual.descripcion); clearTimeout(tDesc); tDesc = setTimeout(() => $('#descripcion').classList.add('oculta'), 12000);
  $('#camaras').innerHTML = Object.entries(actual.camaras).map(([k, c]) => `<button data-c="${k}">${c.nombre}</button>`).join('');
  $('#camaras').querySelectorAll('button').forEach(b => b.onclick = () => camara(b.dataset.c));
  const tp = !!actual.enunciado;
  $('#enunciado').style.display = tp ? 'block' : 'none'; $('#verSol').style.display = tp ? 'block' : 'none'; verSol(false);
  $('#lado').scrollTop = 0;
  controlesUI(); capasUI(); reconstruir(); camara('iso');
  history.replaceState(null, '', '#' + actual.id);
}

// ---------- selección de caras ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
renderer.domElement.addEventListener('pointermove', e => {
  if (!res || !res.meshes) return;
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(res.meshes, false)[0];
  const tip = $('#tooltip');
  if (hit) {
    const g = hit.object.geometry.groups.find(gr => hit.faceIndex * 3 >= gr.start && hit.faceIndex * 3 < gr.start + gr.count);
    const lab = g ? hit.object.userData.labels[g.materialIndex] : null;
    const nom = (res.nombres && res.nombres[lab]) || NOMBRE_CARA[lab] || hit.object.userData.nombre || lab;
    const def = DEFINICIONES[lab];
    if (nom) {
      tip.innerHTML = `<b>${nom}</b>${def ? '<br>' + def : ''}`;
      tip.style.display = 'block'; tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 10) + 'px';
      return;
    }
  }
  tip.style.display = 'none';
});
renderer.domElement.addEventListener('pointerleave', () => { $('#tooltip').style.display = 'none'; });

// ---------- modo estudio (ocultar valores) ----------
$('#modoEstudio').onchange = e => document.body.classList.toggle('estudio', e.target.checked);
$('#captura').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a'); a.download = (actual?.id || 'vista') + '.png'; a.href = renderer.domElement.toDataURL('image/png'); a.click();
};

function loop(now = 0) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - reloj.ult) / 1000 || 0); reloj.ult = now;
  if (reloj.on && res) {
    reloj.d += dt * 5;
    if (res.recorrido) { reloj.u = Math.min(1, reloj.u + dt / (res.duracion ?? 10)); if (reloj.u >= 1) reloj.on = false; }
    aplicarAnim(); if (res.recorrido) repro();
  }
  controls.update();
  renderer.render(scene, camera); css.render(scene, camera);
}
document.querySelector('#defs').innerHTML = (window.__DEFS_EXTRA__ || '') + TEXTO_ANGULOS.map(([s, n, t]) => `<p><b>${s} · ${n}:</b> ${t}</p>`).join('');
menu(); resize();
cargar((location.hash || '').slice(1) || MODELOS[0].id);
loop();
window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && actual && id !== actual.id) cargar(id); });
window.__visor = { MODELOS, reloj, aplicarAnim, repro, verSol, todasCapas, juego(i) { juego(actual.juegos[i]); },  cargar, estado, controlesUI, actualizar, set(o) { Object.assign(estado.prm, o); controlesUI(); actualizar(); }, camara, setCam(d, dist, t) { camera.position.set(t[0] + d[0] * dist, t[1] + d[1] * dist, t[2] + d[2] * dist); controls.target.set(...t); camera.up.set(0, 0, 1); controls.update(); }, get res() { return res; } };
