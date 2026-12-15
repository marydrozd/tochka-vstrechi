// Точка встречи · офлайн-режим (v36)
// Без сети открывается сайт и последний маршрут списком. Карта и подбор новых прогулок без сети не работают.
// При каждом релизе меняй VERSION и ?v= здесь вместе с ?v= в index.html.
const VERSION = "v39.1";
const SHELL = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./icon-192.png",
    "./apple-touch-icon.png",
    "./css/app.css?v=39.1",
    "./css/v34.css?v=39.1",
    "./css/v35-dark.css?v=39.1",
    "./css/v37.css?v=39.1",
    "./css/weather.css?v=39.1",
    "./css/achieve.css?v=39.1",
    "./css/tutor.css?v=39.1",
    "./css/v39.css?v=39.1",
    "./config.js?v=39.1",
    "./js/core.js?v=39.1",
    "./js/weather.js?v=39.1",
    "./js/achieve.js?v=39.1",
    "./js/tutor.js?v=39.1",
    "./js/v39.js?v=39.1",
    "./js/engine-demo.js?v=39.1",
    "./js/engine-supabase.js?v=39.1",
    "./js/auth.js?v=39.1",
    "./js/profile.js?v=39.1",
    "./js/walk-setup.js?v=39.1",
    "./js/places.js?v=39.1",
    "./js/route.js?v=39.1",
    "./js/nav.js?v=39.1",
    "./js/walks.js?v=39.1",
    "./js/meet.js?v=39.1",
    "./js/invites.js?v=39.1",
    "./js/my-places.js?v=39.1",
    "./js/init.js?v=39.1",
    "./js/a2hs.js?v=39.1",
    "./js/v35.js?v=39.1",
    "./js/v37.js?v=39.1",
    "./img/logo-4d281b4a.svg",
    "./img/pic-6572dfbd.png"
];
self.addEventListener("install", e => {
    e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
    e.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "tv-lib").map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});
// v37: библиотека Supabase с точной версией не меняется — берём из кэша, сайт открывается быстрее
const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/";
self.addEventListener("fetch", e => {
    const url = new URL(e.request.url);
    if (e.request.method === "GET" && e.request.url.startsWith(SB_LIB)) {
        e.respondWith(caches.open("tv-lib").then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
            if (r.ok && r.type === "cors") c.put(e.request, r.clone());
            return r;
        }))));
        return;
    }
    if (e.request.method !== "GET" || url.origin !== location.origin) return;   // supabase, яндекс и т. п. — мимо кэша
    if (e.request.mode === "navigate") {
        // страница: сначала сеть (чтобы обновления приходили сразу), без сети — из кэша
        e.respondWith(fetch(e.request).catch(() => caches.match("./index.html")));
        return;
    }
    if (url.searchParams.has("vcheck")) return;                                 // проверка версии — всегда из сети
    // css/js с ?v= — из кэша, иначе из сети
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
