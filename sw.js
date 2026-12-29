/* Hace que la app abra sin señal y que reciba fotos compartidas desde WhatsApp (Android). */
const VERSION = 'nyd-5';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'motor.js', 'app.js', 'ejemplo.js', 'letra.woff2', 'manifest.webmanifest',
  'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'compartidos').map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/compartir')) { e.respondWith(recibir(e.request)); return; }
  if (e.request.method !== 'GET') return;
  // Responde al instante con lo guardado y actualiza por detrás para la próxima vez.
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(url.origin + url.pathname, r.clone()); return r; });
    if (guardado) { e.waitUntil(red.catch(() => {})); return guardado; }
    return red;
  }));
});

async function recibir(req) {
  const datos = await req.formData(), c = await caches.open('compartidos');
  let i = 0;
  for (const f of datos.getAll('fotos')) if (f && f.size)
    await c.put('./compartido-' + Date.now() + '-' + i++, new Response(f, { headers: { 'Content-Type': f.type } }));
  return Response.redirect('./index.html?compartido=1', 303);
}
