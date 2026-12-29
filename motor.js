/* Motor de cálculo del Proyecto N y D.
   Es el único lugar donde viven las reglas de reparto, cajas y arqueo.
   Lo usan la app, las pruebas y la planilla de Google, así nunca dan distinto.
   Todos los montos son enteros en CENTAVOS. */
var Motor = (function () {
  'use strict';

  var UNIDADES = {
    N1: 'Congelados', N2: 'Tienda Online', N3: 'Auto', N4: 'Local Paquetería',
    P1: 'Hogar 50/50', P2: 'Personal de N', P3: 'Personal de D', F1: 'Fondo Común'
  };
  var NEGOCIOS = ['N1', 'N2', 'N3', 'N4'];
  var CAJAS = ['Caja Efectivo D', 'Caja Efectivo N', 'Mercado Pago D', 'Mercado Pago N',
    'Banco Santander N', 'Mercado Pago Hija M', 'Mercado Pago Hijo J'];
  var T = {
    INI: 'Saldo Inicial', ING: 'Ingreso', COM: 'Compra Mercadería / Insumos',
    GAS: 'Gasto Operativo', ADE: 'Adelanto Personal', TRA: 'Transferencia entre Cajas',
    AJE: 'Dinero de terceros',      // está en una caja pero no es de N ni de D
    CUE: 'Cuenta entre N y D'       // préstamos, cuotas y ajustes: no mueve cajas
  };
  // Tipos que se pueden elegir a mano al usar un detalle "Otros".
  var LIBRES = [T.GAS, T.COM, T.ING, T.ADE], PERMITIDOS = { F1: [T.INI, T.TRA, T.CUE] };
  ['N1', 'N2', 'N3', 'N4', 'P1', 'P2', 'P3'].forEach(function (u) { PERMITIDOS[u] = LIBRES; });
  PERMITIDOS.N4 = LIBRES.concat([T.AJE]);
  var ed = 'Caja Efectivo D', en = 'Caja Efectivo N', md = 'Mercado Pago D', mn = 'Mercado Pago N',
      sn = 'Banco Santander N', mj = 'Mercado Pago Hijo J';

  // Botones de Detalle por unidad: d = detalle, t = tipo (bloqueado, salvo con otros), c = caja sugerida.
  var CATALOGO = {
    N1: [
      { d: 'Venta Congelados (Directo / Instagram)', t: T.ING, c: mn, uni: 1 },
      { d: 'Venta Congelados (Mercado Libre)', t: T.ING, c: mn, uni: 1 },
      { d: 'Compra Ingredientes y Materia Prima', t: T.COM, c: en },
      { d: 'Envases, Bolsas y Etiquetas', t: T.COM, c: mn },
      { d: 'Gas / Electricidad Producción', t: T.GAS, c: mn },
      { d: 'Otros Congelados', antes: 'Otros N1', t: T.GAS, c: '', otros: 1 }],
    N2: [
      { d: 'Ventas Tienda (Mercado Libre / Web)', t: T.ING, c: mj },
      { d: 'Ventas Directas (WhatsApp / IG)', t: T.ING, c: mn },
      { d: 'Reposición Mercadería Proveedores', t: T.COM, c: mj },
      { d: 'Envíos Flex Tienda', t: T.GAS, c: md, flex: 1 },
      { d: 'Embalaje y Cintas Tienda', t: T.GAS, c: mn },
      { d: 'Publicidad / Comisiones Plataforma', t: T.GAS, c: mj },
      { d: 'Otros Tienda Online', antes: 'Otros N2', t: T.GAS, c: '', otros: 1 }],
    N3: [
      { d: 'Cobro Viajes / Flex Uber', t: T.ING, c: ed },
      { d: 'Alquiler Semanal Auto', t: T.GAS, c: md, m: 30000000 },
      { d: 'Carga Nafta / GNC', t: T.GAS, c: ed },
      { d: 'Lavado / Peajes / Mantenimiento Menor', t: T.GAS, c: ed },
      { d: 'Otros Auto', antes: 'Otros N3', t: T.GAS, c: '', otros: 1 }],
    N4: [
      { d: 'Liquidación Casas de Envío', t: T.ING, c: sn, emp: 1 },
      { d: 'Cobro Mostrador (Copias / Embalajes / Envíos)', t: T.ING, c: en },
      { d: 'Alquiler y Expensas Local', t: T.GAS, c: sn },
      { d: 'Internet / Luz / Servicios Local', t: T.GAS, c: sn },
      { d: 'Envíos Flex Local', t: T.GAS, c: md, flex: 1 },
      { d: 'Insumos Librería / Cajas / Cinta', t: T.COM, c: en },
      { d: 'Dinero de una empresa: entra', t: T.AJE, c: en, dir: 1 },
      { d: 'Dinero de una empresa: se entrega', t: T.AJE, c: en, dir: -1 },
      { d: 'Otros Local Paquetería', antes: 'Otros N4', t: T.GAS, c: '', otros: 1 }],
    P1: [
      { d: 'Alquiler y Expensas Departamento', t: T.GAS, c: md },
      { d: 'Luz / Gas / Agua / Internet Casa', t: T.GAS, c: md },
      { d: 'Supermercado / Alimentos / Higiene', t: T.GAS, c: mn },
      { d: 'Otros Hogar', t: T.GAS, c: '', otros: 1 }],
    P2: [
      { d: 'Retiro Semanal / Gastos Personales N', t: T.ADE, c: en },
      { d: 'Envío Remesa Familiar N', t: T.ADE, c: mn },
      { d: 'Pago de Deudas Personales N', t: T.ADE, c: mn },
      { d: 'Aporte de Dinero Propio N', t: T.ING, c: mn },
      { d: 'Otros Personal N', t: T.ADE, c: '', otros: 1 }],
    P3: [
      { d: 'Retiro Semanal / Gastos Personales D', t: T.ADE, c: ed },
      { d: 'Envío Remesa Familiar D', t: T.ADE, c: md },
      { d: 'Faltante / Adelanto Caja D', t: T.ADE, c: ed },
      { d: 'Pago de Deudas Personales D', t: T.ADE, c: md },
      { d: 'Aporte de Dinero Propio D', t: T.ING, c: md },
      { d: 'Otros Personal D', t: T.ADE, c: '', otros: 1 }],
    F1: [
      { d: 'Saldo Inicial Corte Día 0', t: T.INI, c: ed, fijo: 1 },
      { d: 'Transferencia entre Cajas', t: T.TRA, c: md, fijo: 1 }]
  };
  // Este es el catálogo de fábrica. N y D lo cambian desde la app (Más > Catálogo de conceptos):
  // cada cambio es un registro aparte (t: 'cat') que se superpone por id. Los movimientos guardan
  // su propio texto y tipo, por eso nada de lo que se haga aquí modifica el historial.
  Object.keys(CATALOGO).forEach(function (u) {
    CATALOGO[u].forEach(function (c) {
      c.unidad = u; if (c.otros) c.fijo = 1;
      c.id = 'cat-' + u + '-' + (c.antes || c.d).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 55);
    });
  });
  function fusionar(c, r) { return { id: c.id, unidad: c.unidad, d: r.d, t: r.tipo, c: r.caja || '', m: r.monto || null, flex: c.flex, uni: c.unidad === 'N1' && r.tipo === T.ING ? 1 : 0, emp: c.emp, dir: c.dir, propio: c.propio, editado: !c.propio }; }
  // Conceptos vigentes de una unidad: de fábrica con sus cambios, luego los propios y "Otros" al final.
  // Los fijos ("Otros..." y los dos del Fondo Común) ignoran cualquier cambio o borrado.
  function catalogo(u, cambios) {
    var x = {}, act = [], bajas = [], fin = [];
    (cambios || []).forEach(function (r) { if (r.unidad === u) x[r.id] = r; });
    CATALOGO[u].forEach(function (c) {
      var r = x[c.id]; delete x[c.id];
      if (c.otros) fin.push(c);
      else if (c.fijo || !r) act.push(c);
      else (r.borrado ? bajas : act).push(fusionar(c, r));
    });
    Object.keys(x).map(function (k) { return x[k]; }).sort(function (a, b) { return a.creado - b.creado; }).forEach(function (r) {
      (r.borrado ? bajas : act).push(fusionar({ id: r.id, unidad: u, propio: 1 }, r));
    });
    return { activos: act.concat(fin), bajas: bajas };
  }
  function limpio(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function validarConcepto(r, cambios) {
    if (!UNIDADES[r.unidad]) return 'Elige la unidad.';
    if (!limpio(r.d)) return 'Escribe el nombre.';
    if (String(r.d).length > 80) return 'El nombre es demasiado largo.';
    if (PERMITIDOS[r.unidad].indexOf(r.tipo) < 0) return 'Elige el tipo.';
    if (r.caja && !cajaValida(r.caja)) return 'Esa caja no existe.';
    var fijo = CATALOGO[r.unidad].filter(function (c) { return c.fijo && c.id === r.id; })[0];
    if (fijo) return '"' + fijo.d + '" está protegido y no se puede cambiar.';
    if (r.borrado) return '';
    if (CATALOGO[r.unidad].some(function (c) { return c.otros && /^otros( |$)/.test(limpio(r.d)) && [c.d, c.antes].some(function (d) { return d && (limpio(r.d) === limpio(d) || limpio(r.d).indexOf(limpio(d) + ':') === 0); }); })) return 'Ese nombre está reservado para "Otros".';
    if (cambios && catalogo(r.unidad, cambios).activos.some(function (c) { return c.id !== r.id && limpio(c.d) === limpio(r.d); })) return 'Ya hay un concepto con ese nombre en esta unidad.';
    return '';
  }
  // "Otros Auto" u "Otros Auto: cambio de batería". Devuelve el botón del catálogo que le corresponde.
  function botonDe(u, detalle) {
    return CATALOGO[u].filter(function (c) { return [c.d, c.antes].some(function (d) { return d && (d === detalle || (c.otros && String(detalle).indexOf(d + ': ') === 0)); }); })[0];
  }

  function nombre(u) { return UNIDADES[u]; }
  function cajaValida(c) { return CAJAS.indexOf(c) >= 0 || /^c-[a-z0-9]{4,30}$/.test(c || ''); }

  /* ---------- Nombres y ajustes que N y D cambian desde la app ---------- */
  // Por dentro todo sigue siendo N, D, N1... y la caja original. Aquí solo se traduce a lo que se muestra.
  function config(regs) {
    var g = (regs || []).filter(function (r) { return r.id === 'cfg' && r.t === 'cfg'; })[0] || {}, cj = {};
    (regs || []).forEach(function (r) { if (r.t === 'caja' && !r.borrado) cj[r.caja] = r; });
    var persona = function (q) { return (g[q] || '').trim() || q; };
    var unidad = function (u) { return ((g.u || {})[u] || '').trim() || (u === 'P2' ? 'Personal de ' + persona('N') : u === 'P3' ? 'Personal de ' + persona('D') : UNIDADES[u]); };
    // "Envío Remesa Familiar N" se lee con el nombre elegido.
    var texto = function (s) { return String(s || '').replace(/ (N|D)(?=$|:)/, function (_, q) { return ' ' + persona(q); }); };
    var caja = function (k) { var r = cj[k]; return r && r.nombre ? r.nombre : k ? texto(k) : ''; };
    var concepto = function (c) { return c.otros && esNegocio(c.unidad) ? 'Otros ' + unidad(c.unidad) : c.propio || c.editado ? c.d : texto(c.d); };
    var claves = CAJAS.concat(Object.keys(cj).filter(function (k) { return CAJAS.indexOf(k) < 0; }).sort(function (a, b) { return cj[a].creado - cj[b].creado; }));
    return { g: g, persona: persona, unidad: unidad, texto: texto, caja: caja, concepto: concepto,
      detalle: function (m) {
        var b = botonDe(m.unidad, m.detalle);
        if (!b) return m.detalle;
        var resto = b.otros ? String(m.detalle).slice((String(m.detalle).indexOf(b.d) === 0 ? b.d : b.antes || b.d).length) : '';
        return b.otros ? concepto(b) + resto : texto(m.detalle);
      },
      claves: claves, activas: claves.filter(function (k) { return !(cj[k] && cj[k].archivada); }), archivadas: claves.filter(function (k) { return cj[k] && cj[k].archivada; }),
      autoEf: g.autoEf || ed, autoMp: g.autoMp || md, reglas: g.reglas || [] };
  }
  function esNegocio(u) { return NEGOCIOS.indexOf(u) >= 0; }
  function mesDe(m) { return m.fecha.slice(0, 7); }
  function vivos(movs) { return movs.filter(function (m) { return !m.borrado; }); }

  // Signo con que un movimiento toca su caja: +1 entra, -1 sale.
  function signo(m) { return m.tipo === T.INI || m.tipo === T.ING ? 1 : m.tipo === T.AJE ? (m.dir > 0 ? 1 : -1) : m.tipo === T.CUE ? 0 : -1; }
  // Cuánto toca cada caja: [[caja, centavos con signo]]. Un pago dividido trae sus partes.
  function porCaja(m) {
    if (m.tipo === T.CUE) return [];
    if (m.tipo === T.TRA) return [[m.caja, -m.monto], [m.cajaDestino, m.monto]];
    return (m.partes && m.partes.length ? m.partes.map(function (p) { return [p.c, p.m]; }) : [[m.caja, m.monto]]).map(function (x) { return [x[0], signo(m) * x[1]]; });
  }

  // ¿Este movimiento necesita foto? Solo gastos y compras de negocio u hogar.
  function pideFoto(m) {
    return (m.tipo === T.GAS || m.tipo === T.COM) && (esNegocio(m.unidad) || m.unidad === 'P1');
  }
  // Regla de oro: sin foto no se descuenta del negocio ni del hogar.
  // El dinero igual salió de la caja, así que queda a cargo de quien lo gastó.
  function sinRespaldo(m) { return pideFoto(m) && !m.foto; }

  function validar(m) {
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(m.fecha || '')) return 'Falta la fecha.';
    if (m.resp !== 'N' && m.resp !== 'D') return 'Falta indicar quién lo hizo.';
    if (!UNIDADES[m.unidad]) return 'Falta elegir la unidad.';
    if (!m.detalle || !String(m.detalle).trim()) return 'Falta el detalle.';
    if (PERMITIDOS[m.unidad].indexOf(m.tipo) < 0) return 'Ese tipo no corresponde a ' + UNIDADES[m.unidad] + '.';
    if (m.tipo !== T.CUE && !cajaValida(m.caja)) return 'Falta elegir la caja.';
    if (typeof m.monto !== 'number' || m.monto % 1 !== 0) return 'El monto no es válido.';
    if (m.monto <= 0 && m.tipo !== T.INI) return 'Falta el monto.';
    if (m.tipo === T.TRA) {
      if (!cajaValida(m.cajaDestino)) return 'Falta elegir a qué caja va el dinero.';
      if (m.cajaDestino === m.caja) return 'La caja de origen y la de destino son la misma.';
    }
    if (m.tipo === T.CUE && m.favor !== 'N' && m.favor !== 'D') return 'Falta indicar a favor de quién.';
    if (m.partes && m.partes.length) {
      if (m.partes.some(function (p) { return !cajaValida(p.c) || typeof p.m !== 'number' || p.m % 1 || p.m <= 0; })) return 'Completa la caja y el monto de cada parte.';
      if (m.partes.reduce(function (t, p) { return t + p.m; }, 0) !== m.monto) return 'Las partes no suman el total.';
    }
    return '';
  }

  function vacioMes() {
    var x = { negocios: {}, hogarTotal: 0, N: { personales: 0, adelantos: 0, sinFoto: 0, cuentas: 0 }, D: { personales: 0, adelantos: 0, sinFoto: 0, cuentas: 0 } };
    NEGOCIOS.forEach(function (n) { x.negocios[n] = { ingresos: 0, compras: 0, gastos: 0 }; });
    return x;
  }

  function acumularMes(x, m) {
    if (m.tipo === T.INI || m.tipo === T.TRA || m.tipo === T.AJE) return;       // solo mueven cajas
    if (m.tipo === T.CUE) { x[m.favor].cuentas += m.monto; x[m.favor === 'N' ? 'D' : 'N'].cuentas -= m.monto; return; }
    if (sinRespaldo(m)) { x[m.resp].sinFoto += m.monto; return; }
    // Un adelanto personal cargado dentro de un negocio o del hogar (vía "Otros")
    // no es gasto de esa unidad: se descuenta entero a quien retiró el dinero.
    if (m.tipo === T.ADE && m.unidad !== 'P2' && m.unidad !== 'P3') { x[m.resp].adelantos += m.monto; return; }
    if (esNegocio(m.unidad)) {
      var n = x.negocios[m.unidad];
      if (m.tipo === T.ING) n.ingresos += m.monto;
      else if (m.tipo === T.COM) n.compras += m.monto;
      else n.gastos += m.monto;
    } else if (m.unidad === 'P1') {
      x.hogarTotal += m.tipo === T.ING ? -m.monto : m.monto; // un ingreso es una devolución
    } else {
      var p = x[m.unidad === 'P2' ? 'N' : 'D'];
      if (m.tipo === T.ADE) p.adelantos += m.monto;
      else p.personales += m.tipo === T.ING ? -m.monto : m.monto;
    }
  }

  // Las mitades de centavo son exactas en binario: no se redondea hasta mostrar.
  function cerrarMes(x) {
    var total = 0;
    NEGOCIOS.forEach(function (k) {
      var n = x.negocios[k];
      n.margen = n.ingresos - n.gastos;
      n.flujo = n.ingresos - n.compras - n.gastos;
      total += n.flujo;
    });
    x.flujoTotal = total;
    x.ganancia = total * 0.5;
    x.hogar = x.hogarTotal * 0.5;
    ['N', 'D'].forEach(function (q) {
      var p = x[q];
      p.resultado = x.ganancia - x.hogar - p.personales - p.adelantos - p.sinFoto + p.cuentas;
    });
    return x;
  }

  function calcular(movs, mes) {
    var porMes = {}, cajas = {}, inicial = 0, ajeno = 0;
    CAJAS.forEach(function (c) { cajas[c] = 0; });
    vivos(movs).forEach(function (m) {
      var k = mesDe(m);
      if (k > mes) return;
      acumularMes(porMes[k] || (porMes[k] = vacioMes()), m);
      porCaja(m).forEach(function (x) { cajas[x[0]] = (cajas[x[0]] || 0) + x[1]; });
      if (m.tipo === T.AJE) ajeno += signo(m) * m.monto;
      if (m.tipo === T.INI) inicial += m.monto;
    });
    if (!porMes[mes]) porMes[mes] = vacioMes();
    var arr = { N: 0, D: 0 };
    Object.keys(porMes).sort().forEach(function (k) {
      cerrarMes(porMes[k]);
      if (k < mes) { arr.N += porMes[k].N.resultado; arr.D += porMes[k].D.resultado; }
    });
    var r = porMes[mes];
    r.mes = mes;
    ['N', 'D'].forEach(function (q) { r[q].arrastre = arr[q]; r[q].saldo = arr[q] + r[q].resultado; });
    r.cajas = cajas;
    r.ajeno = ajeno;
    r.totalCajas = Object.keys(cajas).reduce(function (s, c) { return s + cajas[c]; }, 0);
    r.inicial = inicial;
    // Control de integridad: lo que hay en las cajas = lo de N + lo de D + lo que había el Día 0 + lo que es de terceros.
    r.diferencia = r.totalCajas - (r.N.saldo + r.D.saldo + inicial + ajeno);
    return r;
  }

  // Meses con datos más el mes actual, del más nuevo al más viejo.
  function meses(movs, actual) {
    var s = {}; s[actual] = 1;
    vivos(movs).forEach(function (m) { s[mesDe(m)] = 1; });
    return Object.keys(s).sort().reverse();
  }

  /* ---------- Fechas (sin zona horaria: siempre AAAA-MM-DD) ---------- */
  function sumarDias(f, n) {
    var p = f.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.toISOString().slice(0, 10);
  }
  function diasEntre(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  var MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function rangoSemana(l, fin) {
    var c = function (f) { return Number(f.slice(8)) + ' ' + MES3[f.slice(5, 7) - 1]; };
    return 'del ' + c(l) + ' al ' + c(fin || sumarDias(l, 6));
  }
  // Semana del auto que contiene una fecha. Por defecto va de lunes a domingo, como el informe de Uber.
  // reglas = [{ desde, dia }] (dia 0 = domingo ... 6 = sábado): cada cambio rige desde su primera semana,
  // sin tocar las anteriores; la semana del cambio queda más corta.
  function semanaDe(f, reglas) {
    var cortes = (reglas || []).map(function (x) { return { ini: sumarDias(x.desde, (x.dia - new Date(x.desde + 'T00:00:00Z').getUTCDay() + 7) % 7), dia: x.dia }; }).sort(function (a, b) { return a.ini < b.ini ? -1 : 1; });
    var act = null, sig = null;
    cortes.forEach(function (c) { if (c.ini <= f) act = c; else if (!sig) sig = c; });
    var ini = act ? sumarDias(act.ini, Math.floor(diasEntre(act.ini, f) / 7) * 7) : lunesDe(f), fin = sumarDias(ini, 6);
    if (sig && fin >= sig.ini) fin = sumarDias(sig.ini, -1);
    return { ini: ini, fin: fin };
  }
  function lunesDe(f) { return sumarDias(f, -((new Date(f + 'T00:00:00Z').getUTCDay() + 6) % 7)); }

  /* ---------- Arqueo semanal del auto ---------- */
  function finDe(a) { return a.fin || sumarDias(a.semana, 6); }
  function propios(a) { return ['adl-' + a.semana, 'uef-' + a.semana, 'ump-' + a.semana]; }
  // Cuánto de un movimiento salió de las cajas del auto.
  function salioDe(m, cf) { return -porCaja(m).reduce(function (s, x) { return s + (x[1] < 0 && (x[0] === cf.autoEf || x[0] === cf.autoMp) ? x[1] : 0); }, 0); }
  // Por defecto cuentan los gastos del auto y los retiros en efectivo de D.
  function cuentaPorDefecto(m, cf) { return m.unidad === 'N3' || (m.unidad === 'P3' && m.caja === cf.autoEf); }

  function arqueo(a, movs, cfg) {
    var cf = cfg || config([]), fin = finDe(a), ids = propios(a), marcas = a.marcas || {}, just = 0, yaCargo = 0, ing = { ef: 0, mp: 0 };
    var sem = vivos(movs).filter(function (m) { return m.fecha >= a.semana && m.fecha <= fin && ids.indexOf(m.id) < 0; });
    var salidas = sem.filter(function (m) { return salioDe(m, cf) > 0; }).map(function (m) {
      var cuenta = marcas[m.id] === undefined ? cuentaPorDefecto(m, cf) : !!marcas[m.id], ticket = pideFoto(m) && !sinRespaldo(m), v = salioDe(m, cf);
      if (cuenta) { if (ticket) just += v; else yaCargo += v; }
      return { mov: m, cuenta: cuenta, ticket: ticket, monto: v };
    });
    sem.forEach(function (m) {
      if (m.unidad === 'N3' && m.tipo === T.ING) porCaja(m).forEach(function (x) { ing[x[0] === cf.autoEf ? 'ef' : 'mp'] += x[1]; });
    });
    var uber = (a.uberEf || 0) + (a.uberMp || 0), teorico = uber - just;
    var r = { salidas: salidas, uber: uber, justificados: just, teorico: teorico, yaCargo: yaCargo,
      faltaCargarEf: (a.uberEf || 0) - ing.ef, faltaCargarMp: (a.uberMp || 0) - ing.mp, faltante: null, aRegistrar: 0 };
    if (a.contado !== null && a.contado !== undefined) {
      r.faltante = teorico - a.contado;
      // Lo que D ya tiene a su cargo en la app no se le cobra dos veces.
      r.aRegistrar = Math.max(0, r.faltante - yaCargo);
    }
    // Efectivo del auto que debería quedar: si falta más que eso, el resto salió de la cuenta.
    r.efLibre = Math.max(0, (a.uberEf || 0) - salidas.reduce(function (s, x) { return s + (x.cuenta ? porCaja(x.mov).reduce(function (t, y) { return t + (y[0] === cf.autoEf && y[1] < 0 ? -y[1] : 0); }, 0) : 0); }, 0));
    r.registrado = movs.filter(function (m) { return m.id === ids[0] && !m.borrado; })[0] || null;
    r.cerrada = !!a.cerrada || !!r.registrado;
    r.estado = r.cerrada ? 'Semana cerrada' : r.faltante === null ? 'Sin contar' : 'Falta cerrar';
    return r;
  }
  // Lo que crea el botón "Cerrar semana": los cobros de Uber que falten y el gasto personal de D sin justificar.
  function movsCierre(a, r, hoy, cfg) {
    var cf = cfg || config([]), fin = finDe(a), f = hoy < fin && hoy >= a.semana ? hoy : fin, ids = propios(a), obs = 'Arqueo semanal del auto, ' + rangoSemana(a.semana, fin), l = [];
    var mk = function (id, u, d, t, caja, monto) { l.push({ t: 'mov', id: id, fecha: f, resp: 'D', unidad: u, detalle: d, tipo: t, caja: caja, monto: monto, obs: obs, foto: null, mini: '', borrado: false }); };
    if (r.faltaCargarEf > 0) mk(ids[1], 'N3', 'Cobro Viajes / Flex Uber', T.ING, cf.autoEf, r.faltaCargarEf);
    if (r.faltaCargarMp > 0) mk(ids[2], 'N3', 'Cobro Viajes / Flex Uber', T.ING, cf.autoMp, r.faltaCargarMp);
    if (r.aRegistrar > 0) mk(ids[0], 'P3', 'Faltante / Adelanto Caja D', T.ADE, cf.autoEf, r.aRegistrar);
    var resto = r.aRegistrar - r.efLibre, u = l[l.length - 1];
    if (resto > 0 && r.efLibre > 0) u.partes = [{ c: cf.autoEf, m: r.efLibre }, { c: cf.autoMp, m: resto }]; else if (resto > 0) u.caja = cf.autoMp;
    return l;
  }

  /* ---------- Congelados: stock por producto ---------- */
  // Parte del último conteo real; después suma lotes y resta ventas y salidas.
  function productos(regs, hoy) {
    var lot = regs.filter(function (r) { return r.t === 'lot' && !r.borrado; }), ventas = regs.filter(function (r) { return r.t === 'mov' && !r.borrado && r.unidades && r.unidades.length; });
    return regs.filter(function (r) { return r.t === 'prd' && !r.borrado; }).sort(function (a, b) { return a.creado - b.creado; }).map(function (p) {
      var mios = lot.filter(function (l) { return l.prd === p.id; }), base = mios.filter(function (l) { return l.clase === 'conteo'; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.creado - a.creado; })[0];
      var vale = function (x) { return !base || x.fecha > base.fecha || (x.fecha === base.fecha && x.creado > base.creado); }, q = base ? base.cant : 0, desde = sumarDias(hoy, -27), vend = 0, primera = hoy;
      mios.forEach(function (l) { if (l.clase !== 'conteo' && vale(l)) q += l.clase === 'lote' ? l.cant : -l.cant; });
      ventas.forEach(function (m) { m.unidades.forEach(function (u) {
        if (u.p !== p.id) return;
        if (vale(m)) q -= u.n;
        if (m.fecha >= desde && m.fecha <= hoy) { vend += u.n; if (m.fecha < primera) primera = m.fecha; }
      }); });
      var dias = Math.max(7, diasEntre(primera, hoy) + 1), porDia = vend / dias;
      return { id: p.id, nombre: p.nombre, critico: p.critico || 0, precio: p.precio || null, quedan: q, vendidas: vend, sugerido: vend ? Math.ceil(porDia * 4) : null,
        dias: porDia > 0 && q > 0 ? Math.floor(q / porDia) : null, alerta: q <= (p.critico || 0) };
    });
  }

  /* ---------- Local Paquetería (en prueba): comisiones por cobrar ---------- */
  // modo 'pct': valor en centésimos de % sobre el flete. modo 'paq': centavos por paquete.
  function comision(e, n, flete) { return e.modo === 'pct' ? Math.round((flete || 0) * (e.valor || 0) / 10000) : (n || 0) * (e.valor || 0); }
  // Lo ganado y todavía no pagado. No suma al saldo: se vuelve ingreso cuando la empresa paga.
  function porCobrar(regs, hoy) {
    var pagos = {}; regs.forEach(function (r) { if (r.t === 'mov' && !r.borrado && r.paqs) r.paqs.forEach(function (id) { pagos[id] = 1; }); });
    return regs.filter(function (r) { return r.t === 'emp' && !r.borrado; }).sort(function (a, b) { return a.creado - b.creado; }).map(function (e) {
      var items = regs.filter(function (r) { return r.t === 'paq' && !r.borrado && r.emp === e.id && !pagos[r.id]; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
      var vence = items.map(function (i) { return i.vence || sumarDias(i.fecha, e.dias || 30); }).sort()[0] || null;
      return { emp: e, items: items, total: items.reduce(function (s, i) { return s + i.com; }, 0), paquetes: items.reduce(function (s, i) { return s + (i.n || 0); }, 0), vence: vence, atrasada: !!vence && vence < hoy };
    });
  }

  /* ---------- Cuentas entre N y D ---------- */
  function otro(q) { return q === 'N' ? 'D' : 'N'; }
  // Un préstamo propuesto no cambia nada hasta que el otro lo acepta.
  function prestamos(regs) {
    return regs.filter(function (r) { return r.t === 'pre' && !r.borrado; }).sort(function (a, b) { return b.creado - a.creado; }).map(function (p) {
      var cuotas = regs.filter(function (m) { return m.t === 'mov' && !m.borrado && m.pre === p.id && m.id !== 'alta-' + p.id; });
      var pag = cuotas.reduce(function (s, m) { return s + m.monto; }, 0), act = p.estado === 'aceptado' && p.clase === 'prestamo';
      return { p: p, cuotas: cuotas, pagado: pag, debe: act ? Math.max(0, p.monto - pag) : 0 };
    });
  }
  // Préstamo: quien recibe suma y quien presta resta. Ajuste (deuda de antes de la app): al revés, se compensa solo.
  function movAlta(p, hoy, cfg) {
    var cf = cfg || config([]), aj = p.clase === 'ajuste';
    return { t: 'mov', id: 'alta-' + p.id, pre: p.id, fecha: hoy, resp: p.propuso, unidad: 'F1', detalle: (aj ? 'Ajuste inicial entre N y D: ' : 'Préstamo entre N y D: ') + p.motivo, tipo: T.CUE, caja: '', favor: aj ? p.de : otro(p.de), monto: p.monto, obs: '', foto: null, mini: '', borrado: false };
  }
  function movCuota(x, id, hoy, monto) {
    return { t: 'mov', id: id, pre: x.p.id, fecha: hoy, resp: otro(x.p.de), unidad: 'F1', detalle: 'Cuota de préstamo: ' + x.p.motivo, tipo: T.CUE, caja: '', favor: x.p.de, monto: monto, obs: '', foto: null, mini: '', borrado: false };
  }
  // Lo que cada uno puede usar: su saldo menos su mitad de lo que falta pagar de la casa y su cuota del mes.
  function disponible(regs, hoy, cfg) {
    var cf = cfg || config(regs), movs = regs.filter(function (r) { return r.t === 'mov'; }), mes = hoy.slice(0, 7), ant = sumarDias(mes + '-01', -1).slice(0, 7), c = calcular(movs, mes);
    var auto = calcular(movs, ant).hogarTotal, plan = cf.g.hogarMes === undefined || cf.g.hogarMes === null ? Math.max(0, auto) : cf.g.hogarMes, casa = Math.max(0, plan - c.hogarTotal) * 0.5, pr = prestamos(regs), r = { hogarMes: plan, estimado: cf.g.hogarMes === undefined || cf.g.hogarMes === null };
    ['N', 'D'].forEach(function (q) {
      var cuota = 0;
      pr.forEach(function (x) {
        if (x.debe > 0 && x.p.de !== q && x.p.aceptado && x.p.aceptado.slice(0, 7) < mes && !x.cuotas.some(function (m) { return mesDe(m) === mes; })) cuota += Math.min(x.p.cuota || x.debe, x.debe);
      });
      r[q] = { saldo: c[q].saldo, casa: casa, cuota: cuota, usar: c[q].saldo - casa - cuota };
    });
    return r;
  }

  /* ---------- "Otros": reconocer detalles repetidos aunque se escriban distinto ---------- */
  var VACIAS = ' de del la el los las un una para por con en y a al ';
  function palabras(s) {
    var v = {}; 
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w && VACIAS.indexOf(' ' + w + ' ') < 0; })
      .map(function (w) { return w.length > 4 ? w.replace(/([^aeiou])es$/, '$1').replace(/([aeiou])s$/, '$1') : w; }).filter(function (w) { return v[w] ? false : (v[w] = true); });
  }
  function distancia(a, b) {
    var f = []; for (var j = 0; j <= b.length; j++) f[j] = j;
    for (var i = 1; i <= a.length; i++) { var d = f[0]; f[0] = i; for (j = 1; j <= b.length; j++) { var t = f[j]; f[j] = Math.min(f[j] + 1, f[j - 1] + 1, d + (a[i - 1] !== b[j - 1] ? 1 : 0)); d = t; } }
    return f[b.length];
  }
  // 2 = igual, 1 = parecido (hay que preguntar), 0 = distinto.
  function parecido(x, y) {
    var a = palabras(x), b = palabras(y), c = a.length <= b.length ? a : b, l = c === a ? b : a;
    if (!c.length) return 0;
    var den = c.every(function (w) { return l.some(function (v) { return w === v || (Math.min(w.length, v.length) >= 6 && distancia(w, v) <= 1); }); });
    return !den ? 0 : a.length === b.length ? 2 : 1;
  }
  function textoOtros(m) { var b = botonDe(m.unidad, m.detalle); return b && b.otros ? String(m.detalle).split(': ').slice(1).join(': ') : ''; }
  // Grupos de 3 o más detalles iguales o parecidos en la misma unidad, salvo los que ya dijeron que son distintos.
  function repetidos(regs) {
    var omi = {}, l = [], out = []; regs.forEach(function (r) { if (r.t === 'omi' && !r.borrado) omi[r.id] = r; });
    regs.forEach(function (m) { if (m.t === 'mov' && !m.borrado) { var x = textoOtros(m); if (x) l.push({ m: m, x: x }); } });
    while (l.length) {
      var p = l.shift(), g = [{ m: p.m, x: p.x, igual: true }], id = 'omi-' + p.m.unidad + '-' + palabras(p.x).sort().join('-').slice(0, 50);
      l = l.filter(function (o) { var s = o.m.unidad === p.m.unidad ? parecido(p.x, o.x) : 0; if (s && omi[id] && omi[id].no && omi[id].no.indexOf(o.m.id) >= 0) s = 0; if (s) g.push({ m: o.m, x: o.x, igual: s === 2 }); return !s; });
      if (g.length >= 3 && !(omi[id] && omi[id].todo)) out.push({ id: id, unidad: p.m.unidad, items: g });
    }
    return out;
  }

  /* ---------- Revisión semanal: cada uno mira los gastos del otro ---------- */
  function huella(m) { return [m.monto, m.detalle, m.foto || '', m.caja, m.fecha].join('|'); }
  function distFoto(a, b) { if (!a || !b || a.length !== b.length) return 999; var n = 0; for (var i = 0; i < a.length; i++) { var x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } } return n; }
  function revision(regs, yo, hoy, cfg) {
    var cf = cfg || config(regs), rev = {}, lim = sumarDias(hoy, -35), alto = cf.g.montoAlto || 10000000, movs = regs.filter(function (r) { return r.t === 'mov' && !r.borrado; });
    regs.forEach(function (r) { if (r.t === 'rev' && !r.borrado) rev[r.mov] = r; });
    var gastos = movs.filter(function (m) { return pideFoto(m) && m.fecha >= lim; });
    var dudas = function (m) {
      var d = [], igual = m.fh ? movs.filter(function (o) { return o.id !== m.id && o.fh && (!m.grupo || o.grupo !== m.grupo) && (o.foto === m.foto || distFoto(o.fh, m.fh) <= 10); })[0] : null;
      if (igual) d.push('La foto se parece a la de ' + cf.detalle(igual) + ' del ' + Number(igual.fecha.slice(8)) + ' ' + MES3[igual.fecha.slice(5, 7) - 1]);
      if (!m.foto) d.push('Sin foto');
      if (textoOtros(m)) d.push('Registrado como Otros');
      if (m.monto >= alto) d.push('Monto alto');
      return d;
    };
    var r = { pendientes: [], preguntas: [], respondidas: [], enviadas: [] };
    gastos.forEach(function (m) {
      var v = rev[m.id], x = { m: m, v: v, dudas: dudas(m) };
      if (v && v.estado === 'consulta') { var ult = v.hilo && v.hilo.length ? v.hilo[v.hilo.length - 1].q : '';
        if (m.resp === yo) { if (ult !== yo) r.preguntas.push(x); } else (ult === yo ? r.enviadas : r.respondidas).push(x);
        return;
      }
      if (m.resp !== yo && !(v && v.estado === 'ok' && v.huella === huella(m))) r.pendientes.push(x);
    });
    r.pendientes.sort(function (a, b) { return b.dudas.length - a.dudas.length || (a.m.fecha < b.m.fecha ? 1 : -1); });
    return r;
  }

  /* ---------- Control de los registros que llegan de un celular o de un respaldo ---------- */
  var TIPOS_REG = ['mov', 'arq', 'cat', 'cfg', 'caja', 'prd', 'lot', 'emp', 'paq', 'pre', 'rev', 'omi', 'stk'];
  function validarReg(r) {
    if (!r || typeof r.id !== 'string' || !/^[\w:.-]{2,90}$/.test(r.id) || TIPOS_REG.indexOf(r.t) < 0) return 'Registro desconocido.';
    if (r.borrado && r.t !== 'cat') return '';
    var ent = function (n) { return typeof n === 'number' && n % 1 === 0; };
    switch (r.t) {
      case 'mov': return validar(r);
      case 'cat': return validarConcepto(r);
      case 'arq': return /^\d{4}-\d\d-\d\d$/.test(r.semana) ? '' : 'Falta la semana.';
      case 'caja': return cajaValida(r.caja) && String(r.nombre || '').length <= 40 ? '' : 'Esa caja no es válida.';
      case 'prd': return r.nombre && ent(r.critico) && r.critico >= 0 ? '' : 'Faltan datos del producto.';
      case 'lot': return r.prd && ent(r.cant) && r.cant >= 0 && ['lote', 'salida', 'conteo'].indexOf(r.clase) >= 0 ? '' : 'Faltan datos del lote.';
      case 'emp': return r.nombre && (r.modo === 'pct' || r.modo === 'paq') && ent(r.valor || 0) ? '' : 'Faltan datos de la empresa.';
      case 'paq': return r.emp && ent(r.com) && r.com >= 0 && r.fecha ? '' : 'Faltan datos de los paquetes.';
      case 'pre': return (r.de === 'N' || r.de === 'D') && ent(r.monto) && r.monto > 0 && r.motivo ? '' : 'Faltan datos del préstamo.';
      default: return '';
    }
  }

  // Reparto de un pago Flex entre N2 y N4 según paquetes; el centavo suelto va a N4.
  function repartirFlex(total, p2, p4) {
    var s = p2 + p4; if (!s) return [0, 0];
    var a = Math.round(total * p2 / s); return [a, total - a];
  }

  // Nombre que tiene hoy el botón con que se cargó un movimiento (el original no se toca).
  function conceptoActual(m, cambios, cf) {
    var o = cf && botonDe(m.unidad, m.detalle); if (o && o.otros) return cf.concepto(o);
    var c = catalogo(m.unidad, cambios), todos = c.activos.concat(c.bajas), b = botonDe(m.unidad, m.detalle);
    var id = m.concepto || (b && b.id), x = todos.filter(function (t) { return t.id === id; })[0];
    return x ? x.d : m.detalle;
  }

  // Compara los cálculos con valores obtenidos por separado: control = [[qué, mes, ruta, centavos]].
  function verificar(movs, control) {
    var c = {};
    return control.map(function (f) {
      var v = c[f[1]] || (c[f[1]] = calcular(movs, f[1]));
      f[2].forEach(function (k) { v = v[k]; });
      return { que: f[0], esperado: f[3], obtenido: v, ok: v === f[3] };
    });
  }

  return { UNIDADES: UNIDADES, NEGOCIOS: NEGOCIOS, CAJAS: CAJAS, T: T, PERMITIDOS: PERMITIDOS, CATALOGO: CATALOGO, botonDe: botonDe, catalogo: catalogo, validarConcepto: validarConcepto,
    nombre: nombre, config: config, esNegocio: esNegocio, signo: signo, porCaja: porCaja, pideFoto: pideFoto, sinRespaldo: sinRespaldo, validar: validar, validarReg: validarReg,
    calcular: calcular, meses: meses, sumarDias: sumarDias, diasEntre: diasEntre, lunesDe: lunesDe, semanaDe: semanaDe, rangoSemana: rangoSemana,
    arqueo: arqueo, movsCierre: movsCierre, propios: propios, productos: productos, comision: comision, porCobrar: porCobrar, repartirFlex: repartirFlex,
    otro: otro, prestamos: prestamos, movAlta: movAlta, movCuota: movCuota, disponible: disponible, parecido: parecido, textoOtros: textoOtros, repetidos: repetidos,
    revision: revision, huella: huella, distFoto: distFoto, conceptoActual: conceptoActual, verificar: verificar };
})();
if (typeof module !== 'undefined') module.exports = Motor;
