/* PWA Service Worker — стабильная версия с оффлайн и fallback для картинок */
const CACHE_NAME = 'dz-pwa-v4';
const PRECACHE = [
    '/',
    '/offline.html',
    '/lib/bootstrap/dist/css/bootstrap.min.css',
    '/lib/bootstrap/dist/js/bootstrap.bundle.min.js',
    '/lib/jquery/dist/jquery.min.js',
    '/icons/icon-96.png',
    '/icons/icon-128.png',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/manifest.webmanifest'
];

/* -------- INSTALL -------- */
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        const reqs = PRECACHE.map(u => new Request(u, { cache: 'reload' }));
        await Promise.allSettled(reqs.map(r => cache.add(r)));
    })());
    self.skipWaiting();
});

/* -------- ACTIVATE -------- */
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

/* -------- FETCH -------- */
self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;

    // Навигация → offline fallback
    if (request.mode === 'navigate') {
        event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
        return;
    }

    // Картинки: пробуем сеть, потом кэш, потом fallback
    if (request.destination === 'image') {
        event.respondWith(handleImageRequest(request));
        return;
    }

    // Остальная статика и API
    event.respondWith(staleWhileRevalidateAllowOpaque(request));
});

/* -------- HELPERS -------- */

// Для статики, API, скриптов, CSS
async function staleWhileRevalidateAllowOpaque(request) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
        }
        return response;
    } catch (e) {
        return cached || caches.match('/offline.html');
    }
}

// Для изображений
async function handleImageRequest(request) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    try {
        const response = await fetch(request, { mode: 'no-cors' });
        if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
            return response;
        }
        // Если ответ не ок — возвращаем fallback
        return cached || caches.match('/icons/icon-192.png');
    } catch (e) {
        return cached || caches.match('/icons/icon-192.png');
    }
}
