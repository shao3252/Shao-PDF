const CACHE_NAME = "shao-pdf-v11";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./tools.js",
    "./theme.js",
    "./tools/image-to-pdf.html",
    "./tools/merge-pdf.html",
    "./tools/split-pdf.html",
    "./tools/compress-pdf.html",
    "./tools/pdf-to-image.html",
    "./tools/organize-pdf.html",
    "./tools/image-compressor.html",
    "./manifest.json",
    "./icon.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
    );
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key => key.startsWith("shao-pdf-") && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;
            return fetch(event.request).then(response => {
                if (response && response.ok && response.type === "basic") {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
                }
                return response;
            });
        }).catch(() => {
            if (event.request.mode === "navigate") return caches.match("./index.html");
            return Response.error();
        })
    );
});