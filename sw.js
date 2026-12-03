// גרסה 2.1 (Instant Auto-Update + Self-Healing + Auth-Safe)
const CACHE_NAME = 'AviHadad-Site-v2.1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './firebase-config.js',
  './default-data.js',
  './app.js',
  './icon.svg'
];

// שליפה טרייה שעוקפת את מטמון ה-10 דקות של GitHub Pages (ETag validation)
async function fetchFresh(url) {
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-cache',
    credentials: 'same-origin',
    redirect: 'follow'
  });

  // הגנה לדפדפנים (כמו Firefox) במקרה של הפניה (redirect) בניווט
  if (res.redirected && res.ok) {
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers
    });
  }
  return res;
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        CORE_ASSETS.map(async asset => {
          const res = await fetchFresh(asset);
          if (res && res.ok) {
            await cache.put(asset, res.clone());
          }
        })
      )
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names =>
        Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // לעולם לא נוגעים בחיבורי Firebase, Google Auth או שרתים חיצוניים
  if (url.origin !== self.location.origin || url.pathname.includes('/__/')) {
    return;
  }

  const accept = event.request.headers.get('accept') || '';
  const isHtmlNav = event.request.mode === 'navigate' || accept.includes('text/html');

  // קבצי קוד (HTML / CSS / JS / JSON): תמיד מאמתים מול השרת קודם, ורק באופליין חוזרים למטמון
  event.respondWith(
    fetchFresh(event.request.url)
      .then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (isHtmlNav) return caches.match('./index.html');
        return Response.error();
      })
  );
});
