const YANDEX_KEY = CONFIG.yandexKey || "e5aa80bd-02bd-4067-b037-2e4679359a1e";

// Подборка мест в Москве и Подмосковье.
// tags — за что место подходит, cost — примерная цена входа (0 = бесплатно).
// Координаты примерные: [широта, долгота].
const PLACES = [
    { name: "Парк Горького", at: [55.7298, 37.6011], tags: ["nature", "photo", "active"], cost: 0, note: "Набережная, зелень и много места для прогулки" },
    { name: "Парк «Музеон»", at: [55.7347, 37.6066], tags: ["nature", "photo", "arthouse", "street-art"], cost: 0, note: "Скульптуры под открытым небом у реки" },
    { name: "Нескучный сад", at: [55.7187, 37.5918], tags: ["nature", "quiet", "cozy"], cost: 0, note: "Тихие тропинки, мостики и овраги" },
    { name: "Смотровая на Воробьёвых горах", at: [55.7105, 37.5426], tags: ["photo", "nature", "classic"], cost: 0, note: "Вид на весь город" },
    { name: "Парк «Зарядье»", at: [55.7515, 37.6287], tags: ["nature", "photo", "architecture", "crowded"], cost: 0, note: "Парящий мост над Москвой-рекой" },
    { name: "Красная площадь", at: [55.7539, 37.6208], tags: ["architecture", "photo", "classic", "crowded"], cost: 0, note: "Классика, без которой никак" },
    { name: "Никольская улица", at: [55.7572, 37.6235], tags: ["architecture", "photo", "crowded"], cost: 0, note: "Красивая пешеходная улица с огоньками" },
    { name: "Варварка и Старый Английский двор", at: [55.7518, 37.6280], tags: ["architecture", "quiet"], cost: 0, note: "Маленькие старинные церкви и палаты" },
    { name: "Патриаршие пруды", at: [55.7637, 37.5925], tags: ["nature", "books", "pop-culture", "cozy"], cost: 0, note: "Тот самый пруд из «Мастера и Маргариты»" },
    { name: "Музей «Булгаковский дом»", at: [55.7667, 37.5939], tags: ["books", "pop-culture", "museums", "dark"], cost: 300, note: "Нехорошая квартира и чёрный кот" },
    { name: "Старый Арбат", at: [55.7494, 37.5918], tags: ["music", "street-art", "pop-culture", "crowded", "classic"], cost: 0, note: "Здесь часто играют уличные музыканты, рядом стена Цоя" },
    { name: "Московский Дом книги", at: [55.7525, 37.5866], tags: ["books"], cost: 0, note: "Огромный книжный на Новом Арбате" },
    { name: "Гоголевский бульвар", at: [55.7470, 37.6020], tags: ["nature", "quiet", "cozy", "books"], cost: 0, note: "Зелёный бульвар с лавочками" },
    { name: "Пушкинский музей", at: [55.7474, 37.6052], tags: ["museums", "architecture", "arthouse"], cost: 600, note: "Античные залы и импрессионисты" },
    { name: "Патриарший мост", at: [55.7425, 37.6075], tags: ["photo", "architecture"], cost: 0, note: "Лучший вид на Кремль с воды" },
    { name: "ГЭС-2", at: [55.7428, 37.6136], tags: ["museums", "arthouse", "architecture", "food"], cost: 0, note: "Дом культуры: выставки, вход свободный" },
    { name: "Красный Октябрь", at: [55.7425, 37.6091], tags: ["street-art", "arthouse", "photo", "dark"], cost: 0, note: "Кирпичные корпуса бывшей фабрики" },
    { name: "Третьяковская галерея", at: [55.7414, 37.6208], tags: ["museums", "classic"], cost: 500, note: "Главные русские картины" },
    { name: "Чистые пруды", at: [55.7651, 37.6386], tags: ["nature", "cozy"], cost: 0, note: "Бульвар, утки и трамвайчик «Аннушка»" },
    { name: "Библиотека-читальня им. Тургенева", at: [55.7647, 37.6388], kind: "library", tags: ["books", "quiet", "cozy", "atmo"], cost: 0, note: "Старинная читальня в особняке, тихо и уютно" },
    { name: "Библиотека «Некрасовка»", at: [55.7737, 37.6764], kind: "library", tags: ["books", "cozy", "atmo"], cost: 0, note: "Библиотека в старом особняке с уютными залами" },
    { name: "Библиотека им. Достоевского", at: [55.7616, 37.6438], kind: "library", tags: ["books", "quiet", "atmo"], cost: 0, note: "Старая библиотека на Чистопрудном бульваре" },
    { name: "Кривоколенный переулок", at: [55.7601, 37.6352], kind: "walkstreet", tags: ["atmo", "cozy", "architecture", "photo"], cost: 0, note: "Изогнутый старый переулок и тихие дворы" },
    { name: "Колокольников переулок", at: [55.7683, 37.6268], kind: "walkstreet", tags: ["atmo", "quiet", "cozy"], cost: 0, note: "Тихий переулок у Сретенки" },
    { name: "Большой Козихинский переулок", at: [55.7627, 37.5937], kind: "walkstreet", tags: ["atmo", "cozy", "photo"], cost: 0, note: "Уютные переулки у Патриарших" },
    { name: "Кривоарбатский переулок", at: [55.7487, 37.5890], kind: "walkstreet", tags: ["atmo", "architecture", "quiet"], cost: 0, note: "Дом Мельникова и тихие дворы у Арбата" },
    { name: "Климентовский переулок", at: [55.7402, 37.6292], kind: "walkstreet", tags: ["atmo", "architecture", "cozy"], cost: 0, note: "Старое Замоскворечье: особняки и дворики" },
    { name: "Лялин переулок", at: [55.7598, 37.6551], kind: "walkstreet", tags: ["atmo", "quiet", "architecture"], cost: 0, note: "Холмы и старые особняки за Покровкой" },
    { name: "Хохловский переулок", at: [55.7563, 37.6421], tags: ["street-art", "photo", "arthouse", "dark"], cost: 0, note: "Хохловка — стены с граффити" },
    { name: "Ивановская горка", at: [55.7547, 37.6450], tags: ["architecture", "quiet", "dark", "photo", "atmo"], cost: 0, note: "Кривые переулочки старой Москвы" },
    { name: "Покровка и Маросейка", at: [55.7590, 37.6460], tags: ["food", "cozy"], cost: 400, note: "Кофейни и маленькие кафе" },
    { name: "Винзавод", at: [55.7556, 37.6656], tags: ["street-art", "arthouse", "museums", "photo"], cost: 0, note: "Галереи современного искусства" },
    { name: "Сад «Эрмитаж»", at: [55.7709, 37.6098], tags: ["nature", "music", "cozy"], cost: 0, note: "Уютный сад с летней сценой" },
    { name: "Тверской бульвар", at: [55.7600, 37.6000], tags: ["nature", "quiet", "books"], cost: 0, note: "Самый старый бульвар Москвы" },
    { name: "Консерватория на Большой Никитской", at: [55.7567, 37.6040], tags: ["music", "architecture", "classic"], cost: 0, note: "Памятник Чайковскому у консерватории" },
    { name: "Центральный Детский Магазин", at: [55.7604, 37.6253], tags: ["pop-culture", "photo", "food"], cost: 0, note: "Огромные часы и смотровая на крыше" },
    { name: "Аптекарский огород", at: [55.7782, 37.6326], tags: ["nature", "quiet", "photo"], cost: 500, note: "Ботанический сад с оранжереями" },
    { name: "Фудмолл «Депо»", at: [55.7743, 37.5911], tags: ["food", "active", "crowded"], cost: 600, note: "Много еды под одной крышей" },
    { name: "Даниловский рынок", at: [55.7114, 37.6213], tags: ["food"], cost: 600, note: "Рынок с уличной едой" },
    { name: "Смотровая Москва-Сити", at: [55.7495, 37.5374], tags: ["photo", "architecture", "active"], cost: 1000, note: "Город с высоты небоскрёба" },

    // Москва за пределами центра
    { name: "ВДНХ", at: [55.8263, 37.6377], tags: ["architecture", "photo", "nature", "active", "crowded"], cost: 0, note: "Фонтаны, павильоны и огромный парк" },
    { name: "Главный ботанический сад", at: [55.8410, 37.5960], tags: ["nature", "quiet", "photo"], cost: 0, note: "Японский сад и тихие аллеи" },
    { name: "Останкинский пруд и телебашня", at: [55.8228, 37.6113], tags: ["photo", "nature", "pop-culture"], cost: 0, note: "Вид на телебашню у воды" },
    { name: "Парк «Сокольники»", at: [55.7925, 37.6770], tags: ["nature", "active", "cozy"], cost: 0, note: "Розарий, лес и велодорожки" },
    { name: "Измайловский кремль", at: [55.7944, 37.7499], tags: ["architecture", "photo", "pop-culture"], cost: 0, note: "Сказочный деревянный кремль" },
    { name: "Усадьба Кусково", at: [55.7356, 37.8090], tags: ["architecture", "nature", "museums", "quiet"], cost: 400, note: "Дворец, пруд и регулярный парк" },
    { name: "Коломенское", at: [55.6677, 37.6708], tags: ["nature", "architecture", "photo", "classic"], cost: 0, note: "Холмы над рекой и церковь Вознесения" },
    { name: "Царицыно", at: [55.6157, 37.6863], tags: ["architecture", "nature", "photo", "dark"], cost: 0, note: "Готический дворец и поющий фонтан" },
    { name: "Парк Победы на Поклонной горе", at: [55.7317, 37.5070], tags: ["nature", "classic", "active"], cost: 0, note: "Широкие аллеи и фонтаны" },
    { name: "Андреевская набережная", at: [55.7135, 37.5800], tags: ["nature", "quiet"], cost: 0, note: "Тихая набережная у самой воды" },

    // Подмосковье
    { name: "Музей-усадьба «Архангельское»", at: [55.7853, 37.2854], tags: ["architecture", "nature", "museums", "photo"], cost: 500, note: "Дворец и парк с видом на реку" },
    { name: "Парк Толстого, Химки", at: [55.8892, 37.4440], tags: ["nature", "cozy", "active"], cost: 0, note: "Набережная канала и аллеи" },
    { name: "Новоиерусалимский монастырь, Истра", at: [55.9255, 36.8436], tags: ["architecture", "photo", "classic"], cost: 0, note: "Огромный собор посреди полей" },
    { name: "Звенигород, Саввино-Сторожевский монастырь", at: [55.7290, 36.8221], tags: ["architecture", "quiet", "nature"], cost: 0, note: "Стены на холме и вид на леса" },
    { name: "Троице-Сергиева лавра, Сергиев Посад", at: [56.3105, 38.1302], tags: ["architecture", "classic", "photo", "crowded"], cost: 0, note: "Голубые купола со звёздами" },
    { name: "Музей-заповедник «Абрамцево»", at: [56.2347, 37.9675], tags: ["museums", "arthouse", "nature", "quiet"], cost: 400, note: "Усадьба, где бывали Серов и Васнецов" },
    { name: "Дмитровский кремль", at: [56.3442, 37.5207], tags: ["architecture", "nature", "quiet"], cost: 0, note: "Земляные валы и собор" },
    { name: "Дом-музей Чайковского, Клин", at: [56.3352, 36.7189], tags: ["music", "museums", "quiet"], cost: 300, note: "Дом, где написан «Щелкунчик»" },
    { name: "Коломенский кремль", at: [55.1030, 38.7522], tags: ["architecture", "photo", "food", "cozy"], cost: 0, note: "Старые улочки и пастила" },
    { name: "Музей пастилы, Коломна", at: [55.1043, 38.7565], tags: ["food", "museums", "cozy"], cost: 600, note: "Пастила и чай по старинным рецептам" },
    { name: "Усадьба Мелихово, Чехов", at: [55.1137, 37.6481], tags: ["books", "museums", "nature", "quiet"], cost: 300, note: "Усадьба Антона Чехова" },
    { name: "Набережная Москвы-реки, Красногорск", at: [55.8205, 37.3720], tags: ["nature", "active", "photo"], cost: 0, note: "Длинная набережная с видом на Строгино" },
    { name: "Парк культуры и отдыха, Мытищи", at: [55.9164, 37.7520], tags: ["nature", "cozy"], cost: 0, note: "Парк с прудом в центре Мытищ" }
];

// как ответы опроса превращаются в «теги» мест
const INTEREST_TAGS = {
    museums: "museums", food: "food", events: "music",
    "beautiful-city": "photo", "strange-place": "street-art", inside: "food",
    quiet: "quiet", "walk-talk": "nature", "active-evening": "active",
    dark: "dark", cozy: "cozy", active: "active", arthouse: "arthouse"
};

let currentRouteWalk = null;
let ymapsPromise = null;
let routeMap = null;
let routeToken = 0;

function openRoute(walk) {
    currentRouteWalk = walk;
    go("routeSoon");
}

function loadYmaps() {
    if (!ymapsPromise) {
        ymapsPromise = loadScript("https://api-maps.yandex.ru/2.1/?apikey=" + YANDEX_KEY + "&lang=ru_RU")
            .then(() => new Promise(res => window.ymaps.ready(() => res(window.ymaps))))
            .catch(err => { ymapsPromise = null; reportError("CL-MAP", err && (err.message || err.type || "load")); throw err; });
    }
    return ymapsPromise;
}

// расстояние по прямой в км
function kmBetween(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    const h = Math.sin(dLat / 2) ** 2 +
        Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

function surveyTags(survey) {
    const out = [];
    if (!survey) return out;
    const keys = ["cityInterests", "vibe", "evening", "spending"];
    keys.forEach(k => [].concat(survey[k] || []).forEach(v => {
        out.push(v);
        if (INTEREST_TAGS[v]) out.push(INTEREST_TAGS[v]);
    }));
    return out;
}

function surveyDislikes(survey) {
    return survey ? [].concat(survey.dislikes || []) : [];
}

// маленький «шум», чтобы разные прогулки не были одинаковыми
function jitter(seed, name) {
    let h = 0;
    const str = String(seed) + name;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return (Math.abs(h) % 100) / 110;      // до ~0,9 — заметно, чтобы прогулки отличались
}

// где человек уже гулял недавно — чтобы не водить его по одним и тем же местам
let recentNames = new Set();
let recentStations = new Set();

async function loadRecent() {
    recentNames = new Set();
    recentStations = new Set();
    try {
        const list = await auth.listWalks();
        list.slice(0, 6).forEach(w => {
            const r = w.params && w.params.route;
            if (!r) return;
            (r.stops || []).forEach(st => st && st.name && recentNames.add(st.name.toLowerCase()));
            if (r.trip && r.trip.station) recentStations.add(r.trip.station);
            (r.legs || []).forEach(l => l && l.station && recentStations.add(l.station));
        });
    } catch (e) {
        console.warn("не загрузили прошлые прогулки", e);
    }
}

function wasRecently(place) {
    return !!place && !!place.name && recentNames.has(place.name.toLowerCase());
}

// Подбираем остановки: интересные места, которые успеем обойти.
/* ---------- места рядом из OpenStreetMap (бесплатно, без ключа) ---------- */
const osmErrors = [];   // для диагностики, если места не загрузились
const OVERPASS_URLS = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
];

const BIG_VENUE = /арен[аы]|arena|стадион|stadium|концертн|concert|дворец спорта|спорткомплекс|крокус|crocus|холл(\s|$)|\bhall\b/i;

// как теги OpenStreetMap превращаются в наши теги, цену и подпись
function osmKind(t) {
    // реки и каналы — не «посидеть у воды»; арт-объекты не берём совсем: вместо них парки
    if (t.natural === "water" && /^(river|canal|stream|ditch|wastewater|reservoir)$/.test(t.water || "")) return null;
    if (t.tourism === "artwork") return null;
    // арены, стадионы и концертные залы — не места для прогулки (концерт в тот же день всё равно не купить)
    if (BIG_VENUE.test(t.name || "") || t.amenity === "concert_hall" || t.leisure === "stadium") return null;
    if (t.natural === "water")
        return { tags: ["nature", "photo", "quiet", "cozy"], cost: 0, note: "Пруд / озеро", kind: "water" };
    if (t.highway === "pedestrian")
        return { tags: ["photo", "cozy", "active", "music"], cost: 0, note: "Пешеходная улица", kind: "walkstreet" };
    if (t.leisure === "park" || t.leisure === "garden")
        return { tags: ["nature", "photo", "cozy"], cost: 0, note: "Парк", kind: "park" };
    if (t.tourism === "museum")
        return { tags: ["museums", "arthouse"], cost: 300, note: "Музей", kind: "museum" };
    if (t.tourism === "gallery" || t.amenity === "arts_centre")
        return { tags: ["museums", "arthouse", "street-art"], cost: 0, note: "Галерея", kind: "gallery" };
    if (t.tourism === "viewpoint")
        return { tags: ["photo", "nature"], cost: 0, note: "Смотровая площадка", kind: "viewpoint" };
    if (t.tourism === "attraction")
        return { tags: ["photo", "architecture"], cost: 0, note: "Достопримечательность", kind: "attraction" };
    if (/^(monument|memorial)$/.test(t.historic || "")) return null;       // памятники подросткам неинтересны
    if (/^(church|monastery)$/.test(t.historic || ""))
        return { tags: ["architecture", "dark"], cost: 0, note: "Красивый храм", kind: "church" };
    if (t.historic)
        return { tags: ["architecture", "classic", "atmo"], cost: 0, note: "Старая усадьба", kind: "historic" };
    // v38: обычная библиотека — только как «тёплая точка» в мороз (placeAllowed)
    if (t.amenity === "library")
        return { tags: ["quiet", "warm"], cost: 0, note: "Библиотека", kind: "library" };
    if (t.amenity === "cinema")
        return { tags: ["pop-culture"], cost: 500, note: "Кинотеатр", kind: "cinema" };
    if (t.amenity === "theatre")
        return { tags: ["pop-culture", "architecture"], cost: 0, note: "Театр", kind: "theatre" };
    if (t.amenity === "cafe")
        return { tags: ["food", "cozy"], cost: 300, note: "Кофейня", food: true, kind: "cafe" };
    if (t.amenity === "fast_food")
        return { tags: ["food", "active"], cost: 400, note: "Фастфуд", food: true, kind: "fast_food" };
    if (t.amenity === "restaurant")
        return { tags: ["food"], cost: 1000, note: "Ресторан", food: true, kind: "restaurant" };
    if (t.shop === "mall")
        return { tags: ["food", "crowded", "noisy"], cost: 0, note: "Торговый центр", kind: "mall" };
    return null;
}

async function fetchNearbyPlaces(start, radiusKm) {
    // прямоугольник вокруг старта — так сервер ищет в разы быстрее, чем по кругу
    const km = Math.min(Math.max(radiusKm, 0.8), 3.5);
    const dLat = km / 111;
    const dLon = km / (111 * Math.cos(start[0] * Math.PI / 180));
    const f = (x) => x.toFixed(5);
    const bb = `(${f(start[0] - dLat)},${f(start[1] - dLon)},${f(start[0] + dLat)},${f(start[1] + dLon)})`;

    // готовый ответ для этой точки уже есть? (храним сутки)
    const cacheKey = "tv_osm3_" + bb;      // v38: теперь с библиотеками
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (cached && Date.now() - cached.t < 864e5) return cached.places;
    } catch (e) { /* без кэша */ }

    const q = `[out:json][timeout:10][maxsize:33554432];(
        nw["leisure"~"^(park|garden)$"]["name"]${bb};
        nw["tourism"~"^(museum|gallery|viewpoint|attraction)$"]["name"]${bb};
        nwr["natural"="water"]["name"]${bb};
        way["highway"="pedestrian"]["name"]${bb};
        nw["historic"~"^(monument|memorial|castle|manor|church|monastery)$"]["name"]${bb};
        nw["amenity"~"^(cafe|fast_food|restaurant)$"]["name"](newer:"2022-01-01T00:00:00Z")${bb};
        nw["amenity"~"^(library|theatre|cinema|arts_centre)$"]["name"]${bb};
        nw["shop"="mall"]["name"]${bb};
    );out center qt 300;`;

    const ask = async (url, attempt = 1) => {
        try {
            return await askOnce(url);
        } catch (e) {
            if (attempt < 3 && /50[234]|429/.test(e.message)) {
                await new Promise(r => setTimeout(r, 2500 * attempt));   // сервер занят — ждём и пробуем ещё
                return ask(url, attempt + 1);
            }
            throw e;
        }
    };

    const askOnce = async url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 30000);
        try {
            const res = await fetch(url, {
                method: "POST",
                body: "data=" + encodeURIComponent(q),
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                signal: ctrl.signal
            });
            if (!res.ok) throw new Error("overpass " + res.status);
            const json = await res.json();
            if (!json || !Array.isArray(json.elements)) throw new Error("overpass: пустой ответ");
            return json;
        } finally {
            clearTimeout(timer);
        }
    };

    const tries = [];
    OVERPASS_URLS.forEach(url => {
        const host = new URL(url).host;
        tries.push(ask(url).catch(e => { osmErrors.push(host + ": " + (e.name === "AbortError" ? "timeout" : e.message)); throw e; }));
    });

    osmErrors.length = 0;
    let json;
    try {
        json = await Promise.any(tries);                     // кто первый ответит
    } catch (e) {
        console.warn("OpenStreetMap не ответил:", osmErrors);
        return null;                                        // null = сервис недоступен
    }

    const seen = new Set();
    const out = [];
    json.elements.forEach(el => {
        const t = el.tags || {};
        const lat = el.lat ?? (el.center && el.center.lat);
        const lon = el.lon ?? (el.center && el.center.lon);
        const kind = osmKind(t);
        if (!kind || lat == null || !t.name) return;
        const key = t.name.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ name: t.name, at: [lat, lon], ...kind });
    });
    console.info("OpenStreetMap: нашли мест рядом —", out.length);
    try { localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), places: out })); } catch (e) { /* ок */ }
    return out;
}


// сколько км (по прямой) можно пройти за прогулку
function walkRadiusKm(walk) {
    const p = walk.params || {};
    const minutes = Number(p.time) || 60;
    const speed = { calm: 0.065, mixed: 0.075, active: 0.085 }[p.pace] || 0.075;
    return (minutes * speed) / 1.3 / 2;
}

/* =============================================================
   МКАД И БОЛЬШИЕ ДОРОГИ: не уводим через трассы
   Внутри МКАДа гуляем как раньше. За МКАДом (без метро) держимся
   рядом со стартом и не переходим шоссе. Через сам МКАД пешком не идём.
   ============================================================= */
// МКАД приблизительно (по развязкам, по часовой стрелке с севера) — [широта, долгота]
const MKAD_POLY = [
    [55.9110, 37.5880], [55.9070, 37.6500], [55.8960, 37.7190], [55.8830, 37.7340],
    [55.8700, 37.7580], [55.8480, 37.8000], [55.8250, 37.8290], [55.8100, 37.8380],
    [55.7900, 37.8420], [55.7770, 37.8430], [55.7500, 37.8420], [55.7300, 37.8410],
    [55.7080, 37.8360], [55.6880, 37.8330], [55.6620, 37.8390], [55.6380, 37.8320],
    [55.6180, 37.7900], [55.6080, 37.7620], [55.5930, 37.7290], [55.5810, 37.6850],
    [55.5745, 37.6060], [55.5800, 37.5650], [55.5920, 37.5340], [55.6040, 37.5150],
    [55.6120, 37.4900], [55.6340, 37.4590], [55.6400, 37.4420], [55.6555, 37.4120],
    [55.6720, 37.3980], [55.6900, 37.3880], [55.7110, 37.3850], [55.7350, 37.3720],
    [55.7600, 37.3690], [55.7800, 37.3700], [55.8000, 37.3850], [55.8285, 37.3880],
    [55.8445, 37.3935], [55.8640, 37.4100], [55.8800, 37.4430], [55.8890, 37.4880],
    [55.9000, 37.5150], [55.9080, 37.5420]
];

function insideMkad(at) {
    // луч из точки: нечётное число пересечений с границей — точка внутри
    let inside = false;
    for (let i = 0, j = MKAD_POLY.length - 1; i < MKAD_POLY.length; j = i++) {
        const [yi, xi] = MKAD_POLY[i], [yj, xj] = MKAD_POLY[j];
        if ((yi > at[0]) !== (yj > at[0]) && at[1] < (xj - xi) * (at[0] - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

// как далеко точка от линии МКАДа (км, грубо — по вершинам)
function kmToMkad(at) {
    return Math.min(...MKAD_POLY.map(p => kmBetween(at, p)));
}

// пересекаются ли отрезки a–b и c–d (точки [широта, долгота], для коротких расстояний)
function segmentsCross(a, b, c, d) {
    const k = Math.cos(a[0] * Math.PI / 180);
    const xy = p => [p[1] * k, p[0]];
    const [A, B, C, D] = [a, b, c, d].map(xy);
    const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return turn(A, B, C) * turn(A, B, D) < 0 && turn(C, D, A) * turn(C, D, B) < 0;
}

// шоссе и МКАД вокруг старта из OpenStreetMap (линии) — null, если сервис не ответил
async function fetchBigRoads(start, radiusKm) {
    const km = Math.min(Math.max(radiusKm, 1), 4);
    const dLat = km / 111;
    const dLon = km / (111 * Math.cos(start[0] * Math.PI / 180));
    const f = (x) => x.toFixed(4);
    const bb = `(${f(start[0] - dLat)},${f(start[1] - dLon)},${f(start[0] + dLat)},${f(start[1] + dLon)})`;
    const cacheKey = "tv_roads1_" + bb;
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (cached && Date.now() - cached.t < 7 * 864e5) return cached.roads;
    } catch (e) { /* без кэша */ }

    const q = `[out:json][timeout:10];way["highway"~"^(motorway|trunk)$"]${bb};out tags geom;`;
    const askFetch = async url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 20000);
        try {
            const res = await fetch(url, {
                method: "POST",
                body: "data=" + encodeURIComponent(q),
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                signal: ctrl.signal
            });
            if (!res.ok) throw new Error("overpass " + res.status);
            const json = await res.json();
            if (!json || !Array.isArray(json.elements)) throw new Error("пустой ответ");
            return json;
        } finally {
            clearTimeout(timer);
        }
    };

    let json;
    try {
        json = await Promise.any(OVERPASS_URLS.map(askFetch));
    } catch (e) {
        console.warn("Не получили шоссе из OpenStreetMap — фильтруем только по МКАДу");
        return null;
    }
    const roads = json.elements
        .filter(el => Array.isArray(el.geometry) && el.geometry.length > 1)
        .map(el => {
            const t = el.tags || {};
            return {
                mkad: /МКАД/i.test(t.ref || "") || /кольцевая автомобильная/i.test(t.name || ""),
                line: el.geometry.map(g => [+g.lat.toFixed(5), +g.lon.toFixed(5)])
            };
        });
    try { localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), roads })); } catch (e) { /* ок */ }
    return roads;
}

// путь от старта до места переходит одну из этих дорог?
function crossesRoad(start, at, roads) {
    return roads.some(r => r.line.some((p, i) => i > 0 && segmentsCross(start, at, r.line[i - 1], p)));
}

// Правила для старта прогулки (для прогулки с метро — это станция, а не дом)
function areaRules(walk, start) {
    const inside = insideMkad(start);
    const nearMkad = kmToMkad(start) < 4;
    return {
        inside,
        // за МКАДом гуляем рядом: 1–1,5 км от старта
        capKm: inside ? Infinity : clamp(walkRadiusKm(walk), 1, 1.5),
        // дороги нужны за МКАДом и у самого МКАДа
        needRoads: !inside || nearMkad
    };
}

// оставляем только места, куда можно дойти пешком без трасс
function filterByArea(places, start, rules, roads) {
    const list = places || [];
    const blocked = roads
        ? roads.filter(r => !rules.inside || r.mkad)      // в городе мешает только МКАД, за МКАДом — любое шоссе
        : null;
    const ok = (pl, capKm) => {
        if (!pl || !Array.isArray(pl.at)) return false;
        if (kmBetween(start, pl.at) > capKm) return false;
        if (blocked) return !crossesRoad(start, pl.at, blocked);
        return insideMkad(pl.at) === rules.inside;        // шоссе не загрузились — хотя бы не через МКАД
    };
    const strict = list.filter(pl => ok(pl, rules.capKm));
    if (rules.inside || strict.length >= 3 || !blocked) return strict;
    // за МКАДом совсем пусто — разрешаем чуть дальше, но только если знаем, где шоссе
    const wider = list.filter(pl => ok(pl, 2.5));
    return wider.length > strict.length ? wider : strict;
}

const FOOD_KINDS = ["cafe", "fast_food", "restaurant"];
const roundRub = x => Math.round(x / 50) * 50;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function isFoodPlace(pl) {
    return FOOD_KINDS.includes(pl.kind) || (!pl.kind && (pl.tags || []).includes("food") && pl.cost > 0);
}

// Что делать на остановке: сколько там пробыть и сколько потратить.
// alloc — сколько денег мы бы хотели потратить именно здесь.
function stopInfo(pl, alloc) {
    if (pl.todo !== undefined && pl.dwell !== undefined) return pl;    // уже посчитано (сохранённый маршрут)
    const k = pl.kind;
    const t = pl.tags || [];
    const a = alloc || 0;

    if (k === "cafe" || (!k && isFoodPlace(pl) && !t.includes("museums"))) {
        const spend = roundRub(clamp(a || 350, 300, 900));
        // кофейня — короткая остановка: взять кофе и идти дальше
        const what = spend <= 400 ? "Взять кофе с собой" : spend <= 650 ? "Кофе и что-нибудь перекусить" : "Обед в кафе";
        return { dwell: spend <= 400 ? 10 : spend <= 650 ? 15 : 30, spend, todo: what + " · до " + spend + " ₽" };
    }
    if (k === "fast_food") {
        const spend = roundRub(clamp(a || 400, 300, 700));
        return { dwell: 15, spend, todo: (spend <= 450 ? "Перекус" : "Сытный обед") + " · до " + spend + " ₽" };
    }
    if (k === "restaurant") {
        const spend = roundRub(clamp(a || 1200, 900, 3000));
        return { dwell: 50, spend, todo: "Поесть в ресторане · до " + spend + " ₽" };
    }
    if (k === "mall") {
        const spend = a >= 300 ? roundRub(clamp(a, 300, 3000)) : 0;
        return { dwell: 30, spend, todo: spend ? "Погулять по магазинам · можно ничего не тратить, сувениры до " + spend + " ₽" : "Погреться и заглянуть в магазины" };
    }
    if (k === "cinema") return { dwell: 120, spend: 500, todo: "Билет в кино ≈ 500 ₽" };
    if (k === "event") return pl.cost > 0
        ? { dwell: 60, spend: pl.cost, todo: "Билет ≈ " + pl.cost + " ₽" }
        : { dwell: 60, spend: 0, todo: "Вход свободный" };
    if (k === "museum" || (t.includes("museums") && pl.cost > 0))
        return { dwell: 45, spend: pl.cost || 400, todo: "Билет ≈ " + (pl.cost || 400) + " ₽" };
    if (k === "theatre") return { dwell: 10, spend: 0, todo: "Посмотреть афишу" };
    if (k === "gallery") return { dwell: 30, spend: 0, todo: "Заглянуть на выставку" };
    if (k === "library") return { dwell: 20, spend: 0, todo: t.includes("atmo") ? "Посидеть с книгой" : "Погреться, посидеть с книгой" };
    if (k === "water") return { dwell: 15, spend: 0, todo: "Посидеть у воды на лавочке" };
    if (k === "walkstreet") return { dwell: 10, spend: 0, todo: "Прогуляться по улице" };
    if (k === "park" || t.includes("nature")) return { dwell: 20, spend: 0, todo: "Погулять по аллеям, отдохнуть на лавочке" };
    if (k === "artwork" || k === "viewpoint") return { dwell: 5, spend: 0, todo: "Сделать фото" };
    if (pl.cost > 0) return { dwell: 30, spend: pl.cost, todo: "Вход ≈ " + pl.cost + " ₽" };
    return { dwell: 10, spend: 0, todo: "" };
}

// Подбираем остановки так, чтобы прогулка заняла выбранное время,
// а бюджет был потрачен с умом (примерно 70–90%).
function pickStops(walk, start, pool, relaxed) {
    const p = walk.params || {};
    const minutes = Number(p.time) || 60;
    const kmh = { calm: 4, mixed: 4.5, active: 5 }[p.pace] || 4.5;
    const speed = kmh / 60;           // км в минуту
    const detour = 1.3;               // по улицам длиннее, чем по прямой
    const baseStops = { 30: 2, 60: 3, 120: 4, 180: 5, 240: 6 }[minutes] || 3;

    const surveys = [currentUser && currentUser.survey, p.friendSurvey];
    const likes = surveys.flatMap(surveyTags);
    const dislikes = surveys.flatMap(surveyDislikes);
    const pair = twoPeople(p);     // v32: гуляют вдвоём — общее важнее, у каждого своё

    // бюджет: "0", "500", "1500", "3000", "any"; у быстрой прогулки его нет — берём 500
    const budget = p.budget === "any" ? Infinity : (p.budget !== undefined && p.budget !== null ? Number(p.budget) : 500);
    const target = budget === Infinity ? 2000 : Math.round(budget * 0.85);    // сколько хотим потратить
    const paidSlots = target <= 0 ? 0
        : target < 700 ? 1
        : ({ 30: 1, 60: 2, 120: 2, 180: 3, 240: 3 }[minutes] || 2) + (target >= 2000 && minutes >= 120 ? 1 : 0);

    // сколько времени из прогулки идём ногами: спокойная — половина, энергичная — три четверти
    const walkShare = { calm: 0.5, mixed: 0.6, active: 0.75 }[p.pace] || 0.6;
    const dwellScale = { calm: 1, mixed: 0.85, active: 0.6 }[p.pace] || 0.85;
    const idealLeg = Math.max(0.35, (minutes * walkShare * speed / detour) / baseStops);

    const prefs = placePrefs(walk);
    const likesQuiet = likes.includes("quiet");
    // что людям обычно нравится на прогулке: парки, вода, бульвары, кофейни
    const KIND_BONUS = { park: 1.6, water: 1.4, walkstreet: 0.9, viewpoint: 0.7, cafe: 0.8,
        attraction: 0.3, museum: 0.2, gallery: 0, historic: -0.2, library: -0.2,
        mall: -0.4, fast_food: -0.3 };
    // любителям тихих мест — больше парков и прудов, меньше людных улиц
    const QUIET_BONUS = { park: 0.8, water: 0.6, walkstreet: -0.8, attraction: -0.6, mall: -1.5, fast_food: -0.8 };
    const score = place => {
        let s = 1 + jitter(walk.id || walk.created_at, place.name);
        if (wasRecently(place)) s -= 2.5;                         // уже были недавно — ищем новое
        if ((place.tags || []).includes("atmo")) s += 1.5;          // атмосферные переулки, дворики, старые библиотеки
        s += KIND_BONUS[place.kind] !== undefined ? KIND_BONUS[place.kind] : ((place.tags || []).includes("nature") ? 1 : 0);
        if (pair) (place.tags || []).forEach(t => {
            const a = pair.a.has(t), b = pair.b.has(t);
            if (a && b) s += 2; else if (a || b) s += 0.9;
        });
        else (place.tags || []).forEach(t => { if (likes.includes(t)) s += 1.2; });
        if (dislikes.includes("crowds") && (place.tags || []).includes("crowded")) s -= 1.5;
        if (dislikes.includes("boring") && (place.tags || []).includes("classic")) s -= 1.5;
        if (dislikes.includes("noise") && (place.tags || []).includes("noisy")) s -= 1.5;
        if (likesQuiet) {
            s += QUIET_BONUS[place.kind] || 0;
            if ((place.tags || []).some(t => t === "crowded" || t === "noisy")) s -= 1.5;
        }
        s += wxScore(place);                                        // v38: погода
        return s;
    };
    const kindOf = x => x.kind || (x.tags || [])[0];

    const stops = [];
    const used = new Set();
    let here = start;
    let timeUsed = 0, spent = 0, walkMin = 0;
    const lim = wxLimits();          // v38: сколько можно быть на улице подряд и какой длины переходы
    let outRun = 0;
    const maxStops = baseStops + 2;

    while (stops.length < maxStops) {
        const left = minutes - timeUsed;
        if (left < 12) break;
        const walkedEnough = walkMin >= minutes * walkShare * 0.8;
        if (stops.length >= baseStops && left < minutes * 0.2 && walkedEnough) break;

        const paidCount = stops.filter(st => st.spend > 0).length;
        const slotsLeft = Math.max(0, paidSlots - paidCount);
        const alloc = slotsLeft ? Math.max(0, (Math.min(target, budget) - spent) / slotsLeft) : 0;
        const hasFood = stops.some(isFoodPlace);

        let best = null, bestValue = -Infinity, bestLeg = 0, bestInfo = null;

        pool.forEach(pl => {
            if (used.has(pl.name)) return;
            const food = isFoodPlace(pl);
            if (food && hasFood) return;                                   // одно место с едой
            if (pl.kind === "cinema" && (minutes < 240 || !likes.includes("pop-culture"))) return;   // кино — редко

            const info0 = stopInfo(pl, alloc);
            const info = { ...info0, dwell: Math.max(5, Math.round(info0.dwell * (info0.spend > 0 ? Math.max(0.8, dwellScale) : dwellScale))) };
            const indoor = wxIndoor(pl);
            if (lim && !indoor && lim.outdoorDwell < 1) info.dwell = Math.max(5, Math.round(info.dwell * lim.outdoorDwell));
            if (!wxAllowed(pl)) return;
            if (info.spend > budget - spent) return;                        // не по карману
            if (!placeAllowed(pl, stops, prefs)) return;                    // музеи, арт-объекты, храмы — по интересам и по одному
            if (info.spend > 0 && slotsLeft === 0 && info.spend > (budget - spent) * 0.5) return;

            const d = kmBetween(here, pl.at);
            if (d < (relaxed ? 0.05 : 0.15)) return;
            const legMin = (d * detour) / speed;
            if (legMin + info.dwell > left + (relaxed ? 15 : 5)) return;   // не успеваем
            if (lim) {                                                      // v38: погода
                if (legMin > lim.maxLeg + (relaxed ? 6 : 0)) return;
                if (outRun + legMin + (indoor ? 0 : info.dwell) > lim.maxOutdoor + (relaxed ? 10 : 0)) return;
            }

            if (p.meet && kmBetween(start, pl.at) < 0.12) return;      // v32: место встречи — не остановка
            let value = score(pl);
            if (pair) value += coverBonus(pl, pair, stops);
            value -= 1.4 * Math.abs(d - idealLeg) / idealLeg;              // переходы примерно одинаковые
            value -= 1.2 * stops.filter(st => kindOf(st) === kindOf(pl)).length;   // разнообразие
            if (stops.length && kindOf(stops[stops.length - 1]) === kindOf(pl)) value -= 1;
            if (slotsLeft > 0 && info.spend > 0) {
                // есть деньги — ведём туда, где их потратить; чем ближе трата к «доле» бюджета, тем лучше
                value += 0.6 + 2 * Math.min(1, info.spend / Math.max(alloc, 1));
                if (target >= 1500 && ["restaurant", "mall"].includes(pl.kind)) value += target >= 2000 ? 2.4 : 1.4;   // большой бюджет — есть где развернуться
                if (alloc < 600 && pl.kind === "restaurant") value -= 1;
            }
            if (food && stops.length === 0 && baseStops >= 3) value -= 1.8;  // кафе лучше в середине
            if (food && dislikes.includes("expensive") && info.spend > 500) value -= 1;

            if (value > bestValue) { bestValue = value; best = pl; bestLeg = legMin; bestInfo = info; }
        });

        if (!best) break;
        used.add(best.name);
        outRun = wxIndoor(best) ? 0 : outRun + bestLeg + bestInfo.dwell;
        timeUsed += bestLeg + bestInfo.dwell;
        walkMin += bestLeg;
        spent += bestInfo.spend;
        here = best.at;
        stops.push({
            name: best.name, at: best.at, note: best.note, kind: best.kind || null,
            tags: best.tags || [], cost: best.cost || 0, food: isFoodPlace(best),
            dwell: bestInfo.dwell, spend: bestInfo.spend, todo: bestInfo.todo
        });
    }

    // остались деньги — «дотягиваем» траты в кафе/ТЦ/ресторане до бюджета
    let leftover = Math.min(target, budget) - spent;
    const flexOrder = ["restaurant", "cafe", "fast_food", null, "mall"];
    flexOrder.forEach(kind => {
        stops.forEach(st => {
            if (leftover < 100 || st.kind !== kind || (kind === null && !st.food)) return;
            const info = stopInfo({ ...st, todo: undefined, dwell: undefined }, st.spend + leftover);
            const delta = info.spend - st.spend;
            if (delta <= 0 || delta > budget - spent) return;
            timeUsed += info.dwell - st.dwell;
            Object.assign(st, { spend: info.spend, todo: info.todo, dwell: info.dwell });
            spent += delta;
            leftover -= delta;
        });
    });

    stops.plan = {
        minutes: Math.round(timeUsed),
        walkMin: Math.round(walkMin),
        dwell: stops.reduce((a, st) => a + st.dwell, 0),
        spent,
        budget
    };
    return stops;
}

function fmtMinutes(m) {
    m = Math.max(5, Math.round(m / 5) * 5);
    const h = Math.floor(m / 60), r = m % 60;
    return h ? (h + " ч" + (r ? " " + r + " мин" : "")) : (r + " мин");
}

// плашки под картой: время целиком, расстояние, деньги
function routeStats(stops, walkMin, distanceText) {
    const plan = stops.plan || { dwell: 0, spent: 0, budget: 0 };
    const out = [];
    out.push("≈ " + fmtMinutes(walkMin + plan.dwell) + " вместе с остановками");
    if (distanceText) out.push("пешком " + distanceText);
    out.push(stops.length + " " + plural(stops.length, "остановка", "остановки", "остановок"));
    if (plan.trip) out.push("проезд " + plan.trip.fare + " ₽" + (plan.trip.rides > 1 ? " за " + plan.trip.rides + " " + plural(plan.trip.rides, "поездку", "поездки", "поездок") : ""));
    const total = plan.spent + (plan.trip ? plan.trip.fare : 0);
    if (plan.spent > 0) {
        out.push("до " + total + " ₽" + (typeof plan.budget === "number" && isFinite(plan.budget) ? " (бюджет " + plan.budget + " ₽)" : "") + (plan.trip ? " вместе с проездом" : ""));
    } else if (plan.budget === 0 && !plan.trip) {
        out.push("бесплатно");
    }
    return out;
}


function setMapMsg(text) {
    const m = document.getElementById("routeMapMsg");
    m.textContent = text || "";
    m.classList.toggle("hidden", !text);
}

function renderStops(startName, stops, trip, legs) {
    const ol = document.getElementById("routeStops");
    ol.innerHTML = "";
    const add = (name, note, cls, todo, withLeg, dwell, legNo, who) => {
        const li = document.createElement("li");
        if (cls) li.className = cls;
        if (withLeg) {
            const leg = document.createElement("div");
            leg.className = "stop-leg";
            leg.style.display = "none";
            if (legNo !== undefined) leg.dataset.leg = legNo;
            li.appendChild(leg);
        }
        const n = document.createElement("div");
        n.className = "stop-name";
        n.textContent = name;
        li.appendChild(n);
        if (note) {
            const t = document.createElement("div");
            t.className = "stop-note";
            t.textContent = note;
            li.appendChild(t);
        }
        if (todo || dwell || who) {
            const badges = document.createElement("div");
            badges.className = "stop-badges";
            if (who) {
                const w = document.createElement("span");
                w.className = "stop-who " + who;
                w.textContent = whoLabel(who);
                badges.appendChild(w);
            }
            if (dwell) {
                const t = document.createElement("span");
                t.className = "stop-time";
                t.textContent = "≈ " + dwell + " мин здесь";
                badges.appendChild(t);
            }
            if (todo) {
                const d = document.createElement("span");
                d.className = "stop-todo";
                d.textContent = todo;
                badges.appendChild(d);
            }
            li.appendChild(badges);
        }
        ol.appendChild(li);
    };
    const meetHere = currentRouteWalk && currentRouteWalk.params && currentRouteWalk.params.meet;
    add(startName, meetHere ? "Точка встречи посередине" : "Точка старта", "start");
    if (tvRouteStart && (meetHere || (!trip && !(legs && legs.length > 1)))) {
        const box = document.createElement("div");
        box.appendChild(yaHowLink(tvRouteStart, meetHere ? "Как добраться до точки встречи в Яндекс Картах →" : "Как добраться до старта в Яндекс Картах →"));
        ol.lastElementChild.appendChild(box);
    }
    if (legs && legs.length > 1) return renderLegs(ol, add, stops, legs);
    // едем на метро: старт остаётся твоим, а гулять начинаем от станции
    if (trip) {
        add("м. " + trip.station, "Едем на метро ≈ " + trip.minutes + " мин · " + FARE.metro + " ₽, отсюда начинаем гулять", "start");
        if (trip.from) {
            const how = document.createElement("div");
            how.className = "trip-how";
            how.innerHTML = '<div class="trip-how-title">Как доехать</div><div class="trip-how-steps" id="tripHowSteps"><div>Ищем дорогу до метро…</div></div>';
            const a = document.createElement("a");
            a.className = "walk-open";
            a.target = "_blank";
            a.rel = "noopener";
            a.href = "https://yandex.ru/maps/?rtext=" + trip.from.join(",") + "~" + trip.at.join(",") + "&rtt=mt";
            a.textContent = "Дорога до метро в Яндекс Картах →";
            how.appendChild(a);
            ol.lastElementChild.appendChild(how);
        }
    }
    stops.forEach(s => {
        const info = stopInfo(s);
        add(s.name, s.why ? s.note + " · " + s.why : s.note, null, info.todo, true, info.dwell, undefined, s.who);
        if (s.warm || s.cozy) wxWarmBadge(ol.lastElementChild, !s.warm);
    });
}

// v34.2: ссылка «Как добраться» — Яндекс Карты сами возьмут, где человек сейчас, и построят дорогу на транспорте
let tvRouteStart = null;
function yaWalkLabel(p) {
    const together = p && (p.meet || p.friendUsername || p.friendId);
    return "Открыть прогулку в Яндекс Картах<small>" +
        (together ? "когда уже встретились · пешком по местам" : "от старта · пешком по местам") + "</small>";
}
function yaHowLink(at, text, cls) {
    const a = document.createElement("a");
    a.className = cls || "walk-open meet-ya";
    a.target = "_blank";
    a.rel = "noopener";
    a.href = "https://yandex.ru/maps/?rtext=~" + at[0] + "," + at[1] + "&rtt=mt";
    a.textContent = text;
    return a;
}

// блок «Как доехать» под станцией: шаги и ссылка в Яндекс Карты на транспорте
function tripHowBox(from, to, boxId, linkText) {
    const how = document.createElement("div");
    how.className = "trip-how";
    how.innerHTML = '<div class="trip-how-title">Как доехать</div><div class="trip-how-steps" id="' + boxId + '"><div>Ищем дорогу до метро…</div></div>';
    const a = document.createElement("a");
    a.className = "walk-open";
    a.target = "_blank";
    a.rel = "noopener";
    a.href = "https://yandex.ru/maps/?rtext=" + from.join(",") + "~" + to.join(",") + "&rtt=mt";
    a.textContent = linkText;
    how.appendChild(a);
    return how;
}

// пешая часть одного района в Яндекс Картах
function legYaLink(leg, legStops) {
    const pts = [leg.at, ...legStops.map(s => s.at)];
    return "https://yandex.ru/maps/?rtext=" + pts.map(pt => pt[0] + "," + pt[1]).join("~") + "&rtt=pd";
}

// прогулка по нескольким районам: «Часть N», станция с дорогой, остановки района
function renderLegs(ol, add, stops, legs) {
    legs.forEach((leg, i) => {
        const legStops = stops.filter(s => s.leg === i);
        const head = document.createElement("li");
        head.className = "start part";
        const title = document.createElement("div");
        title.className = "part-title";
        title.textContent = "Часть " + (i + 1) + " · " + leg.about;
        const link = document.createElement("a");
        link.className = "part-link";
        link.target = "_blank";
        link.rel = "noopener";
        link.href = legYaLink(leg, legStops);
        link.textContent = "Эта часть в Яндекс Картах (пешком) →";
        head.append(title, link);
        ol.appendChild(head);

        const note = i === 0
            ? "Едем на метро ≈ " + leg.minutes + " мин · " + FARE.metro + " ₽, отсюда начинаем гулять"
            : "Переезд на метро ≈ " + leg.minutes + " мин · " + FARE.metro + " ₽";
        add("м. " + leg.station, note, "start");
        if (leg.from) {
            ol.lastElementChild.appendChild(tripHowBox(leg.from, leg.at, "tripHowSteps" + i,
                i === 0 ? "Дорога до метро в Яндекс Картах →" : "Переезд в Яндекс Картах →"));
        }
        legStops.forEach(s => {
            const info = stopInfo(s);
            add(s.name, s.why ? s.note + " · " + s.why : s.note, null, info.todo, true, info.dwell, i);
            if (s.warm || s.cozy) wxWarmBadge(ol.lastElementChild, !s.warm);
        });
    });
}

function renderStats(items) {
    renderTags(document.getElementById("routeStats"), items.map(text => ({ text, blue: true })));
}

// Серверная функция: свежие места (data.mos.ru, KudaGo, OSM) + выбор GigaChat
async function askServer(walk, start, osmPlaces) {
    if (!sb || !sb.functions) return null;
    const p = walk.params || {};
    const call = sb.functions.invoke("plan-walk", {
        body: {
            start,
            params: p,
            survey: currentUser && currentUser.survey,
            friendSurvey: p.friendSurvey || null,
            radiusKm: walkRadiusKm(walk) * 3,
            // v38: погода — нейросеть учтёт её, когда на сервере выйдет обновление plan-walk
            weather: tvWx ? { conds: tvWx.conds, temp: tvWx.temp, feels: tvWx.feels, desc: tvWx.desc } : null,
            // места из недавних прогулок — нейросеть постарается их не повторять
            avoid: [...recentNames].slice(0, 40),
            // места из OpenStreetMap, которые браузер уже нашёл (у них нет id — дадим)
            extra: (osmPlaces || []).slice(0, 250)
                .concat(PLACES.filter(x => (x.tags || []).includes("atmo") && kmBetween(x.at, start) < walkRadiusKm(walk) * 3))
                .map((x, i) => ({
                    id: "b" + i, name: x.name, at: x.at, kind: x.kind || "walkstreet", note: x.note,
                    tags: x.tags, cost: x.cost, food: !!x.food, source: "osm"
                }))
        }
    });
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 70000));
    try {
        const { data, error } = await Promise.race([call, timeout]);
        if (error) {
            // 401: вход больше не действует (например, вышли из аккаунта на другом устройстве)
            const status = error.context && error.context.status;
            if (status === 401) { reportError("CL-PW", "PW-401"); return { authLost: true }; }
            if (status === 429) return { limited: true };
            throw error;
        }
        if (data && data.errors && data.errors.length) { console.warn("plan-walk:", data.errors); reportError("CL-PW", data.errors.join(",")); }
        return data;
    } catch (e) {
        console.warn("Серверная функция не ответила:", e);
        reportError("CL-PW", "PW-0 " + (e && e.message || e));
        return null;
    }
}

// Маршрут в порядке, который выбрала нейросеть; время и деньги считаем сами
function stopsFromAI(walk, start, pool, ai) {
    const p = walk.params || {};
    const minutes = Number(p.time) || 60;
    const speed = ({ calm: 4, mixed: 4.5, active: 5 }[p.pace] || 4.5) / 60;
    const budget = p.budget === "any" ? Infinity : (p.budget !== undefined && p.budget !== null ? Number(p.budget) : 500);
    const target = budget === Infinity ? 2000 : Math.round(budget * 0.85);

    const byId = new Map(pool.filter(x => x.id).map(x => [x.id, x]));
    const seq = (ai.stops || []).map(s => ({ pl: byId.get(s.id), why: s.why })).filter(x => x.pl);
    if (!seq.length) return null;

    const paidPlanned = seq.filter(x => stopInfo(x.pl, 500).spend > 0).length || 1;
    const prefs = placePrefs(walk);
    const stops = [];
    let here = start, timeUsed = 0, walkMin = 0, spent = 0, paidDone = 0;
    for (const { pl, why } of seq) {
        const alloc = Math.max(0, (Math.min(target, budget) - spent) / Math.max(1, paidPlanned - paidDone));
        const info = stopInfo(pl, alloc);
        if (info.spend > budget - spent) continue;
        if (!placeAllowed(pl, stops, prefs)) continue;     // музеи, арт-объекты, храмы — по интересам и по одному
        const legMin = (kmBetween(here, pl.at) * 1.3) / speed;
        if (timeUsed + legMin + info.dwell > minutes + 20) break;     // не влезает по времени
        timeUsed += legMin + info.dwell;
        walkMin += legMin;
        spent += info.spend;
        if (info.spend > 0) paidDone++;
        here = pl.at;
        stops.push({
            name: pl.name, at: pl.at, note: pl.note, kind: pl.kind || null, tags: pl.tags || [],
            cost: pl.cost || 0, food: isFoodPlace(pl), dwell: info.dwell, spend: info.spend,
            todo: info.todo, why: why || ""
        });
    }
    const walkShare = { calm: 0.5, mixed: 0.6, active: 0.75 }[p.pace] || 0.6;
    if (!stops.length || timeUsed < minutes * 0.6 || walkMin < minutes * walkShare * 0.55) return null;   // слишком мало ходьбы — пусть считает формула
    stops.trimmed = stops.length < seq.length;
    stops.plan = { minutes: Math.round(timeUsed), walkMin: Math.round(walkMin), dwell: stops.reduce((a, s) => a + s.dwell, 0), spent, budget };
    return stops;
}

