/* Motor de cálculo del Proyecto N y D.
   Es el único lugar donde viven las reglas del PRD (secciones 3, 5 y 7).
   Lo usan la app, las pruebas y la planilla de Google, así nunca dan distinto.
   Todos los montos son enteros en CENTAVOS. */
var Motor = (function () {
  'use strict';

  var UNIDADES = {
    N1: 'Congelados', N2: 'Tienda Online', N3: 'Auto App', N4: 'Local Paquetería',
    P1: 'Hogar 50/50', P2: 'Personal N', P3: 'Personal D', F1: 'Fondo Común'
  };
  var NEGOCIOS = ['N1', 'N2', 'N3', 'N4'];
  var CAJAS = ['Caja Efectivo D', 'Caja Efectivo N', 'Mercado Pago D', 'Mercado Pago N',
    'Banco Santander N', 'Mercado Pago Hija M', 'Mercado Pago Hijo J'];
  var T = {
    INI: 'Saldo Inicial', ING: 'Ingreso', COM: 'Compra Mercadería / Insumos',
    GAS: 'Gasto Operativo', ADE: 'Adelanto Personal', TRA: 'Transferencia entre Cajas'
  };
  // Tipos que se pueden elegir a mano al usar un detalle "Otros".
  var LIBRES = [T.GAS, T.COM, T.ING, T.ADE], PERMITIDOS = { F1: [T.INI, T.TRA] };
  ['N1', 'N2', 'N3', 'N4', 'P1', 'P2', 'P3'].forEach(function (u) { PERMITIDOS[u] = LIBRES; });
  var ed = 'Caja Efectivo D', en = 'Caja Efectivo N', md = 'Mercado Pago D', mn = 'Mercado Pago N',
      sn = 'Banco Santander N', mj = 'Mercado Pago Hijo J';

  // Botones de Detalle por unidad: d = detalle, t = tipo (bloqueado, salvo con otros), c = caja sugerida.
  var CATALOGO = {
    N1: [
      { d: 'Venta Congelados (Directo / Instagram)', t: T.ING, c: mn },
      { d: 'Venta Congelados (Mercado Libre)', t: T.ING, c: mn },
      { d: 'Compra Ingredientes y Materia Prima', t: T.COM, c: en },
      { d: 'Envases, Bolsas y Etiquetas', t: T.COM, c: mn },
      { d: 'Gas / Electricidad Producción', t: T.GAS, c: mn },
      { d: 'Otros N1', t: T.GAS, c: '', otros: 1 }],
    N2: [
      { d: 'Ventas Tienda (Mercado Libre / Web)', t: T.ING, c: mj },
      { d: 'Ventas Directas (WhatsApp / IG)', t: T.ING, c: mn },
      { d: 'Reposición Mercadería Proveedores', t: T.COM, c: mj },
      { d: 'Envíos Flex Tienda', t: T.GAS, c: md, flex: 1 },
      { d: 'Embalaje y Cintas Tienda', t: T.GAS, c: mn },
      { d: 'Publicidad / Comisiones Plataforma', t: T.GAS, c: mj },
      { d: 'Otros N2', t: T.GAS, c: '', otros: 1 }],
    N3: [
      { d: 'Cobro Viajes / Flex Uber', t: T.ING, c: ed },
      { d: 'Alquiler Semanal Auto', t: T.GAS, c: md, m: 30000000 },
      { d: 'Carga Nafta / GNC', t: T.GAS, c: ed },
      { d: 'Lavado / Peajes / Mantenimiento Menor', t: T.GAS, c: ed },
      { d: 'Otros N3', t: T.GAS, c: '', otros: 1 }],
    N4: [
      { d: 'Liquidación Casas de Envío', t: T.ING, c: sn },
      { d: 'Cobro Mostrador (Copias / Embalajes / Envíos)', t: T.ING, c: en },
      { d: 'Alquiler y Expensas Local', t: T.GAS, c: sn },
      { d: 'Internet / Luz / Servicios Local', t: T.GAS, c: sn },
      { d: 'Envíos Flex Local', t: T.GAS, c: md, flex: 1 },
      { d: 'Insumos Librería / Cajas / Cinta', t: T.COM, c: en },
      { d: 'Otros N4', t: T.GAS, c: '', otros: 1 }],
    P1: [
      { d: 'Alquiler y Expensas Departamento', t: T.GAS, c: md },
      { d: 'Luz / Gas / Agua / Internet Casa', t: T.GAS, c: md },
      { d: 'Supermercado / Alimentos / Higiene', t: T.GAS, c: mn },
      { d: 'Otros Hogar', t: T.GAS, c: '', otros: 1 }],
    P2: [
      { d: 'Retiro Semanal / Gastos Personales N', t: T.ADE, c: en },
      { d: 'Envío Remesa Familiar N', t: T.ADE, c: mn },
      { d: 'Otros Personal N', t: T.ADE, c: '', otros: 1 }],
    P3: [
      { d: 'Retiro Semanal / Gastos Personales D', t: T.ADE, c: ed },
      { d: 'Envío Remesa Familiar D', t: T.ADE, c: md },
      { d: 'Faltante / Adelanto Caja D', t: T.ADE, c: ed },
      { d: 'Otros Personal D', t: T.ADE, c: '', otros: 1 }],
    F1: [
      { d: 'Saldo Inicial Corte Día 0', t: T.INI, c: ed, fijo: 1 },
      { d: 'Transferencia entre Cajas', t: T.TRA, c: md, fijo: 1 }]
  };
  // Este es el catálogo de fábrica. N y D lo cambian desde la app (Más > Catálogo de conceptos):
  // cada cambio es un registro aparte (t: 'cat') que se superpone por id. Los movimientos guardan
  // su propio texto y tipo, por eso nada de lo que se haga acá modifica el historial.
  Object.keys(CATALOGO).forEach(function (u) {
    CATALOGO[u].forEach(function (c) {
      c.unidad = u; if (c.otros) c.fijo = 1;
      c.id = 'cat-' + u + '-' + c.d.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 55);
    });
  });
  function fusionar(c, r) { return { id: c.id, unidad: c.unidad, d: r.d, t: r.tipo, c: r.caja || '', m: r.monto || null, flex: c.flex, propio: c.propio }; }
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
    if (!UNIDADES[r.unidad]) return 'Elegí la unidad.';
    if (!limpio(r.d)) return 'Escribí el nombre.';
    if (String(r.d).length > 80) return 'El nombre es demasiado largo.';
    if (PERMITIDOS[r.unidad].indexOf(r.tipo) < 0) return 'Elegí el tipo.';
    if (r.caja && CAJAS.indexOf(r.caja) < 0) return 'Esa caja no existe.';
    var fijo = CATALOGO[r.unidad].filter(function (c) { return c.fijo && c.id === r.id; })[0];
    if (fijo) return '"' + fijo.d + '" está protegido y no se puede cambiar.';
    if (r.borrado) return '';
    if (CATALOGO[r.unidad].some(function (c) { return c.otros && (limpio(r.d) === limpio(c.d) || limpio(r.d).indexOf(limpio(c.d) + ':') === 0); })) return 'Ese nombre está reservado para "Otros".';
    if (cambios && catalogo(r.unidad, cambios).activos.some(function (c) { return c.id !== r.id && limpio(c.d) === limpio(r.d); })) return 'Ya hay un concepto con ese nombre en esta unidad.';
    return '';
  }
  // "Otros N1" o "Otros N1: arreglo del freezer". Devuelve el botón del catálogo que le corresponde.
  function botonDe(u, detalle) {
    return CATALOGO[u].filter(function (c) { return c.d === detalle || (c.otros && String(detalle).indexOf(c.d + ': ') === 0); })[0];
  }

  function nombre(u) { return u + ' - ' + UNIDADES[u]; }
  function esNegocio(u) { return NEGOCIOS.indexOf(u) >= 0; }
  function mesDe(m) { return m.fecha.slice(0, 7); }
  function vivos(movs) { return movs.filter(function (m) { return !m.borrado; }); }

  // Signo con que un movimiento toca su caja: +1 entra, -1 sale.
  function signo(m) { return m.tipo === T.INI || m.tipo === T.ING ? 1 : -1; }

  // ¿Este movimiento necesita foto? Solo gastos y compras de negocio u hogar.
  function pideFoto(m) {
    return (m.tipo === T.GAS || m.tipo === T.COM) && (esNegocio(m.unidad) || m.unidad === 'P1');
  }
  // Regla de oro: sin foto no se descuenta del negocio ni del hogar.
  // La plata igual salió de la caja, así que queda a cargo de quien la gastó.
  // "exento" se usa solo en los 15 registros de prueba del PRD.
  function sinRespaldo(m) { return pideFoto(m) && !m.foto && !m.exento; }

  function validar(m) {
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(m.fecha || '')) return 'Falta la fecha.';
    if (m.resp !== 'N' && m.resp !== 'D') return 'Falta indicar quién lo hizo.';
    if (!UNIDADES[m.unidad]) return 'Falta elegir la unidad.';
    if (!m.detalle || !String(m.detalle).trim()) return 'Falta el detalle.';
    if (PERMITIDOS[m.unidad].indexOf(m.tipo) < 0) return 'Ese tipo no corresponde a ' + UNIDADES[m.unidad] + '.';
    if (CAJAS.indexOf(m.caja) < 0) return 'Falta elegir la caja.';
    if (typeof m.monto !== 'number' || m.monto % 1 !== 0) return 'El monto no es válido.';
    if (m.monto <= 0 && m.tipo !== T.INI) return 'Falta el monto.';
    if (m.tipo === T.TRA) {
      if (CAJAS.indexOf(m.cajaDestino) < 0) return 'Falta elegir a qué caja va la plata.';
      if (m.cajaDestino === m.caja) return 'La caja de origen y la de destino son la misma.';
    }
    return '';
  }

  function vacioMes() {
    var x = { negocios: {}, hogarTotal: 0, N: { personales: 0, adelantos: 0, sinFoto: 0 }, D: { personales: 0, adelantos: 0, sinFoto: 0 } };
    NEGOCIOS.forEach(function (n) { x.negocios[n] = { ingresos: 0, compras: 0, gastos: 0 }; });
    return x;
  }

  function acumularMes(x, m) {
    if (m.tipo === T.INI || m.tipo === T.TRA) return;       // solo mueven cajas
    if (sinRespaldo(m)) { x[m.resp].sinFoto += m.monto; return; }
    // Un adelanto personal cargado dentro de un negocio o del hogar (vía "Otros")
    // no es gasto de esa unidad: se descuenta entero a quien sacó la plata.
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
      p.resultado = x.ganancia - x.hogar - p.personales - p.adelantos - p.sinFoto;
    });
    return x;
  }

  function calcular(movs, mes) {
    var porMes = {}, cajas = {}, inicial = 0;
    CAJAS.forEach(function (c) { cajas[c] = 0; });
    vivos(movs).forEach(function (m) {
      var k = mesDe(m);
      if (k > mes) return;
      acumularMes(porMes[k] || (porMes[k] = vacioMes()), m);
      cajas[m.caja] += signo(m) * m.monto;
      if (m.tipo === T.TRA) cajas[m.cajaDestino] += m.monto;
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
    r.totalCajas = CAJAS.reduce(function (s, c) { return s + cajas[c]; }, 0);
    r.inicial = inicial;
    // Control de integridad: lo que hay en las cajas = lo de N + lo de D + lo que había el Día 0.
    r.diferencia = r.totalCajas - (r.N.saldo + r.D.saldo + inicial);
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
  function lunesDe(f) { return sumarDias(f, -((new Date(f + 'T00:00:00Z').getUTCDay() + 6) % 7)); }

  /* ---------- Arqueo semanal del auto ---------- */
  // Salidas de las cajas de D en la semana que pueden haber usado la plata del auto.
  function salidasArqueo(movs, lunes, idPropio) {
    var dom = sumarDias(lunes, 6);
    return vivos(movs).filter(function (m) {
      return m.id !== idPropio && m.fecha >= lunes && m.fecha <= dom && signo(m) < 0 &&
        (m.caja === ed || m.caja === md);
    });
  }
  // Por defecto cuentan los gastos del auto y los retiros en efectivo de D.
  function cuentaPorDefecto(m) { return m.unidad === 'N3' || (m.unidad === 'P3' && m.caja === ed); }

  function arqueo(a, movs) {
    var idMov = 'adl-' + a.semana, dom = sumarDias(a.semana, 6), marcas = a.marcas || {};
    var just = 0, yaCargo = 0;
    var salidas = salidasArqueo(movs, a.semana, idMov).map(function (m) {
      var cuenta = marcas[m.id] === undefined ? cuentaPorDefecto(m) : !!marcas[m.id];
      var ticket = pideFoto(m) && !sinRespaldo(m);
      if (cuenta) { if (ticket) just += m.monto; else yaCargo += m.monto; }
      return { mov: m, cuenta: cuenta, ticket: ticket };
    });
    var ing = { ef: 0, mp: 0 };
    vivos(movs).forEach(function (m) {
      if (m.unidad === 'N3' && m.tipo === T.ING && m.fecha >= a.semana && m.fecha <= dom)
        ing[m.caja === ed ? 'ef' : 'mp'] += m.monto;
    });
    var uber = (a.uberEf || 0) + (a.uberMp || 0), teorico = uber - just;
    var r = { salidas: salidas, uber: uber, justificados: just, teorico: teorico, yaCargo: yaCargo,
      faltaCargarEf: (a.uberEf || 0) - ing.ef, faltaCargarMp: (a.uberMp || 0) - ing.mp,
      faltante: null, aRegistrar: 0 };
    if (a.contado !== null && a.contado !== undefined) {
      r.faltante = teorico - a.contado;
      // Lo que D ya tiene a su cargo en la app no se le cobra dos veces.
      r.aRegistrar = Math.max(0, r.faltante - yaCargo);
    }
    var mov = movs.filter(function (m) { return m.id === idMov && !m.borrado; })[0];
    r.registrado = mov || null;
    r.estado = mov ? 'Adelanto Registrado OK' : r.faltante === null ? 'Sin contar'
      : r.aRegistrar > 0 ? 'Falta registrar adelanto' : 'Cuadra';
    return r;
  }
  function movAdelanto(a, r, hoy) {
    var dom = sumarDias(a.semana, 6);
    return { id: 'adl-' + a.semana, fecha: hoy < dom && hoy >= a.semana ? hoy : dom, resp: 'D', unidad: 'P3',
      detalle: 'Faltante / Adelanto Caja D', tipo: T.ADE, caja: ed, monto: r.aRegistrar,
      obs: 'Arqueo semanal del auto, semana del ' + a.semana };
  }

  /* ---------- Heladera (N1): avisar con 4 días de anticipación ---------- */
  var ANTICIPACION = 4;
  function heladera(p, hoy) {
    var porDia = p.semanal / 7, quedan = Math.max(0, p.cant - Math.max(0, diasEntre(p.contado, hoy)) * porDia);
    if (!(porDia > 0)) return { quedan: quedan, dias: null, alerta: quedan <= 0 };
    var dias = Math.floor(quedan / porDia + 1e-9), fin = sumarDias(hoy, dias);
    return { quedan: Math.round(quedan), dias: dias, agota: fin, producir: sumarDias(fin, -ANTICIPACION), alerta: dias <= ANTICIPACION };
  }

  // Reparto de un pago Flex entre N2 y N4 según paquetes; el centavo suelto va a N4.
  function repartirFlex(total, p2, p4) {
    var s = p2 + p4; if (!s) return [0, 0];
    var a = Math.round(total * p2 / s); return [a, total - a];
  }

  /* ---------- Los 15 registros de prueba y el benchmark (PRD, sección 7) ---------- */
  function prueba() {
    return [
      ['2026-10-01', 'N', 'F1', 'Saldo Inicial Corte Día 0', T.INI, 'Mercado Pago Hija M', 100000],
      ['2026-10-15', 'N', 'N1', 'Venta Congelados (Directo / Instagram)', T.ING, 'Mercado Pago N', 180000],
      ['2026-10-20', 'D', 'N3', 'Alquiler Semanal Auto', T.GAS, 'Mercado Pago D', 300000],
      ['2026-10-28', 'N', 'P1', 'Supermercado / Alimentos / Higiene', T.GAS, 'Mercado Pago Hija M', 160000],
      ['2026-11-10', 'N', 'N2', 'Ventas Tienda (Mercado Libre / Web)', T.ING, 'Mercado Pago Hijo J', 350000],
      ['2026-11-18', 'D', 'P3', 'Envío Remesa Familiar D', T.ADE, 'Mercado Pago D', 90000],
      ['2026-12-26', 'N', 'N1', 'Venta Congelados (Directo / Instagram)', T.ING, 'Caja Efectivo N', 120000],
      ['2026-12-26', 'N', 'N2', 'Reposición Mercadería Proveedores', T.COM, 'Mercado Pago Hijo J', 80000],
      ['2026-12-26', 'N', 'N2', 'Ventas Tienda (Mercado Libre / Web)', T.ING, 'Mercado Pago Hijo J', 200000],
      ['2026-12-26', 'D', 'N3', 'Carga Nafta / GNC', T.GAS, 'Caja Efectivo D', 30000],
      ['2026-12-26', 'N', 'N4', 'Alquiler y Expensas Local', T.GAS, 'Banco Santander N', 150000],
      ['2026-12-26', 'N', 'P1', 'Alquiler y Expensas Departamento', T.GAS, 'Mercado Pago D', 140000],
      ['2026-12-26', 'N', 'N4', 'Liquidación Casas de Envío', T.ING, 'Banco Santander N', 220000],
      ['2026-12-26', 'D', 'N3', 'Cobro Viajes / Flex Uber', T.ING, 'Caja Efectivo D', 160000],
      ['2026-12-26', 'D', 'P3', 'Faltante / Adelanto Caja D', T.ADE, 'Caja Efectivo D', 15000]
    ].map(function (f, i) {
      return { t: 'mov', id: 'prueba-' + (i < 9 ? '0' : '') + (i + 1), fecha: f[0], resp: f[1], unidad: f[2], detalle: f[3],
        tipo: f[4], caja: f[5], monto: f[6] * 100, obs: '', foto: null, exento: true, por: f[1], creado: i, mod: i };
    });
  }

  // Devuelve cada valor del benchmark como [qué, esperado, obtenido] en centavos.
  function verificar(movs) {
    var o = calcular(movs, '2026-10'), n = calcular(movs, '2026-11'), d = calcular(movs, '2026-12');
    var f = function (x, k) { return x.negocios[k].flujo; };
    var filas = [
      ['Octubre: flujo neto negocios', -120000, o.flujoTotal], ['Octubre: flujo N1', 180000, f(o, 'N1')],
      ['Octubre: flujo N3', -300000, f(o, 'N3')], ['Octubre: ganancia 50% c/u', -60000, o.ganancia],
      ['Octubre: 50% hogar', 80000, o.hogar], ['Octubre: resultado N', -140000, o.N.resultado],
      ['Octubre: resultado D', -140000, o.D.resultado],
      ['Noviembre: flujo neto negocios', 350000, n.flujoTotal], ['Noviembre: flujo N2', 350000, f(n, 'N2')],
      ['Noviembre: ganancia 50% c/u', 175000, n.ganancia], ['Noviembre: resultado N', 175000, n.N.resultado],
      ['Noviembre: acumulado N', 35000, n.N.saldo], ['Noviembre: resultado D', 85000, n.D.resultado],
      ['Noviembre: acumulado D', -55000, n.D.saldo],
      ['Diciembre: flujo neto negocios', 440000, d.flujoTotal], ['Diciembre: flujo N1', 120000, f(d, 'N1')],
      ['Diciembre: flujo N2', 120000, f(d, 'N2')], ['Diciembre: flujo N3', 130000, f(d, 'N3')],
      ['Diciembre: flujo N4', 70000, f(d, 'N4')], ['Diciembre: ganancia 50% c/u', 220000, d.ganancia],
      ['Diciembre: 50% hogar', 70000, d.hogar], ['Diciembre: resultado N', 150000, d.N.resultado],
      ['Saldo real disponible N', 185000, d.N.saldo], ['Diciembre: resultado D', 135000, d.D.resultado],
      ['Saldo real disponible D', 80000, d.D.saldo]
    ];
    [['Caja Efectivo D', 115000], ['Caja Efectivo N', 120000], ['Mercado Pago D', -530000], ['Mercado Pago N', 180000],
      ['Banco Santander N', 70000], ['Mercado Pago Hija M', -60000], ['Mercado Pago Hijo J', 470000]]
      .forEach(function (c) { filas.push([c[0], c[1], d.cajas[c[0]]]); });
    filas.push(['Total de las 7 cajas', 365000, d.totalCajas]);
    return filas.map(function (x) { return { que: x[0], esperado: x[1] * 100, obtenido: x[2], ok: x[1] * 100 === x[2] }; });
  }

  return { UNIDADES: UNIDADES, NEGOCIOS: NEGOCIOS, CAJAS: CAJAS, T: T, PERMITIDOS: PERMITIDOS, CATALOGO: CATALOGO, botonDe: botonDe, catalogo: catalogo, validarConcepto: validarConcepto,
    nombre: nombre, esNegocio: esNegocio, signo: signo, pideFoto: pideFoto, sinRespaldo: sinRespaldo, validar: validar,
    calcular: calcular, meses: meses, sumarDias: sumarDias, diasEntre: diasEntre, lunesDe: lunesDe,
    arqueo: arqueo, movAdelanto: movAdelanto, heladera: heladera, repartirFlex: repartirFlex,
    prueba: prueba, verificar: verificar };
})();
if (typeof module !== 'undefined') module.exports = Motor;
