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
const semTxt = l => { const t = M.rangoSemana(l); return t[0].toUpperCase() + t.slice(1); };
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
  mas: I('<path d="M12 5v14M5 12h14"/>'), auto: I('<path d="M4 16v-3l2-6h12l2 6v3zM4 16v3M20 16v3M4 13h16"/>'), otros: I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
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
let tAviso; function aviso(t, ms = 3800) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), ms); }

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
const E = { regs: new Map(), kv: {}, bandeja: [], vista: 'inicio', mes: hoy().slice(0, 7), persona: '', sinFoto: false, f: null, catU: 'N1', con: null, semana: null, nube: 'off', error: '' };
const de = t => [...E.regs.values()].filter(r => r.t === t && !r.borrado);
const movs = () => de('mov');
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
async function vaciarTodo(todo) { const c = todo ? [] : cambiosCat().map(r => ({ ...r, p: 1 })); await BD.vaciar('regs'); await BD.vaciar('fotos'); E.regs.clear(); await BD.poner('regs', c); c.forEach(r => E.regs.set(r.id, r)); E.bandeja = []; await setKV({ rev: 0 }); }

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
async function guardarFoto(archivo, bandeja) {
  const f = { id: nid('fot'), subida: false, bandeja: !!bandeja, fecha: hoy(), mini: '' };
  if (archivo.type === 'application/pdf') {
    if (archivo.size > 6e6) throw Error('El PDF pesa más de 6 MB. Toma una captura y súbela.');
    f.data = await leerURL(archivo); f.mini = 'pdf';
  } else {
    let img; try { img = await imagen(archivo); } catch { throw Error('No se pudo abrir esa imagen. Prueba con una captura de pantalla.'); }
    f.data = achicar(img, 1500, .72); f.mini = achicar(img, 88, .6, true);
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
  g.fillStyle = '#222'; g.font = '27px sans-serif'; [m.detalle.slice(0, 40), M.nombre(m.unidad), m.caja, diaTxt(m.fecha)].forEach((t, i) => g.fillText(t, 34, 165 + i * 58));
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
    if (!j.ok) throw Object.assign(Error(j.error || 'La planilla rechazó el pedido.'), { clave: !!j.clave });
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
      const r = await llamar({ a: 'sync', rev: E.kv.rev || 0, cambios: lote.map(({ p, ...r }) => r) });
      const poner = [];
      for (const n of r.cambios) {
        const l = E.regs.get(n.id);
        if (l && l.p && l.mod > n.mod) continue;            // aquí hay algo más nuevo sin enviar
        if (!l || l.mod !== n.mod || l.foto !== n.foto || l.p) { poner.push({ ...n, p: 0 }); if (!l || l.mod !== n.mod) cambio = true; }
      }
      const puestos = new Set(poner.map(x => x.id));
      for (const [id, mod] of marca) { const l = E.regs.get(id); if (l && l.mod === mod && !puestos.has(id)) poner.push({ ...l, p: 0 }); }
      await BD.poner('regs', poner); poner.forEach(x => E.regs.set(x.id, x));
      await setKV({ rev: r.rev, planilla: r.planilla || E.kv.planilla, ultima: Date.now() });
      hayMas = lote.length === 150;
    } while (hayMas && ++vueltas < 60);
    const usadas = new Set(movs().map(m => m.foto).filter(Boolean));
    if (!inv) for (const id of (await BD.todos('fotos')).filter(f => !f.subida && !f.bandeja && usadas.has(f.id)).map(f => f.id)) {
      const f = await BD.leer('fotos', id), m = movs().find(m => m.foto === id), c = f.data.indexOf(',');
      await llamar({ a: 'foto', id, mime: f.data.slice(5, c).split(';')[0], b64: f.data.slice(c + 1), nombre: `${m.fecha} ${m.unidad} ${m.detalle}`, mes: m.fecha.slice(0, 7) });
      await BD.poner('fotos', { ...f, subida: true });
    }
    nube('ok'); if (cambio) pintarSinMolestar();
  } catch (e) {
    nube('mal', navigator.onLine === false ? 'Sin internet. Lo cargado queda en el celular y se envía solo.' : e.name === 'TypeError' || e.name === 'AbortError' ? 'No se pudo llegar a la planilla. Se vuelve a intentar solo.' : e.message);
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
  const s = m.tipo === T.TRA || m.tipo === T.INI ? 'neu' : M.signo(m) > 0 ? 'ing' : 'egr', falta = M.sinRespaldo(m);
  const pic = mini(m) || (falta ? `<span class="mini falta">${IC.foto}</span>` : `<span class="mini">${IC[m.unidad]}</span>`);
  const imp = m.tipo === T.TRA ? plata(m.monto) : plata(M.signo(m) * m.monto, true);
  return `<button class="mov ${s}" data-a="ver" data-v="${esc(m.id)}">${pic}<span><b>${esc(m.detalle)}</b><small>${diaTxt(m.fecha)}, ${M.UNIDADES[m.unidad]}. ${esc(m.caja)}${m.tipo === T.TRA ? ' a ' + esc(m.cajaDestino) : ''}</small>${falta ? `<small class="falto">Sin foto: a cargo de ${m.resp}</small>` : ''}</span><span class="num ${s === 'ing' ? 'entra' : s === 'egr' ? 'sale' : ''}">${imp}</span></button>`;
}
const usoMasReciente = c => movs().filter(m => m.unidad === c.unidad && (m.concepto === c.id || m.detalle === c.d) && m.resp === E.kv.yo).sort((a, b) => b.creado - a.creado)[0];

/* ================= Inicio ================= */
function rapidos() {
  const lim = M.sumarDias(refHoy(), -60), n = {}, todos = Object.keys(M.UNIDADES).filter(u => u !== 'F1').flatMap(cat).filter(c => !c.otros);
  movs().filter(m => m.resp === E.kv.yo && m.fecha >= lim).forEach(m => { const c = todos.find(c => c.id === m.concepto) || todos.find(c => c.unidad === m.unidad && c.d === m.detalle); if (c) n[c.id] = (n[c.id] || 0) + 1; });
  const base = E.kv.yo === 'D' ? ['N3|Carga Nafta / GNC', 'N3|Cobro Viajes / Flex Uber', 'N3|Alquiler Semanal Auto', 'N2|Envíos Flex Tienda']
    : ['N1|Venta Congelados (Directo / Instagram)', 'N4|Cobro Mostrador (Copias / Embalajes / Envíos)', 'P1|Supermercado / Alimentos / Higiene', 'N2|Ventas Tienda (Mercado Libre / Web)'];
  const ids = [...Object.keys(n).sort((a, b) => n[b] - n[a]), ...base.map(k => M.CATALOGO[k.slice(0, 2)].find(c => c.d === k.slice(3)).id)];
  return [...new Set(ids)].map(id => todos.find(c => c.id === id)).filter(Boolean).slice(0, 4);
}
function verInicio() {
  const c = M.calcular(movs(), E.mes), esHoy = E.mes === hoy().slice(0, 7), par = (t, fn, cls = '') => `<tr class="${cls}"><td class="num ${cls && color(fn('N'))}">${plata(fn('N'))}</td><th scope="row">${t}</th><td class="num ${cls && color(fn('D'))}">${plata(fn('D'))}</td></tr>`;
  const sf = movs().filter(M.sinRespaldo), stock = de('stk').map(p => ({ ...p, ...M.stock(p, refHoy()) })).filter(p => p.alerta);
  const neg = M.CAJAS.filter(k => c.cajas[k] < 0), max = Math.max(1, ...M.NEGOCIOS.map(n => Math.abs(c.negocios[n].flujo)));
  let al = '';
  if (E.kv.modo === 'prueba') al += alerta('<b>Estás viendo datos de ejemplo:</b> 400 movimientos inventados, de octubre a diciembre de 2026.', 'empezar', 'Empezar');
  else if (!movs().some(m => m.tipo === T.INI)) al += alerta('<b>Falta cargar cuánto dinero hay hoy en cada caja.</b>', 'dia0', 'Cargar');
  if (E.bandeja.length) al += alerta(`<b>${E.bandeja.length === 1 ? 'Hay 1 ticket' : 'Hay ' + E.bandeja.length + ' tickets'} de WhatsApp sin cargar.</b>`, 'bandeja', 'Ver');
  if (sf.length) al += alerta(`<b>${sf.length === 1 ? '1 gasto sin foto' : sf.length + ' gastos sin foto'} (${plata(sf.reduce((s, m) => s + m.monto, 0))}).</b> Los paga quien los hizo hasta adjuntarla.`, 'verSinFoto', 'Ver');
  stock.forEach(p => al += alerta(`<b>${esc(p.nombre)}: ${p.quedan ? `queda para ${p.dias === 1 ? '1 día' : p.dias + ' días'}` : 'sin stock'}.</b> Hay que producir ya.`, 'congelados', 'Ver'));
  return `<header class="mitad">${tope(selMes())}
  <div class="dos">${['N', 'D'].map(q => `<button data-a="glosario" data-v="saldo"><b>${q}</b><span>Saldo real disponible</span><strong class="num">${plata(c[q].saldo)}</strong></button>`).join('')}</div></header>${al}
  <section class="sec"><table class="espejo"><caption hidden>Cómo se llega al saldo de cada uno</caption>
  ${par('Mitad de la ganancia', () => c.ganancia)}${par('Mitad del hogar', () => -c.hogar)}${par('Gastos personales', q => -c[q].personales)}${par('Adelantos y faltantes', q => -c[q].adelantos)}
  ${c.N.sinFoto || c.D.sinFoto ? par('Gastos sin foto', q => -c[q].sinFoto) : ''}${par('Resultado del mes', q => c[q].resultado, 'tot')}${par('Viene de meses anteriores', q => c[q].arrastre)}${par('Saldo real disponible', q => c[q].saldo, 'tot')}</table></section>
  <section class="sec"><h2>Cargar rápido</h2><div class="rapidos">${rapidos().map(c => `<button data-a="rapido" data-v="${esc(c.id)}">${esc(nombreCorto(c.d))}<small>${M.UNIDADES[c.unidad]}</small></button>`).join('')}</div></section>
  <section class="sec"><div class="cab"><h2>Los cuatro negocios</h2><button class="enlace" data-a="glosario" data-v="flujo">Qué es</button></div><ul class="filas">${M.NEGOCIOS.map(n => { const x = c.negocios[n], w = Math.abs(x.flujo) / max * 50;
    return `<li><div class="fila"><b>${M.UNIDADES[n]}</b><span class="num ${color(x.flujo)}">${plata(x.flujo, true)}</span><small>Entró ${plata(x.ingresos)}, compras ${plata(x.compras)}, gastos ${plata(x.gastos)}. Margen operativo ${plata(x.margen)}</small><span class="barra"><i class="${x.flujo < 0 ? 'men' : 'mas'}" style="width:${w.toFixed(1)}%"></i></span></div></li>`; }).join('')}</ul>
  <div class="fila tot"><b>Flujo neto a repartir</b><span class="num ${color(c.flujoTotal)}">${plata(c.flujoTotal, true)}</span></div>
  <div class="fila"><b>Gastos del hogar</b><span class="num">${plata(c.hogarTotal)}</span><small>Mitad cada uno: ${plata(c.hogar)}</small></div></section>
  <section class="sec"><h2>Dinero en las 7 cajas</h2><p class="chico gris">${esHoy ? 'A hoy.' : 'Al cierre de ' + mesTxt(E.mes).toLowerCase() + '.'}</p><ul class="filas">${M.CAJAS.map(k => `<li><div class="fila"><b>${k}</b><span class="num ${c.cajas[k] < 0 ? 'sale' : ''}">${plata(c.cajas[k])}</span></div></li>`).join('')}</ul>
  <div class="fila tot"><b>Total</b><span class="num">${plata(c.totalCajas)}</span><small>${Math.round(c.diferencia) === 0 ? `Cuadra: ${plata(c.N.saldo)} de N, ${plata(c.D.saldo)} de D y ${plata(c.inicial)} del Día 0.` : `No cuadra por ${plata(c.diferencia)}. Avisa antes de seguir cargando.`}</small></div>
  ${neg.length ? `<p class="nota">En la vida real una caja no queda en negativo. ${neg.join(' y ')}: falta cargar un saldo inicial, un ingreso o una transferencia desde otra caja.</p>` : ''}</section>`;
}

/* ================= Movimientos ================= */
function verMovs() {
  let l = movs().filter(m => E.sinFoto ? M.sinRespaldo(m) : m.fecha.slice(0, 7) === E.mes);
  l.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  const g = ['N', 'D'].filter(q => !E.persona || E.persona === q).map(q => {
    const x = l.filter(m => m.resp === q); if (!x.length) return '';
    return `<div class="grupo ${q}"><span>${q}</span><small>${x.length} ${x.length === 1 ? 'movimiento' : 'movimientos'}</small></div>${x.map(filaMov).join('')}`;
  }).join('');
  return `<header class="mitad">${tope(E.sinFoto ? '<span class="mes">Todos los meses</span>' : selMes())}<h1 class="titulo">${E.sinFoto ? 'Gastos sin foto' : 'Movimientos'}</h1></header>
  <div class="sec"><div class="seg" role="group" aria-label="Responsable">${[['', 'Los dos'], ['N', 'N'], ['D', 'D']].map(([v, t]) => `<button data-a="persona" data-v="${v}" aria-pressed="${E.persona === v}">${t}</button>`).join('')}</div>
  <button class="enlace" data-a="sinFoto">${E.sinFoto ? 'Volver a ver todos' : 'Ver solo los gastos sin foto'}</button></div>
  ${g || `<p class="sec gris">${E.sinFoto ? 'Todos los gastos tienen su foto.' : 'No hay movimientos en este mes. Toca el botón amarillo para cargar el primero.'}</p>`}`;
}

/* ================= Arqueo del auto ================= */
const arqDe = s => E.regs.get('arq-' + s) || { t: 'arq', id: 'arq-' + s, semana: s, uberEf: null, uberMp: null, contado: null, marcas: {} };
function verAuto() {
  const lun = E.semana || (E.semana = M.lunesDe(hoy())), a = arqDe(lun), r = M.arqueo(a, movs()), fijo = !!r.registrado;
  const campo = (k, t, ay = '') => `<div class="campo"><label for="${k}">${t}</label>${ay ? `<small class="gris">${ay}</small>` : ''}<div class="plata"><input id="${k}" data-arq="${k}" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(a[k])}"${fijo ? ' disabled' : ''}></div></div>`;
  return `<header class="mitad">${tope(`<span class="mes">Arqueo del auto</span>`)}<div class="tope" style="padding-bottom:14px"><button class="x" data-a="semana" data-v="-7" aria-label="Semana anterior">${I('<path d="M15 5l-7 7 7 7"/>')}</button><h1 style="font-size:21px">${semTxt(lun)}</h1><button class="x" data-a="semana" data-v="7" aria-label="Semana siguiente"${lun >= M.lunesDe(hoy()) ? ' disabled style="opacity:.3"' : ''}>${I('<path d="M9 5l7 7-7 7"/>')}</button></div></header>
  <div class="cuerpo"><h2>Lo que dice Uber Driver</h2>${campo('uberEf', 'Cobrado en efectivo')}${campo('uberMp', 'Cobrado por tarjeta o transferencia')}
  <div id="arq-falta">${arqFalta(a, r)}</div>
  <h2 style="margin-top:8px">Lo que salió esta semana</h2><div>${r.salidas.length ? r.salidas.map(s => `<label class="marca"><input type="checkbox" data-marca="${esc(s.mov.id)}"${s.cuenta ? ' checked' : ''}${fijo ? ' disabled' : ''}><span>${esc(s.mov.detalle)}<small>${diaTxt(s.mov.fecha)}. ${s.ticket ? 'Con ticket' : s.mov.tipo === T.TRA ? 'Pasó a otra caja' : s.mov.tipo === T.ADE ? 'Ya anotado a D' : 'Sin foto, ya anotado a D'}</small></span><span class="num">${plata(s.mov.monto)}</span></label>`).join('') : '<p class="gris">Todavía no hay gastos cargados desde Caja Efectivo D o Mercado Pago D.</p>'}
  <p class="chico gris" style="margin-top:8px">Deja marcado solo lo que se pagó con dinero del auto.</p></div>
  <h2 style="margin-top:8px">Lo que hay de verdad</h2>${campo('contado', 'Efectivo y saldo contado', 'Solo el dinero del auto de esta semana, sin el cambio con el que arrancó.')}
  <div id="arq-res">${arqRes(a, r)}</div></div>`;
}
function arqFalta(a, r) {
  if (r.registrado || (a.uberEf == null && a.uberMp == null)) return '';
  return [['faltaCargarEf', 'efectivo', 'Caja Efectivo D', a.uberEf], ['faltaCargarMp', 'tarjeta o transferencia', 'Mercado Pago D', a.uberMp]].filter(x => x[3] != null && r[x[0]] !== 0).map(([k, t, c]) =>
    r[k] > 0 ? `<p class="nota">En la app faltan ${plata(r[k])} de cobros en ${t} de esta semana. <button class="enlace" data-a="cargarUber" data-v="${r[k]}|${c}">Cargarlos ahora</button></p>`
      : `<p class="nota">En la app hay ${plata(-r[k])} más de cobros en ${t} que en Uber. Revisa si algo se cargó dos veces.</p>`).join('');
}
function arqRes(a, r) {
  const f = (t, v, c = '') => `<div class="fila ${c}"><b>${t}</b><span class="num">${v}</span></div>`;
  let h = f('Total según Uber', plata(r.uber)) + f('Gastos justificados con ticket', plata(-r.justificados)) + f('Saldo teórico de D', plata(r.teorico), 'tot');
  if (r.faltante === null) return h + '<p class="gris">Escribe lo contado para ver si falta dinero.</p>';
  h += f('Contado', plata(a.contado)) + f(r.faltante < 0 ? 'Sobrante' : 'Faltante no justificado', plata(Math.abs(r.faltante)), 'tot');
  if (r.registrado) {
    const sig = r.aRegistrar !== r.registrado.monto;
    return h + `<p class="nota ok"><b>Adelanto Registrado OK.</b> ${plata(r.registrado.monto)} anotados en Personal D.</p>${sig ? `<p class="nota" style="margin-top:8px">Después de cerrar cambiaron los gastos de la semana: ahora el adelanto daría ${plata(r.aRegistrar)}.</p>` : ''}<button class="btn rojo" data-a="anularAdl">Anular y volver a contar</button>`;
  }
  if (r.faltante > 0 && r.yaCargo) h += `<p class="nota" style="margin-bottom:10px">De ese faltante, ${plata(Math.min(r.yaCargo, r.faltante))} ya figuran a cargo de D en la app. No se cobran dos veces.</p>`;
  if (r.aRegistrar > 0) return h + `<button class="btn" data-a="registrarAdl">Registrar Adelanto de ${plata(r.aRegistrar)}</button>`;
  return h + `<p class="nota ok">${r.faltante < 0 ? 'Hay más dinero del esperado. Suele ser un cobro sin cargar o una propina.' : 'La semana cuadra. No hay nada para registrar.'}</p>`;
}

/* ================= Más ================= */
function verMas() {
  const i = (a, ic, t, s) => `<li><button data-a="${a}">${ic}<span>${t}<small>${s}</small></span></button></li>`;
  return `<header class="mitad">${tope('<span class="mes">Más</span>')}<h1 class="titulo">Configuración y ayuda</h1></header>
  <section class="sec"><ul class="filas menu">${i('conceptos', IC.lista, 'Catálogo de conceptos', 'Agregar, editar o eliminar los botones de carga')}${i('glosario', IC.ayuda, 'Glosario', 'Qué significa cada número')}${i('congelados', IC.N1, 'Congelados', 'Avisa 4 días antes de quedarse sin stock')}${i('datos', IC.planilla, 'Planilla y respaldo', 'Ver, descargar y restaurar los datos')}
  ${DEMO ? '' : i('conexion', IC.cel, 'Conectar los celulares', E.kv.invitado ? 'Invitado: copia de práctica' : E.kv.con ? 'Conectado a la planilla' : 'Todavía no está conectado')}${i('dia0', IC.bandera, 'Saldos del Día 0', 'Cuánto dinero había en cada caja al empezar')}${i('quien', IC.persona, 'Este celular es de ' + E.kv.yo, 'Toca para cambiarlo')}${E.kv.modo === 'prueba' ? i('empezar', IC.galeria, 'Datos de ejemplo', 'Reiniciar el ejemplo o empezar con datos reales') : ''}${i('verificar', IC.tilde, 'Probar los cálculos', 'Compara los 400 movimientos de ejemplo con sus resultados')}</ul></section>`;
}

/* ================= Catálogo de conceptos ================= */
function verConceptos() {
  const u = E.catU, { activos, bajas } = M.catalogo(u, cambiosCat());
  const sub = c => `${c.t}${c.c ? '. ' + c.c : ''}${c.m ? '. ' + plata(c.m) : ''}`;
  return `<header class="mitad">${tope(`<button class="mes" data-a="ir" data-v="mas">${I('<path d="M15 5l-7 7 7 7"/>')}Configuración</button>`)}<h1 class="titulo">Catálogo de conceptos</h1></header>
  <section class="sec"><div class="chips" role="group" aria-label="Unidad">${Object.keys(M.UNIDADES).map(k => `<button data-a="catU" data-v="${k}" aria-pressed="${k === u}">${k}</button>`).join('')}</div></section>
  <section class="sec"><h2>${M.nombre(u)}</h2><ul class="filas">${activos.map(c => c.fijo
    ? `<li><div class="fila concepto"><b>${esc(c.d)}</b><span class="tipo">${IC.candado}Protegido</span><small>${sub(c)}</small></div></li>`
    : `<li><button class="fila concepto" data-a="conEditar" data-v="${esc(c.id)}"><b>${esc(c.d)}</b><u>Editar</u><small>${sub(c)}</small></button></li>`).join('')}</ul>
  <button class="btn" style="margin-top:16px" data-a="conNuevo">${IC.mas}Agregar concepto</button>
  <p class="chico gris" style="margin-top:12px">Los cambios llegan a los dos celulares. Los movimientos ya cargados conservan el texto con que se guardaron.</p></section>
  ${bajas.length ? `<section class="sec"><h2>Eliminados</h2><ul class="filas">${bajas.map(c => `<li><button class="fila concepto" data-a="conRecuperar" data-v="${esc(c.id)}"><b class="gris">${esc(c.d)}</b><u>Recuperar</u></button></li>`).join('')}</ul></section>` : ''}`;
}
function pintarConcepto() {
  const c = E.con, alto = hoja.scrollTop, chip = (l, k, act) => `<div class="chips">${l.map(([v, t]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${c[k] === v}">${t}</button>`).join('')}</div>`, dos = l => l.map(x => [x, x]);
  abrirHoja(`${cabHoja(c.id ? 'Editar concepto' : 'Agregar concepto')}<div class="cuerpo">
  ${c.id ? `<p class="gris">${M.nombre(c.unidad)}</p>` : `<div class="campo"><span>Unidad</span>${chip(Object.keys(M.UNIDADES).map(u => [u, M.nombre(u)]), 'unidad', 'conUnidad')}</div>`}
  <div class="campo"><label for="con-d">Nombre</label><input id="con-d" data-con="d" maxlength="80" autocomplete="off" value="${esc(c.d)}">${c.id ? '<small class="gris">Vale para lo que carguen desde ahora. Lo anterior conserva su nombre.</small>' : ''}</div>
  <div class="campo"><span>Tipo</span>${chip(dos(M.PERMITIDOS[c.unidad]), 'tipo', 'conTipo')}</div>
  <div class="campo"><span>Caja sugerida (opcional)</span>${chip([['', 'Ninguna'], ...dos(M.CAJAS)], 'caja', 'conCaja')}</div>
  <div class="campo"><label for="con-m">Monto sugerido (opcional)</label><div class="plata"><input id="con-m" data-con="monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(c.monto)}"></div></div>
  <div class="pie"><p class="error" id="con-e" role="alert"></p><button class="btn" data-a="conGuardar">Guardar concepto</button></div>
  ${c.id ? `<button class="btn rojo" data-a="conEliminar">Eliminar concepto</button>` : ''}</div>`);
  hoja.scrollTop = alto;
}
const regConcepto = c => ({ ...(E.regs.get(c.id) || {}), t: 'cat', id: c.id, unidad: c.unidad, d: c.d, tipo: c.t, caja: c.c || '', monto: c.m || null, borrado: false });

/* ================= Pintado ================= */
const VISTAS = { inicio: verInicio, movs: verMovs, auto: verAuto, mas: verMas, conceptos: verConceptos };
function pintar() {
  if (!M.meses(movs(), hoy().slice(0, 7)).includes(E.mes)) E.mes = refHoy().slice(0, 7);
  $('#vista').innerHTML = (E.kv.invitado ? '<p class="franja"><b>Invitado: copia de práctica.</b> Nada de lo que hagas llega a N y D.</p>' : '') + VISTAS[E.vista]();
  const b = (v, ic, t) => `<button data-a="ir" data-v="${v}"${E.vista === v || (v === 'mas' && E.vista === 'conceptos') ? ' aria-current="page"' : ''}>${ic}${t}</button>`;
  $('#nav').innerHTML = `<div>${b('inicio', IC.inicio, 'Inicio')}${b('movs', IC.lista, 'Movimientos')}<button class="mas" data-a="nuevo" aria-label="Cargar movimiento">${IC.mas}</button>${b('auto', IC.auto, 'Auto')}${b('mas', IC.otros, 'Más')}</div>`;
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
  E.f = { unidad: '', detalle: '', otros: false, tipo: '', caja: '', cajaDestino: '', monto: null, fecha: hoy(), resp: E.kv.yo || 'N', obs: '', pers: '', foto: null, mini: '', p2: 0, p4: 0, ...x };
  if (hoja.open) hoja.close();
  pintarForm(); if (!carga.open) carga.showModal(); carga.scrollTop = 0; anotarBorrador();
}
function elegirDetalle(c) {
  const f = E.f, ult = !c.otros && usoMasReciente(c);
  f.detalle = c.d; f.concepto = c.id; f.flex = !!c.flex; f.otros = !!c.otros; f.tipo = c.t; f.pers = '';
  f.caja = ult ? ult.caja : c.c || (f.resp === 'D' ? 'Caja Efectivo D' : 'Caja Efectivo N');
  if (c.m && f.monto == null) f.monto = c.m;
  if (c.flex) { f.p2 = f.unidad === 'N2' ? 1 : 0; f.p4 = f.unidad === 'N4' ? 1 : 0; }
}
const esFlex = f => !f.id && !!f.flex;
function pintarForm() {
  const f = E.f, alto = carga.scrollTop; let h = `<div class="hcab"><h2>${f.id ? 'Editar movimiento' : 'Cargar movimiento'}</h2><button class="x" data-a="cerrarForm" aria-label="Cerrar">${IC.x}</button></div><div class="cuerpo">`;
  if (f.foto && !f.detalle) h += `<div class="puesta">${mini(f)}<span>Foto lista. Ahora elige de qué es.</span></div>`;
  if (!f.unidad) h += `<div class="campo"><span>¿De qué es?</span><div class="unis">${Object.entries(M.UNIDADES).map(([u, n]) => `<button class="${u}" data-a="fUnidad" data-v="${u}"><span class="cab" style="align-items:center">${IC[u]}<small class="gris">${u}</small></span>${n}</button>`).join('')}</div></div></div>`;
  else {
    h += `<div class="cab"><h2>${M.nombre(f.unidad)}</h2><button class="enlace" data-a="fUnidad" data-v="">Cambiar</button></div>`;
    if (!f.detalle) h += `<div class="chips gran">${cat(f.unidad).map(c => `<button data-a="fDetalle" data-v="${esc(c.id)}">${esc(c.d)}</button>`).join('')}</div></div>`;
    else h += cuerpoForm(f);
  }
  carga.innerHTML = h; carga.scrollTop = alto; anotarBorrador();
}
function cuerpoForm(f) {
  const tra = f.tipo === T.TRA, chips = (k, act) => `<div class="chips">${M.CAJAS.map(c => `<button data-a="${act}" data-v="${c}" aria-pressed="${f[k] === c}">${c}</button>`).join('')}</div>`;
  const cab = `<div class="cab"><b style="font-size:18px;line-height:1.25">${esc(f.detalle)}</b><button class="enlace" data-a="fDetalleOtro">Cambiar</button></div>`;
  let h = f.otros ? `<div>${cab}</div><div class="campo"><span>Tipo</span><div class="chips">${M.PERMITIDOS[f.unidad].map(t => `<button data-a="fTipo" data-v="${t}" aria-pressed="${f.tipo === t}">${t}</button>`).join('')}</div>${ayudaTipo(f)}</div>
    <div class="campo"><label for="f-pers">Detalle personalizado (opcional)</label><input id="f-pers" data-f="pers" maxlength="80" autocomplete="off" placeholder="Qué fue" value="${esc(f.pers)}"></div>`
    : `<div>${cab}<div class="tipo">${IC.candado}${f.tipo}</div></div>`;
  h += `<div class="campo"><label for="f-monto">Monto</label><div class="plata gran"><input id="f-monto" data-f="monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(f.monto)}"></div></div>`;
  if (esFlex(f)) h += `<div class="campo"><span>¿Cuántos paquetes eran de cada negocio?</span>${[['p2', 'Tienda Online'], ['p4', 'Local Paquetería']].map(([k, t]) => `<div class="cab" style="align-items:center"><span>${t}<small class="gris num" id="flex-${k}" style="display:block"></small></span><span style="display:flex;align-items:center;gap:6px"><button class="x btn sec2" style="width:48px;min-height:48px" data-a="fPaq" data-v="${k}|-1" aria-label="Uno menos de ${t}">−</button><b class="num" style="min-width:30px;text-align:center;font-size:20px">${f[k]}</b><button class="x btn sec2" style="width:48px;min-height:48px" data-a="fPaq" data-v="${k}|1" aria-label="Uno más de ${t}">+</button></span></div>`).join('')}</div>`;
  h += `<div class="campo"><span>${tra ? 'Sale de' : M.signo(f) > 0 ? '¿Dónde entró el dinero?' : '¿De dónde salió el dinero?'}</span>${chips('caja', 'fCaja')}</div>`;
  if (tra) h += `<div class="campo"><span>Entra en</span>${chips('cajaDestino', 'fDestino')}</div>`;
  const pide = M.pideFoto(f);
  h += `<div class="campo"><span>Comprobante</span>${f.foto ? `<div class="puesta">${mini(f)}<button class="enlace" data-a="fQuitarFoto">Quitar foto</button></div>` : botonesFoto('form')}</div>
  <div class="campo"><span>¿Quién lo hizo y cuándo?</span><div style="display:grid;grid-template-columns:110px 1fr;gap:8px"><div class="seg">${['N', 'D'].map(q => `<button data-a="fResp" data-v="${q}" aria-pressed="${f.resp === q}">${q}</button>`).join('')}</div><input type="date" id="f-fecha" data-f="fecha" aria-label="Fecha" value="${f.fecha}" max="${hoy()}"></div></div>
  <div class="campo"><label for="f-obs">Observaciones (opcional)</label><textarea id="f-obs" data-f="obs" maxlength="300" placeholder="Ej.: pagado mitad efectivo y mitad MP">${esc(f.obs)}</textarea></div>
  <div class="pie">${pide && !f.foto ? `<p class="chico gris">Sin foto, este gasto lo paga ${f.resp} hasta que la adjunte.</p>` : ''}<p class="error" id="f-error" role="alert"></p><button class="btn" data-a="fGuardar">${pide && !f.foto ? 'Guardar sin foto' : 'Guardar'}</button></div></div>`;
  return h;
}
// Con "Otros" se puede combinar cualquier tipo: se aclara a quién le toca cuando no es obvio.
function ayudaTipo(f) {
  const neg = M.esNegocio(f.unidad), per = f.unidad === 'P2' ? 'N' : f.unidad === 'P3' ? 'D' : '';
  const t = f.tipo === T.ADE && !per ? `Se le descuenta entero a ${f.resp}, no a ${M.UNIDADES[f.unidad]}.` : f.tipo === T.ING && per ? `Es dinero que vuelve: suma a favor de ${per}.` : f.tipo === T.ING && !neg ? 'Es una devolución: baja los gastos del hogar.' : '';
  return t && `<small class="gris">${t}</small>`;
}
const botonesFoto = d => `<div class="foto"><label class="btn sec2">${IC.foto}Tomar foto<input type="file" id="cam-${d}" accept="image/*" capture="environment" data-foto="${d}"></label><label class="btn sec2">${IC.galeria}Elegir foto<input type="file" id="gal-${d}" accept="image/*,application/pdf" data-foto="${d}"></label></div>`;
function pintarFlex() { const f = E.f; if (!f || !esFlex(f)) return; const [a, b] = M.repartirFlex(f.monto || 0, f.p2, f.p4), x = $('#flex-p2'), y = $('#flex-p4'); if (x) { x.textContent = plata(a); y.textContent = plata(b); } }
let guardandoForm = false;
async function guardarForm() {
  if (guardandoForm) return; const f = E.f, err = t => { $('#f-error').textContent = t; };
  const { p2: a2, p4: a4, otros, pers, deBandeja, flex, ...b } = f, base = { ...b, t: 'mov', id: f.id || nid('mov'), detalle: f.detalle + (otros && pers.trim() ? ': ' + pers.trim() : ''), obs: f.obs.trim(), monto: f.monto || 0, cajaDestino: f.tipo === T.TRA ? f.cajaDestino : '' };
  let regs = [base];
  if (esFlex(f)) {
    if (!a2 && !a4) return err('Indica al menos un paquete.');
    const [m2, m4] = M.repartirFlex(base.monto, a2, a4), g = nid('g');
    regs = [['N2', m2, a2], ['N4', m4, a4]].filter(x => x[2]).map(([u, m, n]) => ({ ...base, id: nid('mov'), unidad: u, ...(c => ({ detalle: c.d, concepto: c.id }))(cat(u).find(c => c.flex) || M.CATALOGO[u].find(c => c.flex)), monto: m, paquetes: n, grupo: a2 && a4 ? g : '' }));
  }
  for (const r of regs) { const e = M.validar(r); if (e) return err(e); }
  if (base.fecha > hoy()) return err('La fecha no puede ser futura.');
  guardandoForm = true;
  try {
    if (f.foto) { const x = await BD.leer('fotos', f.foto); if (x && x.bandeja) { await BD.poner('fotos', { ...x, bandeja: false }); E.bandeja = E.bandeja.filter(y => y.id !== f.foto); } }
    E.f = null; await guardar(regs); anotarBorrador(); carga.close();
    aviso(regs.length > 1 ? 'Guardado y repartido entre los dos negocios' : 'Guardado: ' + plata(M.signo(base) * base.monto, base.tipo !== T.TRA));
    if (E.bandeja.length && f.deBandeja) ticket(E.bandeja[0].id);
  } catch (e) { E.f = E.f || f; err('No se pudo guardar: ' + e.message); }
  finally { guardandoForm = false; }
}
carga.addEventListener('close', () => { E.f = null; anotarBorrador(); });

/* ================= Hojas: detalle, bandeja, ajustes ================= */
async function verMov(id) {
  const m = E.regs.get(id); if (!m) return; const d = (t, v, largo) => v ? `<div class="dato${largo ? ' largo' : ''}"><span>${t}</span><span>${v}</span></div>` : '';
  abrirHoja(`${cabHoja(esc(m.detalle))}<div class="cuerpo"><p class="num ${m.tipo === T.TRA ? '' : color(M.signo(m))}" style="font-size:34px;font-weight:700;line-height:1">${m.tipo === T.TRA ? plata(m.monto) : plata(M.signo(m) * m.monto, true)}</p>
  <div>${d('Fecha', diaTxt(m.fecha))}${d('Unidad', M.nombre(m.unidad))}${d('Tipo', m.tipo)}${d(m.tipo === T.TRA ? 'Sale de' : 'Caja', m.caja)}${d('Entra en', m.cajaDestino)}${d('Lo hizo', m.resp)}${m.por && m.por !== m.resp ? d('Lo cargó', esc(m.por)) : ''}${d('Paquetes', m.paquetes)}${d('Observaciones', esc(m.obs), 1)}</div>
  <div id="foto-grande">${m.foto ? '<p class="gris">Abriendo el comprobante…</p>' : M.pideFoto(m) ? `<p class="nota" style="margin-bottom:10px">Sin foto: lo paga ${m.resp} hasta adjuntarla.</p>${botonesFoto('mov:' + esc(m.id))}` : ''}</div>
  <button class="btn sec2" data-a="editar" data-v="${esc(id)}">Editar</button><button class="btn rojo" data-a="borrar" data-v="${esc(id)}">Borrar</button></div>`);
  if (!m.foto) return;
  let u = null; try { u = await traerFoto(m.foto); } catch {}
  const c = $('#foto-grande'); if (!c) return;
  if (!u) c.innerHTML = '<p class="gris">El comprobante está en el otro celular o en la planilla. Se ve cuando haya internet.</p>';
  else if (/^data:application\/pdf/.test(u)) { const b = await (await fetch(u)).blob(); c.innerHTML = '<a class="btn sec2" target="_blank" rel="noopener">Abrir el PDF</a>'; c.firstChild.href = URL.createObjectURL(b); }
  else if (/^data:image\//.test(u)) { c.innerHTML = '<img class="grande" alt="Comprobante">'; c.firstChild.src = u; }
}
function verBandeja() {
  abrirHoja(`${cabHoja('Tickets sin cargar')}<div class="cuerpo"><div class="chips">${E.bandeja.map(f => `<button data-a="ticket" data-v="${esc(f.id)}" aria-label="Cargar ticket">${mini(f)}</button>`).join('')}</div><p class="gris chico">Toca uno para cargarlo.</p></div>`);
}
function ticket(id) {
  const f = E.bandeja.find(f => f.id === id); if (!f) return;
  const sf = movs().filter(M.sinRespaldo).sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!sf.length) return abrirForm({ foto: id, mini: f.mini, deBandeja: 1 });
  abrirHoja(`${cabHoja('Ticket de WhatsApp')}<div class="cuerpo">${f.mini === 'pdf' ? mini(f) : `<img class="grande" style="max-height:32dvh;object-fit:contain" src="${esc(f.data)}" alt="Ticket">`}<button class="btn" data-a="ticketNuevo" data-v="${esc(id)}">Cargar como movimiento nuevo</button>
  <div><b>O es la foto de un gasto ya cargado:</b><ul class="filas">${sf.slice(0, 12).map(m => `<li><button class="fila" data-a="ticketA" data-v="${esc(id)}|${esc(m.id)}"><b>${esc(m.detalle)}</b><span class="num">${plata(m.monto)}</span><small>${diaTxt(m.fecha)}, lo hizo ${m.resp}</small></button></li>`).join('')}</ul></div>
  <button class="btn rojo" data-a="descartar" data-v="${esc(id)}">Descartar esta foto</button></div>`);
}
async function adjuntar(idMov, f) {
  const m = E.regs.get(idMov); await BD.poner('fotos', { ...(await BD.leer('fotos', f.id)), bandeja: false }); E.bandeja = E.bandeja.filter(x => x.id !== f.id);
  await guardar({ ...m, foto: f.id, mini: f.mini }); if (hoja.open) hoja.close(); aviso('Foto adjuntada. El gasto ya cuenta para ' + M.UNIDADES[m.unidad]);
}
function verDia0() {
  const f = E.regs.get('ini-0')?.fecha || hoy();
  if (E.kv.modo === 'prueba') return empezar();
  abrirHoja(`${cabHoja('Saldos del Día 0')}<div class="cuerpo"><p>Cuánto dinero había en cada caja al empezar. No cuenta como ganancia. Deja en blanco las que estaban en cero.</p>
  <div class="campo"><label for="d0-f">Fecha de inicio</label><input type="date" id="d0-f" value="${f}" max="${hoy()}"></div>${M.CAJAS.map((c, i) => `<div class="campo"><label for="d0-${i}">${c}</label><div class="plata"><input id="d0-${i}" data-plata inputmode="decimal" autocomplete="off" placeholder="0" value="${aTexto(E.regs.get('ini-' + i)?.borrado ? null : E.regs.get('ini-' + i)?.monto || null)}"></div></div>`).join('')}
  <div class="campo"><label for="d0-obs">Observaciones (opcional)</label><textarea id="d0-obs" maxlength="300">${esc(E.regs.get('ini-0')?.obs)}</textarea></div>
  <div class="pie"><button class="btn" data-a="guardarDia0">Guardar saldos</button></div></div>`);
}
function empezar() {
  abrirHoja(`${cabHoja('Empezar con los datos reales')}<div class="cuerpo"><p>Se borran los datos de ejemplo y todo lo que hayas cargado para probar. Los conceptos que hayas agregado al catálogo se conservan. Después anotas cuánto dinero hay en cada caja.</p>${DEMO ? '<p class="nota">Esta es la versión de muestra: guarda solo en este navegador y no se comparte entre celulares. Para usarla de verdad sigue la guía de instalación.</p>' : '<p class="nota">Si van a usarla en los dos celulares, conecta primero la planilla: los saldos se cargan una sola vez.</p><button class="btn" data-a="conexion">Conectar la planilla</button>'}<button class="btn ${DEMO ? '' : 'sec2'}" data-a="borrarPrueba">Borrar el ejemplo y empezar</button><button class="btn sec2" data-a="reiniciarEjemplo">Volver al ejemplo original</button></div>`);
}
const fechaHora = t => new Date(t).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function verConexion() {
  if (DEMO) return aviso('En la muestra no hay sincronización');
  const c = E.kv.con, p = [...E.regs.values()].filter(r => r.p).length;
  if (E.kv.invitado) return abrirHoja(`${cabHoja('Modo invitado')}<div class="cuerpo"><p>Estás usando una copia de los datos de N y D${E.kv.ultima ? ' del ' + fechaHora(E.kv.ultima) : ''}. Puedes probar lo que quieras: nada se envía a la planilla.</p><button class="btn" data-a="actualizarCopia">Traer una copia nueva</button><p class="chico gris">Descarta lo que hayas probado y baja los datos actuales.</p><button class="btn rojo" data-a="salirInvitado">Salir y borrar la copia</button></div>`);
  abrirHoja(c ? `${cabHoja('Planilla conectada')}<div class="cuerpo"><p>${E.nube === 'mal' ? `<span class="error">${esc(E.error)}</span>` : 'Los dos celulares comparten los mismos datos.'}</p><p class="gris">${E.kv.ultima ? 'Última sincronización: ' + fechaHora(E.kv.ultima) + '. ' : ''}${p ? `Quedan ${p} cambios por enviar.` : 'No queda nada por enviar.'}</p><button class="btn" data-a="sincAhora">Sincronizar ahora</button>${E.kv.planilla ? `<a class="btn sec2" href="${esc(E.kv.planilla)}" target="_blank" rel="noopener">Abrir la planilla</a>` : ''}<button class="btn rojo" data-a="desconectar">Desconectar este celular</button></div>`
    : `${cabHoja('Conectar los celulares')}<div class="cuerpo"><p>Pega el código que da la planilla en el menú <b>N y D</b>, opción <b>Código para conectar los celulares</b>. Es el mismo para los dos.</p><div class="campo"><label for="codigo">Código de conexión</label><textarea id="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="NYD1."></textarea></div><p class="error" id="c-error" role="alert"></p><button class="btn" data-a="conectar">Conectar</button></div>`);
}
async function conectar() {
  const err = t => { const e = $('#c-error'); if (e) e.textContent = t; }, b = $('[data-a=conectar]'); let con;
  try { const t = $('#codigo').value.replace(/\s/g, ''), x = JSON.parse(atob(t.replace(/^NYD(1|INV)\./, '').replace(/-/g, '+').replace(/_/g, '/'))); if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(x.u) && !window.NYD_PRUEBA || !x.k) throw 0; con = { u: x.u, k: x.k }; } catch { return err('Ese código no es válido. Cópialo entero, desde las letras NYD.'); }
  b.disabled = true; b.textContent = 'Conectando'; err('');
  try {
    const r = await llamar({ a: 'hola' }, con), ejemplo = E.kv.modo === 'prueba', nueva = E.kv.antes !== con.u;
    porConectar = { con, nueva, planilla: r.planilla || '', invitado: !!r.invitado };
    // Lo propio de este celular: en el ejemplo solo cuentan los cambios al catálogo.
    const propios = [...E.regs.values()].filter(x => ejemplo ? x.t === 'cat' : x.t === 'cat' || !x.borrado);
    if (propios.length && (nueva || ejemplo || r.invitado)) preguntarConexion(propios, ejemplo); else await terminarConexion(ejemplo || !!r.invitado);
  } catch (e) { b.disabled = false; b.textContent = 'Conectar'; err(e.name === 'TypeError' ? 'No se pudo llegar a la planilla. Revisa internet y que la implementación diga "Cualquier usuario".' : e.message); }
}
let porConectar = null;
// Un celular con datos nunca sube nada sin preguntar: podrían ser pruebas o de otra planilla.
function preguntarConexion(l, ejemplo) {
  const n = t => l.filter(x => x.t === t).length, c = (k, uno, varios) => k ? `${k} ${k === 1 ? uno : varios}` : '', que = [c(n('mov'), 'movimiento', 'movimientos'), c(n('arq'), 'arqueo', 'arqueos'), c(n('stk'), 'producto', 'productos'), c(n('cat'), 'cambio en el catálogo', 'cambios en el catálogo')].filter(Boolean).join(', '), inv = porConectar.invitado;
  abrirHoja(`${cabHoja('Este celular ya tiene datos')}<div class="cuerpo"><p>Aquí hay guardado: <b>${que}</b>. ${inv ? 'Para entrar como invitado hay que reemplazarlo por la copia de N y D.' : '¿Qué hacemos con eso?'}</p>
  <button class="btn" data-a="usarPlanilla">${inv ? 'Reemplazar por la copia' : 'Usar solo los datos de la planilla'}</button><p class="chico gris">${inv ? 'Se borra lo de este celular.' : 'Recomendado. Se borra lo de este celular y se baja lo que ya está en la planilla.'}</p>
  ${inv ? '' : '<button class="btn sec2" data-a="sumarCelular">Sumar los de este celular a la planilla</button><p class="chico gris">Solo si son datos reales de N y D que todavía no están en la planilla.</p>'}
  ${ejemplo || E.kv.invitado ? '' : '<button class="btn sec2" data-a="json">Guardar antes un respaldo</button>'}<button class="btn rojo" data-a="cerrar">Cancelar, no conectar</button></div>`);
}
async function terminarConexion(soloPlanilla) {
  const x = porConectar; if (!x) return; porConectar = null; hoja.querySelectorAll('button').forEach(b => { b.disabled = true; });
  if (soloPlanilla) await vaciarTodo(true);
  else {
    const l = [...E.regs.values()].map(r => ({ ...r, p: 1 })); await BD.poner('regs', l); l.forEach(r => E.regs.set(r.id, r));
    if (x.nueva) await BD.poner('fotos', (await BD.todos('fotos')).filter(f => f.subida).map(f => ({ ...f, subida: false })));
  }
  await setKV({ con: x.con, antes: x.con.u, invitado: x.invitado, modo: 'real', rev: 0, planilla: x.planilla }); ubicar(); pintar(); await sincronizar(true); hoja.close(); E.vista = 'inicio'; pintar(); scrollTo(0, 0);
  aviso(E.nube !== 'ok' ? 'Conectado, falta terminar de sincronizar' : x.invitado ? 'Copia de práctica lista' : 'Celular conectado');
  if (!x.invitado && E.nube === 'ok' && !movs().some(m => m.tipo === T.INI)) verDia0();
}
async function olvidarCopia() { await vaciarTodo(true); await setKV({ con: null, antes: '', invitado: false, planilla: '', modo: '' }); await cargarPrueba().catch(() => setKV({ modo: 'real' })); ubicar(); E.vista = 'inicio'; nube('off'); pintar(); }
// Si N anuló el código, la copia se borra la próxima vez que se abre la app con internet.
async function revisarInvitado() { try { await llamar({ a: 'hola' }); } catch (e) { if (e.clave) { await olvidarCopia(); abrirHoja(`${cabHoja('El acceso de invitado terminó')}<div class="cuerpo"><p>N anuló el código. La copia de sus datos se borró de este celular.</p><button class="btn sec2" data-a="cerrar">Entendido</button></div>`); } } }
function verCongelados() {
  const l = de('stk').map(p => ({ ...p, h: M.stock(p, refHoy()) })).sort((a, b) => (a.h.dias ?? 999) - (b.h.dias ?? 999));
  abrirHoja(`${cabHoja('Congelados')}<div class="cuerpo">${l.map(({ h, ...p }) => `<div class="${h.alerta ? 'nota' : ''}"><div class="cab"><b style="font-size:18px">${esc(p.nombre)}</b><b class="num">${h.quedan} u.</b></div><p class="chico">${h.dias === null ? 'Sin ventas por semana cargadas.' : `Se venden ${p.semanal} por semana. ${h.quedan ? `Alcanza hasta el ${diaTxt(h.agota)}.` : 'Ya se terminó.'} ${h.alerta ? '<b>Hay que producir ya.</b>' : 'Producir antes del ' + diaTxt(h.producir) + '.'}`}</p><div style="display:flex;gap:20px"><button class="enlace" data-a="stk" data-v="${esc(p.id)}">Volver a contar</button><button class="enlace" data-a="stkBorrar" data-v="${esc(p.id)}">Quitar</button></div></div>`).join('') || '<p>Anota cuántas unidades hay de cada producto y cuántas se venden por semana. La app avisa 4 días antes de que se terminen.</p>'}<button class="btn" data-a="stk" data-v="">Agregar producto</button></div>`);
}
function formStk(id) {
  const p = E.regs.get(id) || {}, n = p.id ? M.stock(p, refHoy()).quedan : '';
  abrirHoja(`${cabHoja(p.id ? 'Volver a contar' : 'Agregar producto')}<div class="cuerpo"><div class="campo"><label for="s-n">Producto</label><input id="s-n" maxlength="40" autocomplete="off" value="${esc(p.nombre)}"></div><div class="campo"><label for="s-c">Unidades que hay hoy</label><input id="s-c" inputmode="numeric" autocomplete="off" value="${n}"></div><div class="campo"><label for="s-v">Unidades que se venden por semana</label><input id="s-v" inputmode="numeric" autocomplete="off" value="${esc(p.semanal)}"></div><p class="error" id="s-e" role="alert"></p><button class="btn" data-a="stkGuardar" data-v="${esc(id)}">Guardar</button></div>`);
}
const GLOSARIO = [
  ['saldo', 'Saldo real disponible', 'Lo que cada uno puede ahorrar, mandar a la familia o gastar sin tocar el dinero de los negocios. Si da negativo, ya usó dinero que no era suyo y se descuenta el mes que viene.'],
  ['', 'Resultado del mes', 'La mitad de la ganancia, menos la mitad del hogar, menos lo que cada uno gastó o retiró para sí.'],
  ['', 'Viene de meses anteriores', 'La suma de todos los resultados previos. Lo que no se retiró queda a favor; lo que se gastó de más queda en contra.'],
  ['flujo', 'Flujo neto a repartir', 'Lo que entró en el negocio menos la mercadería y menos los gastos. Se juntan los cuatro negocios y después se divide a la mitad. Si uno dio pérdida, la cubren los otros: no hay préstamos.'],
  ['', 'Margen operativo', 'Lo que entró menos los gastos, sin contar la mercadería. Sirve para ver si el negocio se sostiene, aunque ese mes se haya comprado mucho stock.'],
  ['', 'Compra de mercadería y gasto operativo', 'Mercadería es lo que después se vende o se usa para producir. Gasto es lo que se paga para funcionar: alquiler, combustible, envíos, servicios.'],
  ['', 'Hogar 50/50', 'Lo de la casa: alquiler, gastos comunes, servicios, supermercado. Va siempre mitad y mitad, sin importar quién pagó ni de qué caja salió.'],
  ['', 'Adelanto personal', 'Dinero que alguien retiró para sí. Se le descuenta entero a esa persona.'],
  ['', 'Gasto sin foto', 'Regla de oro: sin comprobante no se descuenta del negocio ni del hogar. El dinero igual salió, así que queda a cargo de quien lo gastó. Cuando adjunta la foto, pasa solo al negocio. Sirve también una captura del pago.'],
  ['', 'Dinero en las cajas', 'Cuánto debería haber en cada billetera. Que una caja tenga mucho no significa que sea ganancia: puede ser dinero del otro o del Día 0.'],
  ['', 'Transferencia entre cajas', 'Pasar dinero de una cuenta a otra. No es ingreso ni gasto, solo cambia de lugar.'],
  ['', 'Día 0', 'El dinero que ya había al empezar a usar la app. Suma en las cajas pero no es ganancia de ningún mes.'],
  ['', 'Arqueo del auto', 'Una vez por semana: lo que dice Uber, menos los gastos con ticket, tiene que dar lo que hay contado. Lo que falta se anota como adelanto de D.'],
  ['', 'Envíos cobrados en el mostrador', 'Registra el efectivo cuando el cliente paga. Cuando la empresa liquida, registra solo lo que transfirió, ya con ese efectivo descontado. Así no se cuenta dos veces.']
];
function verGlosario(v) { abrirHoja(`${cabHoja('Glosario')}<div class="cuerpo"><dl class="glos">${GLOSARIO.map(([k, t, d]) => `<dt${k ? ` id="g-${k}"` : ''}>${t}</dt><dd>${d}</dd>`).join('')}</dl></div>`); if (v) $('#g-' + v)?.scrollIntoView({ block: 'center' }); }
function verDatos() {
  if (E.kv.invitado) return abrirHoja(`${cabHoja('Planilla y respaldo')}<div class="cuerpo"><p>Como invitado puedes ver y practicar, pero no descargar los datos de N y D.</p></div>`);
  abrirHoja(`${cabHoja('Planilla y respaldo')}<div class="cuerpo">${E.kv.planilla ? `<a class="btn" href="${esc(E.kv.planilla)}" target="_blank" rel="noopener">Abrir la planilla de Google</a><p class="chico gris">Es una copia para mirar y descargar. Si alguien la toca sin querer, se rehace sola con el próximo movimiento.</p>` : ''}
  <button class="btn sec2" data-a="csv">Todos los movimientos para Excel (CSV)</button><button class="btn sec2" data-a="json">Respaldo completo</button>${DEMO ? '' : `<label class="btn sec2" style="position:relative">Restaurar un respaldo<input type="file" id="restaurar" accept=".json,application/json" style="position:absolute;inset:0;opacity:0"></label>`}<p class="chico gris">El respaldo guarda movimientos, arqueos, congelados y catálogo. Las fotos quedan en Google Drive.</p></div>`);
}
function csv() {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const n = c => (c / 100).toFixed(2).replace('.', ',');
  return '\ufeff' + [['Fecha', 'Mes', 'Responsable', 'Unidad', 'Detalle', 'Concepto actual', 'Tipo', 'Caja', 'Caja destino', 'Monto (ARS)', 'Entra o sale', 'Observaciones', 'Comprobante', 'ID'].join(';'),
    ...movs().sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado).map(m => [m.fecha, m.fecha.slice(0, 7), m.resp, M.nombre(m.unidad), m.detalle, M.conceptoActual(m, cambiosCat()), m.tipo, m.caja, m.cajaDestino, n(m.monto), m.tipo === T.TRA ? 'Interna' : M.signo(m) > 0 ? 'Entra' : 'Sale', m.obs, m.foto ? 'Sí' : M.pideFoto(m) ? 'FALTA' : 'No necesita', m.id].map((v, i) => i === 9 ? v : q(v)).join(';'))].join('\r\n');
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
  const ok = j.regs.filter(r => r && typeof r.id === 'string' && ((r.t === 'mov' && !M.validar(r)) || (r.t === 'arq' && /^\d{4}-\d\d-\d\d$/.test(r.semana)) || (r.t === 'stk' && r.cant >= 0) || (r.t === 'cat' && !M.validarConcepto(r))));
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
function quien() { abrirHoja(`<div class="cuerpo" style="padding-top:24px"><h2 style="font-size:27px">¿De quién es este celular?</h2><p class="gris">Así cada movimiento queda a nombre de quien lo carga.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn" style="background:var(--n);color:#fff;min-height:120px;font-size:44px" data-a="soy" data-v="N">N</button><button class="btn" style="background:var(--d);color:#fff;min-height:120px;font-size:44px" data-a="soy" data-v="D">D</button></div></div>`, !E.kv.yo); }

/* ================= Acciones ================= */
const A = {
  ir(v) { E.vista = v; E.sinFoto = false; pintar(); scrollTo(0, 0); }, persona(v) { E.persona = v; pintar(); }, sinFoto() { E.sinFoto = !E.sinFoto; pintar(); }, verSinFoto() { E.vista = 'movs'; E.sinFoto = true; E.persona = ''; pintar(); scrollTo(0, 0); },
  cerrar() { hoja.close(); }, confirmado() { alConfirmar?.(); },
  nuevo() { abrirForm(); }, rapido(v) { const c = Object.keys(M.UNIDADES).flatMap(cat).find(c => c.id === v); abrirForm({ unidad: c.unidad }); elegirDetalle(c); pintarForm(); pintarFlex(); $('#f-monto').focus(); },
  cerrarForm() { carga.close(); },
  fUnidad(v) { Object.assign(E.f, { unidad: v, detalle: '', otros: false }); pintarForm(); carga.scrollTop = 0; }, fDetalle(v) { elegirDetalle(cat(E.f.unidad).find(c => c.id === v)); pintarForm(); pintarFlex(); carga.scrollTop = 0; $('#f-monto').focus({ preventScroll: E.f.otros }); },
  fDetalleOtro() { Object.assign(E.f, { detalle: '', otros: false, pers: '' }); pintarForm(); }, fTipo(v) { E.f.tipo = v; pintarForm(); }, fCaja(v) { E.f.caja = v; pintarForm(); pintarFlex(); }, fDestino(v) { E.f.cajaDestino = v; pintarForm(); }, fResp(v) { E.f.resp = v; pintarForm(); pintarFlex(); },
  fPaq(v) { const [k, n] = v.split('|'); E.f[k] = Math.min(999, Math.max(0, E.f[k] + +n)); pintarForm(); pintarFlex(); }, fQuitarFoto() { E.f.foto = null; E.f.mini = ''; E.f.quitoFoto = true; pintarForm(); pintarFlex(); }, fGuardar: guardarForm,
  ver: verMov, editar(id) { const m = E.regs.get(id); const c = M.botonDe(m.unidad, m.detalle), o = !!c?.otros; abrirForm({ ...m, detalle: o ? c.d : m.detalle, otros: o, pers: o ? m.detalle.slice(c.d.length + 2) : '' }); },
  borrar(id) { const m = E.regs.get(id); confirmar('Borrar movimiento', `${esc(m.detalle)}, ${plata(m.monto)}. Se quita de todos los cálculos en los dos celulares. En la planilla queda anotado quién lo borró.`, 'Borrar', async () => { await guardar({ ...m, borrado: true }); hoja.close(); aviso('Movimiento borrado'); }, true); },
  conceptos() { E.vista = 'conceptos'; pintar(); scrollTo(0, 0); }, catU(v) { E.catU = v; pintar(); },
  conNuevo() { E.con = { unidad: E.catU, d: '', tipo: M.PERMITIDOS[E.catU].length > 2 && !/^P[23]/.test(E.catU) ? T.GAS : E.catU === 'F1' ? T.TRA : T.ADE, caja: '', monto: null }; pintarConcepto(); hoja.scrollTop = 0; },
  conEditar(id) { E.con = regConcepto(cat(E.catU).find(c => c.id === id)); pintarConcepto(); hoja.scrollTop = 0; },
  conUnidad(v) { E.con.unidad = v; if (!M.PERMITIDOS[v].includes(E.con.tipo)) E.con.tipo = M.PERMITIDOS[v].at(-1); pintarConcepto(); }, conTipo(v) { E.con.tipo = v; pintarConcepto(); }, conCaja(v) { E.con.caja = v; pintarConcepto(); },
  async conGuardar(_, b) { const c = { ...E.con, d: E.con.d.trim().replace(/\s+/g, ' ') }, e = M.validarConcepto(c, cambiosCat()); if (e) { $('#con-e').textContent = e; return; } b.disabled = true; E.catU = c.unidad; await guardar({ ...c, t: 'cat', id: c.id || nid('cat') }); hoja.close(); aviso('Concepto guardado'); },
  conEliminar() { const c = regConcepto(cat(E.catU).find(c => c.id === E.con.id)), n = movs().filter(m => m.unidad === c.unidad && m.detalle === c.d).length; confirmar('Eliminar concepto', `"${esc(c.d)}" deja de aparecer al cargar. ${n ? `${n === 1 ? 'El movimiento que ya lo usa queda' : `Los ${n} movimientos que ya lo usan quedan`} igual, con su texto y su monto.` : 'Ningún movimiento lo usa.'} Lo puedes recuperar cuando quieras.`, 'Eliminar', async () => { await guardar({ ...c, borrado: true }); hoja.close(); aviso('Concepto eliminado'); }, true); },
  async conRecuperar(id) { const c = { ...E.regs.get(id), borrado: false }, e = M.validarConcepto(c, cambiosCat()); if (e) return aviso(e); await guardar(c); aviso('Concepto recuperado'); },
  semana(v) { E.semana = M.sumarDias(E.semana, +v); pintar(); },
  async registrarAdl(_, b) { b.disabled = true; const a = arqDe(E.semana), r = M.arqueo(a, movs()); if (r.registrado || !(r.aRegistrar > 0)) return pintar(); await guardar([{ t: 'mov', foto: null, mini: '', borrado: false, ...M.movAdelanto(a, r, hoy()) }, { ...a, estado: 'Adelanto Registrado OK' }]); $('#arq-res .ok')?.scrollIntoView({ block: 'center' }); aviso('Adelanto Registrado OK', 6000); },
  anularAdl() { const m = E.regs.get('adl-' + E.semana); confirmar('Anular el arqueo', `Se borra el adelanto de ${plata(m.monto)} y puedes volver a contar.`, 'Anular', async () => { await guardar([{ ...m, borrado: true }, { ...arqDe(E.semana), estado: '' }]); hoja.close(); }, true); },
  cargarUber(v) { const [m, c] = v.split('|'), dom = M.sumarDias(E.semana, 6); abrirForm({ unidad: 'N3', resp: 'D', fecha: dom < hoy() ? dom : hoy() }); elegirDetalle(deFabrica('N3', 'Cobro Viajes / Flex Uber')); Object.assign(E.f, { caja: c, monto: +m }); pintarForm(); },
  glosario: verGlosario, congelados: verCongelados, datos: verDatos, conexion: verConexion, conectar, dia0: verDia0, empezar, async reiniciarEjemplo() { aviso('Cargando el ejemplo'); await cargarPrueba(); hoja.close(); E.vista = 'inicio'; pintar(); scrollTo(0, 0); aviso('Ejemplo reiniciado'); }, usarPlanilla: () => terminarConexion(true), sumarCelular: () => terminarConexion(false), async actualizarCopia(_, b) { b.disabled = true; b.textContent = 'Actualizando'; await llamar({ a: 'hola' }); await vaciarTodo(true); await sincronizar(true); hoja.close(); ubicar(); pintar(); aviso('Copia actualizada'); }, salirInvitado() { confirmar('Salir del modo invitado', 'Se borra de este celular la copia de los datos de N y D. La planilla no cambia.', 'Salir y borrar la copia', async () => { await olvidarCopia(); hoja.close(); aviso('Copia borrada'); }, true); }, quien, verificar: verVerificar, bandeja: verBandeja, ticket, stk: formStk,
  async soy(v) { await setKV({ yo: v }); hoja.dataset.fija = ''; hoja.close(); pintar(); tomarCompartidos(); }, async borrarPrueba() { await vaciarTodo(); await setKV({ modo: 'real' }); ubicar(); pintar(); verDia0(); },
  async guardarDia0() { const f = $('#d0-f').value; if (!f || f > hoy()) return aviso('Elige una fecha que no sea futura'); const l = []; M.CAJAS.forEach((c, i) => { const id = 'ini-' + i, v = aCentavos($('#d0-' + i).value) || 0, x = E.regs.get(id); if (v || x || i === 0) l.push({ creado: Date.now() + i, ...x, t: 'mov', id, fecha: f, resp: E.kv.yo, unidad: 'F1', detalle: 'Saldo Inicial Corte Día 0', tipo: T.INI, caja: c, monto: v, obs: $('#d0-obs').value.trim(), foto: null, borrado: !v && i !== 0 }); }); await guardar(l); hoja.close(); aviso('Saldos guardados'); },
  sincAhora() { hoja.close(); sincronizar().then(() => aviso(E.nube === 'ok' ? 'Todo al día' : E.error)); }, desconectar() { confirmar('Desconectar', 'Este celular deja de compartir datos. Lo que ya está cargado queda aquí y en la planilla.', 'Desconectar', async () => { await setKV({ con: null }); hoja.close(); pintar(); }, true); },
  csv() { entregar(`N y D movimientos ${hoy()}.csv`, csv(), 'text/csv'); }, json() { entregar(`N y D respaldo ${hoy()}.json`, respaldo(), 'application/json'); },
  async stkGuardar(id) { const n = $('#s-n').value.trim(), c = parseInt($('#s-c').value, 10), v = parseInt($('#s-v').value, 10); if (!n || !(c >= 0) || !(v >= 0)) { $('#s-e').textContent = 'Completa los tres datos con números.'; return; } await guardar({ ...(E.regs.get(id) || { id: nid('stk') }), t: 'stk', nombre: n, cant: c, semanal: v, contado: hoy() }); verCongelados(); },
  stkBorrar(id) { const p = E.regs.get(id); confirmar('Quitar producto', esc(p.nombre) + ' deja de aparecer en Congelados.', 'Quitar', async () => { await guardar({ ...p, borrado: true }); verCongelados(); }, true); },
  ticketNuevo(id) { const f = E.bandeja.find(f => f.id === id); abrirForm({ foto: id, mini: f.mini, deBandeja: 1 }); }, ticketA(v) { const [a, b] = v.split('|'); adjuntar(b, E.bandeja.find(f => f.id === a)); },
  async descartar(id) { await BD.sacar('fotos', id); E.bandeja = E.bandeja.filter(f => f.id !== id); hoja.close(); pintar(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) Promise.resolve(A[b.dataset.a](b.dataset.v, b)).catch(x => aviso('No se pudo: ' + x.message)); });
document.addEventListener('input', e => {
  const i = e.target, d = i.dataset;
  if (d.f === 'monto' || d.con === 'monto' || d.arq || 'plata' in d) formatearMonto(i, e);
  if (d.con && E.con) { E.con[d.con] = d.con === 'monto' ? aCentavos(i.value) : i.value; $('#con-e').textContent = ''; }
  if (d.f && E.f) { E.f[d.f] = d.f === 'monto' ? aCentavos(i.value) : i.value; const er = $('#f-error'); if (er) er.textContent = ''; anotarBorrador(); if (d.f === 'monto') pintarFlex(); }
  if (d.arq) { const a = { ...arqDe(E.semana), [d.arq]: aCentavos(i.value) }, r = M.arqueo(a, movs()); ponerHTML('#arq-res', arqRes(a, r)); ponerHTML('#arq-falta', arqFalta(a, r)); a.t = 'arq'; E.regs.set(a.id, a); }
});
document.addEventListener('change', async e => {
  const i = e.target, d = i.dataset;
  if (i.id === 'mes') { E.mes = i.value; return pintar(); }
  if (i.id === 'restaurar') { if (i.files[0]) restaurar(i.files[0]); return; }
  // Se guarda sin repintar, para no perder el toque siguiente.
  if (d.arq) { await guardar({ ...arqDe(E.semana) }, true); return; }
  if (d.marca) { const a = arqDe(E.semana), v = window.scrollY; await guardar({ ...a, marcas: { ...a.marcas, [d.marca]: i.checked } }); scrollTo(0, v); return; }
  if (d.foto && i.files[0]) {
    const arch = i.files[0]; aviso('Preparando la foto');
    try { const f = await guardarFoto(arch); if (d.foto === 'form') { if (!E.f) return; E.f.foto = f.id; E.f.mini = f.mini; E.f.quitoFoto = false; pintarForm(); pintarFlex(); aviso('Foto lista'); } else await adjuntar(d.foto.slice(4), f); } catch (x) { aviso(x.message); }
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
  ubicar();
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
  addEventListener('online', sincronizar); document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
})();
