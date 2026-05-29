// ═══════════════════════════════════════════════════════════════
//  Service Worker — مرشد السرايا الحمراء
//  يخلي التطبيق يعمل بدون إنترنت (offline-first)
// ═══════════════════════════════════════════════════════════════

const CACHE_VERSION = 'saraya-v1.0';
const CACHE_NAME = `saraya-cache-${CACHE_VERSION}`;

// الملفات الأساسية اللي نخزنها أول تثبيت
const CORE_FILES = [
    './',
    './index.html',
    './styles.css',
    './data.js',
    './mascot.js',
    './app.js',
    './manifest.json',
    // الأيقونات
    './images/icons/icon-192.png',
    './images/icons/icon-512.png',
    './images/icons/apple-touch-icon-180.png',
    './images/icons/favicon-32.png',
    // الخطوط من Google
    'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Reem+Kufi:wght@400;500;600;700&family=Tajawal:wght@300;400;500;700;900&display=swap',
];

// صور المتحف (نخزنها لما تُطلب أول مرة)
const MUSEUM_IMAGES = [
    './images/hero-saraya.jpg',
    './images/item-5-mummy-wan-muhuggiag.jpg',
    './images/item-6-mummy-jaghbub.png',
    './images/item-6-mummy-jaghbub-xray.png',
    './images/item-7-silphium.png',
    './images/section-greek-hall.png',
    './images/section-roman-hall.png',
    './images/item-9-claudius-emperors.png',
    './images/item-9-claudius-seated.png',
    './images/item-11-roman-statues.png',
    './images/item-12-ghirza-arch.png',
    './images/item-15-serpis-goddess.jpeg',
    './images/item-16-marble-head.jpg',
    './images/item-17-pottery.jpg',
    './images/item-18-milestone.jpg',
    './images/item-19-septimius-arch.jpg',
    './images/item-20-byzantine.jpeg',
    './images/item-22-sheikh-maslati.png',
    './images/item-23-libyan-sadra.png',
    './images/item-24-ghadames-house.png',
    './images/item-25-omar-mukhtar-glasses.jpeg',
    './images/item-25-omar-mukhtar-weapons.jpeg',
    './images/item-26-meteorite.jpeg',
    './images/item-27-virtual-experience.jpeg',
];

// ───────────────────────────────────────────────────────────────
//  مرحلة التثبيت (install) — نخزن الملفات الأساسية
// ───────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
    console.log('[SW] Installing version:', CACHE_VERSION);
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[SW] Caching core files...');
            // نضيف الملفات الأساسية (لو فشل ملف، نكمّل)
            return Promise.allSettled(
                [...CORE_FILES, ...MUSEUM_IMAGES].map((url) =>
                    cache.add(url).catch((err) => {
                        console.warn('[SW] Skip', url, err.message);
                    })
                )
            );
        }).then(() => self.skipWaiting())
    );
});

// ───────────────────────────────────────────────────────────────
//  مرحلة التفعيل (activate) — نمسح الكاش القديم
// ───────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key.startsWith('saraya-cache-') && key !== CACHE_NAME)
                    .map((key) => {
                        console.log('[SW] Deleting old cache:', key);
                        return caches.delete(key);
                    })
            )
        ).then(() => self.clients.claim())
    );
});

// ───────────────────────────────────────────────────────────────
//  مرحلة الطلبات (fetch) — استراتيجية cache-first مع شبكة احتياط
// ───────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
    const req = event.request;

    // نتجاهل أي طلب غير GET
    if (req.method !== 'GET') return;

    // نتجاهل طلبات Chrome extension وغيرها
    if (!req.url.startsWith('http')) return;

    event.respondWith(
        caches.match(req).then((cached) => {
            // لو موجود في الكاش → نرجعه فوراً + نحدّث بالخلفية
            if (cached) {
                // تحديث صامت بالخلفية
                fetch(req).then((fresh) => {
                    if (fresh && fresh.ok) {
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, fresh));
                    }
                }).catch(() => {});
                return cached;
            }

            // لو مش موجود → نطلبه من الشبكة + نخزنه
            return fetch(req).then((response) => {
                if (response && response.ok) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
                }
                return response;
            }).catch(() => {
                // لو فشل (offline) ونحن نطلب صفحة → نرجع index
                if (req.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});

// ───────────────────────────────────────────────────────────────
//  استقبال رسائل من الصفحة (مثلاً: تحديث الكاش)
// ───────────────────────────────────────────────────────────────
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
