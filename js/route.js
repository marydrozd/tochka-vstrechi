/* ---------- музеи, арт-объекты, храмы ---------- */
// «культурное» место: арт-объект или музей/галерея
function cultureKind(pl) {
    if (!pl) return null;
    if (pl.kind === "artwork") return "art";
    if (pl.kind === "museum" || pl.kind === "gallery") return "museum";
    if (!pl.kind && (pl.tags || []).includes("museums") && pl.cost > 0) return "museum";
    return null;
}

// что человек отметил в опросе (у прогулки вдвоём — любой из двоих)
function placePrefs(walk) {
    const p = (walk && walk.params) || {};
    const likes = [currentUser && currentUser.survey, p.friendSurvey].flatMap(surveyTags);
    return {
        art: likes.includes("street-art") || likes.includes("arthouse"),
        museums: likes.includes("museums"),
        dark: likes.includes("dark")
    };
}

// можно ли поставить место в маршрут
function placeAllowed(pl, stops, prefs) {
    const c = cultureKind(pl);
    if (c === "art") return false;                             // арт-объекты не ставим совсем
    if (c === "museum" && !prefs.museums) return false;        // музеи и галереи — только если отмечены «Выставки и музеи»
    if (c && stops.some(st => cultureKind(st))) return false;  // и всего одно такое место на прогулку
    if (pl.kind === "church" && (!prefs.dark || stops.some(st => st.kind === "church"))) return false;   // храм — любителям атмосферы, один
    // v38: обычная библиотека — только в холод, как место погреться
    if (pl.kind === "library" && !(pl.tags || []).includes("atmo") && !(wxCold() || wxHas("cold") || wxHas("rain"))) return false;
    return true;
}

/* ---------- поездка на метро ---------- */
// пошагово: дойти до метро, на какую линию сесть, в какую сторону ехать, где выйти
async function fillTripHow(ymaps, trip, boxId) {
    const box = document.getElementById(boxId || "tripHowSteps");
    if (!box || !trip || !trip.from) return;
    const steps = [];
    // коллекции Яндекса бывают и массивами, и объектами с .each — обходим оба вида
    const each = (list, f) => { if (!list) return; if (Array.isArray(list)) list.forEach(f); else if (list.each) list.each(f); };
    try {
        // модель маршрута без карты — тот же способ, которым строится пеший маршрут на карте
        const model = new ymaps.multiRouter.MultiRouteModel([trip.from, trip.at], { routingMode: "masstransit" });
        await Promise.race([
            new Promise((res, rej) => {
                model.events.add("requestsuccess", res);
                model.events.add("requestfail", e => rej(new Error((e && e.get && e.get("error") && e.get("error").message) || "requestfail")));
            }),
            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), YA_WAIT))
        ]);
        const active = (model.getRoutes() || [])[0];
        if (!active) throw new Error("нет маршрута");
        each(active.getPaths(), path => each(path.getSegments(), seg => {
            const pr = seg.properties;
            const type = pr.get("type");
            const dur = (pr.get("duration") || {}).text || "";
            if (type === "walk") {
                const dist = (pr.get("distance") || {}).text || "";
                steps.push("Пешком" + (dist ? " " + dist : "") + (dur ? " · " + dur : "") +
                    (steps.length ? "" : " до метро"));
            } else if (type === "transfer") {
                steps.push("Пересадка" + (pr.get("text") ? ": " + pr.get("text") : "") + (dur ? " · " + dur : ""));
            } else if (type === "transport") {
                const tr = (pr.get("transports") || [])[0] || {};
                const line = tr.name ? (tr.type === "underground" ? "Метро, " : "") + tr.name : (pr.get("text") || "Транспорт");
                let dir = "";
                try {
                    const model = seg.model || seg;
                    const stops = model.getStops ? model.getStops() : null;
                    const n = stops ? (stops.length !== undefined ? stops.length : stops.getLength()) : 0;
                    const nameOf = i => {
                        const st = stops.length !== undefined ? stops[i] : stops.get(i);
                        return st.properties ? st.properties.get("name") : st.name;
                    };
                    if (n >= 2) {
                        dir = ": садись на «" + nameOf(0) + "» в сторону «" + nameOf(1) + "», выходи на «" + nameOf(n - 1) + "»" +
                            " (" + (n - 1) + " " + plural(n - 1, "остановка", "остановки", "остановок") + ")";
                    }
                } catch (e) { /* без станций — только линия */ }
                steps.push(line + dir + (dur ? " · " + dur : ""));
            }
        }));
    } catch (e) {
        console.warn("дорога до метро", e);
    }
    let yaNote = "";
    // Яндекс не построил — хотя бы находим ближайшее метро по OpenStreetMap
    if (!steps.length) {
        const st = await nearestMetro(trip.from);
        if (st) {
            const walkMin = Math.max(1, Math.round(st.km * 1.3 / 4.5 * 60));
            steps.push("Пешком до м. " + st.name + " · ≈ " + walkMin + " мин");
            yaNote = "Яндекс Карты сейчас не отвечают, поэтому показали ближайшую станцию.";
            if (st.name.toLowerCase() !== String(trip.station).toLowerCase()) {
                steps.push("Едь до «" + trip.station + "» · ≈ " + trip.minutes + " мин. Ветку и сторону покажут Яндекс Карты по ссылке ниже");
            }
        }
    }
    box.innerHTML = "";
    if (yaNote) {
        const note = document.createElement("div");
        note.style.opacity = ".7";
        note.textContent = yaNote;
        box.appendChild(note);
    }
    (steps.length ? steps : ["Яндекс Карты сейчас не отвечают, и ближайшую станцию найти не вышло. Открой дорогу в Яндекс Картах по ссылке ниже, когда они оживут."])
        .forEach((t, i) => {
            const row = document.createElement("div");
            row.textContent = (steps.length ? (i + 1) + ". " : "") + t;
            box.appendChild(row);
        });
}

// сколько ждём Яндекс Карты (и запасные сервисы), потом идём запасным путём
const YA_WAIT = 10000;

// ближайшая станция метро к точке (OpenStreetMap); null — не нашли
async function nearestMetro(from) {
    const q = "[out:json][timeout:20];(node(around:3000," + from[0] + "," + from[1] + ")[station=subway][name];" +
        "node(around:3000," + from[0] + "," + from[1] + ")[railway=station][subway=yes][name];);out;";
    const askOne = async url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), YA_WAIT);
        try {
            const res = await fetch(url, {
                method: "POST",
                body: "data=" + encodeURIComponent(q),
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                signal: ctrl.signal
            });
            if (!res.ok) throw new Error("overpass " + res.status);
            const json = await res.json();
            if (!json || !Array.isArray(json.elements) || !json.elements.length) throw new Error("пусто");
            return json.elements;
        } finally {
            clearTimeout(timer);
        }
    };
    try {
        const els = await Promise.any(OVERPASS_URLS.map(askOne));
        let best = null;
        els.forEach(el => {
            const km = kmBetween(from, [el.lat, el.lon]);
            if (!best || km < best.km) best = { name: el.tags.name.replace(/^метро\s+/i, ""), km };
        });
        return best;
    } catch (e) {
        console.warn("ближайшее метро", e);
        return null;
    }
}

// цены проезда (октябрь 2026): метро и МЦК по «Тройке», МЦД с выездом в Подмосковье
const FARE = { metro: 75, mcdRegion: 102 };

// куда стоит доехать: станция метро и чем там хорошо гулять
const TRIP_SPOTS = [
    { station: "Китай-город", at: [55.7564, 37.6316], tags: ["street-art", "architecture", "photo", "cozy"], about: "Ивановская горка, Хохловка, Маросейка" },
    { station: "Чистые пруды", at: [55.7650, 37.6385], tags: ["nature", "cozy", "photo"], about: "пруд и Чистопрудный бульвар" },
    { station: "Трубная", at: [55.7677, 37.6219], tags: ["quiet", "cozy", "architecture"], about: "Цветной и Рождественский бульвары" },
    { station: "Арбатская", at: [55.7522, 37.6035], tags: ["music", "street-art", "classic", "crowded"], about: "Арбат и Гоголевский бульвар" },
    { station: "Кропоткинская", at: [55.7452, 37.6038], tags: ["architecture", "classic", "photo"], about: "Пречистенка и набережная у храма Христа Спасителя" },
    { station: "Пушкинская", at: [55.7656, 37.6043], tags: ["classic", "music", "cozy"], about: "Тверской бульвар и Патриаршие" },
    { station: "Октябрьская", at: [55.7293, 37.6114], tags: ["arthouse", "street-art", "nature"], about: "Музеон и Крымская набережная" },
    { station: "Парк культуры", at: [55.7355, 37.5944], tags: ["nature", "active", "photo"], about: "Парк Горького и Нескучный сад" },
    { station: "Курская", at: [55.7586, 37.6593], tags: ["arthouse", "street-art", "pop-culture"], about: "Винзавод и Артплей" },
    { station: "Бауманская", at: [55.7724, 37.6790], tags: ["cozy", "quiet", "architecture"], about: "Сад Баумана и Старая Басманная" },
    { station: "Спортивная", at: [55.7230, 37.5622], tags: ["nature", "classic", "quiet"], about: "Новодевичьи пруды" },
    { station: "Воробьёвы горы", at: [55.7101, 37.5592], tags: ["nature", "photo", "active"], about: "смотровая и набережная" },
    { station: "ВДНХ", at: [55.8210, 37.6413], tags: ["architecture", "nature", "photo", "active"], about: "ВДНХ и Ботанический сад" },
    { station: "Сокольники", at: [55.7889, 37.6798], tags: ["nature", "quiet", "active"], about: "парк Сокольники" },
    { station: "Коломенская", at: [55.6774, 37.6634], tags: ["nature", "classic", "quiet"], about: "музей-заповедник Коломенское" },
    { station: "Достоевская", at: [55.7816, 37.6140], tags: ["nature", "quiet", "cozy"], about: "Екатерининский парк с прудом и тихие улицы вокруг" },
    { station: "Таганская", at: [55.7425, 37.6534], tags: ["architecture", "cozy", "photo", "atmo"], about: "Таганские переулки и Котельническая набережная" },
    { station: "Фрунзенская", at: [55.7274, 37.5803], tags: ["nature", "quiet", "cozy"], about: "Фрунзенская набережная и Нескучный сад" },
    { station: "Шаболовская", at: [55.7188, 37.6079], tags: ["architecture", "quiet", "atmo"], about: "Шуховская башня и Донской монастырь" },
    { station: "Выставочная", at: [55.7497, 37.5428], tags: ["photo", "architecture", "active"], about: "Москва-Сити, набережная и Пресненский парк" },
    { station: "Дмитровская", at: [55.8079, 37.5815], tags: ["arthouse", "street-art", "food"], about: "Хлебозавод и Бутырский хутор" },
    { station: "Измайловская", at: [55.7877, 37.7813], tags: ["nature", "quiet", "active"], about: "Измайловский парк и пруды" },
    { station: "Кузьминки", at: [55.7055, 37.7656], tags: ["nature", "quiet", "cozy"], about: "парк Кузьминки и усадебные пруды" },
    { station: "Филёвский парк", at: [55.7397, 37.4833], tags: ["nature", "quiet", "cozy"], about: "Филёвский парк и набережная" },
    { station: "Тимирязевская", at: [55.8187, 37.5745], tags: ["nature", "quiet"], about: "Лесная опытная дача и пруды" }
];

// примерно сколько ехать: вход и ожидание + метро ~35 км/ч по прямой
function tripMinutes(from, to) {
    return Math.round(5 + kmBetween(from, to) * 1.8);
}

// выбираем, куда поехать: по интересам и в пределах времени в дороге
function pickTrip(walk, from) {
    const p = walk.params || {};
    if (!p.travel || p.travel === "no") return null;
    const maxMin = p.travel === "20" ? 20 : 55;
    const surveys = [currentUser && currentUser.survey, p.friendSurvey];
    const likes = surveys.flatMap(surveyTags);
    const dislikes = surveys.flatMap(surveyDislikes);

    let best = null;
    TRIP_SPOTS.forEach(spot => {
        const km = kmBetween(from, spot.at);
        if (km < 2) return;                                     // и так рядом — дойдём пешком
        const min = tripMinutes(from, spot.at);
        if (min > maxMin) return;
        let value = 1 + jitter(walk.id || walk.created_at, spot.station);
        if (recentStations.has(spot.station)) value -= 1.5;       // туда недавно ездили
        spot.tags.forEach(t => { if (likes.includes(t)) value += 1; });
        if (dislikes.includes("crowds") && spot.tags.includes("crowded")) value -= 1.5;
        value -= min / 60;                                      // при прочих равных — поближе
        if (!best || value > best.value) best = { value, spot, min };
    });
    if (!best) return null;
    return {
        station: best.spot.station, about: best.spot.about, at: best.spot.at,
        minutes: best.min, fare: FARE.metro
    };
}

// прогулка по нескольким районам: 3+ часа, с метро и человек не выбрал «один район»
// выключено (14 окт): Маша пока отказалась от нескольких районов; вернуть — поставить true
const MULTI_ENABLED = false;

function isMultiParams(p) {
    return MULTI_ENABLED && !!p && Number(p.time) >= 180 && !!p.travel && p.travel !== "no" && p.multi !== "no";
}

// цепочка районов: первый — как обычная поездка, следующие в 10–20 минутах метро от предыдущего,
// с другим настроением и без возврата туда, где уже были
function pickTrips(walk, from, count) {
    const first = pickTrip(walk, from);
    if (!first) return [];
    const p = walk.params || {};
    const surveys = [currentUser && currentUser.survey, p.friendSurvey];
    const likes = surveys.flatMap(surveyTags);
    const dislikes = surveys.flatMap(surveyDislikes);
    const chain = [first];
    const spotOf = t => TRIP_SPOTS.find(s => s.station === t.station);

    while (chain.length < count) {
        const prev = chain[chain.length - 1];
        const prevSpot = spotOf(prev) || { tags: [] };
        let best = null;
        TRIP_SPOTS.forEach(spot => {
            if (chain.some(t => t.station === spot.station)) return;
            const km = kmBetween(prev.at, spot.at);
            const min = tripMinutes(prev.at, spot.at);
            if (km < 2.5 || min < 10 || min > 22) return;                       // 10–20 минут на метро
            if (chain.slice(0, -1).some(t => kmBetween(t.at, spot.at) < 2.5)) return;   // не возвращаемся
            let value = 1 + jitter((walk.id || walk.created_at) + "#" + chain.length, spot.station);
            if (recentStations.has(spot.station)) value -= 1.5;
            spot.tags.forEach(t => { if (likes.includes(t)) value += 1; });
            spot.tags.forEach(t => { if (prevSpot.tags.includes(t)) value -= 0.6; });   // другое настроение
            if (dislikes.includes("crowds") && spot.tags.includes("crowded")) value -= 1.5;
            if (!best || value > best.value) best = { value, spot, min };
        });
        if (!best) break;
        chain.push({ station: best.spot.station, about: best.spot.about, at: best.spot.at, minutes: best.min, fare: FARE.metro });
    }
    return chain;
}

// бюджет на месте = выбранный бюджет минус проезд (75 ₽ за каждую поездку, обратную дорогу не считаем)
function budgetAfterFare(budget, fare) {
    if (budget === "any" || budget === undefined || budget === null) return budget;
    return String(Math.max(0, Number(budget) - fare));
}

/* ---------- обязательное место и бюджет ---------- */
function walkSpeed(p) {
    return ({ calm: 4, mixed: 4.5, active: 5 }[p.pace] || 4.5) / 60;    // км в минуту
}

function walkBudget(p) {
    return p.budget === "any" ? Infinity : (p.budget !== undefined && p.budget !== null ? Number(p.budget) : 500);
}

// сколько лишних км добавит место, если вставить его между a и b (b может не быть — тогда в конец)
function extraKm(a, b, at) {
    return b ? kmBetween(a, at) + kmBetween(at, b) - kmBetween(a, b) : kmBetween(a, at);
}

// лучшая позиция для вставки: где крюк меньше всего
function bestInsert(start, stops, at, notFirst) {
    let best = { i: stops.length, extra: Infinity };
    for (let i = notFirst && stops.length >= 2 ? 1 : 0; i <= stops.length; i++) {
        const a = i === 0 ? start : stops[i - 1].at;
        const extra = extraKm(a, stops[i] ? stops[i].at : null, at);
        if (extra < best.extra) best = { i, extra };
    }
    return best;
}

// пересчитываем время и деньги после вставок
function recalcPlan(walk, start, stops) {
    const p = walk.params || {};
    const speed = walkSpeed(p);
    let here = start, walkMin = 0;
    stops.forEach(st => { walkMin += (kmBetween(here, st.at) * 1.3) / speed; here = st.at; });
    const dwell = stops.reduce((a, st) => a + st.dwell, 0);
    const spent = stops.reduce((a, st) => a + (st.spend || 0), 0);
    stops.plan = { minutes: Math.round(walkMin + dwell), walkMin: Math.round(walkMin), dwell, spent, budget: walkBudget(p) };
    return stops.plan;
}

function stopFromPlace(pl, alloc, why) {
    const info = stopInfo({ ...pl, todo: undefined, dwell: undefined }, alloc);
    return {
        name: pl.name, at: pl.at, note: pl.note || "", kind: pl.kind || null, tags: pl.tags || [],
        cost: pl.cost || 0, food: isFoodPlace(pl), dwell: info.dwell, spend: info.spend,
        todo: info.todo, why: why || ""
    };
}

// ищем место, через которое человек хочет пройти: сначала среди найденных мест, потом в Яндекс Картах
async function findMustPlace(ymaps, p, start, pool) {
    const text = (p.must || "").trim();
    if (!text) return null;
    const norm = x => String(x).toLowerCase().replace(/ё/g, "е").replace(/[«»"'.,()-]/g, " ").replace(/\s+/g, " ").trim();
    const q = norm(text).replace(/^(кофейня|кафе|парк|сквер|ресторан|музей|тц|торговый центр)\s+/, "");
    const reach = Math.max(2.5, (Number(p.time) || 60) / 60 * 4.5 * 0.7);   // дальше этого за прогулку не дойти

    let at = Array.isArray(p.mustAt) ? p.mustAt : null;
    if (!at && q.length >= 3) {
        const hits = pool
            .filter(pl => pl.name && (norm(pl.name).includes(q) || (norm(pl.name).length >= 4 && q.includes(norm(pl.name)))))
            .sort((a, b) => kmBetween(start, a.at) - kmBetween(start, b.at));
        if (hits.length && kmBetween(start, hits[0].at) <= reach) return { place: hits[0] };
    }
    if (!at) try {
        const d = 0.08;
        const opts = { results: 1, boundedBy: [[start[0] - d, start[1] - d * 1.8], [start[0] + d, start[1] + d * 1.8]], strictBounds: false };
        const res = await ymaps.geocode(text, opts);
        const obj = res.geoObjects.get(0);
        if (obj) at = obj.geometry.getCoordinates();
    } catch (e) {
        console.warn("geocode must", e);
    }
    if (!at) return { error: "Не нашли «" + text + "» на карте — попробуй написать точнее или выбрать точку на карте." };
    if (kmBetween(start, at) > reach) return { error: "«" + text + "» слишком далеко от старта для этой прогулки, поэтому не включили его." };

    // если рядом с точкой есть место из списка — берём его (там есть тип, цена и т.д.)
    const near = pool.filter(pl => kmBetween(pl.at, at) < 0.08).sort((a, b) => kmBetween(a.at, at) - kmBetween(b.at, at))[0];
    if (near) return { place: near };
    const t = norm(text);
    const guess = /коф|кафе|cafe|coffee/.test(t) ? { kind: "cafe", note: "Кофейня", tags: ["food", "cozy"], cost: 350, food: true }
        : /парк|сквер|сад|бульвар/.test(t) ? { kind: "park", note: "Парк", tags: ["nature"], cost: 0 }
        : { kind: null, note: "Твоё место", tags: [], cost: 0 };
    return { place: { name: text, at, ...guess } };
}

// вставляем обязательное место в маршрут
function addMustStop(walk, start, stops, place) {
    const p = walk.params || {};
    const budget = walkBudget(p);
    const already = stops.find(st => kmBetween(st.at, place.at) < 0.15);
    if (already) {
        already.must = true;
        already.why = "Ты хотел(а) сюда зайти";
        return;
    }
    const spentOther = stops.reduce((a, st) => a + (st.spend || 0), 0);
    const room = budget === Infinity ? 2000 : Math.max(0, Math.round(budget * 0.85) - spentOther);
    const st = stopFromPlace(place, room, "Ты хотел(а) сюда зайти");
    st.must = true;
    // своё место с едой важнее — второе место с едой убираем
    if (st.food) {
        for (let i = stops.length - 1; i >= 0; i--) if (stops[i].food) stops.splice(i, 1);
    }
    stops.splice(bestInsert(start, stops, st.at).i, 0, st);
}

// v34.2: только кафе и фастфуд вокруг точки — маленький быстрый запрос к OpenStreetMap
async function fetchCafesNear(at, km) {
    const dLat = km / 111, dLon = km / (111 * Math.cos(at[0] * Math.PI / 180));
    const f = x => x.toFixed(5);
    const bb = "(" + f(at[0] - dLat) + "," + f(at[1] - dLon) + "," + f(at[0] + dLat) + "," + f(at[1] + dLon) + ")";
    const cacheKey = "tv_cafe1_" + bb;
    try {
        const c = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (c && Date.now() - c.t < 864e5) return c.places;
    } catch (e) { /* без кэша */ }
    const q = '[out:json][timeout:10];nw["amenity"~"^(cafe|fast_food)$"]["name"]' + bb + ';out center 150;';
    const one = async url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const res = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q),
                headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ctrl.signal });
            if (!res.ok) throw new Error("overpass " + res.status);
            const json = await res.json();
            if (!json || !Array.isArray(json.elements)) throw new Error("empty");
            return json;
        } finally { clearTimeout(timer); }
    };
    let json;
    try { json = await Promise.any(OVERPASS_URLS.map(one)); } catch (e) { return null; }
    const seen = new Set(), out = [];
    json.elements.forEach(el => {
        const t = el.tags || {};
        const lat = el.lat ?? (el.center && el.center.lat), lon = el.lon ?? (el.center && el.center.lon);
        const kind = osmKind(t);
        if (!kind || lat == null || !t.name || seen.has(t.name.toLowerCase())) return;
        seen.add(t.name.toLowerCase());
        out.push({ name: t.name, at: [lat, lon], ...kind });
    });
    try { localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), places: out })); } catch (e) { /* ок */ }
    return out;
}

// v34.2: первая попытка не нашла, где потратить бюджет. Почему так бывало: в центре OpenStreetMap отдаёт
// только первые 300 мест на большой квадрат, и кафе у самого маршрута могли не попасть в список.
// Поэтому ищем кафе прямо вдоль маршрута (вокруг середины и конца), а потом разрешаем крюк побольше.
async function paidStopFallback(walk, start, stops, pool, osmPlaces, areaFilter) {
    const known = pl => pool.some(x => x.name === pl.name || kmBetween(x.at, pl.at) < 0.03);
    let more = (osmPlaces || []).filter(pl => !known(pl));
    const pts = [start, ...stops.map(s => s.at)];
    const centers = [pts[Math.floor(pts.length / 2)]];
    if (pts.length > 2) centers.push(pts[pts.length - 1]);
    const found = await Promise.all(centers.map(c => fetchCafesNear(c, 0.9).catch(() => null)));
    found.forEach(list => { if (list) more = more.concat(areaFilter(list).filter(pl => !known(pl))); });
    const all = pool.concat(more);
    return addPaidStop(walk, start, stops, all) || addPaidStop(walk, start, stops, all, 3);
}

// v34.2: кофейня или фастфуд с кофе — ставим первой или второй точкой
function isCoffee(pl) {
    return !!pl && /^(cafe|fast_food)$/.test(pl.kind || "");
}
function earlyInsert(start, stops, at) {
    let best = { i: 0, extra: Infinity };
    for (let i = 0; i <= Math.min(1, stops.length); i++) {
        const a = i === 0 ? start : stops[i - 1].at;
        const extra = extraKm(a, stops[i] ? stops[i].at : null, at);
        if (extra < best.extra) best = { i, extra };
    }
    return best;
}
// если кофейня оказалась третьей и дальше — переносим её в начало прогулки
function coffeeEarly(walk, start, stops) {
    const k = stops.findIndex(st => isCoffee(st) && !st.must);
    if (k < 2) return;
    const [st] = stops.splice(k, 1);
    stops.splice(earlyInsert(start, stops, st.at).i, 0, st);
    recalcPlan(walk, start, stops);
}

// бюджет есть, а потратить его негде — добавляем кафе (или другое платное место) по пути
function addPaidStop(walk, start, stops, pool, maxExtra) {
    const p = walk.params || {};
    const budget = walkBudget(p);
    if (!(budget > 0) || stops.some(st => st.spend > 0)) return true;
    const target = budget === Infinity ? 2000 : Math.round(budget * 0.85);
    const used = new Set(stops.map(st => st.name));
    const hasFood = stops.some(st => st.food);
    const KIND_COST = { cafe: 0, fast_food: 0.4, museum: 0.5, gallery: 0.6, restaurant: 0.6, mall: 0.9 };
    const prefs = placePrefs(walk);

    let best = null;
    pool.forEach(pl => {
        if (!pl.at || used.has(pl.name)) return;
        const st = stopFromPlace(pl, target);
        if (!(st.spend > 0) || st.spend > budget) return;
        if (st.food && hasFood) return;
        if (!placeAllowed(pl, stops, prefs)) return;
        const pos = isCoffee(pl) ? earlyInsert(start, stops, pl.at) : bestInsert(start, stops, pl.at, true);
        if (pos.extra > (maxExtra || 1.5)) return;                     // слишком большой крюк
        const kindCost = KIND_COST[pl.kind] !== undefined ? KIND_COST[pl.kind] : 0.7;
        const value = pos.extra + kindCost + (wasRecently(pl) ? 1 : 0);
        if (!best || value < best.value) best = { value, st, i: pos.i };
    });
    if (!best) return false;
    stops.splice(best.i, 0, best.st);
    return true;
}

// после вставок прогулка не должна стать сильно длиннее: убираем бесплатные места, которые дают самый большой крюк
function fitTime(walk, start, stops) {
    const minutes = Number((walk.params || {}).time) || 60;
    const speed = walkSpeed(walk.params || {});
    while (stops.length > 2 && recalcPlan(walk, start, stops).minutes > minutes + 20) {
        let drop = -1, saved = 0;
        stops.forEach((st, i) => {
            if (st.must || st.spend > 0) return;
            const a = i === 0 ? start : stops[i - 1].at;
            const b = stops[i + 1] ? stops[i + 1].at : null;
            const win = (extraKm(a, b, st.at) * 1.3) / speed + st.dwell;
            if (win > saved) { saved = win; drop = i; }
        });
        if (drop < 0) break;
        stops.splice(drop, 1);
    }
    recalcPlan(walk, start, stops);
}

// Сохраняем новую прогулку вместе с готовым маршрутом (один раз).
async function persistWalk(walk, route) {
    if (!walk.draft) return walk;
    const params = route ? { ...walk.params, route } : walk.params;
    const saved = await auth.addWalk({ kind: walk.kind, title: walk.title, params, key: walk.key });
    updateWalksCount();
    if (route && typeof achCheck === "function") setTimeout(achCheck, 1500);    // v39: достижения — когда маршрут уже на экране
    return saved;
}

// маршрут не построился — прогулку всё равно сохраняем (без маршрута)
function saveDraftPlain(walk) {
    if (!walk || !walk.draft) return;
    persistWalk(walk, null)
        .then(saved => { if (currentRouteWalk === walk) currentRouteWalk = saved; })
        .catch(err => console.warn("не сохранили прогулку", err));
}

/* ---------- v36: линия пути → шоссе (RT-ROAD) и миниатюра ---------- */
// метры между точками на небольших расстояниях
function metersBetween(a, b) {
    const k = Math.cos((a[0] + b[0]) / 2 * Math.PI / 180);
    return Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * k);
}
// расстояние от точки до отрезка, в метрах
function metersToSegment(p, a, b) {
    const k = Math.cos(p[0] * Math.PI / 180);
    const ax = (a[1] - p[1]) * 111320 * k, ay = (a[0] - p[0]) * 111320;
    const bx = (b[1] - p[1]) * 111320 * k, by = (b[0] - p[0]) * 111320;
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    return Math.hypot(ax + t * dx, ay + t * dy);
}
// доля пути (0…1), которая проходит ближе 30 м к шоссе
function shareAlongRoads(line, roads) {
    if (!line || line.length < 2 || !roads || !roads.length) return 0;
    let total = 0, near = 0;
    for (let i = 1; i < line.length; i++) {
        const d = metersBetween(line[i - 1], line[i]);
        const mid = [(line[i - 1][0] + line[i][0]) / 2, (line[i - 1][1] + line[i][1]) / 2];
        total += d;
        if (roads.some(r => r.line && r.line.some((q, j) => j > 0 && metersToSegment(mid, r.line[j - 1], q) < 30))) near += d;
    }
    return total ? near / total : 0;
}
// оставить каждую n-ю точку, не больше max
function thinLine(line, max = 60) {
    if (!line || line.length <= max) return (line || []).map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]);
    const step = (line.length - 1) / (max - 1);
    return Array.from({ length: max }, (_, i) => line[Math.round(i * step)]).map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]);
}
// обрезать путь до ближайшей к первой остановке точки: по миниатюре нельзя узнать, где человек живёт
function lineFromFirstStop(line, firstStop) {
    if (!line || !firstStop) return [];
    let best = 0, bestD = Infinity;
    line.forEach((p, i) => { const d = metersBetween(p, firstStop); if (d < bestD) { bestD = d; best = i; } });
    return line.slice(best);
}
function afterFootLine(line, start, walk) {
    if (!line || line.length < 2) return;
    // 1) шоссе
    const radius = typeof walkRadiusKm === "function" ? walkRadiusKm(walk) * 2 : 3;
    fetchBigRoads(start, radius).then(roads => {
        const share = shareAlongRoads(line, roads);
        if (share > 0.35 && currentScreen === "routeSoon") {
            reportError("RT-ROAD", Math.round(share * 100) + "%");
            const tag = document.createElement("span");                     // renderTags стёр бы остальные плашки
            tag.className = "tag";
            tag.textContent = "часть пути вдоль шоссе";
            document.getElementById("routeStats").appendChild(tag);
        }
    }).catch(() => {});
    // 2) миниатюра: путь без первого перехода от старта
    const w = currentRouteWalk;
    if (!w) return;
    w._footLine = line;
    savePathIfReady(w);
}
function savePathIfReady(w) {
    const route = w && w.params && w.params.route;
    if (!w || w.draft || !w.id || !route || route.path || !w._footLine) return;
    const src = Array.isArray(route.legs) ? null : route.stops;              // для нескольких районов линию не храним
    if (!src || !src.length || !Array.isArray(src[0].at)) return;
    const path = thinLine(lineFromFirstStop(w._footLine, src[0].at));
    if (path.length < 2) return;
    route.path = path;
    auth.setWalkPath(w.id, path).catch(() => {});
}
// v36: без интернета показываем последний открытый маршрут списком
function saveLastRoute(walk, stops) {
    try {
        localStorage.setItem("tv_last_route", JSON.stringify({
            title: walk.title || "Прогулка",
            stops: stops.map(s => ({ name: s.name, todo: (stopInfo(s) || {}).todo || "" }))
        }));
    } catch (e) { /* ок */ }
}

async function showRoute(walk) {
    const token = ++routeToken;
    const p = walk.params || {};
    const startText = p.start || "Москва";
    const savedRoute = p.route && Array.isArray(p.route.stops) ? p.route : null;

    stopNav();
    navSteps = [];
    renderSteps([]);
    renderTags(document.getElementById("soonTags"), walkTags(walk));
    document.getElementById("routeStops").innerHTML = "";
    document.getElementById("navBar").style.display = "none";
    renderStats([]);
    document.getElementById("routeYaLink").style.display = "none";
    document.getElementById("inviteCard").hidden = true;
    setMapMsg(savedRoute ? "Загружаем маршрут…" : "Строим маршрут…");
    if (routeMap) { routeMap.destroy(); routeMap = null; }
    const subtitle = document.getElementById("routeSubtitle");
    subtitle.textContent = "";
    delete subtitle.dataset.routeNote;
    renderWxCard(null);                       // v38: погода — заново для каждого маршрута
    wxStopFx();
    tvWx = savedRoute ? (savedRoute.weather || null) : null;

    let ymaps;
    try {
        ymaps = await loadYmaps();
    } catch (e) {
        setMapMsg("Не получилось загрузить Яндекс Карты. Проверь интернет и обнови страницу.");
        saveDraftPlain(walk);
        return;
    }
    if (token !== routeToken) return;

    let start, stops, nearby;
    let aiInfo = savedRoute ? (savedRoute.ai || null) : null;
    let serverNote = "";
    let routeNote = "";
    let startLabel = startText;
    let trip = savedRoute ? (savedRoute.trip || null) : null;
    let planWalk = walk;      // с бюджетом за вычетом проезда

    if (savedRoute && Array.isArray(savedRoute.legs) && savedRoute.legs.length > 1) {
        return showMultiRoute(ymaps, walk, savedRoute, startLabel, token, true);
    }
    if (savedRoute) {
        // сохранённая прогулка — показываем ровно тот же маршрут
        start = savedRoute.start;
        stops = savedRoute.stops;
        stops.plan = savedRoute.plan || null;
    } else {
        // точка старта: выбрана на карте — или ищем по тексту (Москва и область)
        start = Array.isArray(p.startAt) ? p.startAt : null;
        if (!start) try {
            const opts = { results: 1, boundedBy: REGION_BOUNDS, strictBounds: true };
            let res = await ymaps.geocode(startText, opts);
            let obj = res.geoObjects.get(0);
            if (!obj) {
                res = await ymaps.geocode("Москва, " + startText, opts);
                obj = res.geoObjects.get(0);
            }
            if (obj) start = obj.geometry.getCoordinates();
        } catch (e) {
            console.warn("geocode", e);
        }
        if (token !== routeToken) return;

        if (!start) {
            setMapMsg("Не нашли «" + startText + "» в Москве и области. Попробуй написать точнее, например «м. Чистые пруды» или «Коломна, кремль», — или выбери точку на карте.");
            tvRouteStart = null;
            renderStops(startText, []);
            saveDraftPlain(walk);
            return;
        }

        // v38: погода на время прогулки (не дольше 3 секунд; не пришла — строим как раньше)
        const [, wx] = await Promise.all([loadRecent(), tvWeatherFor(start, Number(p.time))]);
        if (token !== routeToken) return;
        tvWx = wx;

        // 3+ часа с метро — гуляем в нескольких районах
        if (walk.kind !== "quick" && isMultiParams(p)) {
            const chain = pickTrips(walk, start, Number(p.time) >= 240 ? 3 : 2);
            if (chain.length >= 2) {
                const built = await buildMultiRoute(ymaps, walk, start, chain, token);
                if (token !== routeToken) return;
                if (built) return showMultiRoute(ymaps, walk, built, startLabel, token);
            }
            routeNote += " Для нескольких районов не нашлось подходящих станций — гуляем в одном.";
        }

        // готов(а) проехать на метро — переносим старт к станции, где интереснее гулять
        if (p.travel && p.travel !== "no") {
            trip = pickTrip(walk, start);
            if (trip) {
                trip.from = start;                     // откуда идём к метро
                start = trip.at;
                planWalk = { ...walk, params: { ...p, budget: budgetAfterFare(p.budget, trip.fare) } };
            } else {
                routeNote += " Подходящей поездки на метро не нашлось — гуляем рядом со стартом.";
            }
        }

        // 1) сервер: свежие места + GigaChat; 2) если не вышло — OpenStreetMap из браузера
        setMapMsg("Ищем интересные места рядом и собираем прогулку… это может занять до минуты");
        // OpenStreetMap (парки, вода, бульвары) из браузера — это работает надёжнее, чем с сервера;
        // найденное отдаём серверу, чтобы GigaChat выбирал из всего сразу
        // правила МКАДа считаем от места, где начинается прогулка (с метро — от станции)
        const rules = areaRules(walk, start);
        const [osmAll, roads] = await Promise.all([
            fetchNearbyPlaces(start, walkRadiusKm(walk) * 3),
            rules.needRoads ? fetchBigRoads(start, Math.min(walkRadiusKm(walk) * 3, rules.capKm + 1)) : null
        ]);
        if (token !== routeToken) return;
        const osmPlaces = osmAll ? filterByArea(osmAll, start, rules, roads) : osmAll;
        const server = await askServer(planWalk, start, osmPlaces);
        if (token !== routeToken) return;
        if (server && server.places && server.places.length) {
            nearby = server.places;
        } else {
            nearby = osmPlaces;
        }
        const fullPool = PLACES.concat((nearby || []).filter(n =>
            !PLACES.some(pl => kmBetween(pl.at, n.at) < 0.2)));
        const pool = filterByArea(fullPool, start, rules, roads);
        if (!rules.inside && pool.length < 4) {
            routeNote += trip
                ? " Рядом со станцией немного интересных мест, поэтому прогулка получилась короткой."
                : " За МКАДом рядом немного интересных мест, поэтому гуляем недалеко и без перехода через шоссе. Хочешь больше — выбери прогулку с метро, и мы отвезём тебя в центр.";
        }

        stops = null;
        if (server && server.ai && server.ai.stops && server.ai.stops.length) {
            stops = stopsFromAI(planWalk, start, pool, server.ai);
            // v38: нейросеть пока не знает про погоду — если её маршрут слишком «уличный» для мороза или дождя, считаем сами
            if (stops && !wxFitsStops(start, stops, ({ calm: 4, mixed: 4.5, active: 5 }[(planWalk.params || {}).pace] || 4.5) / 60)) stops = null;
            if (stops) aiInfo = { title: server.ai.title || "", comment: stops.trimmed ? "" : (server.ai.comment || "") };
        }
        if (!stops) stops = pickStops(planWalk, start, pool);
        if (!stops.length || (tvWx && stops.length < 2)) {                  // ничего? пробуем чуть дальше
            const wider = pickStops(planWalk, start, pool, true);
            if (wider.length > stops.length) { stops = wider; aiInfo = null; }
        }
        // v32: место встречи само по себе не остановка
        if (p.meet) for (let k = stops.length - 1; k >= 0; k--) if (kmBetween(stops[k].at, start) < 0.12) stops.splice(k, 1);
        balanceForTwo(planWalk, start, stops, pool);                        // v32: у каждого хотя бы одно своё место

        // обязательное место и место, где потратить бюджет
        const trimmed = stops.trimmed;
        const must = await findMustPlace(ymaps, p, start, fullPool);   // своё место — даже если оно далеко
        if (token !== routeToken) return;
        if (must && must.place) addMustStop(planWalk, start, stops, must.place);
        if (must && must.error) routeNote += " " + must.error;
        if (!addPaidStop(planWalk, start, stops, pool)
            && !(await paidStopFallback(planWalk, start, stops, pool, osmPlaces, list => filterByArea(list, start, rules, roads)))) {
            routeNote += " Рядом по пути не нашлось кафе или другого места в пределах бюджета — эта прогулка получилась бесплатной.";
        }
        if (token !== routeToken) return;
        coffeeEarly(planWalk, start, stops);
        fitTime(planWalk, start, stops);
        labelForTwo(p, stops);
        wxMarkWarm(stops, Number(p.time) || 60);
        stops.trimmed = trimmed;
        if (trip) Object.assign(stops.plan, { trip, budget: walkBudget(p) });
        // v36.1: коды ошибок пользователю не показываем — они уходят в client_errors (CL-PW).
        // Показываем только понятную фразу, если маршрут собран без подбора нейросетью.
        const aiFailed = server && server.errors && server.errors.some(e => /^PW-A/.test(e));
        if (server && server.authLost) {
            serverNote = " Вход в аккаунт устарел, поэтому подбор сделан попроще. Выйди и войди снова, и в следующий раз мы подберём места точнее.";
        } else if (server && server.limited) {
            serverNote = " За этот час собрано уже много прогулок, поэтому эту мы подобрали попроще. Через час подбор снова будет полным.";
        } else if (sb && (!server || aiFailed)) {
            serverNote = " Сервис подбора сейчас не ответил, поэтому маршрут собран по нашей базе мест.";
        }

        // новая прогулка → сохраняем вместе с маршрутом
        if (walk.draft && stops.length) {
            try {
                const saved = await persistWalk(walk, { v: 1, start, stops: stops.slice(), plan: stops.plan, ai: aiInfo, trip, weather: tvWx || null });
                if (currentRouteWalk === walk) { if (walk._footLine) saved._footLine = walk._footLine; currentRouteWalk = saved; savePathIfReady(saved); }
                walk = saved;
                if (p.pendingInviteId) completeSelfInvite(saved, stops);
            } catch (err) {
                subtitle.textContent = "Маршрут построен, но не сохранился: " + humanError(err);
            }
            if (token !== routeToken) return;
        }
    }

    if (trip) {
        routeNote = " Едем на метро до «" + trip.station + "» (≈ " + trip.minutes + " мин, " + FARE.metro + " ₽ в одну сторону)" +
            (stops.length ? " — там " + stops.slice(0, 3).map(s => "«" + s.name + "»").join(", ") + (stops.length > 3 ? " и не только" : "") : "") + "." + routeNote;
    }
    if (p.meet) routeNote = " Встречаетесь посередине: «" + p.meet.station + "». Тебе " + (p.meet.walk ? "идти" : "ехать") + " ≈ " + p.meet.me + " мин, " +
        (p.friendUsername ? "@" + p.friendUsername : "другу") + " ≈ " + p.meet.friend + " мин" + (p.meet.real ? " (по Яндекс Картам)" : "") + "." + routeNote;
    tvRouteStart = start;
    renderStops(startLabel, stops, trip);
    renderWxCard(tvWx, stops);
    wxStartFx(tvWx);
    renderInviteCard(walk, start, stops);
    if (trip && trip.from) fillTripHow(ymaps, trip);

    const points = [start, ...stops.map(s => s.at)];
    const ya = document.getElementById("routeYaLink");
    // Яндекс Карты не умеют смешивать режимы в одной ссылке: в режиме «транспорт» он везёт и между остановками.
    // Поэтому прогулка — всегда пешком от станции, а дорога до метро — отдельной ссылкой в блоке «Как доехать».
    ya.href = "https://yandex.ru/maps/?rtext=" + points.map(pt => pt[0] + "," + pt[1]).join("~") + "&rtt=pd";
    ya.innerHTML = yaWalkLabel(p);
    ya.style.display = "";

    setMapMsg("");
    routeMap = new ymaps.Map("routeMap", {
        center: start,
        zoom: 14,
        controls: ["zoomControl", "fullscreenControl"]
    }, { suppressMapOpenBlock: true });

    if (!stops.length) {
        routeMap.geoObjects.add(new ymaps.Placemark(start, { hintContent: "Старт" }, { preset: "islands#violetDotIcon" }));
        subtitle.textContent = nearby === null
            ? "Не получилось загрузить места рядом — сервис карт не отвечает. Обнови страницу через минуту. (Для разработчика: " + osmErrors.join("; ") + ")"
            : "Рядом с этой точкой не нашлось подходящих мест на " + (TIME_LABELS[p.time] || "это время") + ". Попробуй прогулку подольше или старт поближе к парку или центру района.";
        renderStats([TIME_LABELS[p.time] || ""].filter(Boolean));
        if (serverNote) subtitle.textContent += serverNote;
        saveDraftPlain(walk);
        return;
    }
    if (serverNote) setTimeout(() => { subtitle.textContent += serverNote; }, 0);
    if (!subtitle.textContent && aiInfo && aiInfo.comment) {
        subtitle.textContent = aiInfo.comment;
    }
    if (!subtitle.textContent) {
        subtitle.textContent = savedRoute
            ? "Это сохранённый маршрут. Хочешь другой — собери новую прогулку на главной."
            : "Подобрали места по интересам и сохранили прогулку в «Мои маршруты».";
    }
    if (routeNote) subtitle.textContent += routeNote;

    const route = new ymaps.multiRouter.MultiRoute({
        referencePoints: points,
        params: { routingMode: "pedestrian" }
    }, {
        boundsAutoApply: true,
        routeActivePedestrianSegmentStrokeStyle: "solid",
        routeActivePedestrianSegmentStrokeColor: "#6a35d2",
        routeActiveStrokeWidth: 5,
        routeStrokeColor: "#b0c4de",
        wayPointStartIconFillColor: "#b0c4de",
        wayPointIconFillColor: "#6a35d2",
        wayPointFinishIconFillColor: "#6a35d2"
    });

    route.model.events.add("requestsuccess", () => {
        const r = route.getActiveRoute();
        if (!r) return;
        const walkMin = Math.round((r.properties.get("duration").value || 0) / 60);
        renderStats(routeStats(stops, walkMin, r.properties.get("distance").text));
        // сколько идти до каждой остановки
        try {
            const paths = r.getPaths();
            const legs = document.querySelectorAll("#routeStops .stop-leg");
            for (let i = 0; i < paths.getLength() && i < legs.length; i++) {
                const pp = paths.get(i).properties;
                legs[i].textContent = "↓ " + pp.get("distance").text + " · " + pp.get("duration").text + " пешком";
                legs[i].style.display = "";
            }
        } catch (e) { console.warn("legs", e); }
    });
    // Яндекс не смог построить пешеходный путь — рисуем свою линию между точками,
    // чтобы маршрут всё равно был виден
    let routeOk = false;
    let fallbackStarted = false;
    const drawFallback = async (why) => {
        if (routeOk || fallbackStarted || !routeMap) return;
        fallbackStarted = true;
        routeMap.geoObjects.remove(route);
        const myToken = routeToken;
        let foot = null;
        try { foot = await fetchFootRoute(points, stops.map(s => s.name)); } catch (e) { why += "; запасной маршрут: " + e.message; }
        if (myToken !== routeToken || !routeMap) return;

        routeMap.geoObjects.add(new ymaps.Polyline(foot ? foot.line : points, {}, {
            strokeColor: "#6a35d2", strokeWidth: 5, strokeOpacity: 0.85, strokeStyle: foot ? "solid" : "shortdash"
        }));
        routeMap.geoObjects.add(new ymaps.Placemark(start, { hintContent: "Старт" }, { preset: "islands#grayCircleDotIcon" }));
        stops.forEach((st, i) => routeMap.geoObjects.add(new ymaps.Placemark(st.at,
            { iconContent: String(i + 1), hintContent: st.name, balloonContent: st.name },
            { preset: "islands#violetIcon" })));
        routeMap.setBounds(routeMap.geoObjects.getBounds(), { checkZoomRange: true, zoomMargin: 40 });

        if (foot) {
            afterFootLine(foot.line, start, walk);
            renderStats(routeStats(stops, foot.walkMin, fmtDist(foot.distance)));
            const legs = document.querySelectorAll("#routeStops .stop-leg");
            foot.legs.forEach((l, i) => {
                if (!legs[i]) return;
                legs[i].textContent = "↓ " + fmtDist(l.distance) + " · " + l.minutes + " мин пешком";
                legs[i].style.display = "";
            });
            navSteps = foot.steps;
            renderSteps(foot.steps);
        } else {
            renderStats(routeStats(stops, stops.plan ? stops.plan.walkMin : 0, null));
            if (!subtitle.dataset.routeNote) {
                subtitle.dataset.routeNote = "1";
                subtitle.textContent += " (Пешеходный путь не построился — показали линию по прямой. Код: CL-RT)";
                reportError("CL-RT", why);
            }
        }
    };
    route.model.events.add("requestsuccess", () => {
        routeOk = true;
        // v36: в фоне берём линию пути у OSRM — проверить шоссе и нарисовать миниатюру
        const myToken = routeToken;
        fetchFootRoute(points, stops.map(s => s.name)).then(foot => {
            if (myToken !== routeToken || !foot) return;
            afterFootLine(foot.line, start, walk);
        }).catch(() => {});
    });
    route.model.events.add("requestfail", (e) => {
        let why = "requestfail";
        try { const err = e.get("error"); why = (err && (err.message || err.toString())) || why; } catch (x) { /* ок */ }
        drawFallback(why);
    });
    setTimeout(() => drawFallback("нет ответа " + YA_WAIT / 1000 + " с"), YA_WAIT);
    renderStats(routeStats(stops, stops.plan ? stops.plan.walkMin : 0, null));

    routeMap.geoObjects.add(route);
    navStops = stops;
    resetNavButtons();
    saveLastRoute(walk, stops);
    document.getElementById("navBar").style.display = "";
    document.getElementById("navInfo").textContent = "Включи, когда выйдешь на прогулку: покажем, где ты и куда идти дальше.";
}

/* ---------- прогулка по нескольким районам ---------- */
// собираем каждый район отдельно (параллельно), потом склеиваем в одну прогулку
async function buildMultiRoute(ymaps, walk, home, chain, token) {
    const p = walk.params || {};
    const n = chain.length;
    const rides = n;                                                  // до первого района и переезды, обратную дорогу не считаем
    const fare = rides * FARE.metro;
    const transferMin = chain.slice(1).reduce((a, t) => a + t.minutes + 5, 0);
    const legMin = Math.max(45, Math.round((Number(p.time) - transferMin) / n));
    const budget = budgetAfterFare(p.budget, fare);
    const paidLeg = Math.floor(n / 2);                                // кафе и платные места — в средней части

    setMapMsg("Собираем прогулку по " + n + " районам… это может занять до минуты");
    const legWalks = chain.map((t, i) => ({
        ...walk,
        id: (walk.id || walk.created_at) + "#" + i,
        params: { ...p, time: legMin, budget: i === paidLeg ? budget : "0", events: i === paidLeg ? p.events : "no", must: null, mustAt: null }
    }));

    const results = await Promise.all(chain.map(async (t, i) => {
        const lw = legWalks[i];
        const osm = await fetchNearbyPlaces(t.at, walkRadiusKm(lw) * 3);
        const server = await askServer(lw, t.at, osm);
        const nearby = server && server.places && server.places.length ? server.places : osm;
        const pool = PLACES.concat((nearby || []).filter(x => !PLACES.some(pl => kmBetween(pl.at, x.at) < 0.2)));
        return { server, pool };
    }));
    if (token !== routeToken) return null;

    const used = new Set();
    const legs = [];
    let all = [];
    let aiInfo = null;
    const errors = [];
    for (let i = 0; i < n; i++) {
        const t = chain[i], lw = legWalks[i];
        const { server, pool } = results[i];
        const freshPool = pool.filter(pl => !used.has(String(pl.name).toLowerCase()));
        let stops = null;
        if (server && server.ai && server.ai.stops && server.ai.stops.length) {
            stops = stopsFromAI(lw, t.at, freshPool, server.ai);
            if (stops) stops = stops.filter(st => !used.has(String(st.name).toLowerCase()));
            if (stops && !stops.length) stops = null;
            if (stops && !wxFitsStops(t.at, stops, ({ calm: 4, mixed: 4.5, active: 5 }[p.pace] || 4.5) / 60)) stops = null;   // v38
            if (stops && !aiInfo && server.ai.comment) aiInfo = { title: server.ai.title || "", comment: "" };
        }
        if (!stops) stops = pickStops(lw, t.at, freshPool);
        if (!stops.length) stops = pickStops(lw, t.at, freshPool, true);
        if (i === paidLeg) addPaidStop(lw, t.at, stops, freshPool);
        fitTime(lw, t.at, stops);
        wxMarkWarm(stops, Number((lw.params || {}).time) || 60);
        if (server && server.errors) server.errors.filter(e => /^PW-A/.test(e)).forEach(e => errors.push(e));
        stops.forEach(st => { used.add(String(st.name).toLowerCase()); });
        legs.push({ station: t.station, about: t.about, at: t.at, minutes: t.minutes, pool: freshPool, stops: stops.slice(), walk: lw });
    }

    // обязательное место — в тот район, до которого оно ближе
    let mustNote = "";
    if (p.must) {
        let placed = false, lastErr = "";
        const order = legs.map((l, i) => i).sort((a, b) => (p.mustAt ? kmBetween(legs[a].at, p.mustAt) - kmBetween(legs[b].at, p.mustAt) : a - b));
        for (const i of order) {
            const l = legs[i];
            const must = await findMustPlace(ymaps, { ...p, time: legMin }, l.at, l.pool);
            if (must && must.place) { addMustStop(l.walk, l.at, l.stops, must.place); fitTime(l.walk, l.at, l.stops); placed = true; break; }
            if (must && must.error) lastErr = must.error;
        }
        if (!placed && lastErr) mustNote = " " + lastErr;
    }
    if (token !== routeToken) return null;
    if (legs.some(l => !l.stops.length)) return null;

    // склеиваем: у каждой остановки номер района; переезд начинается от последней остановки прошлого района
    const plan = { minutes: transferMin, walkMin: 0, dwell: 0, spent: 0, budget: walkBudget(p), trip: { fare, rides } };
    legs.forEach((l, i) => {
        const lp = recalcPlan(l.walk, l.at, l.stops);
        plan.minutes += lp.minutes; plan.walkMin += lp.walkMin; plan.dwell += lp.dwell; plan.spent += lp.spent;
        l.stops.forEach(st => { st.leg = i; });
        all = all.concat(l.stops);
    });
    const outLegs = legs.map((l, i) => {
        const prev = i > 0 ? legs[i - 1].stops : null;
        return {
            station: l.station, about: l.about, at: l.at, minutes: l.minutes,
            from: i === 0 ? home : prev[prev.length - 1].at
        };
    });

    const route = { v: 2, start: chain[0].at, stops: all, plan, ai: aiInfo, legs: outLegs,
        trip: { station: chain[0].station, about: chain[0].about, at: chain[0].at, minutes: chain[0].minutes, fare, from: home } };
    route.note = mustNote;
    route.errors = errors;
    route.weather = tvWx || null;
    return route;
}

async function showMultiRoute(ymaps, walk, route, startLabel, token, isSaved) {
    const subtitle = document.getElementById("routeSubtitle");
    const stops = route.stops;
    stops.plan = route.plan || null;
    const legs = route.legs;

    if (!isSaved && walk.draft) {
        try {
            const toSave = { v: 2, start: route.start, stops: stops.slice(), plan: route.plan, ai: route.ai, legs, trip: route.trip, weather: route.weather || null };
            const saved = await persistWalk(walk, toSave);
            if (currentRouteWalk === walk) currentRouteWalk = saved;
        } catch (err) {
            subtitle.textContent = "Маршрут построен, но не сохранился: " + humanError(err);
        }
        if (token !== routeToken) return;
    }

    tvRouteStart = route.start;
    renderStops(startLabel, stops, route.trip, legs);
    tvWx = route.weather || null;
    renderWxCard(tvWx, stops);
    wxStartFx(tvWx);
    legs.forEach((l, i) => { if (l.from) fillTripHow(ymaps, { ...l, station: l.station }, "tripHowSteps" + i); });

    const ya = document.getElementById("routeYaLink");
    ya.style.display = "none";                     // ссылки на Яндекс Карты — у каждой части

    if (!subtitle.textContent) {
        subtitle.textContent = (isSaved ? "Это сохранённый маршрут. " : "") +
            "Гуляем в " + legs.length + " районах: " + legs.map(l => l.about).join(" → ") + ". Между ними — метро." + (route.note || "");
    }

    setMapMsg("");
    routeMap = new ymaps.Map("routeMap", { center: route.start, zoom: 12, controls: ["zoomControl", "fullscreenControl"] }, { suppressMapOpenBlock: true });
    renderStats(routeStats(stops, stops.plan ? stops.plan.walkMin : 0, null));

    // пешком внутри района, пунктир — переезд на метро
    let walkMinTotal = 0, distTotal = 0, done = 0;
    const fitAll = () => { try { routeMap.setBounds(routeMap.geoObjects.getBounds(), { checkZoomRange: true, zoomMargin: 40 }); } catch (e) { /* ок */ } };
    legs.forEach((l, i) => {
        const legStops = stops.filter(s => s.leg === i);
        if (i > 0 && l.from) {
            routeMap.geoObjects.add(new ymaps.Polyline([l.from, l.at], { hintContent: "Метро до «" + l.station + "»" },
                { strokeColor: "#9aa7c0", strokeWidth: 4, strokeStyle: "shortdash", strokeOpacity: 0.9 }));
        }
        const points = [l.at, ...legStops.map(s => s.at)];
        const mr = new ymaps.multiRouter.MultiRoute({ referencePoints: points, params: { routingMode: "pedestrian" } }, {
            boundsAutoApply: false,
            routeActivePedestrianSegmentStrokeStyle: "solid",
            routeActivePedestrianSegmentStrokeColor: "#6a35d2",
            routeActiveStrokeWidth: 5,
            routeStrokeColor: "#b0c4de",
            wayPointStartIconFillColor: "#b0c4de",
            wayPointIconFillColor: "#6a35d2",
            wayPointFinishIconFillColor: "#6a35d2"
        });
        let settled = false;
        const fallback = () => {
            if (settled || token !== routeToken || !routeMap) return;
            settled = true;
            routeMap.geoObjects.remove(mr);
            routeMap.geoObjects.add(new ymaps.Polyline(points, {}, { strokeColor: "#6a35d2", strokeWidth: 5, strokeOpacity: 0.85, strokeStyle: "shortdash" }));
            legStops.forEach(st => routeMap.geoObjects.add(new ymaps.Placemark(st.at, { hintContent: st.name, balloonContent: st.name }, { preset: "islands#violetDotIcon" })));
            fitAll();
        };
        mr.model.events.add("requestsuccess", () => {
            if (settled) return;
            settled = true;
            const r = mr.getActiveRoute();
            if (!r) return;
            walkMinTotal += Math.round((r.properties.get("duration").value || 0) / 60);
            distTotal += r.properties.get("distance").value || 0;
            try {
                const paths = r.getPaths();
                const els = document.querySelectorAll('#routeStops .stop-leg[data-leg="' + i + '"]');
                for (let k = 0; k < paths.getLength() && k < els.length; k++) {
                    const pp = paths.get(k).properties;
                    els[k].textContent = "↓ " + pp.get("distance").text + " · " + pp.get("duration").text + " пешком" + (k === 0 ? " от метро" : "");
                    els[k].style.display = "";
                }
            } catch (e) { console.warn("legs", e); }
            if (++done === legs.length) renderStats(routeStats(stops, walkMinTotal, fmtDist(distTotal)));
            fitAll();
        });
        mr.model.events.add("requestfail", fallback);
        setTimeout(fallback, YA_WAIT);
        routeMap.geoObjects.add(mr);
    });
    fitAll();

    navStops = stops;
    document.getElementById("navBar").style.display = "";
    document.getElementById("navInfo").textContent = "Включи, когда выйдешь на прогулку: покажем, где ты и куда идти дальше.";
}

/* ---------- запасной пешеходный маршрутизатор (OpenStreetMap, бесплатно) ---------- */
const TURN_RU = {
    "left": "налево", "right": "направо", "slight left": "левее", "slight right": "правее",
    "sharp left": "резко налево", "sharp right": "резко направо", "straight": "прямо", "uturn": "назад"
};
function stepText(st) {
    const m = st.maneuver || {};
    const name = st.name ? " — " + st.name : "";
    const onto = name;
    const dir = TURN_RU[m.modifier] || "";
    switch (m.type) {
        case "depart": return "Начни идти" + name;
        case "arrive": return "Ты на месте";
        case "turn": case "end of road": case "fork":
            return dir === "прямо" ? "Иди прямо" + name : "Поверни " + (dir || "") + onto;
        case "roundabout": case "rotary": return "Обойди площадь" + onto;
        default: return dir && dir !== "прямо" ? "Держись " + dir + name : "Иди прямо" + name;
    }
}
function fmtDist(m) {
    m = Math.round(m);
    return m >= 1000 ? (m / 1000).toFixed(1).replace(".", ",") + " км" : Math.max(10, Math.round(m / 10) * 10) + " м";
}
async function fetchFootRoute(points, names) {
    const coords = points.map(pt => pt[1].toFixed(6) + "," + pt[0].toFixed(6)).join(";");
    const url = "https://routing.openstreetmap.de/routed-foot/route/v1/foot/" + coords +
        "?overview=full&geometries=geojson&steps=true";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error("osrm " + res.status);
        const j = await res.json();
        const r = j.routes && j.routes[0];
        if (!r) throw new Error("osrm: нет маршрута");
        const steps = [];
        r.legs.forEach((leg, li) => leg.steps.forEach(st => {
            const at = [st.maneuver.location[1], st.maneuver.location[0]];
            let text = stepText(st);
            if (st.maneuver.type === "depart" && li > 0) text = text.replace("Начни идти", "Дальше иди");
            if (st.maneuver.type === "arrive") {
                const nm = names && names[li] ? names[li] : "остановка " + (li + 1);
                text = (li < r.legs.length - 1 ? "Остановка " + (li + 1) + ": " : "Финиш: ") + nm;
            }
            steps.push({ text, dist: st.distance, at, leg: li, stop: st.maneuver.type === "arrive" });
        }));
        return {
            line: r.geometry.coordinates.map(c => [c[1], c[0]]),
            distance: r.distance,
            // скорость пешехода у этого сервиса бывает странной — считаем сами, 4,5 км/ч
            walkMin: Math.round(r.distance / 75),
            legs: r.legs.map(l => ({ distance: l.distance, minutes: Math.max(1, Math.round(l.distance / 75)) })),
            steps
        };
    } finally {
        clearTimeout(timer);
    }
}

function renderSteps(steps) {
    const box = document.getElementById("routeSteps");
    const list = document.getElementById("routeStepsList");
    list.innerHTML = "";
    if (!steps || !steps.length) { box.style.display = "none"; return; }
    steps.forEach(st => {
        const li = document.createElement("li");
        li.textContent = st.text + (!st.stop && st.dist > 15 ? " · " + fmtDist(st.dist) : "");
        if (st.stop) li.className = "step-stop";
        list.appendChild(li);
    });
    box.style.display = "";
}

