// Guarda o app no aparelho: depois da primeira visita, abre sem internet
const V = 'odisseia-79ad50f070';
const FIRST = ["./", "apps/osso-a-osso/estilo.css", "apps/osso-a-osso/icone.png", "apps/osso-a-osso/index.html", "apps/osso-a-osso/jogo.js", "apps/osso-a-osso/local.js", "apps/vasos-do-abdome/estilo.css", "apps/vasos-do-abdome/icone.png", "apps/vasos-do-abdome/index.html", "apps/vasos-do-abdome/jogo.js", "apps/vasos-do-abdome/local.js", "imagens/forum.woff2", "imagens/osso.jpg", "imagens/vasos.jpg", "index.html", "manifest.webmanifest", "imagens/ultrassom.jpg", "apps/ultrassom-do-ombro/index.html", "apps/ultrassom-do-ombro/app.js", "apps/ultrassom-do-ombro/dados.js", "apps/ultrassom-do-ombro/estilo.css", "apps/ultrassom-do-ombro/icone.png"];
const LATER = ["apps/osso-a-osso/modelos/arm.js", "apps/osso-a-osso/modelos/foot.js", "apps/osso-a-osso/modelos/hand.js", "apps/osso-a-osso/modelos/leg.js", "apps/osso-a-osso/modelos/muscle_head.js", "apps/osso-a-osso/modelos/muscle_lower.js", "apps/osso-a-osso/modelos/muscle_trunk.js", "apps/osso-a-osso/modelos/muscle_upper.js", "apps/osso-a-osso/modelos/nerve_head.js", "apps/osso-a-osso/modelos/nerve_lower.js", "apps/osso-a-osso/modelos/nerve_spine.js", "apps/osso-a-osso/modelos/nerve_upper.js", "apps/osso-a-osso/modelos/pelvis.js", "apps/osso-a-osso/modelos/skull.js", "apps/osso-a-osso/modelos/spine.js", "apps/osso-a-osso/modelos/thorax.js", "apps/vasos-do-abdome/modelos/abdome.js"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FIRST)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && x.startsWith('odisseia-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
// A tela inicial pede os modelos 3D depois de abrir, para não atrasar a primeira tela
self.addEventListener('message', (e) => {
  if (e.data !== 'modelos') return;
  e.waitUntil(caches.open(V).then(async (c) => { for (const u of LATER) if (!(await c.match(u))) await c.add(u).catch(() => {}); }));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async (c) => {
    const hit = (await c.match(e.request, {ignoreSearch: true})) || (u.pathname.endsWith('/') && (await c.match(u.pathname + 'index.html')));
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok) c.put(e.request, r.clone());
    return r;
  }));
});
