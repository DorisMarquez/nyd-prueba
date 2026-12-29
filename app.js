/* App N y D. Sin dependencias ni compilación: se edita y se sube.
   Datos en el celular (IndexedDB) y sincronización con la planilla de Google. */
'use strict';
const M = Motor, T = M.T, $ = s => document.querySelector(s);
const DEMO = !!window.NYD_DEMO;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ================= Utilidades ================= */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
function hoy() { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
const mesTxt = k => { const [a, m] = k.split('-'); return MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1) + ' ' + a; };
const diaTxt = f => { const [a, m, d] = f.split('-'); return `${+d} ${MESES[m - 1].slice(0, 3)}` + (a === hoy().slice(0, 4) ? '' : ' ' + a); };
const semTxt = (l, fin) => { const t = M.rangoSemana(l, fin); return t[0].toUpperCase() + t.slice(1); };
function plata(c, mas) {
  const v = Math.round(Math.abs(c)), ent = String(Math.floor(v / 100)).replace(/\B(?=(\d{3})+$)/g, '.'), dec = v % 100;
  return (v === 0 ? '' : c < 0 ? '-' : mas ? '+' : '') + '$' + ent + (dec ? ',' + p2(dec) : '');
}
const color = c => c > 0 ? 'entra' : c < 0 ? 'sale' : '';
// "1.234,50" -> 123450 centavos. Vacío o inválido -> null.
function aCentavos(t) {
  const s = String(t || '').replace(/[^\d,]/g, ''); if (!/\d/.test(s)) return null;
  const [e, d = ''] = s.split(','); return Number(e || 0) * 100 + Number((d + '00').slice(0, 2));
}
const aTexto = c => c == null ? '' : plata(c).replace(/[$+-]/g, '');
function formatearMonto(inp, ev) {
  let v = inp.value;
  if (ev && ev.inputType === 'insertFromPaste') v = v.trim().replace(/^\D*(\d+)\.(\d{1,2})$/, '$1,$2');
  // Algunos teclados solo traen punto: si se escribe al final, vale como coma decimal.
  else if (ev && ev.data === '.' && v.endsWith('.')) v = v.slice(0, -1) + ',';
  v = v.replace(/[^\d,]/g, '');
  const i = v.indexOf(','), e = (i < 0 ? v : v.slice(0, i)).replace(/^0+(?=\d)/, '').slice(0, 11), d = i < 0 ? '' : ',' + v.slice(i + 1).replace(/,/g, '').slice(0, 2);
  const nuevo = e.replace(/\B(?=(\d{3})+$)/g, '.') + d;
  if (nuevo !== inp.value) { const fin = inp.value.length - inp.selectionStart; inp.value = nuevo; const p = Math.max(0, nuevo.length - fin); try { inp.setSelectionRange(p, p); } catch {} }
}
const nid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  inicio: I('<path d="M4 11l8-7 8 7v9H4z"/><path d="M12 4v16"/>'), lista: I('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  mas: I('<path d="M12 5v14M5 12h14"/>'), abajo: I('<path d="M6 9l6 6 6-6"/>'), arriba: I('<path d="M6 15l6-6 6 6"/>'), auto: I('<path d="M4 16v-3l2-6h12l2 6v3zM4 16v3M20 16v3M4 13h16"/>'), otros: I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'), foto: I('<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.2"/>'), galeria: I('<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/>'),
  candado: I('<path d="M6 11h12v9H6zM9 11V8a3 3 0 016 0v3"/>'), pdf: I('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/>'), flecha: I('<path d="M7 7h12M15 3l4 4-4 4M17 17H5M9 13l-4 4 4 4"/>'),
  planilla: I('<path d="M4 4h16v16H4zM4 10h16M10 4v16"/>'), cel: I('<path d="M7 3h10v18H7zM11 18h2"/>'), ayuda: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.3M12 17h.01"/>'), tilde: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  persona: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>'), bandera: I('<path d="M6 21V4h12l-3 4 3 4H6"/>'),
  N1: I('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9 4.5l3 2 3-2M9 19.5l3-2 3 2"/>'), N2: I('<path d="M5 8h14l1 12H4zM8.5 8V7a3.5 3.5 0 017 0v1"/>'),
  N4: I('<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>'), P1: I('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), F1: I('<path d="M4 7h14v13H4zM4 7l11-3v3M18 12h3v4h-3a2 2 0 010-4z"/>')
};
IC.N3 = IC.auto; IC.P2 = IC.P3 = IC.persona;
// Reemplaza solo si cambió: algunos teclados repiten el evento al cerrarse y se perdería el toque en un botón.
function ponerHTML(sel, h) { const e = $(sel); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
let tAviso; function aviso(t, ms = 3800) { const a = $('#aviso'); a.textContent = t; try { a.popover = 'manual'; if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } catch {} a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => { a.classList.remove('ver'); setTimeout(() => { try { if (!a.classList.contains('ver')) a.hidePopover(); } catch {} }, 200); }, ms); }

/* ================= Base de datos del celular ================= */
const BD = {
  mem: { regs: new Map(), fotos: new Map(), kv: new Map() }, db: null,
  async abrir() {
    try {
      this.db = await new Promise((ok, mal) => {
        const r = indexedDB.open('nyd', 1); setTimeout(() => mal(Error('tiempo')), 4000);
        r.onupgradeneeded = () => { r.result.createObjectStore('regs', { keyPath: 'id' }); r.result.createObjectStore('fotos', { keyPath: 'id' }); r.result.createObjectStore('kv', { keyPath: 'id' }); };
        r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
      });
    } catch { this.db = null; }
  },
  op(st, modo, fn) {
    return new Promise((ok, mal) => { const tx = this.db.transaction(st, modo), r = fn(tx.objectStore(st)); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => mal(tx.error || Error('No se pudo guardar')); });
  },
  todos(st) { return this.db ? this.op(st, 'readonly', s => s.getAll()) : Promise.resolve([...this.mem[st].values()]); },
  leer(st, id) { return this.db ? this.op(st, 'readonly', s => s.get(id)) : Promise.resolve(this.mem[st].get(id)); },
  poner(st, xs) { xs = [].concat(xs); if (!xs.length) return Promise.resolve(); if (!this.db) { xs.forEach(x => this.mem[st].set(x.id, x)); return Promise.resolve(); } return this.op(st, 'readwrite', s => { xs.forEach(x => s.put(x)); }); },
  sacar(st, id) { if (!this.db) { this.mem[st].delete(id); return Promise.resolve(); } return this.op(st, 'readwrite', s => { s.delete(id); }); },
  vaciar(st) { if (!this.db) { this.mem[st].clear(); return Promise.resolve(); } return this.op(st, 'readwrite', s => { s.clear(); }); }
};

/* ================= Estado ================= */
// Cada cambio en los registros descarta los nombres ya traducidos (ver cf).
class Regs extends Map { set(k, v) { E && (E.cf = null); return super.set(k, v); } clear() { E.cf = null; super.clear(); } delete(k) { E.cf = null; return super.delete(k); } }
let E = null; E = { regs: new Regs(), cf: null, neg: '', catA: 'N1', verMas: false, kv: {}, bandeja: [], vista: 'inicio', mes: hoy().slice(0, 7), persona: '', sinFoto: false, f: null, catU: 'N1', con: null, semana: null, nube: 'off', error: '' };
const de = t => [...E.regs.values()].filter(r => r.t === t && !r.borrado);
const movs = () => de('mov'), todos = () => [...E.regs.values()];
const cf = () => E.cf || (E.cf = M.config(todos()));
// Traducciones para mostrar: persona, unidad, caja, detalle y concepto. Siempre salen escapadas.
const P = q => esc(cf().persona(q)), U = u => esc(cf().unidad(u)), K = k => esc(cf().caja(k)), DT = m => esc(cf().detalle(m)), CN = c => esc(cf().concepto(c));
const KM = m => m.partes?.length ? m.partes.map(x => K(x.c)).join(' y ') : K(m.caja);
const uno = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const cambiosCat = () => [...E.regs.values()].filter(r => r.t === 'cat');
const cat = u => M.catalogo(u, cambiosCat()).activos;
// Busca un concepto de fábrica por su nombre original, aunque lo hayan renombrado o eliminado.
const deFabrica = (u, d) => { const o = M.CATALOGO[u].find(c => c.d === d); return cat(u).find(c => c.id === o.id) || o; };
async function setKV(o) { Object.assign(E.kv, o); await BD.poner('kv', Object.entries(o).map(([id, v]) => ({ id, v }))); }
async function guardar(regs, callado) {
  const ahora = Date.now();
  regs = [].concat(regs).map(r => ({ creado: ahora, ...r, mod: Math.max(ahora, (E.regs.get(r.id)?.mod || 0) + 1), por: E.kv.yo, p: 1 }));
  // Primero en memoria: si se escribe rápido, un guardado lento no pisa al siguiente.
  const antes = regs.map(r => [r.id, E.regs.get(r.id)]); regs.forEach(r => E.regs.set(r.id, r));
  try { await BD.poner('regs', regs); } catch (e) { antes.forEach(([id, r]) => r ? E.regs.set(id, r) : E.regs.delete(id)); throw e; }
  if (!callado) pintar(); sincronizarPronto();
}
// Borra los movimientos pero conserva el catálogo de conceptos que hayan armado.
async function vaciarTodo(todo) { const c = todo ? [] : todos().filter(r => ['cat', 'cfg', 'caja'].includes(r.t)).map(r => ({ ...r, p: 1 })); await BD.vaciar('regs'); await BD.vaciar('fotos'); E.regs.clear(); await BD.poner('regs', c); c.forEach(r => E.regs.set(r.id, r)); E.bandeja = []; await setKV({ rev: 0 }); }

/* ================= Fotos ================= */
const leerURL = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
async function imagen(b) {
  if (self.createImageBitmap) try { return await createImageBitmap(b, { imageOrientation: 'from-image' }); } catch {}
  const u = URL.createObjectURL(b); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
}
function achicar(img, lado, cal, cuadrado) {
  const w = img.width, h = img.height, c = document.createElement('canvas'), g = () => c.getContext('2d');
  if (cuadrado) { const s = Math.min(w, h); c.width = c.height = lado; g().drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, lado, lado); }
  else { const k = Math.min(1, lado / Math.max(w, h)); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = g(); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); }
  return c.toDataURL('image/jpeg', cal);
}
// Resumen de la imagen (17x16 en gris) para avisar si la misma foto se usa en dos gastos.
function huellaFoto(img) {
  try { const c = document.createElement('canvas'); c.width = 17; c.height = 16; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 17, 16); const d = g.getImageData(0, 0, 17, 16).data, l = i => d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1; let h = '';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x += 4) { let n = 0; for (let k = 0; k < 4; k++) n = n * 2 + (l(y * 17 + x + k) > l(y * 17 + x + k + 1) + 1 ? 1 : 0); h += n.toString(16); }
    return h; } catch { return ''; }
}
async function guardarFoto(archivo, bandeja) {
  const f = { id: nid('fot'), subida: false, bandeja: !!bandeja, fecha: hoy(), mini: '' };
  if (archivo.type === 'application/pdf') {
    if (archivo.size > 6e6) throw Error('El PDF pesa más de 6 MB. Toma una captura y súbela.');
    f.data = await leerURL(archivo); f.mini = 'pdf';
  } else {
    let img; try { img = await imagen(archivo); } catch { throw Error('No se pudo abrir esa imagen. Prueba con una captura de pantalla.'); }
    f.data = achicar(img, 1500, .72); f.mini = achicar(img, 88, .6, true); f.fh = huellaFoto(img);
  }
  await BD.poner('fotos', f); if (bandeja) E.bandeja.push(f); return f;
}
async function traerFoto(id) {
  if (id.startsWith('ejf-')) return ticketEjemplo(movs().filter(m => m.foto === id)).toDataURL('image/jpeg', .8);
  let f = await BD.leer('fotos', id); if (f) return f.data;
  if (!E.kv.con) return null;
  const r = await llamar({ a: 'verfoto', id }); if (!r.data) return null;
  await BD.poner('fotos', { id, data: r.data, subida: true, fecha: hoy() }); return r.data;
}
const mini = (m, cls = '') => m.mini === 'pdf' ? `<span class="mini ${cls}">${IC.pdf}</span>` : m.mini && /^data:image\//.test(m.mini) ? `<img class="mini ${cls}" src="${esc(m.mini)}" alt="Comprobante">` : '';

/* ================= Datos de ejemplo ================= */
// Los movimientos de ejemplo llevan un comprobante dibujado, rotulado como ejemplo.
function ticketEjemplo(ms) {
  const m = ms[0], c = document.createElement('canvas'), g = c.getContext('2d'), tot = ms.reduce((s, x) => s + x.monto, 0); c.width = 600; c.height = 600;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 600); g.fillStyle = m.resp === 'N' ? '#4b2350' : '#0b4a5a'; g.fillRect(0, 0, 600, 96); g.fillStyle = '#fff'; g.font = '700 32px sans-serif'; g.fillText('Comprobante de ejemplo', 34, 60);
  g.fillStyle = '#222'; g.font = '27px sans-serif'; [cf().detalle(m).slice(0, 40), cf().unidad(m.unidad), cf().caja(m.caja), diaTxt(m.fecha)].forEach((t, i) => g.fillText(t, 34, 165 + i * 58));
  g.fillRect(34, 385, 532, 3); g.font = '700 74px sans-serif'; g.fillText(plata(tot), 34, 485); g.fillStyle = '#777'; g.font = '24px sans-serif'; g.fillText('Dato de prueba, sin valor', 34, 555); return c;
}
const traerEjemplo = () => window.NYD_EJEMPLO ? Promise.resolve() : new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'ejemplo.js'; s.onload = ok; s.onerror = () => mal(Error('no se encontró ejemplo.js')); document.head.append(s); });
async function cargarPrueba() {
  if (E.kv.modo && E.kv.modo !== 'prueba') return;
    await traerEjemplo(); const fotos = {}; NYD_EJEMPLO.forEach(m => { if (m.foto) (fotos[m.foto] ||= []).push(m); });
    for (const k in fotos) fotos[k] = achicar(ticketEjemplo(fotos[k]), 88, .6, true);
    const l = NYD_EJEMPLO.map((r, i) => ({ ...r, mod: i, ...(r.t === 'mov' ? { mini: fotos[r.foto] || '' } : {}) }));
  if (E.kv.modo) await vaciarTodo();
  await BD.poner('regs', l); l.forEach(r => E.regs.set(r.id, r)); await setKV({ modo: 'prueba', ejemplo: 'completo', rev: 0 }); ubicar();
}
// Con el ejemplo se trabaja como si hoy fuera su último día, para que siempre haya algo que ver.
const REF = '2026-12-28', refHoy = () => E.kv.modo === 'prueba' ? REF : hoy();
function ubicar() { E.mes = refHoy().slice(0, 7); E.semana = E.kv.modo === 'prueba' ? '2026-12-21' : null; }

/* ================= Sincronización ================= */
async function llamar(x, con = E.kv.con) {
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 90000);
  try {
    // text/plain evita la consulta previa (CORS) que Apps Script no responde.
    const r = await fetch(con.u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: con.k, ...x }), signal: ab.signal });
    let j; try { j = await r.json(); } catch { throw Error('La planilla no respondió bien. Revisa que la implementación diga "Cualquier usuario".'); }
    if (!j.ok) throw Object.assign(Error(j.error || 'La planilla rechazó el pedido.'), { clave: !!j.clave, anulado: !!j.anulado });
    return j;
  } finally { clearTimeout(t); }
}
let tSync, enCurso = false, otra = false;
function sincronizarPronto() { clearTimeout(tSync); if (E.kv.con && !E.kv.invitado) tSync = setTimeout(sincronizar, 900); }
function nube(s, err = '') { E.nube = s; E.error = err; const b = $('.nube'); if (b) b.outerHTML = nubeHTML(); }
async function sincronizar(copia) {
  const inv = !!E.kv.invitado;
  if (!E.kv.con || (inv && copia !== true)) return;     // el invitado solo baja una copia cuando la pide
  if (enCurso) { otra = true; return; }
  enCurso = true; nube('esp');
  try {
    let cambio = false, vueltas = 0, hayMas;
    do {
      const lote = inv ? [] : [...E.regs.values()].filter(r => r.p).slice(0, 150), marca = new Map(lote.map(r => [r.id, r.mod]));
      const r = await llamar({ a: 'sync', yo: E.kv.yo, rev: E.kv.rev || 0, cambios: lote.map(({ p, ...r }) => r) });
      // Una planilla con el código viejo descartaría lo nuevo: se espera, sin perder nada.
      if (!(r.v >= 5)) throw Error('Falta actualizar el código de la planilla. Lo registrado queda en el celular hasta entonces.');
      const poner = [];
      for (const n of r.cambios) {
        const l = E.regs.get(n.id);
        if (l && l.p && l.mod > n.mod) continue;            // aquí hay algo más nuevo sin enviar
        if (!l || l.mod !== n.mod || l.foto !== n.foto || l.p) { poner.push({ ...n, p: 0 }); if (!l || l.mod !== n.mod) cambio = true; }
      }
      const puestos = new Set(poner.map(x => x.id));
      for (const [id, mod] of marca) { const l = E.regs.get(id); if (l && l.mod === mod && !puestos.has(id)) poner.push({ ...l, p: 0 }); }
      await BD.poner('regs', poner); poner.forEach(x => E.regs.set(x.id, x));
      await setKV({ rev: r.rev, planilla: r.planilla || E.kv.planilla, ultima: Date.now(), ...(r.claveNueva ? { con: { ...E.kv.con, k: r.claveNueva } } : {}) });
      hayMas = lote.length === 150;
    } while (hayMas && ++vueltas < 60);
    const usadas = new Set(movs().map(m => m.foto).filter(Boolean));
    if (!inv) for (const id of (await BD.todos('fotos')).filter(f => !f.subida && !f.bandeja && usadas.has(f.id)).map(f => f.id)) {
      const f = await BD.leer('fotos', id), m = movs().find(m => m.foto === id), c = f.data.indexOf(',');
      await llamar({ a: 'foto', id, mime: f.data.slice(5, c).split(';')[0], b64: f.data.slice(c + 1), nombre: `${m.fecha} ${cf().unidad(m.unidad)} ${cf().detalle(m)}`, mes: m.fecha.slice(0, 7) });
      await BD.poner('fotos', { ...f, subida: true });
    }
    if (cambio) await migrar().catch(() => {});
    nube('ok'); if (cambio) pintarSinMolestar();
  } catch (e) {
    if (e.anulado) { await olvidarCopia(); accesoAnulado(); return; }
    nube('mal', navigator.onLine === false ? 'Sin internet. Lo registrado queda en el celular y se envía solo.' : e.name === 'TypeError' || e.name === 'AbortError' ? 'No se pudo llegar a la planilla. Se vuelve a intentar solo.' : e.message);
  } finally { enCurso = false; if (otra) { otra = false; sincronizarPronto(); } }
}
// Lo que llega del otro celular no redibuja la pantalla en medio de un toque o mientras se escribe.
let ultimoToque = 0, tPintar; addEventListener('pointerdown', () => { ultimoToque = Date.now(); }, true);
function pintarSinMolestar() { clearTimeout(tPintar); if (Date.now() - ultimoToque < 800 || document.activeElement?.matches('#vista input')) tPintar = setTimeout(pintarSinMolestar, 900); else pintar(); }
function nubeHTML() {
  const p = [...E.regs.values()].filter(r => r.p).length;
  const t = E.kv.invitado ? 'Invitado' : !E.kv.con ? (E.kv.modo === 'prueba' ? 'Datos de ejemplo' : 'Solo en este celular') : E.nube === 'esp' ? 'Sincronizando' : E.nube === 'mal' ? `${p || 'Sin'} ${p ? 'por enviar' : 'conexión'}` : 'Al día';
  return `<button class="nube ${E.kv.con && !E.kv.invitado ? E.nube : 'off'}" data-a="conexion"><i></i>${t}</button>`;
}

/* ================= Piezas de pantalla ================= */
const selMes = () => `<label class="mes"><span>${mesTxt(E.mes)}</span>${I('<path d="M6 9l6 6 6-6"/>')}<select id="mes" aria-label="Mes">${M.meses(movs(), hoy().slice(0, 7)).concat().map(k => `<option value="${k}"${k === E.mes ? ' selected' : ''}>${mesTxt(k)}</option>`).join('')}</select></label>`;
const tope = (izq) => `<div class="tope">${izq}${nubeHTML()}</div>`;
const alerta = (t, a, b, arg = '') => `<button class="alerta" data-a="${a}" data-v="${arg}"><span>${t}</span><u>${b}</u></button>`;
const cabHoja = t => `<div class="hcab"><h2>${t}</h2><button class="x" data-a="cerrar" aria-label="Cerrar">${IC.x}</button></div>`;
const nombreCorto = d => d.replace(/ \(.*\)/, '') || d;
function filaMov(m) {
  const s = [T.TRA, T.INI, T.CUE, T.AJE].includes(m.tipo) ? 'neu' : M.signo(m) > 0 ? 'ing' : 'egr', falta = M.sinRespaldo(m);
  const pic = mini(m) || (falta ? `<span class="mini falta">${IC.foto}</span>` : `<span class="mini">${IC[m.unidad]}</span>`);
  const imp = m.tipo === T.TRA || m.tipo === T.CUE ? plata(m.monto) : plata(M.signo(m) * m.monto, true);
  const donde = m.tipo === T.CUE ? 'A favor de ' + P(m.favor) : KM(m) + (m.tipo === T.TRA ? ' a ' + K(m.cajaDestino) : '');
  return `<button class="mov ${s}" data-a="ver" data-v="${esc(m.id)}">${pic}<span><b>${DT(m)}</b><small>${diaTxt(m.fecha)}, ${U(m.unidad)}. ${donde}</small>${falta ? `<small class="falto">Sin foto: a cargo de ${P(m.resp)}</small>` : ''}${m.uniPend ? '<small class="falto">Falta anotar qué se vendió</small>' : ''}</span><span class="num ${s === 'ing' ? 'entra' : s === 'egr' ? 'sale' : ''}">${imp}</span></button>`;
}
const usoMasReciente = c => movs().filter(m => m.unidad === c.unidad && (m.concepto === c.id || m.detalle === c.d) && m.resp === E.kv.yo).sort((a, b) => b.creado - a.creado)[0];

/* ================= Inicio ================= */
function rapidos() {
  const lim = M.sumarDias(refHoy(), -60), n = {}, cs = Object.keys(M.UNIDADES).filter(u => u !== 'F1').flatMap(cat).filter(c => !c.otros && !(c.unidad === 'N3' && c.t === T.ING));
  movs().filter(m => m.resp === E.kv.yo && m.fecha >= lim && !/^(adl|uef|ump)-|^alta-|^cuo-/.test(m.id)).forEach(m => { const c = cs.find(c => c.id === m.concepto) || cs.find(c => c.unidad === m.unidad && c.d === m.detalle); if (c) n[c.id] = (n[c.id] || 0) + 1; });
  const base = E.kv.yo === 'D' ? ['N3|Carga Nafta / GNC', 'N3|Alquiler Semanal Auto', 'N3|Lavado / Peajes / Mantenimiento Menor', 'N2|Envíos Flex Tienda']
    : ['N1|Venta Congelados (Directo / Instagram)', 'N4|Cobro Mostrador (Copias / Embalajes / Envíos)', 'P1|Supermercado / Alimentos / Higiene', 'N2|Ventas Tienda (Mercado Libre / Web)'];
  const ids = [...Object.keys(n).sort((a, b) => n[b] - n[a]), ...base.map(k => M.CATALOGO[k.slice(0, 2)].find(c => c.d === k.slice(3)).id)];
  return [...new Set(ids)].map(id => cs.find(c => c.id === id)).filter(Boolean).slice(0, 4);
}
// Semanas del auto terminadas que tienen movimientos y siguen abiertas (últimas 6).
function semanasAbiertas() {
  const l = [], h = refHoy(); let s = M.semanaDe(h, cf().reglas);
  for (let i = 0; i < 6; i++) { s = M.semanaDe(M.sumarDias(s.ini, -1), cf().reglas); if (movs().some(m => m.unidad === 'N3' && m.fecha >= s.ini && m.fecha <= s.fin) && !M.arqueo(arqDe(s.ini), movs(), cf()).cerrada) l.unshift(s); }
  return l;
}
function avisos() {
  const l = [], h = refHoy(), yo = E.kv.yo, add = (t, a, b, v) => l.push(alerta(t, a, b, v)), R = todos();
  if (E.kv.modo === 'prueba') add('<b>Estás viendo datos de ejemplo:</b> 400 movimientos inventados, de octubre a diciembre de 2026.', 'empezar', 'Empezar');
  else if (!movs().some(m => m.tipo === T.INI)) add('<b>Falta anotar cuánto dinero hay hoy en cada caja.</b>', 'dia0', 'Anotar');
  M.prestamos(R).filter(x => x.p.estado === 'propuesto' && x.p.propuso !== yo).forEach(x => add(`<b>${P(x.p.propuso)} propone ${x.p.clase === 'ajuste' ? 'un ajuste' : 'un préstamo'} de ${plata(x.p.monto)}.</b> No cambia nada hasta que respondas.`, 'cuentas', 'Responder'));
  const rv = M.revision(R, yo, h, cf());
  if (rv.preguntas.length) add(`<b>${P(M.otro(yo))} te consulta por ${uno(rv.preguntas.length, 'gasto', 'gastos')}.</b>`, 'revision', 'Responder');
  if (E.bandeja.length) add(`<b>Hay ${uno(E.bandeja.length, 'ticket', 'tickets')} de WhatsApp sin registrar.</b>`, 'bandeja', 'Ver');
  const sf = movs().filter(M.sinRespaldo);
  if (sf.length) add(`<b>${uno(sf.length, 'gasto', 'gastos')} sin foto (${plata(sf.reduce((s, m) => s + m.monto, 0))}).</b> Los paga quien los hizo hasta adjuntarla.`, 'verSinFoto', 'Ver');
  const ab = semanasAbiertas(); if (ab.length) add(`<b>Falta cerrar la semana del auto</b> ${M.rangoSemana(ab[0].ini, ab[0].fin)}. Hasta entonces sus cobros no suman.`, 'irSemana', 'Cerrar', ab[0].ini);
  M.productos(R, h).filter(p => p.alerta).forEach(p => add(`<b>${esc(p.nombre)}: ${p.quedan > 0 ? uno(p.quedan, 'unidad', 'unidades') : 'sin stock'}.</b> Hay que producir.`, 'congelados', 'Ver'));
  const up = movs().filter(m => m.uniPend); if (up.length) add(`<b>${uno(up.length, 'venta', 'ventas')} de ${U('N1')} sin unidades.</b> El stock no está al día.`, 'ver', 'Completar', up[0].id);
  M.porCobrar(R, h).filter(x => x.atrasada).forEach(x => add(`<b>${esc(x.emp.nombre)} debería haber pagado</b> el ${diaTxt(x.vence)}: ${plata(x.total)}.`, 'paqueteria', 'Ver'));
  if (rv.pendientes.some(x => x.m.fecha <= M.sumarDias(h, -6))) add(`<b>${uno(rv.pendientes.length, 'gasto', 'gastos')} de ${P(M.otro(yo))} por revisar.</b>`, 'revision', 'Revisar');
  M.repetidos(R).slice(0, 1).forEach(g => add(`<b>“${esc(g.items[0].x)}” ya aparece ${g.items.length} veces en Otros.</b> ¿Crear un concepto?`, 'repetido', 'Ver', g.id));
  return l;
}
function verInicio() {
  const c = M.calcular(movs(), E.mes), esHoy = E.mes === refHoy().slice(0, 7), par = (t, fn, cls = '') => `<tr class="${cls}"><td class="num ${cls && color(fn('N'))}">${plata(fn('N'))}</td><th scope="row">${t}</th><td class="num ${cls && color(fn('D'))}">${plata(fn('D'))}</td></tr>`;
  const al = avisos(), ver = E.verMas ? al : al.slice(0, 4), dis = esHoy ? M.disponible(todos(), refHoy(), cf()) : null, abierta = semanasAbiertas().length || movs().some(m => m.unidad === 'N3' && m.fecha >= M.semanaDe(refHoy(), cf().reglas).ini);
  const cajas = cf().claves.filter(k => cf().activas.includes(k) || c.cajas[k]), neg = cajas.filter(k => c.cajas[k] < 0 && !(abierta && (k === cf().autoEf || k === cf().autoMp)));
  return `<header class="mitad">${tope(selMes())}
  <div class="dos">${['N', 'D'].map(q => `<button data-a="glosario" data-v="saldo"><b class="${cf().persona(q).length > 2 ? 'nom' : ''}">${P(q)}</b><span>Saldo real disponible</span><strong class="num">${plata(c[q].saldo)}</strong>${dis && (dis.N.casa || dis.N.cuota || dis.D.cuota) ? `<span class="usar">Puedes usar <b class="num">${plata(dis[q].usar)}</b></span>` : ''}</button>`).join('')}</div></header>${ver.join('')}${al.length > 4 ? `<button class="alerta mas" data-a="masAvisos"><span></span><u>${E.verMas ? 'Ver menos' : `Ver ${al.length - 4} avisos más`}</u></button>` : ''}
  <section class="sec"><table class="espejo"><caption hidden>Cómo se llega al saldo de cada uno</caption>
  ${par('Mitad de la ganancia', () => c.ganancia)}${par('Mitad del hogar', () => -c.hogar)}${par('Gastos personales', q => -c[q].personales)}${par('Retiros y faltantes', q => -c[q].adelantos)}
  ${c.N.sinFoto || c.D.sinFoto ? par('Gastos sin foto', q => -c[q].sinFoto) : ''}${c.N.cuentas ? par(`Préstamos entre ${P('N')} y ${P('D')}`, q => c[q].cuentas) : ''}${par('Resultado del mes', q => c[q].resultado, 'tot')}${par('Viene de meses anteriores', q => c[q].arrastre)}${par('Saldo real disponible', q => c[q].saldo, 'tot')}
  ${dis && (dis.N.casa || dis.N.cuota || dis.D.cuota) ? `${dis.N.casa ? par('Reservado para la casa', q => -dis[q].casa) : ''}${dis.N.cuota || dis.D.cuota ? par('Cuota del préstamo', q => -dis[q].cuota) : ''}${par('Puedes usar', q => dis[q].usar, 'tot')}` : ''}</table></section>
  <section class="sec"><h2>Registro rápido</h2><div class="rapidos">${rapidos().map(c => `<button data-a="rapido" data-v="${esc(c.id)}">${esc(nombreCorto(cf().concepto(c)))}<small>${U(c.unidad)}</small></button>`).join('')}</div></section>
  <section class="sec"><h2>Los cuatro negocios</h2><ul class="filas">${M.NEGOCIOS.map(n => { const x = c.negocios[n], q = x.flujo, ab = E.neg === n, cl = q < 0 ? 'sale' : q > 0 ? 'entra' : 'gris', pal = q < 0 ? 'Perdió' : q > 0 ? 'Ganó' : 'Sin cambios', l = (t, v, k = '') => `<div class="cta ${k}"><span>${t}</span><span class="num">${v}</span></div>`;
    return `<li><button class="neg" data-a="abrirNeg" data-v="${n}" aria-expanded="${ab}">${IC[n]}<b>${U(n)}</b><span class="num ${cl}">${plata(Math.abs(q))}<small>${pal}</small></span>${ab ? IC.arriba : IC.abajo}</button>${ab ? `<div class="ctas">${l('Entró', plata(x.ingresos))}${x.compras ? l('Menos mercancía e insumos', '− ' + plata(x.compras)) : ''}${l('Menos gastos', '− ' + plata(x.gastos))}${l(pal, plata(Math.abs(q)), 'fin ' + cl)}</div>` : ''}</li>`; }).join('')}</ul>
  <div class="fila tot"><b>${c.flujoTotal < 0 ? 'Pérdida para repartir' : 'Ganancia para repartir'}</b><span class="num">${plata(Math.abs(c.flujoTotal))}</span><small>Mitad para cada uno: ${plata(Math.abs(c.ganancia))}</small></div>
  <div class="fila"><b>Gastos del hogar</b><span class="num">${plata(c.hogarTotal)}</span><small>Mitad cada uno: ${plata(c.hogar)}</small></div></section>
  <section class="sec"><h2>Dinero en las ${cajas.length} cajas</h2><p class="chico gris">${esHoy ? 'A hoy.' : 'Al cierre de ' + mesTxt(E.mes).toLowerCase() + '.'}</p><ul class="filas">${cajas.map(k => `<li><div class="fila"><b>${K(k)}</b><span class="num ${c.cajas[k] < 0 ? 'sale' : ''}">${plata(c.cajas[k])}</span></div></li>`).join('')}</ul>
  <div class="fila tot"><b>Total</b><span class="num">${plata(c.totalCajas)}</span><small>${Math.round(c.diferencia) === 0 ? `Cuadra: ${plata(c.N.saldo)} de ${P('N')}, ${plata(c.D.saldo)} de ${P('D')}, ${plata(c.inicial)} del Día 0${c.ajeno ? ` y ${plata(c.ajeno)} de empresas` : ''}.` : `No cuadra por ${plata(c.diferencia)}. Avisa antes de seguir registrando.`}</small></div>
  ${neg.length ? `<p class="nota">En la vida real una caja no queda en negativo. ${neg.map(K).join(' y ')}: falta anotar un saldo inicial, un ingreso o una transferencia desde otra caja.</p>` : ''}</section>`;
}

/* ================= Movimientos ================= */
function verMovs() {
  let l = movs().filter(m => E.sinFoto ? M.sinRespaldo(m) : m.fecha.slice(0, 7) === E.mes);
  l.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  const g = ['N', 'D'].filter(q => !E.persona || E.persona === q).map(q => {
    const x = l.filter(m => m.resp === q); if (!x.length) return '';
    return `<div class="grupo ${q}"><span>${P(q)}</span><small>${x.length} ${x.length === 1 ? 'movimiento' : 'movimientos'}</small></div>${x.map(filaMov).join('')}`;
  }).join('');
  return `<header class="mitad">${tope(E.sinFoto ? '<span class="mes">Todos los meses</span>' : selMes())}<h1 class="titulo">${E.sinFoto ? 'Gastos sin foto' : 'Movimientos'}</h1></header>
  <div class="sec"><div class="seg" role="group" aria-label="Responsable">${[['', 'Los dos'], ['N', P('N')], ['D', P('D')]].map(([v, t]) => `<button data-a="persona" data-v="${v}" aria-pressed="${E.persona === v}">${t}</button>`).join('')}</div>
  <button class="enlace" data-a="sinFoto">${E.sinFoto ? 'Volver a ver todos' : 'Ver solo los gastos sin foto'}</button></div>
  ${g || `<p class="sec gris">${E.sinFoto ? 'Todos los gastos tienen su foto.' : 'No hay movimientos en este mes. Toca el botón amarillo para registrar el primero.'}</p>`}`;
}

/* ================= Arqueo del auto ================= */
const arqDe = s => { const r = E.regs.get('arq-' + s), w = M.semanaDe(s, cf().reglas); return r ? { fin: w.fin, ...r } : { t: 'arq', id: 'arq-' + s, semana: s, fin: w.fin, uberEf: null, uberMp: null, contado: null, marcas: {} }; };
function verAuto() {
  const lun = E.semana || (E.semana = M.semanaDe(hoy(), cf().reglas).ini), a = arqDe(lun), r = M.arqueo(a, movs(), cf()), fijo = r.cerrada, ult = a.fin >= hoy();
  const campo = (k, t, ay = '') => `<div class="campo"><label for="${k}">${t}</label>${ay ? `<small class="gris">${ay}</small>` : ''}<div class="plata"><input id="${k}" data-arq="${k}" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(a[k])}"${fijo ? ' disabled' : ''}></div></div>`;
  return `<header class="mitad">${tope(`<span class="mes">Semana del auto</span>`)}<div class="tope" style="padding-bottom:14px"><button class="x" data-a="semana" data-v="-1" aria-label="Semana anterior">${I('<path d="M15 5l-7 7 7 7"/>')}</button><h1 style="font-size:21px">${semTxt(lun, a.fin)}</h1><button class="x" data-a="semana" data-v="1" aria-label="Semana siguiente"${ult ? ' disabled style="opacity:.3"' : ''}>${I('<path d="M9 5l7 7-7 7"/>')}</button></div></header>
  <div class="cuerpo">${fijo ? '' : `<p class="gris">Durante la semana, ${P('D')} registra solo los gastos del auto con su foto. Al terminar, se completa esto y se cierra.</p>`}
  <h2>1. Lo que dice Uber</h2>${campo('uberEf', 'Cobrado en efectivo')}${campo('uberMp', 'Cobrado por tarjeta o transferencia')}
  <h2 style="margin-top:8px">2. Los gastos de la semana</h2><div>${r.salidas.length ? r.salidas.map(s => `<label class="marca"><input type="checkbox" data-marca="${esc(s.mov.id)}"${s.cuenta ? ' checked' : ''}${fijo ? ' disabled' : ''}><span>${DT(s.mov)}<small>${diaTxt(s.mov.fecha)}. ${s.ticket ? 'Con ticket' : s.mov.tipo === T.TRA ? 'Pasó a otra caja' : s.mov.tipo === T.ADE ? 'Ya anotado a ' + P('D') : 'Sin foto, ya anotado a ' + P('D')}</small></span><span class="num">${plata(s.monto)}</span></label>`).join('') : `<p class="gris">Todavía no hay gastos pagados desde ${K(cf().autoEf)} o ${K(cf().autoMp)}.</p>`}
  <p class="chico gris" style="margin-top:8px">Deja marcado solo lo que se pagó con dinero del auto.</p></div>
  <h2 style="margin-top:8px">3. Lo que hay de verdad</h2>${campo('contado', 'Efectivo y saldo contado', 'Cuenta antes de volver a trabajar. Solo el dinero del auto de esta semana, sin el cambio con el que empezó.')}
  <div id="arq-res">${arqRes(a, r)}</div>
  <button class="enlace" data-a="ajAuto">Cambiar el día en que empieza la semana</button></div>`;
}
function arqRes(a, r) {
  const f = (t, v, c = '') => `<div class="fila ${c}"><b>${t}</b><span class="num">${v}</span></div>`, D = P('D');
  let h = f('Total de Uber', plata(r.uber)) + f('Menos gastos con ticket', '− ' + plata(r.justificados)) + f('Debería quedar', plata(r.teorico), 'tot');
  if (r.faltante !== null) h += f('Contado', plata(a.contado)) + f(r.faltante < 0 ? 'Sobra' : 'Falta justificar', plata(Math.abs(r.faltante)), 'tot');
  if (r.cerrada) {
    const reg = r.registrado ? r.registrado.monto : 0;
    return h + `<p class="nota ok"><b>Semana cerrada.</b> ${reg ? `Adelanto Registrado OK: ${plata(reg)} anotados en ${U('P3')}.` : r.faltante > 0 ? `${plata(r.faltante)} ya estaban anotados a ${D}: no se cobran dos veces.` : 'Todo quedó justificado.'}</p>${reg !== r.aRegistrar ? `<p class="nota" style="margin-top:8px">Después de cerrar cambiaron los gastos de la semana: ahora serían ${plata(r.aRegistrar)}. Reabre la semana para corregirlo.</p>` : ''}<button class="btn rojo" data-a="reabrir">Reabrir la semana y volver a contar</button>`;
  }
  if (a.uberEf == null && a.uberMp == null) return h + '<p class="gris">Escribe los totales de Uber para poder cerrar.</p>';
  if (r.faltante === null) return h + '<p class="gris">Escribe lo contado para ver si falta dinero.</p>';
  if (r.faltante > 0 && r.yaCargo) h += `<p class="nota" style="margin-bottom:10px">De eso, ${plata(Math.min(r.yaCargo, r.faltante))} ya figuran a cargo de ${D} en la app. No se cobran dos veces.</p>`;
  if (r.faltante < 0) h += '<p class="nota" style="margin-bottom:10px">Hay más dinero del esperado. Suele ser un viaje fuera de la app, una propina o cambio que ya estaba.</p>';
  const demas = [['faltaCargarEf', 'efectivo'], ['faltaCargarMp', 'tarjeta']].filter(x => r[x[0]] < 0).map(x => `${plata(-r[x[0]])} en ${x[1]}`).join(' y ');
  if (demas) h += `<p class="nota" style="margin-bottom:10px">En la app ya hay cobros registrados a mano por ${demas} más que en Uber. Revísalos antes de cerrar.</p>`;
  const crea = [r.faltaCargarEf > 0 && `cobros en efectivo por ${plata(r.faltaCargarEf)}`, r.faltaCargarMp > 0 && `cobros con tarjeta por ${plata(r.faltaCargarMp)}`, r.aRegistrar > 0 && `gasto personal de ${D} por ${plata(r.aRegistrar)}`].filter(Boolean);
  return h + `<p class="gris" style="margin-bottom:10px">${crea.length ? 'Al cerrar se registra: ' + crea.join(', ') + '.' : 'No hace falta registrar nada más.'}</p><button class="btn" data-a="cerrarSemana">Cerrar semana</button>`;
}

/* ================= Más ================= */
function verMas() {
  const i = (a, ic, t, s) => `<li><button data-a="${a}">${ic}<span>${t}<small>${s}</small></span></button></li>`, g = (t, l) => `<section class="sec"><h2>${t}</h2><ul class="filas menu">${l.join('')}</ul></section>`;
  const rv = M.revision(todos(), E.kv.yo, refHoy(), cf()), pc = M.porCobrar(todos(), refHoy()).reduce((s, x) => s + x.total, 0);
  return `<header class="mitad">${tope('<span class="mes">Más</span>')}</header>
  ${g('Día a día', [i('revision', IC.tilde, 'Revisión semanal', rv.preguntas.length ? `Tienes ${uno(rv.preguntas.length, 'consulta', 'consultas')} por responder` : `${uno(rv.pendientes.length, 'gasto', 'gastos')} de ${P(M.otro(E.kv.yo))} por revisar`), i('cuentas', IC.flecha, `Cuentas entre ${P('N')} y ${P('D')}`, 'Préstamos, cuotas y cuánto puede usar cada uno'), i('congelados', IC.N1, U('N1') + ': stock', 'Lotes, unidades y aviso para producir'), i('paqueteria', IC.N4, U('N4') + ': empresas', pc ? 'Por cobrar: ' + plata(pc) : 'Paquetes del día y pagos por cobrar')])}
  ${g('Personalizar', [i('nombres', IC.persona, 'Nombres', 'Cómo se llaman ustedes y los negocios'), i('cajas', IC.F1, 'Cajas', 'Agregar, cambiar el nombre o archivar'), i('conceptos', IC.lista, 'Catálogo de conceptos', 'Agregar, editar o eliminar'), i('ajCasa', IC.P1, 'Gastos de la casa', 'Cuánto reservar cada mes')])}
  ${g('Celulares y datos', [DEMO ? '' : i('conexion', IC.cel, 'Conectar los celulares', E.kv.invitado ? 'Invitado: copia de práctica' : E.kv.con ? 'Conectado a la planilla' : 'Todavía no está conectado'), i('quien', IC.persona, 'Este celular es de ' + P(E.kv.yo), 'Toca para cambiarlo'), i('pinAj', IC.candado, 'PIN para abrir la app', E.kv.pin ? 'Activado' : 'Desactivado'), i('perdido', IC.ayuda, 'Si pierdes el celular', 'Qué hacer, paso a paso'), i('datos', IC.planilla, 'Planilla y respaldo', 'Ver, descargar y restaurar los datos')])}
  ${g('Ayuda', [i('glosario', IC.ayuda, 'Glosario', 'Qué significa cada número'), i('dia0', IC.bandera, 'Saldos del Día 0', 'Cuánto dinero había en cada caja al empezar'), E.kv.modo === 'prueba' ? i('empezar', IC.galeria, 'Datos de ejemplo', 'Reiniciar el ejemplo o empezar con datos reales') : '', i('verificar', IC.tilde, 'Probar los cálculos', 'Compara los 400 movimientos de ejemplo con sus resultados')])}`;
}
const cabMas = t => `<header class="mitad">${tope(`<button class="mes" data-a="ir" data-v="mas">${I('<path d="M15 5l-7 7 7 7"/>')}Más</button>`)}<h1 class="titulo">${t}</h1></header>`;

/* ================= Catálogo de conceptos ================= */
function verConceptos() {
  const sub = c => `${c.t}${c.c ? '. ' + K(c.c) : ''}${c.m ? '. ' + plata(c.m) : ''}`;
  return `${cabMas('Catálogo de conceptos')}<section class="sec"><ul class="filas">${Object.keys(M.UNIDADES).map(u => { const { activos, bajas } = M.catalogo(u, cambiosCat()), ab = E.catA === u;
    return `<li><button class="neg" data-a="abrirCat" data-v="${u}" aria-expanded="${ab}">${IC[u]}<b>${U(u)}</b><small class="gris">${activos.length}</small>${ab ? IC.arriba : IC.abajo}</button>${ab ? `<ul class="sub">${activos.map(c => c.fijo
      ? `<li><div class="fila concepto"><b>${CN(c)}</b><span class="tipo">${IC.candado}Protegido</span><small>${sub(c)}</small></div></li>`
      : `<li><button class="fila concepto" data-a="conEditar" data-v="${esc(c.id)}"><b>${CN(c)}</b><u>Editar</u><small>${sub(c)}</small></button></li>`).join('')}
      <li><button class="agrega" data-a="conNuevo" data-v="${u}">${IC.mas}Agregar en ${U(u)}</button></li>${bajas.map(c => `<li><button class="fila concepto" data-a="conRecuperar" data-v="${esc(c.id)}"><b class="gris">${esc(c.d)} (eliminado)</b><u>Recuperar</u></button></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ul>
  <p class="chico gris" style="margin-top:12px">Los cambios llegan a los dos celulares. Los movimientos ya registrados conservan el texto con que se guardaron.</p></section>`;
}
function pintarConcepto() {
  const c = E.con, alto = hoja.scrollTop, chip = (l, k, act) => `<div class="chips">${l.map(([v, t]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${c[k] === v}">${t}</button>`).join('')}</div>`;
  abrirHoja(`${cabHoja(c.id ? 'Editar concepto' : 'Agregar en ' + U(c.unidad))}<div class="cuerpo">
  ${c.id ? `<p class="gris">${U(c.unidad)}</p>` : ''}
  <div class="campo"><label for="con-d">Nombre</label><input id="con-d" data-con="d" maxlength="80" autocomplete="off" value="${esc(c.d)}">${c.id ? '<small class="gris">Vale para lo que registren desde ahora. Lo anterior conserva su nombre.</small>' : ''}</div>
  <div class="campo"><span>Tipo</span>${chip(M.PERMITIDOS[c.unidad].filter(t => t !== T.AJE && t !== T.CUE).map(t => [t, t]), 'tipo', 'conTipo')}</div>
  <div class="campo"><span>Caja sugerida (opcional)</span>${chip([['', 'Ninguna'], ...cf().activas.map(k => [k, K(k)])], 'caja', 'conCaja')}</div>
  <div class="campo"><label for="con-m">Monto sugerido (opcional)</label><div class="plata"><input id="con-m" data-con="monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(c.monto)}"></div></div>
  <div class="pie"><p class="error" id="con-e" role="alert"></p><button class="btn" data-a="conGuardar">Guardar concepto</button></div>
  ${c.id ? `<button class="btn rojo" data-a="conEliminar">Eliminar concepto</button>` : ''}</div>`);
  hoja.scrollTop = alto;
}
const regConcepto = c => ({ ...(E.regs.get(c.id) || {}), t: 'cat', id: c.id, unidad: c.unidad, d: c.d, tipo: c.t, caja: c.c || '', monto: c.m || null, borrado: false });

function nuevoConcepto(u, d, tipo) { E.catU = u; E.con = { unidad: u, d, tipo: tipo || (u === 'F1' ? T.TRA : /^P[23]/.test(u) ? T.ADE : T.GAS), caja: '', monto: null }; pintarConcepto(); hoja.scrollTop = 0; }

/* ================= Pintado ================= */
const VISTAS = { inicio: verInicio, movs: verMovs, auto: verAuto, mas: verMas, conceptos: verConceptos, congelados: verCongelados, paqueteria: verPaqueteria, cuentas: verCuentas, revision: verRevision, cajas: verCajas }, DE_MAS = ['conceptos', 'congelados', 'paqueteria', 'cuentas', 'revision', 'cajas'];
function pintar() {
  if (!M.meses(movs(), hoy().slice(0, 7)).includes(E.mes)) E.mes = refHoy().slice(0, 7);
  $('#vista').innerHTML = (E.kv.invitado ? '<p class="franja"><b>Invitado: copia de práctica.</b> Nada de lo que hagas llega a la planilla.</p>' : '') + VISTAS[E.vista]();
  const b = (v, ic, t) => `<button data-a="ir" data-v="${v}"${E.vista === v || (v === 'mas' && DE_MAS.includes(E.vista)) ? ' aria-current="page"' : ''}>${ic}${t}</button>`;
  $('#nav').innerHTML = `<div>${b('inicio', IC.inicio, 'Inicio')}${b('movs', IC.lista, 'Movimientos')}<button class="mas" data-a="nuevo" aria-label="Registrar movimiento">${IC.mas}</button>${b('auto', IC.auto, 'Auto')}${b('mas', IC.otros, 'Más')}</div>`;
}
const hoja = $('#hoja'), carga = $('#carga');
function abrirHoja(html, fija) { hoja.dataset.fija = fija ? 1 : ''; hoja.innerHTML = html; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
hoja.addEventListener('cancel', e => { if (hoja.dataset.fija) e.preventDefault(); });
let alConfirmar = null;
function confirmar(t, txt, boton, fn, rojo) { alConfirmar = fn; abrirHoja(`${cabHoja(t)}<div class="cuerpo"><p>${txt}</p><button class="btn ${rojo ? 'rojo' : ''}" data-a="confirmado">${boton}</button><button class="btn sec2" data-a="cerrar">Cancelar</button></div>`); }

/* ================= Formulario de carga ================= */
const BORRADOR = 'nyd-borrador';
// Android puede cerrar la app al abrir la cámara: el borrador se recupera solo.
function anotarBorrador() { try { E.f ? localStorage.setItem(BORRADOR, JSON.stringify({ t: Date.now(), f: E.f })) : localStorage.removeItem(BORRADOR); } catch {} }
function abrirForm(x = {}) {
  E.f = { unidad: '', detalle: '', otros: false, tipo: '', caja: '', cajaDestino: '', monto: null, fecha: hoy(), resp: E.kv.yo || 'N', obs: '', pers: '', foto: null, mini: '', p2: 0, p4: 0, div: false, partes: [], uds: {}, uniPend: false, emp: '', hasta: '', ...x };
  if (!E.f.id && E.f.unidad === 'N3') fechaAuto();
  if (hoja.open) hoja.close();
  pintarForm(); if (!carga.open) carga.showModal(); carga.scrollTop = 0; anotarBorrador();
}
// El día del auto va de 4:00 a 4:00, como el informe de Uber.
function fechaAuto() { const f = E.f; if (!f.id && f.fecha === hoy() && new Date().getHours() < 4) { f.fecha = M.sumarDias(hoy(), -1); f.noche = true; } }
function elegirDetalle(c) {
  const f = E.f, ult = !c.otros && usoMasReciente(c);
  f.detalle = c.d; f.concepto = c.id; f.flex = !!c.flex; f.uni = !!c.uni; f.esEmp = !!c.emp; f.dir = c.dir || 0; f.emp = ''; f.uds = {}; f.uniPend = false; f.div = false; f.partes = []; f.otros = !!c.otros; f.tipo = c.t; f.pers = '';
  f.caja = ult ? ult.caja : c.c || (f.resp === 'D' ? 'Caja Efectivo D' : 'Caja Efectivo N');
  if (c.m && f.monto == null) f.monto = c.m;
  if (c.flex) { f.p2 = f.unidad === 'N2' ? 1 : 0; f.p4 = f.unidad === 'N4' ? 1 : 0; }
}
const esFlex = f => !f.id && !!f.flex;
function pintarForm() {
  const f = E.f, alto = carga.scrollTop; let h = `<div class="hcab"><h2>${f.id ? 'Editar movimiento' : 'Registrar movimiento'}</h2><button class="x" data-a="cerrarForm" aria-label="Cerrar">${IC.x}</button></div><div class="cuerpo">`;
  if (f.foto && !f.detalle) h += `<div class="puesta">${mini(f)}<span>Foto lista. Ahora elige de qué es.</span></div>`;
  if (!f.unidad) h += `<div class="campo"><span>¿De qué es?</span><div class="unis">${Object.keys(M.UNIDADES).map(u => `<button class="${u}" data-a="fUnidad" data-v="${u}"><span class="cab" style="align-items:center">${IC[u]}</span>${U(u)}</button>`).join('')}</div></div></div>`;
  else {
    h += `<div class="cab"><h2>${U(f.unidad)}</h2><button class="enlace" data-a="fUnidad" data-v="">Cambiar</button></div>`;
    if (!f.detalle) h += `<div class="chips gran">${cat(f.unidad).map(c => `<button data-a="fDetalle" data-v="${esc(c.id)}">${CN(c)}</button>`).join('')}</div></div>`;
    else h += cuerpoForm(f);
  }
  carga.innerHTML = h; carga.scrollTop = alto; anotarBorrador();
}
function cuerpoForm(f) {
  const tra = f.tipo === T.TRA, act = cf().activas, chips = (k, a) => `<div class="chips">${act.concat(f[k] && !act.includes(f[k]) ? [f[k]] : []).map(c => `<button data-a="${a}" data-v="${c}" aria-pressed="${f[k] === c}">${K(c)}</button>`).join('')}</div>`;
  const cab = `<div class="cab"><b style="font-size:18px;line-height:1.25">${DT({ unidad: f.unidad, detalle: f.detalle })}</b><button class="enlace" data-a="fDetalleOtro">Cambiar</button></div>`;
  let h = f.otros ? `<div>${cab}</div><div class="campo"><label for="f-pers">¿Qué fue?</label><input id="f-pers" data-f="pers" maxlength="80" autocomplete="off" placeholder="Ej.: cambio de batería" value="${esc(f.pers)}"><div id="f-sug" class="chips">${sugerencias(f)}</div></div>
    <div class="campo"><span>Tipo</span><div class="chips">${M.PERMITIDOS[f.unidad].filter(t => t !== T.AJE).map(t => `<button data-a="fTipo" data-v="${t}" aria-pressed="${f.tipo === t}">${t}</button>`).join('')}</div>${ayudaTipo(f)}</div>`
    : `<div>${cab}<div class="tipo">${IC.candado}${f.tipo}</div>${f.tipo === T.AJE ? '<small class="gris">No es de ustedes: está en la caja, pero no cuenta como ganancia ni como gasto.</small>' : ''}</div>`;
  if (f.esEmp && !f.id) h += formEmpresa(f);
  if (f.uni && !f.uniPend) h += formUnidades(f);
  else if (f.uni) h += `<p class="nota">Las unidades quedan para después. La app te lo va a recordar. <button class="enlace" data-a="fUniDespues">Anotarlas ahora</button></p>`;
  h += `<div class="campo"><label for="f-monto">Monto${f.div ? ' total' : ''}</label><div class="plata gran"><input id="f-monto" data-f="monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(f.monto)}"></div><small class="gris" id="f-dif">${difEmpresa(f)}</small></div>`;
  if (esFlex(f)) h += `<div class="campo"><span>¿Cuántos paquetes eran de cada negocio?</span>${[['p2', 'N2'], ['p4', 'N4']].map(([k, u]) => paso(U(u), k, f[k], 'fPaq', `<small class="gris num" id="flex-${k}" style="display:block"></small>`)).join('')}</div>`;
  if (f.div) h += `<div class="campo"><span>¿Cuánto en cada caja?</span>${act.map((c, i) => `<div class="parte"><label for="pt-${i}">${K(c)}</label><div class="plata"><input id="pt-${i}" data-parte="${c}" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(f.partes.find(p => p.c === c)?.m)}"></div></div>`).join('')}<p id="f-resta" class="resta">${restaPartes(f)}</p><button class="enlace" data-a="fDividir">Usar una sola caja</button></div>`;
  else h += `<div class="campo"><span>${tra ? 'Sale de' : M.signo(f) > 0 ? '¿Dónde entró el dinero?' : '¿De dónde salió el dinero?'}</span>${chips('caja', 'fCaja')}${tra || esFlex(f) || f.tipo === T.INI ? '' : `<button class="enlace" data-a="fDividir">${M.signo(f) > 0 ? 'Entró en más de una caja' : 'Se pagó con más de una caja'}</button>`}</div>`;
  if (tra) h += `<div class="campo"><span>Entra en</span>${chips('cajaDestino', 'fDestino')}</div>`;
  const pide = M.pideFoto(f);
  h += `<div class="campo"><span>Comprobante</span>${f.foto ? `<div class="puesta">${mini(f)}<button class="enlace" data-a="fQuitarFoto">Quitar foto</button></div>${f.dup ? `<p class="nota">${esc(f.dup)}</p>` : ''}` : botonesFoto('form')}</div>
  <div class="campo"><span>¿Quién lo hizo y cuándo?</span><div class="seg">${['N', 'D'].map(q => `<button data-a="fResp" data-v="${q}" aria-pressed="${f.resp === q}">${P(q)}</button>`).join('')}</div><input type="date" id="f-fecha" data-f="fecha" aria-label="Fecha" value="${f.fecha}" max="${hoy()}">${f.noche ? '<small class="gris">Son menos de las 4:00, así que cuenta para el día anterior. Puedes cambiarla.</small>' : ''}</div>
  <div class="campo"><label for="f-obs">Observaciones (opcional)</label><textarea id="f-obs" data-f="obs" maxlength="300" placeholder="Ej.: corresponde a una factura vencida">${esc(f.obs)}</textarea></div>
  <div class="pie">${pide && !f.foto ? `<p class="chico gris">Sin foto, este gasto lo paga ${P(f.resp)} hasta que la adjunte.</p>` : ''}<p class="error" id="f-error" role="alert"></p><button class="btn" data-a="fGuardar">${pide && !f.foto ? 'Guardar sin foto' : 'Guardar'}</button></div></div>`;
  return h;
}
const paso = (t, k, n, a, extra = '') => `<div class="cab" style="align-items:center"><span>${t}${extra}</span><span class="paso"><button class="x btn sec2" data-a="${a}" data-v="${k}|-1" aria-label="Uno menos de ${t}">−</button><b class="num">${n}</b><button class="x btn sec2" data-a="${a}" data-v="${k}|1" aria-label="Uno más de ${t}">+</button></span></div>`;
// Detalles ya usados en "Otros" de esa unidad, para elegirlos con un toque y no escribirlos distinto.
function sugerencias(f) {
  const x = {}, q = f.pers.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  movs().filter(m => m.unidad === f.unidad && m.id !== f.id).sort((a, b) => b.creado - a.creado).forEach(m => { const t = M.textoOtros(m); if (!t || Object.keys(x).some(k => M.parecido(k, t) === 2)) return; x[t] = 1; });
  return Object.keys(x).filter(t => t !== f.pers.trim() && t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q)).slice(0, q ? 4 : 3).map(t => `<button data-a="fSug" data-v="${esc(t)}">${esc(t)}</button>`).join('');
}
function formUnidades(f) {
  const ps = M.productos(todos(), refHoy()); if (!ps.length) return `<p class="nota">Para llevar el stock, agrega tus productos en Más, ${U('N1')}.</p>`;
  return `<div class="campo"><span>¿Qué se vendió?</span>${ps.map(p => `<div class="parte"><label for="ud-${esc(p.id)}">${esc(p.nombre)}<small class="gris" style="display:block">Quedan ${p.quedan + (f.antes?.[p.id] || 0)}</small></label><span class="paso"><button class="x btn sec2" data-a="fUni" data-v="${esc(p.id)}|-1" aria-label="Uno menos de ${esc(p.nombre)}">−</button><input id="ud-${esc(p.id)}" data-ud="${esc(p.id)}" inputmode="numeric" autocomplete="off" placeholder="0" value="${f.uds[p.id] || ''}"><button class="x btn sec2" data-a="fUni" data-v="${esc(p.id)}|1" aria-label="Uno más de ${esc(p.nombre)}">+</button></span></div>`).join('')}<button class="enlace" data-a="fUniDespues">Completar después</button></div>`;
}
// Si los productos tienen precio, el monto se completa solo hasta que alguien lo escriba a mano.
function montoUnidades() { const f = E.f, ps = M.productos(todos(), refHoy()); if (f.manual || !f.uni) return; const t = ps.reduce((s, p) => s + (f.uds[p.id] || 0) * (p.precio || 0), 0); if (t) { f.monto = t; const i = $('#f-monto'); if (i) i.value = aTexto(t); } }
const restaPartes = f => { const r = (f.monto || 0) - f.partes.reduce((s, p) => s + p.m, 0); return r === 0 && f.monto ? '<b class="entra">Falta repartir $0</b>' : `<b class="sale">${r < 0 ? 'Te pasaste por' : 'Falta repartir'} ${plata(Math.abs(r))}</b>`; };
function itemsEmpresa(f) { const x = M.porCobrar(todos(), refHoy()).find(x => x.emp.id === f.emp); return x ? x.items.filter(i => !f.hasta || i.fecha <= f.hasta) : []; }
const difEmpresa = f => { if (!f.esEmp || !f.emp || f.id) return ''; const e = itemsEmpresa(f).reduce((s, i) => s + i.com, 0), d = (f.monto || 0) - e; return !e ? 'No hay paquetes pendientes de esa empresa hasta esa fecha.' : !f.monto || !d ? `Se esperaban ${plata(e)}.` : `Se esperaban ${plata(e)}: pagó ${plata(Math.abs(d))} ${d < 0 ? 'de menos' : 'de más'}.`; };
function formEmpresa(f) {
  const l = M.porCobrar(todos(), refHoy()); if (!l.length) return '';
  return `<div class="campo"><span>¿Qué empresa pagó?</span><div class="chips">${l.map(x => `<button data-a="fEmp" data-v="${esc(x.emp.id)}" aria-pressed="${f.emp === x.emp.id}">${esc(x.emp.nombre)}</button>`).join('')}</div>${f.emp ? `<label for="f-hasta">Paquetes incluidos hasta el</label><input type="date" id="f-hasta" data-f="hasta" value="${f.hasta}" max="${hoy()}">` : ''}</div>`;
}
// Con "Otros" se puede combinar cualquier tipo: se aclara a quién le toca cuando no es obvio.
function ayudaTipo(f) {
  const neg = M.esNegocio(f.unidad), per = f.unidad === 'P2' ? 'N' : f.unidad === 'P3' ? 'D' : '';
  const t = f.tipo === T.ADE && !per ? `Se le descuenta entero a ${P(f.resp)}, no a ${U(f.unidad)}.` : f.tipo === T.ING && per ? `Es dinero que entra: suma a favor de ${P(per)}.` : f.tipo === T.ING && !neg ? 'Es una devolución: baja los gastos del hogar.' : '';
  return t && `<small class="gris">${t}</small>`;
}
const botonesFoto = d => `<div class="foto"><label class="btn sec2">${IC.foto}Tomar foto<input type="file" id="cam-${d}" accept="image/*" capture="environment" data-foto="${d}"></label><label class="btn sec2">${IC.galeria}Elegir foto<input type="file" id="gal-${d}" accept="image/*,application/pdf" data-foto="${d}"></label></div>`;
function pintarFlex() { const f = E.f; if (!f || !esFlex(f)) return; const [a, b] = M.repartirFlex(f.monto || 0, f.p2, f.p4), x = $('#flex-p2'), y = $('#flex-p4'); if (x) { x.textContent = plata(a); y.textContent = plata(b); } }
let guardandoForm = false;
async function guardarForm() {
  if (guardandoForm) return; const f = E.f, err = t => { $('#f-error').textContent = t; };
  if (f.otros && !f.pers.trim()) { $('#f-pers').focus(); return err('Escribe qué fue, con dos o tres palabras.'); }
  const uds = Object.entries(f.uds || {}).filter(x => x[1] > 0).map(([p, n]) => ({ p, n })), hayPrd = de('prd').length > 0;
  if (f.uni && hayPrd && !f.uniPend && !uds.length) return err('Anota qué se vendió o toca Completar después.');
  const { p2: a2, p4: a4, otros, pers, deBandeja, flex, uni, esEmp, div, uds: _u, antes, noche, manual, ok, dup, ...b } = f, partes = div ? f.partes.filter(x => x.m > 0) : [];
  const base = { ...b, t: 'mov', id: f.id || nid('mov'), detalle: f.detalle + (otros ? ': ' + pers.trim() : ''), obs: f.obs.trim(), monto: f.monto || 0, cajaDestino: f.tipo === T.TRA ? f.cajaDestino : '', partes: partes.length > 1 ? partes : [], caja: partes.length ? partes[0].c : f.caja, unidades: f.uni ? uds : [], uniPend: !!(f.uni && hayPrd && f.uniPend && !uds.length) };
  if (div && partes.reduce((s, x) => s + x.m, 0) !== base.monto) return err('Las cajas no suman el total. ' + $('#f-resta').textContent + '.');
  if (f.tipo !== T.AJE) delete base.dir;
  if (esEmp && f.emp && !f.id) { const it = itemsEmpresa(f); base.paqs = it.map(i => i.id); base.esperado = it.reduce((s, i) => s + i.com, 0); }
  else if (!f.id) { delete base.emp; delete base.hasta; }
  let regs = [base];
  if (esFlex(f)) {
    if (!a2 && !a4) return err('Indica al menos un paquete.');
    const [m2, m4] = M.repartirFlex(base.monto, a2, a4), g = nid('g');
    regs = [['N2', m2, a2], ['N4', m4, a4]].filter(x => x[2]).map(([u, m, n]) => ({ ...base, id: nid('mov'), unidad: u, ...(c => ({ detalle: c.d, concepto: c.id }))(cat(u).find(c => c.flex) || M.CATALOGO[u].find(c => c.flex)), monto: m, paquetes: n, grupo: a2 && a4 ? g : '' }));
  }
  for (const r of regs) { const e = M.validar(r); if (e) return err(e); }
  if (base.fecha > hoy()) return err('La fecha no puede ser futura.');
  // Aviso, igual para los dos, si un gasto personal deja sin dinero propio a quien lo hace.
  const per = base.unidad === 'P2' ? 'N' : base.unidad === 'P3' ? 'D' : base.tipo === T.ADE ? base.resp : '';
  if (per && M.signo(base) < 0 && !f.ok && base.fecha.slice(0, 7) === refHoy().slice(0, 7)) {
    const sin = todos().filter(r => r.id !== base.id), d = M.disponible(sin, refHoy(), cf())[per].usar - base.monto;
    if (d < 0) { f.ok = true; $('#f-error').textContent = `Con esto ${P(per)} queda en ${plata(d)}, que saldrían del dinero de ${P(M.otro(per))}. Si igual corresponde, toca Guardar otra vez.`; $('[data-a=fGuardar]').textContent = 'Guardar igual'; return; }
  }
  guardandoForm = true;
  try {
    if (f.foto) { const x = await BD.leer('fotos', f.foto); if (x?.fh) regs = regs.map(r => ({ ...r, fh: x.fh })); if (x && x.bandeja) { await BD.poner('fotos', { ...x, bandeja: false }); E.bandeja = E.bandeja.filter(y => y.id !== f.foto); } }
    E.f = null; await guardar(regs); anotarBorrador(); carga.close();
    aviso(regs.length > 1 ? 'Guardado y repartido entre los dos negocios' : 'Guardado: ' + plata(M.signo(base) * base.monto, base.tipo !== T.TRA));
    if (E.bandeja.length && f.deBandeja) ticket(E.bandeja[0].id);
  } catch (e) { E.f = E.f || f; err('No se pudo guardar: ' + e.message); }
  finally { guardandoForm = false; }
}
carga.addEventListener('close', () => { E.f = null; anotarBorrador(); });

/* ================= Hojas: detalle, bandeja, ajustes ================= */
async function verMov(id) {
  const m = E.regs.get(id); if (!m) return; const d = (t, v, largo) => v ? `<div class="dato${largo ? ' largo' : ''}"><span>${t}</span><span>${v}</span></div>` : '', neu = m.tipo === T.TRA || m.tipo === T.CUE, cierre = /^(adl|uef|ump)-/.test(m.id);
  const prd = x => esc(E.regs.get(x.p)?.nombre || 'Producto') + ': ' + x.n, dif = m.esperado ? m.monto - m.esperado : 0;
  abrirHoja(`${cabHoja(DT(m))}<div class="cuerpo"><p class="num ${neu ? '' : color(M.signo(m))}" style="font-size:34px;font-weight:700;line-height:1">${neu ? plata(m.monto) : plata(M.signo(m) * m.monto, true)}</p>
  <div>${d('Fecha', diaTxt(m.fecha))}${d('Unidad', U(m.unidad))}${d('Tipo', m.tipo)}${m.partes?.length ? m.partes.map(x => d(K(x.c), plata(x.m))).join('') : m.tipo === T.CUE ? d('A favor de', P(m.favor)) : d(m.tipo === T.TRA ? 'Sale de' : 'Caja', K(m.caja))}${d('Entra en', m.cajaDestino && K(m.cajaDestino))}${d('Lo hizo', P(m.resp))}${m.por && m.por !== m.resp ? d('Lo registró', P(m.por)) : ''}${d('Paquetes', m.paquetes)}${d('Se vendió', (m.unidades || []).map(prd).join(', '))}${m.emp ? d('Empresa', esc(E.regs.get(m.emp)?.nombre)) : ''}${dif ? d('Se esperaban', plata(m.esperado) + (dif < 0 ? ', pagó de menos' : ', pagó de más')) : ''}${d('Observaciones', esc(m.obs), 1)}</div>
  ${m.uniPend ? '<p class="nota">Falta anotar qué se vendió, para que el stock quede al día. Toca Editar.</p>' : ''}
  <div id="foto-grande">${m.foto ? '<p class="gris">Abriendo el comprobante…</p>' : M.pideFoto(m) ? `<p class="nota" style="margin-bottom:10px">Sin foto: lo paga ${P(m.resp)} hasta adjuntarla.</p>${botonesFoto('mov:' + esc(m.id))}` : ''}</div>
  ${cierre ? '<p class="gris">Se creó al cerrar la semana del auto. Para cambiarlo, reabre esa semana en Auto.</p>' : m.pre ? `<p class="gris">Se maneja en Más, Cuentas entre ${P('N')} y ${P('D')}.</p>` : `<button class="btn sec2" data-a="editar" data-v="${esc(id)}">Editar</button><button class="btn rojo" data-a="borrar" data-v="${esc(id)}">Borrar</button>`}</div>`);
  if (!m.foto) return;
  let u = null; try { u = await traerFoto(m.foto); } catch {}
  const c = $('#foto-grande'); if (!c) return;
  if (!u) c.innerHTML = '<p class="gris">El comprobante está en el otro celular o en la planilla. Se ve cuando haya internet.</p>';
  else if (/^data:application\/pdf/.test(u)) { const b = await (await fetch(u)).blob(); c.innerHTML = '<a class="btn sec2" target="_blank" rel="noopener">Abrir el PDF</a>'; c.firstChild.href = URL.createObjectURL(b); }
  else if (/^data:image\//.test(u)) { c.innerHTML = '<img class="grande" alt="Comprobante">'; c.firstChild.src = u; }
}
function verBandeja() {
  abrirHoja(`${cabHoja('Tickets sin registrar')}<div class="cuerpo"><div class="chips">${E.bandeja.map(f => `<button data-a="ticket" data-v="${esc(f.id)}" aria-label="Registrar ticket">${mini(f)}</button>`).join('')}</div><p class="gris chico">Toca uno para registrarlo.</p></div>`);
}
function ticket(id) {
  const f = E.bandeja.find(f => f.id === id); if (!f) return;
  const sf = movs().filter(M.sinRespaldo).sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!sf.length) return abrirForm({ foto: id, mini: f.mini, deBandeja: 1 });
  abrirHoja(`${cabHoja('Ticket de WhatsApp')}<div class="cuerpo">${f.mini === 'pdf' ? mini(f) : `<img class="grande" style="max-height:32dvh;object-fit:contain" src="${esc(f.data)}" alt="Ticket">`}<button class="btn" data-a="ticketNuevo" data-v="${esc(id)}">Registrar como movimiento nuevo</button>
  <div><b>O es la foto de un gasto ya registrado:</b><ul class="filas">${sf.slice(0, 12).map(m => `<li><button class="fila" data-a="ticketA" data-v="${esc(id)}|${esc(m.id)}"><b>${DT(m)}</b><span class="num">${plata(m.monto)}</span><small>${diaTxt(m.fecha)}, lo hizo ${P(m.resp)}</small></button></li>`).join('')}</ul></div>
  <button class="btn rojo" data-a="descartar" data-v="${esc(id)}">Descartar esta foto</button></div>`);
}
async function adjuntar(idMov, f) {
  const m = E.regs.get(idMov); await BD.poner('fotos', { ...(await BD.leer('fotos', f.id)), bandeja: false }); E.bandeja = E.bandeja.filter(x => x.id !== f.id);
  await guardar({ ...m, foto: f.id, mini: f.mini, fh: f.fh || '' }); if (hoja.open) hoja.close(); aviso('Foto adjuntada. El gasto ya cuenta para ' + cf().unidad(m.unidad));
}
const idIni = k => { const i = M.CAJAS.indexOf(k); return 'ini-' + (i < 0 ? k : i); };
function verDia0() {
  const f = E.regs.get('ini-0')?.fecha || hoy();
  if (E.kv.modo === 'prueba') return empezar();
  abrirHoja(`${cabHoja('Saldos del Día 0')}<div class="cuerpo"><p>Cuánto dinero había en cada caja al empezar. No cuenta como ganancia. Deja en blanco las que estaban en cero.</p>
  <div class="campo"><label for="d0-f">Fecha de inicio</label><input type="date" id="d0-f" value="${f}" max="${hoy()}"></div>${cf().activas.map(k => { const r = E.regs.get(idIni(k)); return `<div class="campo"><label for="d0-${idIni(k).slice(4)}">${K(k)}</label><div class="plata"><input id="d0-${idIni(k).slice(4)}" data-plata inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(r?.borrado ? null : r?.monto || null)}"></div></div>`; }).join('')}
  <div class="campo"><label for="d0-obs">Observaciones (opcional)</label><textarea id="d0-obs" maxlength="300">${esc(E.regs.get('ini-0')?.obs)}</textarea></div>
  <div class="pie"><button class="btn" data-a="guardarDia0">Guardar saldos</button></div></div>`);
}
function loQueSigue() {
  const i = (a, t, s) => `<li><button class="fila concepto" data-a="${a}"><b>${t}</b><u>Ir</u><small>${s}</small></button></li>`;
  abrirHoja(`${cabHoja('Saldos guardados')}<div class="cuerpo"><p>Para empezar con todo al día, falta lo que corresponda de esta lista. Puedes hacerlo ahora o después, desde Más.</p><ul class="filas">${i('congelados', 'Contar ' + U('N1'), 'Unidades exactas de cada producto')}${i('paqueteria', 'Lo que deben las empresas de envío', 'Empresa, fecha y monto de cada factura')}${i('cuentas', `Deudas entre ${P('N')} y ${P('D')}`, 'Solo si uno pagó algo común que el otro no le ha devuelto')}${i('nombres', 'Nombres', 'Cómo quieren que se llamen ustedes y los negocios')}</ul><button class="btn sec2" data-a="cerrar">Ahora no</button></div>`);
}
function empezar() {
  abrirHoja(`${cabHoja('Empezar con los datos reales')}<div class="cuerpo"><p>Se borran los datos de ejemplo y todo lo que hayas registrado para probar. Los conceptos que hayas agregado al catálogo se conservan. Después anotas cuánto dinero hay en cada caja.</p>${DEMO ? '<p class="nota">Esta es la versión de muestra: guarda solo en este navegador y no se comparte entre celulares. Para usarla de verdad sigue la guía de instalación.</p>' : '<p class="nota">Si van a usarla en los dos celulares, conecta primero la planilla: los saldos se anotan una sola vez.</p><button class="btn" data-a="conexion">Conectar la planilla</button>'}<button class="btn ${DEMO ? '' : 'sec2'}" data-a="borrarPrueba">Borrar el ejemplo y empezar</button><button class="btn sec2" data-a="reiniciarEjemplo">Volver al ejemplo original</button></div>`);
}
const fechaHora = t => new Date(t).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function verConexion() {
  if (DEMO) return aviso('En la muestra no hay sincronización');
  const c = E.kv.con, p = [...E.regs.values()].filter(r => r.p).length;
  if (E.kv.invitado) return abrirHoja(`${cabHoja('Modo invitado')}<div class="cuerpo"><p>Estás usando una copia de sus datos${E.kv.ultima ? ' del ' + fechaHora(E.kv.ultima) : ''}. Puedes probar lo que quieras: nada se envía a la planilla.</p><button class="btn" data-a="actualizarCopia">Traer una copia nueva</button><p class="chico gris">Descarta lo que hayas probado y baja los datos actuales.</p><button class="btn rojo" data-a="salirInvitado">Salir y borrar la copia</button></div>`);
  abrirHoja(c ? `${cabHoja('Planilla conectada')}<div class="cuerpo"><p>${E.nube === 'mal' ? `<span class="error">${esc(E.error)}</span>` : 'Los dos celulares comparten los mismos datos.'}</p><p class="gris">${E.kv.ultima ? 'Última sincronización: ' + fechaHora(E.kv.ultima) + '. ' : ''}${p ? `Quedan ${p} cambios por enviar.` : 'No queda nada por enviar.'}</p><button class="btn" data-a="sincAhora">Sincronizar ahora</button>${E.kv.planilla ? `<a class="btn sec2" href="${esc(E.kv.planilla)}" target="_blank" rel="noopener">Abrir la planilla</a>` : ''}<button class="btn rojo" data-a="desconectar">Desconectar este celular</button></div>`
    : `${cabHoja('Conectar los celulares')}<div class="cuerpo"><p>Pega el código que da la planilla en el menú <b>N y D</b>, opción <b>Código para conectar los celulares</b>. Cada celular tiene el suyo.</p><div class="campo"><label for="codigo">Código de conexión</label><textarea id="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="NYD1."></textarea></div><p class="error" id="c-error" role="alert"></p><button class="btn" data-a="conectar">Conectar</button></div>`);
}
async function conectar() {
  const err = t => { const e = $('#c-error'); if (e) e.textContent = t; }, b = $('[data-a=conectar]'); let con, deQuien;
  try { const t = $('#codigo').value.replace(/\s/g, ''), x = JSON.parse(atob(t.replace(/^NYD(1|INV)\./, '').replace(/-/g, '+').replace(/_/g, '/'))); if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(x.u) && !window.NYD_PRUEBA || !x.k) throw 0; con = { u: x.u, k: x.k }; deQuien = x.q; } catch { return err('Ese código no es válido. Cópialo entero, desde las letras NYD.'); }
  b.disabled = true; b.textContent = 'Conectando'; err('');
  try {
    const r = await llamar({ a: 'hola' }, con), ejemplo = E.kv.modo === 'prueba', nueva = E.kv.antes !== con.u;
    porConectar = { con, nueva, planilla: r.planilla || '', invitado: !!r.invitado, yo: r.quien || deQuien || '' };
    // Lo propio de este celular: en el ejemplo solo cuentan los cambios al catálogo.
    const propios = [...E.regs.values()].filter(x => ejemplo ? ['cat', 'cfg', 'caja'].includes(x.t) : x.t === 'cat' || !x.borrado);
    if (propios.length && (nueva || ejemplo || r.invitado)) preguntarConexion(propios, ejemplo); else await terminarConexion(ejemplo || !!r.invitado);
  } catch (e) { b.disabled = false; b.textContent = 'Conectar'; err(e.name === 'TypeError' ? 'No se pudo llegar a la planilla. Revisa internet y que la implementación diga "Cualquier usuario".' : e.message); }
}
let porConectar = null;
// Un celular con datos nunca sube nada sin preguntar: podrían ser pruebas o de otra planilla.
function preguntarConexion(l, ejemplo) {
  const n = t => l.filter(x => x.t === t).length, c = (k, uno, varios) => k ? `${k} ${k === 1 ? uno : varios}` : '', que = [c(n('mov'), 'movimiento', 'movimientos'), c(n('arq'), 'arqueo', 'arqueos'), c(n('prd'), 'producto', 'productos'), c(n('emp'), 'empresa', 'empresas'), c(n('cat'), 'cambio en el catálogo', 'cambios en el catálogo')].filter(Boolean).join(', ') || 'algunos ajustes', inv = porConectar.invitado;
  abrirHoja(`${cabHoja('Este celular ya tiene datos')}<div class="cuerpo"><p>Aquí hay guardado: <b>${que}</b>. ${inv ? 'Para entrar como invitado hay que reemplazarlo por la copia de la planilla.' : '¿Qué hacemos con eso?'}</p>
  <button class="btn" data-a="usarPlanilla">${inv ? 'Reemplazar por la copia' : 'Usar solo los datos de la planilla'}</button><p class="chico gris">${inv ? 'Se borra lo de este celular.' : 'Recomendado. Se borra lo de este celular y se baja lo que ya está en la planilla.'}</p>
  ${inv ? '' : '<button class="btn sec2" data-a="sumarCelular">Sumar los de este celular a la planilla</button><p class="chico gris">Solo si son datos reales de ustedes que todavía no están en la planilla.</p>'}
  ${ejemplo || E.kv.invitado ? '' : '<button class="btn sec2" data-a="json">Guardar antes un respaldo</button>'}<button class="btn rojo" data-a="cerrar">Cancelar, no conectar</button></div>`);
}
async function terminarConexion(soloPlanilla) {
  const x = porConectar; if (!x) return; porConectar = null; hoja.querySelectorAll('button').forEach(b => { b.disabled = true; });
  if (soloPlanilla) await vaciarTodo(true);
  else {
    const l = todos().map(r => ({ ...r, p: 1 })); await BD.poner('regs', l); l.forEach(r => E.regs.set(r.id, r));
    if (x.nueva) await BD.poner('fotos', (await BD.todos('fotos')).filter(f => f.subida).map(f => ({ ...f, subida: false })));
  }
  await setKV({ ...(x.yo ? { yo: x.yo } : {}), con: x.con, antes: x.con.u, invitado: x.invitado, modo: 'real', rev: 0, planilla: x.planilla }); ubicar(); pintar(); await sincronizar(true); hoja.close(); E.vista = 'inicio'; pintar(); scrollTo(0, 0);
  aviso(E.nube !== 'ok' ? 'Conectado, falta terminar de sincronizar' : x.invitado ? 'Copia de práctica lista' : 'Celular conectado');
  if (!x.invitado && E.nube === 'ok' && !movs().some(m => m.tipo === T.INI)) verDia0();
}
async function olvidarCopia() { await vaciarTodo(true); await setKV({ con: null, antes: '', invitado: false, planilla: '', modo: '' }); await cargarPrueba().catch(() => setKV({ modo: 'real' })); ubicar(); E.vista = 'inicio'; nube('off'); pintar(); }
// Si N anuló el código, la copia se borra la próxima vez que se abre la app con internet.
const accesoAnulado = () => abrirHoja(`${cabHoja('Este celular fue desconectado')}<div class="cuerpo"><p>Desde la planilla se anuló su código, por ejemplo porque lo dieron por perdido. La copia de los datos se borró de aquí.</p><p>Si es un error, pidan un código nuevo en la planilla: los datos vuelven a bajar completos.</p><button class="btn sec2" data-a="cerrar">Entendido</button></div>`);
async function revisarInvitado() { try { await llamar({ a: 'hola' }); } catch (e) { if (e.clave) { await olvidarCopia(); abrirHoja(`${cabHoja('El acceso de invitado terminó')}<div class="cuerpo"><p>Anularon el código. La copia de los datos se borró de este celular.</p><button class="btn sec2" data-a="cerrar">Entendido</button></div>`); } } }
/* ================= Congelados: stock por producto ================= */
function verCongelados() {
  const l = M.productos(todos(), refHoy());
  return `${cabMas(U('N1') + ': stock')}<section class="sec">${l.length ? `<ul class="filas">${l.map(p => `<li><button class="fila" data-a="prd" data-v="${esc(p.id)}"><b>${esc(p.nombre)}</b><span class="num ${p.alerta ? 'sale' : ''}">${uno(p.quedan, 'unidad', 'unidades')}</span><small>${p.alerta ? '<b class="sale">Hay que producir.</b> ' : ''}Avisa al llegar a ${p.critico}. ${p.vendidas ? `Vendidas en 4 semanas: ${p.vendidas}.` : 'Sin ventas en 4 semanas.'}</small></button></li>`).join('')}</ul>` : '<p>Agrega cada producto con las unidades exactas que hay hoy. Después, cada venta las va restando y la app avisa cuándo producir.</p>'}
  <button class="btn" style="margin-top:16px" data-a="prdForm" data-v="">${IC.mas}Agregar producto</button></section>`;
}
function verPrd(id) {
  const p = M.productos(todos(), refHoy()).find(p => p.id === id); if (!p) return;
  const h = [...de('lot').filter(l => l.prd === id).map(l => ({ f: l.fecha, c: l.creado, id: l.id, t: { lote: 'Lote producido', salida: 'Salida sin venta', conteo: 'Conteo real' }[l.clase], n: l.clase === 'lote' ? '+' + l.cant : l.clase === 'salida' ? '−' + l.cant : 'Hay ' + l.cant, nota: l.nota })),
    ...movs().filter(m => m.unidades?.some(u => u.p === id)).map(m => ({ f: m.fecha, c: m.creado, t: 'Venta', n: '−' + m.unidades.find(u => u.p === id).n }))].sort((a, b) => b.f.localeCompare(a.f) || b.c - a.c).slice(0, 12);
  abrirHoja(`${cabHoja(esc(p.nombre))}<div class="cuerpo"><div><p class="num ${p.alerta ? 'sale' : ''}" style="font-size:34px;font-weight:700;line-height:1">Quedan ${p.quedan}</p><p class="gris" style="margin-top:8px">${p.alerta ? 'Llegó al stock crítico: hay que producir. ' : ''}Avisa al llegar a ${p.critico}.${p.dias !== null ? ` Al ritmo actual alcanza para ${uno(p.dias, 'día', 'días')}.` : ''}</p></div>
  <button class="btn" data-a="lote" data-v="${esc(id)}|lote">Agregar un lote producido</button><div class="foto"><button class="btn sec2" data-a="lote" data-v="${esc(id)}|conteo">Corregir con un conteo</button><button class="btn sec2" data-a="lote" data-v="${esc(id)}|salida">Salió sin venderse</button></div>
  <div><b>Últimos cambios</b><ul class="filas">${h.map(x => `<li><div class="fila"><span>${x.t}<small style="display:block">${diaTxt(x.f)}${x.nota ? '. ' + esc(x.nota) : ''}</small></span><span class="num">${x.n}</span>${x.id ? `<button class="enlace" style="grid-column:1/-1;min-height:32px;font-size:14px" data-a="loteBorrar" data-v="${esc(x.id)}">Borrar</button>` : ''}</div></li>`).join('') || '<li class="gris" style="padding:10px 0">Todavía no hay cambios.</li>'}</ul></div>
  <button class="btn sec2" data-a="prdForm" data-v="${esc(id)}">Nombre, precio y stock crítico</button></div>`);
}
const num = (id, t, v, ay = '') => `<div class="campo"><label for="${id}">${t}</label>${ay ? `<small class="gris">${ay}</small>` : ''}<input id="${id}" inputmode="numeric" autocomplete="off" value="${esc(v ?? '')}"></div>`;
const pla = (id, t, v, ay = '') => `<div class="campo"><label for="${id}">${t}</label>${ay ? `<small class="gris">${ay}</small>` : ''}<div class="plata"><input id="${id}" data-plata inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(v)}"></div></div>`;
const tex = (id, t, v, max, ay = '', ph = '') => `<div class="campo"><label for="${id}">${t}</label>${ay ? `<small class="gris">${ay}</small>` : ''}<input id="${id}" maxlength="${max}" autocomplete="off" placeholder="${ph}" value="${esc(v)}"></div>`;
const piso = (a, v, t) => `<div class="pie"><p class="error" id="h-e" role="alert"></p><button class="btn" data-a="${a}" data-v="${esc(v)}">${t}</button></div>`;
const falla = t => { $('#h-e').textContent = t; }, val = id => $('#' + id).value.trim(), ent = id => /^\d{1,7}$/.test(val(id)) ? +val(id) : null;
// Botones de una sola opción dentro de una hoja: la elección se lee al guardar.
const opc = (id, t, l, v) => `<div class="campo"><span>${t}</span><div class="chips" id="${id}">${l.map(([k, n]) => `<button data-a="opc" data-v="${esc(k)}" aria-pressed="${k === v}">${n}</button>`).join('')}</div></div>`;
const elegida = id => $(`#${id} [aria-pressed=true]`)?.dataset.v || '';
function formPrd(id) {
  const p = E.regs.get(id) || {}, s = id && M.productos(todos(), refHoy()).find(x => x.id === id);
  abrirHoja(`${cabHoja(id ? 'Editar producto' : 'Agregar producto')}<div class="cuerpo">${tex('s-n', 'Nombre del producto', p.nombre, 40)}${id ? '' : num('s-c', 'Unidades que hay hoy', '', 'Cuéntalas una por una.')}${num('s-k', 'Stock crítico', p.critico, 'La app avisa cuando queden estas unidades o menos.' + (s?.sugerido ? ` Por las ventas recientes, serían unas ${s.sugerido} para cubrir 4 días.` : ' Una buena base: lo que se vende en 4 días.'))}${pla('s-p', 'Precio por unidad (opcional)', p.precio, 'Si lo pones, el monto de la venta se completa solo.')}${piso('prdGuardar', id, 'Guardar producto')}${id ? `<button class="btn rojo" data-a="prdBorrar" data-v="${esc(id)}">Quitar producto</button>` : ''}</div>`);
}
function formLote(v) {
  const [id, c] = v.split('|'), p = E.regs.get(id), t = { lote: ['Lote producido', 'Unidades producidas'], salida: ['Salió sin venderse', 'Unidades que salieron'], conteo: ['Corregir con un conteo', 'Unidades que hay de verdad'] }[c];
  abrirHoja(`${cabHoja(t[0])}<div class="cuerpo"><p><b>${esc(p.nombre)}</b></p>${num('l-n', t[1], '', c === 'conteo' ? 'Reemplaza el número de la app por el que contaste.' : '')}<div class="campo"><label for="l-f">Fecha</label><input type="date" id="l-f" value="${refHoy()}" max="${hoy()}"></div>${tex('l-t', c === 'salida' ? 'Motivo' : 'Nota (opcional)', '', 80, '', c === 'salida' ? 'Ej.: consumo en casa, se dañó, muestra' : '')}${piso('loteGuardar', v, 'Guardar')}</div>`);
}

/* ================= Local Paquetería (en prueba) ================= */
const tarifa = e => !e.valor ? 'Tarifa por definir' : e.modo === 'pct' ? `${String(e.valor / 100).replace('.', ',')} % del envío` : `${plata(e.valor)} por paquete`;
function verPaqueteria() {
  const l = M.porCobrar(todos(), refHoy()), tot = l.reduce((s, x) => s + x.total, 0), aj = M.calcular(movs(), refHoy().slice(0, 7)).ajeno;
  return `${cabMas(U('N4') + ': empresas')}<p class="alerta" style="display:block"><b>En prueba.</b> Falta confirmar cómo paga cada empresa. Lo que veas aquí se puede ajustar.</p>
  <section class="sec">${l.length ? `<button class="btn" data-a="paqDia" data-v="${refHoy()}">Anotar los paquetes del día</button>` : '<p>Agrega las empresas de envío con lo que paga cada una. Después se anotan los paquetes de cada día y la app lleva la cuenta de lo que deben.</p>'}
  <ul class="filas" style="margin-top:14px">${l.map(x => `<li><button class="fila" data-a="emp" data-v="${esc(x.emp.id)}"><b>${esc(x.emp.nombre)}</b><span class="num">${plata(x.total)}</span><small>${tarifa(x.emp)}, a ${uno(x.emp.dias, 'día', 'días')}. ${x.vence ? x.atrasada ? `<b class="sale">Debía pagar el ${diaTxt(x.vence)}.</b>` : `Paga alrededor del ${diaTxt(x.vence)}.` : 'Nada pendiente.'}</small></button></li>`).join('')}</ul>
  ${l.length ? `<div class="fila tot"><b>Por cobrar</b><span class="num">${plata(tot)}</span><small>Todavía no suma al saldo de nadie. Cuenta como ingreso cuando la empresa paga.</small></div>` : ''}${aj ? `<div class="fila"><b>Dinero de empresas en sus cajas</b><span class="num">${plata(aj)}</span><small>No es de ustedes: hay que entregarlo.</small></div>` : ''}
  <button class="btn sec2" style="margin-top:16px" data-a="empForm" data-v="">${IC.mas}Agregar empresa</button><label class="btn sec2 archivo" style="margin-top:8px">Cargar una lista de empresas<input type="file" data-restaurar accept=".json,application/json"></label></section>`;
}
function verEmp(id) {
  const x = M.porCobrar(todos(), refHoy()).find(x => x.emp.id === id); if (!x) return; const e = x.emp;
  const pag = movs().filter(m => m.emp === id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6);
  abrirHoja(`${cabHoja(esc(e.nombre))}<div class="cuerpo"><div><p class="gris">Debe</p><p class="num" style="font-size:34px;font-weight:700;line-height:1.1">${plata(x.total)}</p><p class="gris">${tarifa(e)}, a ${uno(e.dias, 'día', 'días')}.</p></div>${x.items.length ? `<button class="btn" data-a="empPago" data-v="${esc(id)}">Registrar que pagó</button>` : ''}
  <div><b>Sin pagar</b><ul class="filas">${x.items.map(i => `<li><button class="fila" data-a="${i.fac ? 'facBorrar' : 'paqDia'}" data-v="${i.fac ? esc(i.id) : i.fecha}"><span>${i.fac ? 'Factura' + (i.nota ? ': ' + esc(i.nota) : '') : uno(i.n, 'paquete', 'paquetes')}<small style="display:block">${diaTxt(i.fecha)}${i.vence ? ', vence el ' + diaTxt(i.vence) : ''}</small></span><span class="num">${i.com ? plata(i.com) : 'Por definir'}</span></button></li>`).join('') || '<li class="gris" style="padding:10px 0">Nada pendiente.</li>'}</ul></div>
  ${pag.length ? `<div><b>Últimos pagos</b><ul class="filas">${pag.map(m => { const d = m.esperado ? m.monto - m.esperado : 0; return `<li><button class="fila" data-a="ver" data-v="${esc(m.id)}"><span>${diaTxt(m.fecha)}</span><span class="num">${plata(m.monto)}</span>${d ? `<small class="${d < 0 ? 'sale' : ''}">${d < 0 ? 'Pagó de menos: ' : 'Pagó de más: '}${plata(Math.abs(d))}</small>` : ''}</button></li>`; }).join('')}</ul></div>` : ''}
  <button class="btn sec2" data-a="facForm" data-v="${esc(id)}">Agregar una factura anterior sin cobrar</button><button class="btn sec2" data-a="empForm" data-v="${esc(id)}">Editar la empresa</button></div>`);
}
function formEmp(id) {
  const e = E.regs.get(id) || { modo: 'pct', dias: 30, caja: 'Banco Santander N' }, pend = id && M.porCobrar(todos(), refHoy()).find(x => x.emp.id === id)?.items.filter(i => !i.fac).length;
  abrirHoja(`${cabHoja(id ? 'Editar empresa' : 'Agregar empresa')}<div class="cuerpo">${tex('e-n', 'Nombre', e.nombre, 40)}${opc('e-m', '¿Cómo paga?', [['pct', 'Porcentaje del envío'], ['paq', 'Monto por paquete']], e.modo)}
  <div class="campo"><label for="e-v">¿Cuánto? (porcentaje o pesos)</label><small class="gris">Ej.: 25 si es el 25 %, o 330 si son $330 por paquete. Déjalo vacío si no se sabe.</small><input id="e-v" inputmode="decimal" autocomplete="off" value="${e.valor ? aTexto(e.valor) : ''}"></div>
  ${num('e-d', 'Días que tarda en pagar', e.dias)}${opc('e-c', '¿A qué caja paga?', cf().activas.map(k => [k, K(k)]), e.caja)}
  ${pend ? `<label class="marca"><input type="checkbox" id="e-r"${e.valor ? '' : ' checked'}><span>Aplicar la tarifa también a lo que falta cobrar<small>${uno(pend, 'día anotado', 'días anotados')}. Sin marcar, rige desde ahora.</small></span></label>` : ''}${piso('empGuardar', id, 'Guardar empresa')}${id ? `<button class="btn rojo" data-a="empBorrar" data-v="${esc(id)}">Quitar empresa</button>` : ''}</div>`);
}
const paqDe = (e, f) => E.regs.get(`paq-${e}-${f}`);
function formPaqDia(f) {
  const l = M.porCobrar(todos(), refHoy()), pagos = new Set(movs().flatMap(m => m.paqs || []));
  // Un día puede venir cargado con otro identificador (datos de ejemplo): se respeta el que exista.
  const reg = e => paqDe(e.id, f) && !paqDe(e.id, f).borrado ? paqDe(e.id, f) : de('paq').find(p => p.emp === e.id && p.fecha === f && !p.fac);
  abrirHoja(`${cabHoja('Paquetes del día')}<div class="cuerpo"><div class="campo"><label for="p-f">Día</label><input type="date" id="p-f" data-paqf value="${f}" max="${hoy()}"></div>${l.map(({ emp: e }, i) => { const r = reg(e), pago = r && pagos.has(r.id);
    return `<fieldset class="emp" data-emp="${esc(e.id)}" data-reg="${esc(r?.id || '')}"${pago ? ' disabled' : ''}><legend>${esc(e.nombre)}</legend><div class="par"><div class="campo"><label for="pn-${i}">Paquetes</label><input id="pn-${i}" data-n inputmode="numeric" autocomplete="off" placeholder="0" value="${r?.n || ''}"></div>${e.modo === 'pct' ? `<div class="campo"><label for="pp-${i}">Total de envíos</label><div class="plata"><input id="pp-${i}" data-flete data-plata inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(r?.flete || null)}"></div></div>` : ''}</div><small class="gris" data-com>${pago ? 'Ya está cobrado.' : r ? 'Comisión: ' + plata(r.com) : tarifa(e)}</small></fieldset>`; }).join('')}${piso('paqGuardar', '', 'Guardar los paquetes')}</div>`);
}
function formFac(id) {
  const e = E.regs.get(id);
  abrirHoja(`${cabHoja('Factura anterior sin cobrar')}<div class="cuerpo"><p>Para lo que <b>${esc(e.nombre)}</b> ya debía antes de usar la app.</p>${pla('fa-m', 'Monto', null)}<div class="campo"><label for="fa-f">Fecha de la factura</label><input type="date" id="fa-f" value="${refHoy()}" max="${hoy()}"></div><div class="campo"><label for="fa-v">Fecha en que debería pagar</label><input type="date" id="fa-v" value="${M.sumarDias(refHoy(), e.dias || 30)}"></div>${tex('fa-n', 'Período (opcional)', '', 60, '', 'Ej.: envíos de noviembre')}${piso('facGuardar', id, 'Guardar factura')}</div>`);
}

/* ================= Cuentas entre N y D ================= */
function verCuentas() {
  const R = todos(), d = M.disponible(R, refHoy(), cf()), yo = E.kv.yo, l = M.prestamos(R), f = (t, v, c = '') => `<div class="fila ${c}"><b>${t}</b><span class="num">${v}</span></div>`;
  const deudor = ['N', 'D'].find(q => d[q].saldo < 0 && d[M.otro(q)].saldo > 0), ya = deudor && l.some(x => x.p.estado === 'propuesto');
  const tarj = x => { const p = x.p, aj = p.clase === 'ajuste', o = M.otro(p.de), lin = aj ? `Ajuste a favor de ${P(p.de)}` : `${P(p.de)} le presta a ${P(o)}`;
    const est = p.estado === 'propuesto' ? (p.propuso === yo ? `<p class="gris">Esperando que ${P(M.otro(yo))} lo acepte en su celular. Todavía no cambia nada.</p><button class="btn rojo" data-a="preCancelar" data-v="${esc(p.id)}">Retirar la propuesta</button>`
      : `<p>Si aceptas, ${plata(p.monto)} pasan del saldo de ${P(aj ? o : p.de)} al de ${P(aj ? p.de : o)}.</p><div class="foto"><button class="btn sec2" data-a="preNo" data-v="${esc(p.id)}">No acepto</button><button class="btn" data-a="preSi" data-v="${esc(p.id)}">Acepto</button></div>`)
      : p.estado === 'rechazado' ? '<p class="gris">No fue aceptado. No cambió nada.</p>' : aj ? `<p class="gris">Aceptado el ${diaTxt(p.aceptado)}.</p>`
      : `${f('Falta devolver', plata(x.debe), 'tot')}<p class="gris">Devuelto ${plata(x.pagado)} de ${plata(p.monto)}${p.cuota ? `, en cuotas de ${plata(p.cuota)}` : ''}.</p>${x.debe ? yo === o ? `<button class="btn" data-a="cuotaForm" data-v="${esc(p.id)}">Registrar una cuota</button>` : `<p class="gris">Las cuotas las registra ${P(o)} en su celular.</p>` : '<p class="nota ok">Préstamo pagado.</p>'}${x.cuotas.map(m => `<div class="fila"><span>Cuota del ${diaTxt(m.fecha)}</span><span class="num">${plata(m.monto)}</span>${m.por === yo ? `<button class="enlace" style="min-height:32px;font-size:14px" data-a="cuotaBorrar" data-v="${esc(m.id)}">Borrar</button>` : ''}</div>`).join('')}`;
    return `<li class="tarj"><div class="cab"><b>${lin}</b><b class="num">${plata(p.monto)}</b></div><p class="gris">${esc(p.motivo[0].toUpperCase() + p.motivo.slice(1))}. ${diaTxt(p.fecha)}.</p>${est}</li>`; };
  return `${cabMas(`Cuentas entre ${P('N')} y ${P('D')}`)}<section class="sec"><h2>Cuánto puede usar cada uno</h2>${['N', 'D'].map(q => `<div class="tarj">${f(P(q) + ': saldo', plata(d[q].saldo))}${f('Reservado para la casa', d[q].casa ? '− ' + plata(d[q].casa) : plata(0))}${d[q].cuota ? f('Cuota del préstamo', '− ' + plata(d[q].cuota)) : ''}${f('Puede usar', plata(d[q].usar), 'tot')}</div>`).join('')}
  <p class="chico gris">La reserva es la mitad de lo que falta pagar de la casa este mes, igual para los dos. ${d.estimado ? 'Se calcula con lo que gastaron el mes pasado' : 'Se calcula con el total que fijaron'}: ${plata(d.hogarMes)}. <button class="enlace" data-a="ajCasa">Cambiar</button></p></section>
  <section class="sec"><h2>Préstamos y ajustes</h2>${deudor && !ya ? `<p class="nota" style="margin-bottom:12px">${P(deudor)} usó ${plata(-d[deudor].saldo)} que son de ${P(M.otro(deudor))}. Se descuenta solo de sus próximas ganancias. Si prefieren acordar cuotas, <button class="enlace" data-a="preForm" data-v="saldo">conviértanlo en préstamo</button>.</p>` : ''}
  <ul>${l.map(tarj).join('') || '<li class="gris">Todavía no hay ninguno.</li>'}</ul>
  <button class="btn" style="margin-top:14px" data-a="preForm" data-v="prestamo">Proponer un préstamo</button><button class="btn sec2" style="margin-top:8px" data-a="preForm" data-v="ajuste">Proponer un ajuste por algo anterior a la app</button><p class="chico gris" style="margin-top:12px">Un préstamo solo vale cuando el otro lo acepta desde su celular. Nunca se crea solo.</p></section>`;
}
function formPre(v) {
  const aj = v === 'ajuste', R = todos(), d = M.disponible(R, refHoy(), cf()), deu = v === 'saldo' && ['N', 'D'].find(q => d[q].saldo < 0);
  abrirHoja(`${cabHoja(aj ? 'Proponer un ajuste' : 'Proponer un préstamo')}<div class="cuerpo"><p>${aj ? 'Para algo anterior a la app: por ejemplo, uno pagó un gasto común y el otro todavía le debe su mitad.' : 'El dinero pasa del saldo de quien presta al de quien recibe. Cuando quien recibe lo gaste, lo registra como gasto personal.'}</p>
  ${opc('r-q', aj ? '¿A favor de quién?' : '¿Quién presta?', [['N', P('N')], ['D', P('D')]], deu ? M.otro(deu) : '')}${pla('r-m', 'Monto', deu ? -d[deu].saldo : null)}${aj ? '' : pla('r-c', 'Cuota por mes (opcional)', null, 'Se reserva cada mes hasta terminar de devolverlo.')}${tex('r-t', aj ? 'Explicación' : 'Motivo', deu ? 'saldo negativo de ' + MESES[refHoy().slice(5, 7) - 1] : '', 80, 'Obligatorio: el otro lo va a leer antes de aceptar.')}${piso('preGuardar', aj ? 'ajuste' : 'prestamo', 'Enviar la propuesta')}</div>`);
}
function formCuota(id) { const x = M.prestamos(todos()).find(x => x.p.id === id); abrirHoja(`${cabHoja('Registrar una cuota')}<div class="cuerpo"><p>Pasa de tu saldo al de ${P(x.p.de)}. Falta devolver ${plata(x.debe)}.</p>${pla('q-m', 'Monto', Math.min(x.p.cuota || x.debe, x.debe))}${piso('cuotaGuardar', id, 'Registrar la cuota')}</div>`); }

/* ================= Revisión semanal ================= */
function verRevision() {
  const yo = E.kv.yo, o = P(M.otro(yo)), r = M.revision(todos(), yo, refHoy(), cf()), sin = r.pendientes.filter(x => !x.dudas.length);
  const hilo = x => (x.v?.hilo || []).map(h => `<p class="dicho"><b>${P(h.q)}:</b> ${esc(h.x)}</p>`).join(''), dud = x => x.dudas.length ? `<p class="dudas">${x.dudas.map(esc).join('. ')}.</p>` : '';
  const cj = (x, bot) => `<li class="rev">${filaMov(x.m)}<div class="revp">${dud(x)}${hilo(x)}${bot}</div></li>`, id = x => esc(x.m.id), dos = x => `<div class="foto"><button class="btn sec2" data-a="consultar" data-v="${id(x)}">Consultar</button><button class="btn sec2" data-a="revisado" data-v="${id(x)}">Revisado</button></div>`;
  const sec = (t, l, fn, ay = '') => l.length ? `<section class="sec" style="padding-inline:0"><h2 style="padding:0 16px">${t}</h2>${ay ? `<p class="chico gris" style="padding:0 16px 10px">${ay}</p>` : ''}<ul>${l.map(x => cj(x, fn(x))).join('')}</ul></section>` : '';
  return `${cabMas('Revisión semanal')}<section class="sec"><p>Cada uno mira los gastos del otro, una vez por semana. No cambia ningún saldo: sirve para detectar errores y conversarlos a tiempo.</p></section>
  ${sec(`${o} te consulta`, r.preguntas, x => `<button class="btn" data-a="consultar" data-v="${id(x)}">Responder</button>`)}${sec(`${o} te respondió`, r.respondidas, dos)}
  ${sec(`Gastos de ${o}`, r.pendientes, dos, 'Últimas 5 semanas. Primero los que conviene mirar con más atención.')}${sin.length > 1 ? `<section class="sec"><button class="btn sec2" data-a="revisadoTodos">Marcar revisados los ${sin.length} sin observaciones</button></section>` : ''}
  ${sec('Esperando respuesta', r.enviadas, () => '')}${r.pendientes.length + r.preguntas.length + r.respondidas.length + r.enviadas.length ? '' : `<p class="sec gris">No queda nada por revisar.</p>`}
  <section class="sec"><p class="chico gris">Se marcan como monto alto los gastos desde ${plata(cf().g.montoAlto || 10000000)}. <button class="enlace" data-a="ajAlto">Cambiar</button></p></section>`;
}
function formConsulta(id) { const m = E.regs.get(id), v = E.regs.get('rev-' + id), mio = m.resp === E.kv.yo; abrirHoja(`${cabHoja(mio ? 'Responder' : 'Consultar')}<div class="cuerpo"><p><b>${DT(m)}</b>, ${plata(m.monto)}, ${diaTxt(m.fecha)}</p>${(v?.estado === 'consulta' ? v.hilo : []).map(h => `<p class="dicho"><b>${P(h.q)}:</b> ${esc(h.x)}</p>`).join('')}<div class="campo"><label for="v-t">${mio ? 'Tu respuesta' : 'Tu pregunta'}</label><textarea id="v-t" maxlength="300" placeholder="${mio ? '' : 'Ej.: ¿qué fue este gasto?'}"></textarea></div>${piso('consultaGuardar', id, 'Enviar')}</div>`); }

/* ================= Nombres, cajas y ajustes ================= */
const guardarCfg = o => guardar({ ...(E.regs.get('cfg') || {}), t: 'cfg', id: 'cfg', borrado: false, ...o });
function verNombres() {
  const g = cf().g, u = g.u || {}, c = (id, t, v, ph) => `<div class="campo"><label for="${id}">${t}</label><input id="${id}" maxlength="24" autocomplete="off" placeholder="${esc(ph)}" value="${esc(v)}"></div>`;
  abrirHoja(`${cabHoja('Nombres')}<div class="cuerpo"><p>Cambian en los dos celulares y en la planilla, también en lo ya registrado. Vacío vuelve al nombre original.</p><h2>Ustedes</h2>${c('n-N', 'N', g.N, 'N')}${c('n-D', 'D', g.D, 'D')}<h2>Negocios y casa</h2>${[...M.NEGOCIOS, 'P1'].map(k => c('n-' + k, M.UNIDADES[k], u[k], M.UNIDADES[k])).join('')}${piso('nombresGuardar', '', 'Guardar nombres')}</div>`);
}
const regCaja = k => E.regs.get('caja-' + (M.CAJAS.includes(k) ? M.CAJAS.indexOf(k) : k)) || { t: 'caja', id: 'caja-' + M.CAJAS.indexOf(k), caja: k, nombre: '' };
const saldosCajas = () => M.calcular(movs(), '9999-12').cajas;
function verCajas() {
  const s = saldosCajas(), fila = k => `<li><button class="fila" data-a="cajaForm" data-v="${esc(k)}"><b>${K(k)}</b><span class="num">${plata(s[k] || 0)}</span><small>${[k === cf().autoEf ? 'Efectivo del auto' : '', k === cf().autoMp ? 'Tarjeta del auto' : '', cf().archivadas.includes(k) ? 'Archivada' : ''].filter(Boolean).join('. ')}</small></button></li>`;
  return `${cabMas('Cajas')}<section class="sec"><p>Toca una para cambiarle el nombre o archivarla.</p><ul class="filas">${cf().claves.map(fila).join('')}</ul><button class="btn" style="margin-top:16px" data-a="cajaForm" data-v="">${IC.mas}Agregar caja</button></section>`;
}
function formCaja(k) {
  const arch = k && cf().archivadas.includes(k), s = k ? saldosCajas()[k] || 0 : 0;
  abrirHoja(`${cabHoja(k ? 'Editar caja' : 'Agregar caja')}<div class="cuerpo">${tex('k-n', 'Nombre', k ? cf().caja(k) : '', 40, k ? 'El cambio se ve también en lo ya registrado.' : 'Ej.: Banco Galicia, Efectivo del local')}${k ? '' : pla('k-s', 'Dinero que hay hoy (opcional)', null, 'No cuenta como ganancia.')}${piso('cajaGuardar', k, 'Guardar caja')}
  ${k ? arch ? `<button class="btn sec2" data-a="cajaArch" data-v="${esc(k)}">Volver a usarla</button>` : `<button class="btn rojo" data-a="cajaArch" data-v="${esc(k)}">Archivar caja</button><p class="chico gris">Deja de aparecer al registrar. ${s ? `Para archivarla tiene que estar en cero: hoy tiene ${plata(s)}.` : 'Lo anterior se conserva.'}</p>` : ''}</div>`);
}
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function formAuto() {
  const g = cf(), act = g.activas.map(k => [k, K(k)]), dia = new Date(M.semanaDe(M.sumarDias(hoy(), 7), g.reglas).ini + 'T00:00:00Z').getUTCDay();
  abrirHoja(`${cabHoja('Semana del auto')}<div class="cuerpo">${opc('w-d', '¿Qué día empieza?', DIAS.map((d, i) => [String(i), d]).slice(1).concat([['0', 'domingo']]), String(dia))}<p class="chico gris">El informe de Uber va de lunes a lunes, así que lo más simple es dejar lunes. Si lo cambian, rige desde el próximo día elegido y la semana actual queda más corta. Las anteriores no cambian.</p>${opc('w-e', 'Caja del efectivo del auto', act, g.autoEf)}${opc('w-m', 'Caja de los cobros con tarjeta', act, g.autoMp)}${piso('autoGuardar', '', 'Guardar')}</div>`);
}
function formCasa() { const d = M.disponible(todos(), refHoy(), cf()); abrirHoja(`${cabHoja('Gastos de la casa')}<div class="cuerpo"><p>Cuánto suman en un mes normal el alquiler, los servicios y la comida. La app reserva la mitad a cada uno, hasta que se paguen.</p>${pla('h-m', 'Total por mes', cf().g.hogarMes ?? null, `Vacío: usa lo que gastaron el mes pasado${d.estimado ? ` (${plata(d.hogarMes)})` : ''}.`)}${piso('casaGuardar', '', 'Guardar')}</div>`); }
function formAlto() { abrirHoja(`${cabHoja('Monto alto')}<div class="cuerpo">${pla('a-m', 'Señalar los gastos desde', cf().g.montoAlto || 10000000)}${piso('altoGuardar', '', 'Guardar')}</div>`); }
// "Otros" que se repite: los iguales se cuentan solos, los parecidos se preguntan.
function verRepetido(id) {
  const g = M.repetidos(todos()).find(g => g.id === id); if (!g) return; const ig = g.items.filter(x => x.igual), pa = g.items.filter(x => !x.igual);
  abrirHoja(`${cabHoja('¿Crear un concepto?')}<div class="cuerpo"><p>En ${U(g.unidad)}, “<b>${esc(g.items[0].x)}</b>” ${ig.length === 1 ? 'se registró 1 vez' : `se registró ${ig.length} veces`} en Otros. Con un concepto propio queda a un toque y se puede seguir cuánto cuesta.</p>
  ${pa.length ? `<div><b>¿Estos son lo mismo?</b>${pa.map(x => `<label class="marca"><input type="checkbox" checked data-pa="${esc(x.m.id)}"><span>${esc(x.x)}<small>${diaTxt(x.m.fecha)}</small></span><span class="num">${plata(x.m.monto)}</span></label>`).join('')}</div>` : ''}
  <button class="btn" data-a="repCrear" data-v="${esc(id)}">Crear el concepto</button><button class="btn sec2" data-a="repNo" data-v="${esc(id)}">No, dejarlo en Otros</button><p class="chico gris">Lo ya registrado no cambia.</p></div>`);
}

/* ================= PIN y celular perdido ================= */
async function resumen(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nyd' + t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const candado = $('#candado'); candado.addEventListener('cancel', e => e.preventDefault());
let listoPin = null;
function pedirPin() {
  if (candado.open) return Promise.resolve();
  candado.innerHTML = `<div class="cuerpo" style="padding-top:18dvh"><h2 style="font-size:27px">Escribe tu PIN</h2><input id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="PIN"><p class="error" id="pin-e" role="alert"></p><button class="btn" data-a="pinEntrar">Entrar</button><button class="enlace" data-a="pinOlvido">Olvidé el PIN</button></div>`;
  candado.showModal(); return new Promise(r => { listoPin = r; });
}
function formPin() { abrirHoja(`${cabHoja('PIN para abrir la app')}<div class="cuerpo"><p>Evita que alguien vea los saldos si agarra el celular desbloqueado. Vale solo para este celular y se pide al abrir la app o tras 5 minutos sin usarla.</p>${E.kv.pin ? '<button class="btn rojo" data-a="pinQuitar">Quitar el PIN</button>' : ''}${num('y-1', E.kv.pin ? 'PIN nuevo' : 'PIN', '', 'De 4 a 6 números.')}${num('y-2', 'Repítelo', '')}${piso('pinGuardar', '', 'Guardar PIN')}</div>`); }
function verPerdido() {
  const p = [['Bloquea el dinero primero', 'Desde otro celular, avisa a Mercado Pago y al banco para que bloqueen las cuentas de ese teléfono.'], ['Bloquea o borra el celular', 'En Android, entra en android.com/find con tu cuenta de Google. En iPhone, en icloud.com/find.'], ['Bloquea la línea', 'Llama a la compañía del teléfono: así nadie recibe tus códigos por mensaje.'], [`Si era el de ${P('N')}`, 'Cambia la contraseña de Google. Con esa cuenta se entra a la planilla y a las fotos.'], ['Anula su código', 'En la planilla, menú N y D, opción Celular perdido. Deja de recibir y enviar datos. Si alguien abre la app con internet, la copia se borra.'], ['Conecta el celular nuevo', 'Pide un código en el menú de la planilla y pégalo en la app. Baja todo otra vez.']];
  abrirHoja(`${cabHoja('Si pierdes el celular')}<div class="cuerpo"><p class="nota ok">Los datos no se pierden: están en la planilla. Solo faltaría lo que ese celular no llegó a enviar.</p><ol class="pasos">${p.map(x => `<li><b>${x[0]}</b>${x[1]}</li>`).join('')}</ol><button class="btn sec2" data-a="pinAj">Poner un PIN en este celular</button></div>`);
}
// Los productos de la versión anterior se calculaban por semana: pasan a unidades exactas una sola vez.
async function migrar() {
  const l = de('stk'); if (!l.length || E.kv.invitado) return;
  await guardar(l.flatMap(s => { const dias = Math.max(0, M.diasEntre(s.contado, hoy())), q = Math.max(0, Math.round(s.cant - s.semanal / 7 * dias)); return [{ t: 'prd', id: 'prd-' + s.id, nombre: s.nombre, critico: Math.ceil(s.semanal / 7 * 4), precio: null, borrado: false }, { t: 'lot', id: 'lot-' + s.id, prd: 'prd-' + s.id, clase: 'conteo', cant: q, fecha: hoy(), nota: 'Estimado al actualizar la app: conviene contar', borrado: false }, { ...s, borrado: true }]; }), true);
}
const GLOSARIO = [
  ['saldo', 'Saldo real disponible', 'Lo que le corresponde a cada uno, ya descontado todo lo que registró. Si da negativo, usó dinero del otro y se descuenta de sus próximas ganancias.'],
  ['', 'Puedes usar', 'El saldo menos lo reservado: su mitad de lo que falta pagar de la casa este mes y la cuota de un préstamo, si tiene. La regla es igual para los dos.'],
  ['', 'Resultado del mes', 'La mitad de la ganancia, menos la mitad del hogar, menos lo que cada uno gastó o retiró para sí.'],
  ['', 'Viene de meses anteriores', 'La suma de todos los resultados previos. Lo que no se retiró queda a favor; lo que se gastó de más queda en contra.'],
  ['', 'Ganó o perdió', 'Lo que entró en el negocio, menos la mercancía y los insumos, menos los gastos. Se juntan los cuatro negocios y después se divide a la mitad. Si uno perdió, lo cubren los otros.'],
  ['', 'Mercancía e insumos, y gastos', 'Mercancía es lo que después se vende o se usa para producir. Gasto es lo que se paga para funcionar: alquiler, combustible, envíos, servicios.'],
  ['', 'Hogar 50/50', 'Lo de la casa: alquiler, gastos comunes, servicios, supermercado. Va siempre mitad y mitad, sin importar quién pagó ni de qué caja salió.'],
  ['', 'Retiros y faltantes', 'Dinero que alguien tomó para sí o que no pudo justificar. Se le descuenta entero a esa persona.'],
  ['', 'Préstamo entre ustedes', 'Pasa saldo de uno al otro y se devuelve en cuotas. Solo vale si el otro lo acepta en su celular. No mueve ninguna caja.'],
  ['', 'Por cobrar', 'Lo que ya ganaron con las empresas de envío y todavía no pagaron. No suma a ningún saldo hasta que entra el dinero.'],
  ['', 'Gasto sin foto', 'Regla de oro: sin comprobante no se descuenta del negocio ni del hogar. El dinero igual salió, así que queda a cargo de quien lo gastó. Cuando adjunta la foto, pasa solo al negocio. Sirve también una captura del pago.'],
  ['', 'Dinero en las cajas', 'Cuánto debería haber en cada billetera. Que una caja tenga mucho no significa que sea ganancia: puede ser dinero del otro o del Día 0.'],
  ['', 'Transferencia entre cajas', 'Pasar dinero de una cuenta a otra. No es ingreso ni gasto, solo cambia de lugar.'],
  ['', 'Día 0', 'El dinero que ya había al empezar a usar la app. Suma en las cajas pero no es ganancia de ningún mes.'],
  ['', 'Cerrar la semana del auto', 'Lo que dice Uber, menos los gastos con ticket, tiene que dar lo que hay contado. Al cerrar se registran los cobros de la semana, y lo que falte queda como gasto personal de quien maneja.'],
  ['', 'Stock crítico', 'La cantidad mínima de cada producto. Cuando quedan esas unidades o menos, la app avisa que hay que producir.'],
  ['', 'Envíos cobrados en el mostrador', 'Registra el efectivo cuando el cliente paga. Cuando la empresa liquida, registra solo lo que transfirió, ya con ese efectivo descontado. Así no se cuenta dos veces.']
];
function verGlosario(v) { abrirHoja(`${cabHoja('Glosario')}<div class="cuerpo"><dl class="glos">${GLOSARIO.map(([k, t, d]) => `<dt${k ? ` id="g-${k}"` : ''}>${t}</dt><dd>${d}</dd>`).join('')}</dl></div>`); if (v) $('#g-' + v)?.scrollIntoView({ block: 'center' }); }
function verDatos() {
  if (E.kv.invitado) return abrirHoja(`${cabHoja('Planilla y respaldo')}<div class="cuerpo"><p>Como invitado puedes ver y practicar, pero no descargar los datos.</p></div>`);
  abrirHoja(`${cabHoja('Planilla y respaldo')}<div class="cuerpo">${E.kv.planilla ? `<a class="btn" href="${esc(E.kv.planilla)}" target="_blank" rel="noopener">Abrir la planilla de Google</a><p class="chico gris">Es una copia para mirar y descargar. Si alguien la toca sin querer, se rehace sola con el próximo movimiento.</p>` : ''}
  <button class="btn sec2" data-a="csv">Todos los movimientos para Excel (CSV)</button><button class="btn sec2" data-a="json">Respaldo completo</button>${DEMO ? '' : `<label class="btn sec2 archivo">Restaurar un respaldo<input type="file" id="restaurar" data-restaurar accept=".json,application/json"></label>`}<p class="chico gris">El respaldo guarda todo lo registrado. Las fotos quedan en Google Drive.</p></div>`);
}
function csv() {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const n = c => (c / 100).toFixed(2).replace('.', ',');
  return '\ufeff' + [['Fecha', 'Mes', 'Responsable', 'Unidad', 'Detalle', 'Concepto actual', 'Tipo', 'Caja', 'Caja destino', 'Monto (ARS)', 'Entra o sale', 'Observaciones', 'Comprobante', 'ID'].join(';'),
    ...movs().sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado).map(m => [m.fecha, m.fecha.slice(0, 7), cf().persona(m.resp), cf().unidad(m.unidad), cf().detalle(m), cf().texto(M.conceptoActual(m, cambiosCat(), cf())), m.tipo, m.partes?.length ? m.partes.map(x => `${cf().caja(x.c)}: ${n(x.m)}`).join(' + ') : cf().caja(m.caja), m.cajaDestino ? cf().caja(m.cajaDestino) : '', n(m.monto), m.tipo === T.TRA || m.tipo === T.CUE ? 'Interna' : M.signo(m) > 0 ? 'Entra' : 'Sale', m.obs, m.foto ? 'Sí' : M.pideFoto(m) ? 'FALTA' : 'No necesita', m.id].map((v, i) => i === 9 ? v : q(v)).join(';'))].join('\r\n');
}
const respaldo = () => JSON.stringify({ app: 'nyd', version: 1, fecha: new Date().toISOString(), regs: [...E.regs.values()].map(({ p, ...r }) => r) });
async function entregar(nombre, texto, tipo) {
  if (DEMO) { try { await navigator.clipboard.writeText(texto.replace('\ufeff', '')); aviso('Copiado. En la app instalada se descarga el archivo'); } catch { aviso('En la app instalada se descarga el archivo'); } return; }
  const f = new File([texto], nombre, { type: tipo });
  if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); aviso('Archivo descargado');
}
async function restaurar(archivo) {
  let j; try { j = JSON.parse(await archivo.text()); if (j.app !== 'nyd' || !Array.isArray(j.regs)) throw 0; } catch { return aviso('Ese archivo no es un respaldo de esta app'); }
  const ok = j.regs.filter(r => !M.validarReg(r));
  if (j.lista === 'empresas') { const l = ok.filter(r => r.t === 'emp' && !E.regs.has(r.id)); if (l.length) await guardar(l.map(({ mod, ...r }) => r)); return aviso(l.length ? `${uno(l.length, 'empresa agregada', 'empresas agregadas')}` : 'Esas empresas ya estaban'); }
  confirmar('Restaurar respaldo', `El archivo es del ${esc(new Date(j.fecha).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }))} y trae ${ok.length} registros. Se agregan los que falten y se actualizan los que sean más nuevos. No se borra nada.`, 'Restaurar', async () => {
    if (E.kv.modo === 'prueba') { await vaciarTodo(); await setKV({ modo: 'real' }); ubicar(); }
    const l = ok.filter(r => !E.regs.has(r.id) || (E.regs.get(r.id).mod || 0) < (r.mod || 0)).map(r => ({ ...r, p: 1 }));
    await BD.poner('regs', l); l.forEach(r => E.regs.set(r.id, r)); hoja.close(); pintar(); sincronizarPronto(); aviso(`${l.length} registros restaurados`);
  });
}
async function verVerificar() {
  await traerEjemplo(); const v = M.verificar(NYD_EJEMPLO.filter(r => r.t === 'mov'), NYD_CONTROL), ok = v.every(x => x.ok);
  abrirHoja(`${cabHoja('Prueba de los cálculos')}<div class="cuerpo"><p class="nota ${ok ? 'ok' : ''}"><b>${v.filter(x => x.ok).length} de ${v.length} valores coinciden al centavo.</b> La app acaba de calcularlos con los 400 movimientos de ejemplo. Los valores esperados salen de una hoja de cálculo hecha por separado. Tus datos no se tocan.</p><table class="tabla"><tr><th>Dato</th><th class="num">Esperado</th><th class="num">Calculado</th></tr>${v.map(x => `<tr><td>${x.que}</td><td class="num">${plata(x.esperado)}</td><td class="num ${x.ok ? 'entra' : 'sale'}">${plata(x.obtenido)}</td></tr>`).join('')}</table></div>`);
}
function quien() { abrirHoja(`<div class="cuerpo" style="padding-top:24px"><h2 style="font-size:27px">¿De quién es este celular?</h2><p class="gris">Así cada movimiento queda a nombre de quien lo registra.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn" style="background:var(--n);color:#fff;min-height:120px;font-size:clamp(20px,9vw,40px);overflow-wrap:anywhere" data-a="soy" data-v="N">${P('N')}</button><button class="btn" style="background:var(--d);color:#fff;min-height:120px;font-size:clamp(20px,9vw,40px);overflow-wrap:anywhere" data-a="soy" data-v="D">${P('D')}</button></div></div>`, !E.kv.yo); }

/* ================= Acciones ================= */
const A = {
  ir(v) { E.vista = v; E.sinFoto = false; pintar(); scrollTo(0, 0); }, persona(v) { E.persona = v; pintar(); }, sinFoto() { E.sinFoto = !E.sinFoto; pintar(); }, verSinFoto() { E.vista = 'movs'; E.sinFoto = true; E.persona = ''; pintar(); scrollTo(0, 0); },
  cerrar() { hoja.close(); }, confirmado() { alConfirmar?.(); },
  masAvisos() { E.verMas = !E.verMas; pintar(); }, abrirNeg(v) { const y = scrollY; E.neg = E.neg === v ? '' : v; pintar(); scrollTo(0, y); }, abrirCat(v) { const y = scrollY; E.catA = E.catA === v ? '' : v; pintar(); scrollTo(0, y); },
  opc(_, b) { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  nuevo() { abrirForm(); }, rapido(v) { const c = Object.keys(M.UNIDADES).flatMap(cat).find(c => c.id === v); abrirForm({ unidad: c.unidad }); elegirDetalle(c); pintarForm(); pintarFlex(); if (!E.f.uni) $('#f-monto').focus(); },
  cerrarForm() { carga.close(); },
  fUnidad(v) { Object.assign(E.f, { unidad: v, detalle: '', otros: false }); if (v === 'N3') fechaAuto(); pintarForm(); carga.scrollTop = 0; }, fDetalle(v) { elegirDetalle(cat(E.f.unidad).find(c => c.id === v)); pintarForm(); pintarFlex(); carga.scrollTop = 0; (E.f.otros ? $('#f-pers') : E.f.uni && de('prd').length ? carga : $('#f-monto')).focus({ preventScroll: true }); },
  fDetalleOtro() { Object.assign(E.f, { detalle: '', otros: false, pers: '' }); pintarForm(); }, fTipo(v) { E.f.tipo = v; pintarForm(); }, fSug(v) { E.f.pers = v; pintarForm(); },
  fDividir() { const f = E.f; f.div = !f.div; f.partes = []; pintarForm(); $('#pt-0')?.closest('.campo').scrollIntoView({ block: 'center' }); },
  fUni(v) { const [p, n] = v.split('|'), f = E.f; f.uds[p] = Math.min(9999, Math.max(0, (f.uds[p] || 0) + +n)); montoUnidades(); pintarForm(); }, fUniDespues() { E.f.uniPend = !E.f.uniPend; pintarForm(); },
  fEmp(v) { const f = E.f; f.emp = v; f.hasta ||= hoy(); const e = E.regs.get(v); if (e.caja && cf().activas.includes(e.caja)) f.caja = e.caja; if (!f.manual) f.monto = itemsEmpresa(f).reduce((s, i) => s + i.com, 0) || null; pintarForm(); }, fCaja(v) { E.f.caja = v; pintarForm(); pintarFlex(); }, fDestino(v) { E.f.cajaDestino = v; pintarForm(); }, fResp(v) { E.f.resp = v; pintarForm(); pintarFlex(); },
  fPaq(v) { const [k, n] = v.split('|'); E.f[k] = Math.min(999, Math.max(0, E.f[k] + +n)); pintarForm(); pintarFlex(); }, fQuitarFoto() { E.f.foto = null; E.f.mini = ''; E.f.fh = ''; E.f.dup = ''; E.f.quitoFoto = true; pintarForm(); pintarFlex(); }, fGuardar: guardarForm,
  ver: verMov, editar(id) { const m = E.regs.get(id); const c = M.botonDe(m.unidad, m.detalle), o = !!c?.otros; const uds = Object.fromEntries((m.unidades || []).map(u => [u.p, u.n])); abrirForm({ ...m, detalle: o ? c.d : m.detalle, otros: o, pers: o ? M.textoOtros(m) : '', uni: m.unidad === 'N1' && m.tipo === T.ING && !o, uds: { ...uds }, antes: uds, uniPend: false, manual: true, div: !!m.partes?.length, partes: (m.partes || []).map(x => ({ ...x })), esEmp: !!m.emp }); },
  borrar(id) { const m = E.regs.get(id); confirmar('Borrar movimiento', `${DT(m)}, ${plata(m.monto)}. Se quita de todos los cálculos en los dos celulares. En la planilla queda anotado quién lo borró.`, 'Borrar', async () => { await guardar({ ...m, borrado: true }); hoja.close(); aviso('Movimiento borrado'); }, true); },
  ...Object.fromEntries(DE_MAS.map(v => [v, () => { hoja.close(); E.vista = v; pintar(); scrollTo(0, 0); }])),
  conNuevo(u) { nuevoConcepto(u, ''); },
  conEditar(id) { const c = Object.keys(M.UNIDADES).flatMap(cat).find(c => c.id === id); E.catU = c.unidad; E.con = regConcepto(c); pintarConcepto(); hoja.scrollTop = 0; },
  conTipo(v) { E.con.tipo = v; pintarConcepto(); }, conCaja(v) { E.con.caja = v; pintarConcepto(); },
  async conGuardar(_, b) { const c = { ...E.con, d: E.con.d.trim().replace(/\s+/g, ' ') }, e = M.validarConcepto(c, cambiosCat()); if (e) { $('#con-e').textContent = e; return; } b.disabled = true; E.catA = c.unidad; const extra = c.rep ? [c.rep] : []; delete c.rep; await guardar([{ ...c, t: 'cat', id: c.id || nid('cat') }, ...extra]); hoja.close(); aviso('Concepto guardado'); },
  conEliminar() { const c = regConcepto(cat(E.catU).find(c => c.id === E.con.id)), n = movs().filter(m => m.unidad === c.unidad && m.detalle === c.d).length; confirmar('Eliminar concepto', `"${esc(c.d)}" deja de aparecer al registrar. ${n ? `${n === 1 ? 'El movimiento que ya lo usa queda' : `Los ${n} movimientos que ya lo usan quedan`} igual, con su texto y su monto.` : 'Ningún movimiento lo usa.'} Lo puedes recuperar cuando quieras.`, 'Eliminar', async () => { await guardar({ ...c, borrado: true }); hoja.close(); aviso('Concepto eliminado'); }, true); },
  async conRecuperar(id) { const c = { ...E.regs.get(id), borrado: false }, e = M.validarConcepto(c, cambiosCat()); if (e) return aviso(e); await guardar(c); aviso('Concepto recuperado'); },
  semana(v) { const w = M.semanaDe(E.semana, cf().reglas); E.semana = +v < 0 ? M.semanaDe(M.sumarDias(w.ini, -1), cf().reglas).ini : M.sumarDias(w.fin, 1); pintar(); }, irSemana(v) { E.semana = v; A.ir('auto'); },
  async cerrarSemana(_, b) { b.disabled = true; const a = arqDe(E.semana), r = M.arqueo(a, movs(), cf()); if (r.cerrada || r.faltante === null) return pintar(); await guardar([...M.movsCierre(a, r, hoy(), cf()), { ...a, cerrada: true, estado: '' }]); $('#arq-res .ok')?.scrollIntoView({ block: 'center' }); aviso('Semana cerrada', 6000); },
  reabrir() { confirmar('Reabrir la semana', 'Se quitan los cobros y el gasto personal que se crearon al cerrarla, y puedes volver a contar.', 'Reabrir', async () => { const a = arqDe(E.semana); await guardar([...M.propios(a).map(i => E.regs.get(i)).filter(m => m && !m.borrado).map(m => ({ ...m, borrado: true })), { ...a, cerrada: false, estado: '' }]); hoja.close(); }, true); },
  ajAuto: formAuto, async autoGuardar() { const dia = +elegida('w-d'), g = cf(), act = new Date(M.semanaDe(M.sumarDias(hoy(), 7), g.reglas).ini + 'T00:00:00Z').getUTCDay(), e = elegida('w-e'), m = elegida('w-m'); if (e === m) return falla('Elige dos cajas distintas.'); await guardarCfg({ autoEf: e, autoMp: m, ...(dia !== act ? { reglas: [...g.reglas.filter(x => x.desde !== hoy()), { desde: hoy(), dia }] } : {}) }); hoja.close(); E.semana = M.semanaDe(refHoy(), cf().reglas).ini; pintar(); aviso('Semana del auto guardada'); },
  nombres: verNombres, async nombresGuardar() { const v = k => val('n-' + k).replace(/\s+/g, ' '), u = { ...(cf().g.u || {}) }, k = [...M.NEGOCIOS, 'P1']; k.forEach(x => { u[x] = v(x) === M.UNIDADES[x] ? '' : v(x); }); const N = v('N') || 'N', D = v('D') || 'D'; if (N.toLowerCase() === D.toLowerCase()) return falla('Los dos nombres no pueden ser iguales.'); await guardarCfg({ N: N === 'N' ? '' : N, D: D === 'D' ? '' : D, u }); hoja.close(); aviso('Nombres guardados'); },
  cajaForm: formCaja, async cajaGuardar(k) { const n = val('k-n').replace(/\s+/g, ' '), ig = cf().claves.find(x => x !== k && cf().caja(x).toLowerCase() === n.toLowerCase()); if (!n) return falla('Escribe un nombre.'); if (ig) return falla('Ya hay una caja con ese nombre.'); if (k) await guardar({ ...regCaja(k), nombre: n, borrado: false });
    else { const c = nid('c').replace(/^c-/, 'c-'), s = aCentavos($('#k-s').value) || 0; await guardar([{ t: 'caja', id: 'caja-' + c, caja: c, nombre: n, borrado: false }, ...(s ? [{ t: 'mov', id: 'ini-' + c, fecha: hoy(), resp: E.kv.yo, unidad: 'F1', detalle: 'Saldo Inicial Corte Día 0', tipo: T.INI, caja: c, monto: s, obs: 'Caja agregada', foto: null, borrado: false }] : [])]); } hoja.close(); aviso('Caja guardada'); },
  async cajaArch(k) { const arch = cf().archivadas.includes(k); if (!arch && (saldosCajas()[k] || 0)) return falla('Primero pasa su dinero a otra caja: tiene que quedar en cero.'); if (!arch && [cf().autoEf, cf().autoMp].includes(k)) return falla('Es una caja del auto. Elige otra en Auto antes de archivarla.'); await guardar({ ...regCaja(k), archivada: !arch, borrado: false }); hoja.close(); aviso(arch ? 'Caja de nuevo en uso' : 'Caja archivada'); },
  ajCasa: formCasa, async casaGuardar() { await guardarCfg({ hogarMes: aCentavos($('#h-m').value) }); hoja.close(); aviso('Guardado'); }, ajAlto: formAlto, async altoGuardar() { const v = aCentavos($('#a-m').value); if (!v) return falla('Escribe un monto.'); await guardarCfg({ montoAlto: v }); hoja.close(); aviso('Guardado'); },
  prd: verPrd, prdForm: formPrd, async prdGuardar(id) { const n = val('s-n'), k = ent('s-k'), c = id ? 0 : ent('s-c'); if (!n || k === null || c === null) return falla('Completa el nombre y los números, sin decimales.'); const p = id || nid('prd'); await guardar([{ ...(E.regs.get(id) || {}), t: 'prd', id: p, nombre: n, critico: k, precio: aCentavos($('#s-p').value), borrado: false }, ...(id ? [] : [{ t: 'lot', id: nid('lot'), prd: p, clase: 'conteo', cant: c, fecha: refHoy(), nota: 'Conteo inicial', borrado: false }])]); hoja.close(); aviso('Producto guardado'); },
  prdBorrar(id) { const p = E.regs.get(id); confirmar('Quitar producto', esc(p.nombre) + ' deja de aparecer. Las ventas ya registradas no cambian.', 'Quitar', async () => { await guardar({ ...p, borrado: true }); hoja.close(); }, true); },
  lote: formLote, async loteGuardar(v) { const [id, c] = v.split('|'), n = ent('l-n'), f = $('#l-f').value, t = val('l-t'); if (n === null || (c !== 'conteo' && !n)) return falla('Escribe cuántas unidades, sin decimales.'); if (!f || f > hoy()) return falla('Elige una fecha que no sea futura.'); if (c === 'salida' && !t) return falla('Escribe el motivo.'); await guardar({ t: 'lot', id: nid('lot'), prd: id, clase: c, cant: n, fecha: f, nota: t, borrado: false }); verPrd(id); aviso('Stock actualizado'); }, loteBorrar(id) { const l = E.regs.get(id); confirmar('Borrar este cambio de stock', 'El stock se vuelve a calcular sin él.', 'Borrar', async () => { await guardar({ ...l, borrado: true }); verPrd(l.prd); }, true); },
  emp: verEmp, empForm: formEmp, paqDia: formPaqDia, facForm: formFac,
  async empGuardar(id) { const n = val('e-n'), d = ent('e-d'), modo = elegida('e-m'), v = aCentavos(val('e-v').replace('.', ',')) || 0; if (!n || d === null) return falla('Completa el nombre y los días.'); if (modo === 'pct' && v > 10000) return falla('El porcentaje no puede pasar de 100.'); const e = { ...(E.regs.get(id) || {}), t: 'emp', id: id || nid('emp'), nombre: n, modo, valor: v, dias: d, caja: elegida('e-c'), borrado: false }, x = id && $('#e-r')?.checked ? M.porCobrar(todos(), refHoy()).find(x => x.emp.id === id).items.filter(i => !i.fac) : []; await guardar([e, ...x.map(i => ({ ...i, com: M.comision(e, i.n, i.flete) }))]); hoja.close(); aviso('Empresa guardada'); },
  empBorrar(id) { const e = E.regs.get(id), x = M.porCobrar(todos(), refHoy()).find(x => x.emp.id === id); confirmar('Quitar empresa', `${esc(e.nombre)} deja de aparecer.${x.total ? ` Todavía figura que debe ${plata(x.total)}: eso también sale de la cuenta.` : ''} Los pagos ya registrados no cambian.`, 'Quitar', async () => { await guardar({ ...e, borrado: true }); hoja.close(); }, true); },
  empPago(id) { const c = cat('N4').find(c => c.emp) || M.CATALOGO.N4.find(c => c.emp); abrirForm({ unidad: 'N4' }); elegirDetalle(c); A.fEmp(id); },
  async paqGuardar() { const f = $('#p-f').value, l = []; if (!f || f > hoy()) return falla('Elige una fecha que no sea futura.'); for (const s of hoja.querySelectorAll('fieldset.emp:not([disabled])')) { const e = E.regs.get(s.dataset.emp), t = s.querySelector('[data-n]').value.trim(), n = t ? +t : 0, fl = aCentavos(s.querySelector('[data-flete]')?.value) || 0, id = s.dataset.reg || `paq-${e.id}-${f}`, ya = E.regs.get(id); if (!/^\d{0,5}$/.test(t)) return falla(`Revisa los paquetes de ${e.nombre}.`); if (e.modo === 'pct' && n && !fl && e.valor) return falla(`Falta el total de envíos de ${e.nombre}.`); if (!n && fl) return falla(`Faltan los paquetes de ${e.nombre}.`); if (!n && !(ya && !ya.borrado)) continue; if (ya && !ya.borrado && ya.n === n && (ya.flete || 0) === fl) continue; l.push({ ...(ya || {}), t: 'paq', id, emp: e.id, fecha: f, n, flete: fl, com: M.comision(e, n, fl), borrado: !n }); } if (l.length) await guardar(l); hoja.close(); aviso(l.length ? 'Paquetes guardados' : 'No había cambios'); },
  async facGuardar(id) { const m = aCentavos($('#fa-m').value), f = $('#fa-f').value, v = $('#fa-v').value; if (!m) return falla('Escribe el monto.'); if (!f || f > hoy()) return falla('La fecha de la factura no puede ser futura.'); if (!v || v < f) return falla('Revisa la fecha en que debería pagar.'); await guardar({ t: 'paq', id: nid('fac'), fac: 1, emp: id, fecha: f, vence: v, n: 0, flete: 0, com: m, nota: val('fa-n'), borrado: false }); verEmp(id); aviso('Factura guardada'); },
  facBorrar(id) { const i = E.regs.get(id); confirmar('Quitar esta factura', `${plata(i.com)} del ${diaTxt(i.fecha)}. Deja de figurar como pendiente.`, 'Quitar', async () => { await guardar({ ...i, borrado: true }); verEmp(i.emp); }, true); },
  preForm: formPre, async preGuardar(v) { const de = elegida('r-q'), m = aCentavos($('#r-m').value), c = v === 'ajuste' ? 0 : aCentavos($('#r-c').value) || 0, t = val('r-t'); if (!de) return falla('Elige una persona.'); if (!m) return falla('Escribe el monto.'); if (!t) return falla(v === 'ajuste' ? 'Escribe la explicación.' : 'Escribe el motivo.'); if (c > m) return falla('La cuota no puede ser mayor que el préstamo.'); await guardar({ t: 'pre', id: nid('pre'), clase: v, de, monto: m, cuota: c, motivo: t, estado: 'propuesto', propuso: E.kv.yo, fecha: refHoy(), borrado: false }); hoja.close(); aviso('Propuesta enviada. Falta que la acepten'); },
  async preSi(id, b) { b.disabled = true; const p = E.regs.get(id); if (p.estado !== 'propuesto' || p.propuso === E.kv.yo) return pintar(); await guardar([{ ...p, estado: 'aceptado', aceptado: refHoy() }, M.movAlta(p, refHoy(), cf())]); aviso('Aceptado. Los saldos ya cambiaron'); }, async preNo(id) { await guardar({ ...E.regs.get(id), estado: 'rechazado' }); aviso('No aceptado. No cambió nada'); }, async preCancelar(id) { await guardar({ ...E.regs.get(id), borrado: true }); aviso('Propuesta retirada'); },
  cuotaForm: formCuota, async cuotaGuardar(id) { const x = M.prestamos(todos()).find(x => x.p.id === id), m = aCentavos($('#q-m').value); if (!m) return falla('Escribe el monto.'); if (m > x.debe) return falla(`Solo falta devolver ${plata(x.debe)}.`); await guardar(M.movCuota(x, nid('cuo'), refHoy(), m)); hoja.close(); aviso('Cuota registrada'); }, cuotaBorrar(id) { const m = E.regs.get(id); confirmar('Borrar la cuota', `${plata(m.monto)} vuelven a figurar como deuda.`, 'Borrar', async () => { await guardar({ ...m, borrado: true }); hoja.close(); }, true); },
  consultar: formConsulta, async revisado(id) { const y = scrollY, v = E.regs.get('rev-' + id) || {}; await guardar({ hilo: [], ...v, t: 'rev', id: 'rev-' + id, mov: id, estado: 'ok', huella: M.huella(E.regs.get(id)), borrado: false }); scrollTo(0, y); },
  async revisadoTodos() { const l = M.revision(todos(), E.kv.yo, refHoy(), cf()).pendientes.filter(x => !x.dudas.length); await guardar(l.map(x => ({ hilo: [], ...(x.v || {}), t: 'rev', id: 'rev-' + x.m.id, mov: x.m.id, estado: 'ok', huella: M.huella(x.m), borrado: false }))); scrollTo(0, 0); aviso(`${uno(l.length, 'gasto revisado', 'gastos revisados')}`); },
  async consultaGuardar(id) { const x = val('v-t'), v = E.regs.get('rev-' + id) || {}; if (!x) return falla('Escribe algo antes de enviar.'); await guardar({ ...v, t: 'rev', id: 'rev-' + id, mov: id, estado: 'consulta', hilo: [...(v.estado === 'consulta' ? v.hilo : []), { q: E.kv.yo, x, f: hoy() }].slice(-20), borrado: false }); hoja.close(); aviso('Enviado'); },
  repetido: verRepetido, async repNo(id) { await guardar({ t: 'omi', id, todo: 1, borrado: false }); hoja.close(); }, async repCrear(id) { const g = M.repetidos(todos()).find(g => g.id === id), no = [...hoja.querySelectorAll('[data-pa]:not(:checked)')].map(x => x.dataset.pa); if (g.items.length - no.length < 3) { await guardar({ t: 'omi', id, no, borrado: false }); hoja.close(); return aviso('Anotado. Avisará cuando se repita 3 veces'); } const m = g.items[0].m, d = g.items[0].x; nuevoConcepto(g.unidad, d[0].toUpperCase() + d.slice(1), m.tipo); E.con.rep = { t: 'omi', id, todo: 1, borrado: false }; },
  perdido: verPerdido, pinAj: formPin, async pinGuardar() { const a = val('y-1'); if (!/^\d{4,6}$/.test(a)) return falla('Tiene que tener de 4 a 6 números.'); if (a !== val('y-2')) return falla('No coinciden.'); await setKV({ pin: await resumen(a) }); hoja.close(); pintar(); aviso('PIN activado'); }, async pinQuitar() { await setKV({ pin: '' }); hoja.close(); pintar(); aviso('PIN quitado'); },
  async pinEntrar() { if (await resumen($('#pin').value) !== E.kv.pin) { $('#pin').value = ''; $('#pin-e').textContent = 'No es ese. Prueba otra vez.'; return; } candado.close(); candado.innerHTML = ''; listoPin?.(); },
  pinOlvido() { const p = todos().filter(r => r.p).length; candado.innerHTML = `<div class="cuerpo" style="padding-top:14dvh"><h2>Olvidé el PIN</h2><p>${E.kv.con ? `Se borra la copia de este celular y se vuelve a conectar con un código de la planilla.${p ? ` <b>Se pierden ${uno(p, 'cambio', 'cambios')} que todavía no se enviaron.</b>` : ' No se pierde nada de lo que ya está en la planilla.'}` : '<b>Este celular no está conectado a la planilla: se borra todo lo registrado aquí.</b>'}</p><button class="btn rojo" data-a="pinBorrar">Borrar la copia y quitar el PIN</button><button class="btn sec2" data-a="pinVolver">Volver</button></div>`; }, pinVolver() { candado.close(); const r = listoPin; pedirPin().then(r); }, async pinBorrar() { await setKV({ pin: '' }); await olvidarCopia(); candado.close(); listoPin?.(); },
  glosario: verGlosario, datos: verDatos, conexion: verConexion, conectar, dia0: verDia0, empezar, async reiniciarEjemplo() { aviso('Preparando el ejemplo'); await cargarPrueba(); hoja.close(); E.vista = 'inicio'; pintar(); scrollTo(0, 0); aviso('Ejemplo reiniciado'); }, usarPlanilla: () => terminarConexion(true), sumarCelular: () => terminarConexion(false), async actualizarCopia(_, b) { b.disabled = true; b.textContent = 'Actualizando'; await llamar({ a: 'hola' }); await vaciarTodo(true); await sincronizar(true); hoja.close(); ubicar(); pintar(); aviso('Copia actualizada'); }, salirInvitado() { confirmar('Salir del modo invitado', 'Se borra de este celular la copia de los datos. La planilla no cambia.', 'Salir y borrar la copia', async () => { await olvidarCopia(); hoja.close(); aviso('Copia borrada'); }, true); }, quien, verificar: verVerificar, bandeja: verBandeja, ticket,
  async soy(v) { await setKV({ yo: v }); hoja.dataset.fija = ''; hoja.close(); pintar(); tomarCompartidos(); }, async borrarPrueba() { await vaciarTodo(); await setKV({ modo: 'real' }); ubicar(); pintar(); verDia0(); },
  async guardarDia0() { const f = $('#d0-f').value; if (!f || f > hoy()) return aviso('Elige una fecha que no sea futura'); const l = []; cf().activas.forEach((c, i) => { const id = idIni(c), v = aCentavos($('#d0-' + id.slice(4)).value) || 0, x = E.regs.get(id); if (v || x || i === 0) l.push({ creado: Date.now() + i, ...x, t: 'mov', id, fecha: f, resp: E.kv.yo, unidad: 'F1', detalle: 'Saldo Inicial Corte Día 0', tipo: T.INI, caja: c, monto: v, obs: $('#d0-obs').value.trim(), foto: null, borrado: !v && i !== 0 }); }); const primera = !movs().some(m => m.tipo === T.INI); await guardar(l); if (primera && !E.kv.invitado) loQueSigue(); else hoja.close(); aviso('Saldos guardados'); },
  sincAhora() { hoja.close(); sincronizar().then(() => aviso(E.nube === 'ok' ? 'Todo al día' : E.error)); }, desconectar() { confirmar('Desconectar', 'Este celular deja de compartir datos. Lo que ya está registrado queda aquí y en la planilla.', 'Desconectar', async () => { await setKV({ con: null }); hoja.close(); pintar(); }, true); },
  csv() { entregar(`N y D movimientos ${hoy()}.csv`, csv(), 'text/csv'); }, json() { entregar(`N y D respaldo ${hoy()}.json`, respaldo(), 'application/json'); },
  ticketNuevo(id) { const f = E.bandeja.find(f => f.id === id); abrirForm({ foto: id, mini: f.mini, deBandeja: 1 }); }, ticketA(v) { const [a, b] = v.split('|'); adjuntar(b, E.bandeja.find(f => f.id === a)); },
  async descartar(id) { await BD.sacar('fotos', id); E.bandeja = E.bandeja.filter(f => f.id !== id); hoja.close(); pintar(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) Promise.resolve(A[b.dataset.a](b.dataset.v, b)).catch(x => aviso('No se pudo: ' + x.message)); });
document.addEventListener('input', e => {
  const i = e.target, d = i.dataset;
  if (d.f === 'monto' || d.con === 'monto' || d.arq || 'plata' in d) formatearMonto(i, e);
  if (d.ud && E.f) { const v = i.value.replace(/\D/g, '').slice(0, 4); if (v !== i.value) i.value = v; E.f.uds[d.ud] = +v || 0; montoUnidades(); $('#f-error').textContent = ''; anotarBorrador(); }
  if (d.parte && E.f) { formatearMonto(i, e); const m = aCentavos(i.value) || 0; E.f.partes = [...E.f.partes.filter(x => x.c !== d.parte), ...(m ? [{ c: d.parte, m }] : [])]; ponerHTML('#f-resta', restaPartes(E.f)); $('#f-error').textContent = ''; anotarBorrador(); }
  if ('n' in d || 'flete' in d) { const s = i.closest('fieldset'), em = E.regs.get(s.dataset.emp), n = +s.querySelector('[data-n]').value || 0, fl = aCentavos(s.querySelector('[data-flete]')?.value) || 0; s.querySelector('[data-com]').textContent = n || fl ? 'Comisión: ' + plata(M.comision(em, n, fl)) : tarifa(em); }
  if (d.con && E.con) { E.con[d.con] = d.con === 'monto' ? aCentavos(i.value) : i.value; $('#con-e').textContent = ''; }
  if (d.f && E.f) { E.f[d.f] = d.f === 'monto' ? aCentavos(i.value) : i.value; const er = $('#f-error'); if (er) er.textContent = ''; anotarBorrador(); if (E.f.ok) { E.f.ok = false; const b = $('[data-a=fGuardar]'); if (b.textContent === 'Guardar igual') b.textContent = 'Guardar'; } if (d.f === 'monto') { E.f.manual = true; pintarFlex(); if (E.f.div) ponerHTML('#f-resta', restaPartes(E.f)); ponerHTML('#f-dif', difEmpresa(E.f)); } if (d.f === 'pers') ponerHTML('#f-sug', sugerencias(E.f)); }
  if (d.arq) { const a = { ...arqDe(E.semana), [d.arq]: aCentavos(i.value) }, r = M.arqueo(a, movs(), cf()); ponerHTML('#arq-res', arqRes(a, r)); a.t = 'arq'; E.regs.set(a.id, a); }
});
document.addEventListener('change', async e => {
  const i = e.target, d = i.dataset;
  if (i.id === 'mes') { E.mes = i.value; return pintar(); }
  if ('restaurar' in d) { if (i.files[0]) await restaurar(i.files[0]).catch(x => aviso(x.message)); i.value = ''; return; }
  if ('paqf' in d) { if (i.value && i.value <= hoy()) formPaqDia(i.value); return; }
  if (d.f === 'hasta' && E.f) { if (!E.f.manual) E.f.monto = itemsEmpresa(E.f).reduce((s, x) => s + x.com, 0) || null; pintarForm(); return; }
  if (d.f === 'fecha' && E.f) { E.f.noche = false; return; }
  // Se guarda sin repintar, para no perder el toque siguiente.
  if (d.arq) { await guardar({ ...arqDe(E.semana) }, true); return; }
  if (d.marca) { const a = arqDe(E.semana), v = window.scrollY; await guardar({ ...a, marcas: { ...a.marcas, [d.marca]: i.checked } }); scrollTo(0, v); return; }
  if (d.foto && i.files[0]) {
    const arch = i.files[0]; aviso('Preparando la foto');
    try { const f = await guardarFoto(arch); if (d.foto === 'form') { if (!E.f) return; E.f.foto = f.id; E.f.mini = f.mini; E.f.fh = f.fh || ''; E.f.quitoFoto = false; const du = f.fh && movs().find(m => m.fh && m.id !== E.f.id && M.distFoto(m.fh, f.fh) <= 10); E.f.dup = du ? `Esta foto se parece a la de ${cf().detalle(du)} del ${diaTxt(du.fecha)}. Revisa que no sea el mismo gasto.` : ''; pintarForm(); pintarFlex(); aviso(du ? 'Foto lista, pero se parece a otra' : 'Foto lista'); } else await adjuntar(d.foto.slice(4), f); } catch (x) { aviso(x.message); }
  }
});

/* ================= Fotos compartidas desde WhatsApp ================= */
async function tomarCompartidos() {
  if (!('caches' in self) || !E.kv.yo) return;
  try {
    const c = await caches.open('compartidos'), ks = await c.keys(); if (!ks.length) return;
    for (const k of ks) { const b = await (await c.match(k)).blob(); await c.delete(k); try { await guardarFoto(b, true); } catch (e) { aviso(e.message); } }
    pintar(); if (E.bandeja.length && !carga.open) ticket(E.bandeja.at(-1).id);
  } catch {}
}

/* ================= Arranque ================= */
(async () => {
  await BD.abrir();
  for (const x of await BD.todos('kv')) E.kv[x.id] = x.v;
  for (const r of await BD.todos('regs')) E.regs.set(r.id, r);
  if (!E.kv.modo || (E.kv.modo === 'prueba' && E.kv.ejemplo !== 'completo')) await cargarPrueba().catch(() => setKV({ modo: 'real' }));
  if (E.kv.con && !E.kv.antes) await setKV({ antes: E.kv.con.u });
  ubicar(); await migrar().catch(() => {}); if (E.kv.pin) await pedirPin();
  const lim = M.sumarDias(hoy(), -90);
  for (const f of await BD.todos('fotos')) { if (f.bandeja) E.bandeja.push(f); else if (f.subida && f.fecha < lim) BD.sacar('fotos', f.id); }
  pintar(); if (!E.kv.yo) quien(); else await tomarCompartidos();
  let b = null; try { b = JSON.parse(localStorage.getItem(BORRADOR)); } catch {}
  if (E.kv.yo && !carga.open && b && b.f && Date.now() - b.t < 15 * 6e4 && b.f.unidad) { abrirForm(b.f); aviso('Sigue donde estabas'); }
  else if (E.kv.yo && !carga.open && !hoja.open && /[?&]cargar=1/.test(location.search)) abrirForm();
  if (location.search && !DEMO) history.replaceState(null, '', location.pathname);
  if ('serviceWorker' in navigator && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!DEMO) navigator.storage?.persist?.().catch(() => {});
  if (E.kv.invitado) revisarInvitado(); else sincronizar(); setInterval(() => { if (!document.hidden) sincronizar(); }, 60000);
  addEventListener('online', sincronizar); let salio = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { salio = Date.now(); return; } if (E.kv.pin && Date.now() - salio > 3e5) pedirPin(); sincronizar(); });
})();
