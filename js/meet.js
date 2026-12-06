const METRO = [
    ["Бульвар Рокоссовского", 55.8148, 37.7342], ["Черкизовская", 55.8038, 37.7448], ["Преображенская площадь", 55.7963, 37.7150],
    ["Сокольники", 55.7889, 37.6798], ["Красносельская", 55.7801, 37.6667], ["Комсомольская", 55.7754, 37.6548],
    ["Красные ворота", 55.7689, 37.6489], ["Чистые пруды", 55.7650, 37.6385], ["Лубянка", 55.7596, 37.6265],
    ["Охотный Ряд", 55.7577, 37.6156], ["Библиотека имени Ленина", 55.7520, 37.6100], ["Кропоткинская", 55.7452, 37.6038],
    ["Парк культуры", 55.7355, 37.5944], ["Фрунзенская", 55.7274, 37.5803], ["Спортивная", 55.7230, 37.5622],
    ["Воробьёвы горы", 55.7101, 37.5592], ["Университет", 55.6926, 37.5345], ["Проспект Вернадского", 55.6766, 37.5050],
    ["Юго-Западная", 55.6634, 37.4830], ["Тропарёво", 55.6459, 37.4725], ["Саларьево", 55.6227, 37.4240],
    ["Ховрино", 55.8789, 37.4877], ["Речной вокзал", 55.8549, 37.4760], ["Водный стадион", 55.8399, 37.4870],
    ["Войковская", 55.8189, 37.4979], ["Сокол", 55.8053, 37.5150], ["Аэропорт", 55.8004, 37.5333],
    ["Динамо", 55.7897, 37.5583], ["Белорусская", 55.7774, 37.5823], ["Маяковская", 55.7698, 37.5960],
    ["Тверская", 55.7652, 37.6052], ["Театральная", 55.7577, 37.6191], ["Новокузнецкая", 55.7423, 37.6292],
    ["Павелецкая", 55.7296, 37.6387], ["Автозаводская", 55.7070, 37.6577], ["Технопарк", 55.6950, 37.6640],
    ["Коломенская", 55.6774, 37.6634], ["Каширская", 55.6553, 37.6487], ["Кантемировская", 55.6362, 37.6563],
    ["Царицыно", 55.6213, 37.6701], ["Орехово", 55.6128, 37.6950], ["Домодедовская", 55.6107, 37.7173],
    ["Красногвардейская", 55.6138, 37.7444], ["Щёлковская", 55.8100, 37.7983], ["Первомайская", 55.7944, 37.7993],
    ["Измайловская", 55.7877, 37.7813], ["Партизанская", 55.7887, 37.7494], ["Семёновская", 55.7832, 37.7192],
    ["Электрозаводская", 55.7822, 37.7053], ["Бауманская", 55.7724, 37.6790], ["Курская", 55.7586, 37.6593],
    ["Площадь Революции", 55.7568, 37.6219], ["Арбатская", 55.7522, 37.6035], ["Смоленская", 55.7474, 37.5838],
    ["Киевская", 55.7432, 37.5653], ["Парк Победы", 55.7363, 37.5164], ["Славянский бульвар", 55.7295, 37.4710],
    ["Кунцевская", 55.7307, 37.4458], ["Молодёжная", 55.7413, 37.4156], ["Крылатское", 55.7568, 37.4080],
    ["Строгино", 55.8039, 37.4027], ["Митино", 55.8457, 37.3610], ["Филёвский парк", 55.7397, 37.4833],
    ["Фили", 55.7460, 37.5150], ["Кутузовская", 55.7404, 37.5340], ["Выставочная", 55.7497, 37.5428],
    ["Новослободская", 55.7795, 37.6011], ["Проспект Мира", 55.7797, 37.6338], ["Таганская", 55.7425, 37.6534],
    ["Октябрьская", 55.7293, 37.6114], ["Краснопресненская", 55.7604, 37.5770], ["Медведково", 55.8873, 37.6612],
    ["Бабушкинская", 55.8697, 37.6643], ["Свиблово", 55.8556, 37.6534], ["Ботанический сад", 55.8448, 37.6377],
    ["ВДНХ", 55.8210, 37.6413], ["Алексеевская", 55.8077, 37.6388], ["Рижская", 55.7925, 37.6362],
    ["Сухаревская", 55.7722, 37.6326], ["Тургеневская", 55.7656, 37.6365], ["Китай-город", 55.7564, 37.6316],
    ["Третьяковская", 55.7409, 37.6267], ["Шаболовская", 55.7188, 37.6079], ["Ленинский проспект", 55.7069, 37.5853],
    ["Академическая", 55.6878, 37.5734], ["Профсоюзная", 55.6777, 37.5626], ["Новые Черёмушки", 55.6700, 37.5543],
    ["Калужская", 55.6569, 37.5401], ["Беляево", 55.6425, 37.5262], ["Коньково", 55.6318, 37.5193],
    ["Тёплый Стан", 55.6187, 37.5057], ["Ясенево", 55.6061, 37.5334], ["Новоясеневская", 55.6019, 37.5532],
    ["Планерная", 55.8603, 37.4366], ["Сходненская", 55.8504, 37.4398], ["Тушинская", 55.8257, 37.4370],
    ["Щукинская", 55.8094, 37.4645], ["Октябрьское поле", 55.7936, 37.4934], ["Полежаевская", 55.7774, 37.5182],
    ["Беговая", 55.7735, 37.5455], ["Улица 1905 года", 55.7650, 37.5614], ["Баррикадная", 55.7608, 37.5813],
    ["Пушкинская", 55.7656, 37.6043], ["Кузнецкий Мост", 55.7616, 37.6243], ["Пролетарская", 55.7316, 37.6667],
    ["Волгоградский проспект", 55.7254, 37.6853], ["Текстильщики", 55.7092, 37.7322], ["Кузьминки", 55.7055, 37.7656],
    ["Рязанский проспект", 55.7166, 37.7929], ["Выхино", 55.7158, 37.8174], ["Жулебино", 55.6847, 37.8558],
    ["Котельники", 55.6743, 37.8582], ["Алтуфьево", 55.8989, 37.5866], ["Отрадное", 55.8636, 37.6047],
    ["Владыкино", 55.8475, 37.5911], ["Петровско-Разумовская", 55.8366, 37.5755], ["Тимирязевская", 55.8187, 37.5745],
    ["Дмитровская", 55.8079, 37.5815], ["Савёловская", 55.7940, 37.5871], ["Менделеевская", 55.7818, 37.5992],
    ["Цветной бульвар", 55.7716, 37.6205], ["Чеховская", 55.7656, 37.6080], ["Боровицкая", 55.7504, 37.6093],
    ["Полянка", 55.7368, 37.6185], ["Серпуховская", 55.7266, 37.6248], ["Тульская", 55.7087, 37.6223],
    ["Нагатинская", 55.6823, 37.6224], ["Нагорная", 55.6729, 37.6105], ["Севастопольская", 55.6514, 37.5981],
    ["Чертановская", 55.6406, 37.6060], ["Южная", 55.6222, 37.6091], ["Пражская", 55.6116, 37.6026],
    ["Аннино", 55.5835, 37.5970], ["Бульвар Дмитрия Донского", 55.5687, 37.5770], ["Марьина Роща", 55.7936, 37.6162],
    ["Достоевская", 55.7816, 37.6140], ["Трубная", 55.7677, 37.6219], ["Сретенский бульвар", 55.7660, 37.6355],
    ["Чкаловская", 55.7559, 37.6590], ["Римская", 55.7465, 37.6818], ["Крестьянская застава", 55.7323, 37.6654],
    ["Дубровка", 55.7181, 37.6762], ["Кожуховская", 55.7064, 37.6855], ["Печатники", 55.6928, 37.7282],
    ["Волжская", 55.6903, 37.7531], ["Люблино", 55.6765, 37.7618], ["Братиславская", 55.6588, 37.7487],
    ["Марьино", 55.6503, 37.7437], ["Зябликово", 55.6119, 37.7451], ["Новокосино", 55.7451, 37.8641],
    ["Новогиреево", 55.7519, 37.8168], ["Перово", 55.7510, 37.7863], ["Шоссе Энтузиастов", 55.7578, 37.7517],
    ["Авиамоторная", 55.7517, 37.7172], ["Площадь Ильича", 55.7473, 37.6817], ["Марксистская", 55.7408, 37.6563],
    ["Лефортово", 55.7642, 37.7067], ["Раменки", 55.6961, 37.4985], ["Мичуринский проспект", 55.6884, 37.4851],
    ["Говорово", 55.6588, 37.4173], ["Солнцево", 55.6491, 37.3910], ["Каховская", 55.6529, 37.5980],
    ["Деловой центр", 55.7491, 37.5395], ["Бутырская", 55.8131, 37.6026]
].map(([name, lat, lon]) => ({ name, at: [lat, lon] }));

const normStation = s => String(s || "").toLowerCase().replace(/ё/g, "е")
    .replace(/^\s*(м\.|метро|станция|ст\.)\s*/, "").replace(/[«»"'.,]/g, "").replace(/\s+/g, " ").trim();

function metroByName(text) {
    const q = normStation(text);
    if (q.length < 3) return null;
    return METRO.find(m => normStation(m.name) === q)
        || METRO.find(m => normStation(m.name).startsWith(q))
        || null;
}

function nearestStation(at) {
    let best = null;
    METRO.forEach(m => {
        const km = kmBetween(at, m.at);
        if (!best || km < best.km) best = { name: m.name, at: m.at, km };
    });
    return best;
}

// список станций для подсказок в поле «Откуда едет друг»
(function fillMetroList() {
    const dl = document.getElementById("metroList");
    if (!dl) return;
    METRO.slice().sort((a, b) => a.name.localeCompare(b.name, "ru")).forEach(m => {
        const o = document.createElement("option");
        o.value = "м. " + m.name;
        dl.appendChild(o);
    });
})();

// текст → координаты: точка с карты, станция из списка или Яндекс-геокодер
async function resolvePoint(text, fieldId) {
    const picked = fieldId ? pickedAt(fieldId, text) : null;
    if (picked) return picked;
    const st = metroByName(text);
    if (st) return st.at;
    try {
        const ymaps = await loadYmaps();
        const opts = { results: 1, boundedBy: REGION_BOUNDS, strictBounds: true };
        let res = await ymaps.geocode(text, opts);
        let obj = res.geoObjects.get(0);
        if (!obj) {
            res = await ymaps.geocode("Москва, " + text, opts);
            obj = res.geoObjects.get(0);
        }
        return obj ? obj.geometry.getCoordinates() : null;
    } catch (e) {
        console.warn("resolvePoint", e);
        return null;
    }
}

// сколько примерно ехать: рядом — пешком, дальше — метро (как для поездок на сайте)
// станции МЦД/МЦК — подгружаются из OpenStreetMap в браузере и хранятся неделю
let RAIL_EXTRA = [];
let railExtraPromise = null;
function loadRailExtra() {
    if (railExtraPromise) return railExtraPromise;
    railExtraPromise = (async () => {
        try {
            const c = JSON.parse(localStorage.getItem("tv_rail1") || "null");
            if (c && Date.now() - c.t < 7 * 864e5 && c.list.length) return (RAIL_EXTRA = c.list);
        } catch (e) { /* без кэша */ }
        const q = '[out:json][timeout:25];relation["route"~"^(train|light_rail)$"]["network"~"МЦД|МЦК|Московские центральные"](55.0,36.6,56.3,38.6);' +
            'node(r)["name"];out;';
        const one = async url => {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 20000);
            try {
                const res = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q),
                    headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ctrl.signal });
                if (!res.ok) throw new Error("overpass " + res.status);
                const json = await res.json();
                if (!json || !Array.isArray(json.elements) || !json.elements.length) throw new Error("empty");
                return json.elements;
            } finally { clearTimeout(timer); }
        };
        let els;
        try { els = await Promise.any(OVERPASS_URLS.map(one)); } catch (e) { railExtraPromise = null; return RAIL_EXTRA; }
        const list = [];
        els.forEach(el => {
            const t = el.tags || {};
            const okKind = /^(station|halt|stop)$/.test(t.railway || "") || /^(station|stop_position)$/.test(t.public_transport || "");
            if (!okKind || el.lat == null) return;
            const name = String(t.name).replace(/^(платформа|станция|о\.п\.|ост\.? ?п(унк)?т?)\s+/i, "").replace(/\s*\(.*\)$/, "").trim();
            if (!name || /^\d/.test(name)) return;
            const at = [el.lat, el.lon];
            if (list.some(x => x.name === name && kmBetween(x.at, at) < 1)) return;
            const net = /МЦК/.test(t.network || "") ? "МЦК" : "МЦД";
            list.push({ name, at, net });
        });
        RAIL_EXTRA = list;
        try { localStorage.setItem("tv_rail1", JSON.stringify({ t: Date.now(), list })); } catch (e) { /* ок */ }
        return list;
    })();
    return railExtraPromise;
}
setTimeout(() => loadRailExtra(), 4000);   // заранее, чтобы к выбору точки встречи станции уже были

// ближайшая станция: метро из нашего списка + МЦД/МЦК, если уже подгрузились
function nearestMetroPt(pt) {
    let best = { d: Infinity, at: pt };
    METRO.forEach(m => { const at = Array.isArray(m) ? [m[1], m[2]] : m.at, d = kmBetween(pt, at); if (d < best.d) best = { d, at }; });
    RAIL_EXTRA.forEach(m => { const d = kmBetween(pt, m.at); if (d < best.d) best = { d, at: m.at }; });
    return best;
}

function travelMin(from, to) {
    const km = kmBetween(from, to);
    if (km < 1.5) return Math.max(3, Math.round(km * 1.3 / 4.5 * 60));
    const A = nearestMetroPt(from), B = nearestMetroPt(to);
    // до метро: близко — пешком, далеко (как из Сколково) — автобус с ожиданием
    // совсем далеко (Зеленоград, Подмосковье) — обычно электричка: быстрее автобуса
    const reach = d => d < 1.2 ? d * 1.3 / 4.5 * 60 : d < 7 ? 8 + d * 1.4 / 20 * 60 : 15 + d * 1.4 / 40 * 60;
    const mk = kmBetween(A.at, B.at);
    const metro = mk < 0.3 ? 0 : 5 + mk * 1.6 + (mk > 5 ? 5 : 0);   // вход, ожидание, пересадка
    return Math.round(reach(A.d) + metro + reach(B.d));
}

// интересы двоих по отдельности (а не одной кучей)
function twoPeople(p) {
    if (!p || !p.friendSurvey || !currentUser || !currentUser.survey) return null;
    const a = new Set(surveyTags(currentUser.survey));
    const b = new Set(surveyTags(p.friendSurvey));
    return a.size && b.size ? { a, b } : null;
}

function whoFor(place, pair) {
    const t = place.tags || [];
    const ma = t.some(x => pair.a.has(x)), mb = t.some(x => pair.b.has(x));
    return ma && mb ? "both" : ma ? "me" : mb ? "friend" : null;
}

// пока у кого-то нет «своего» места — места по его интересам ценнее
function coverBonus(pl, pair, stops) {
    const w = whoFor(pl, pair);
    if (!w) return 0;
    const ws = stops.map(st => whoFor(st, pair));
    const hasA = ws.some(x => x === "me" || x === "both");
    const hasB = ws.some(x => x === "friend" || x === "both");
    let bonus = 0;
    if (!hasA && (w === "me" || w === "both")) bonus += 1.5;
    if (!hasB && (w === "friend" || w === "both")) bonus += 1.5;
    return bonus;
}

// после подбора (и после GigaChat): у каждого должно быть хотя бы одно место по его интересам
function balanceForTwo(walk, start, stops, pool) {
    const pair = twoPeople(walk.params);
    if (!pair || !stops.length) return;
    const used = new Set(stops.map(s => s.name));
    const fix = side => {
        const ok = s => { const w = whoFor(s, pair); return w === "both" || w === side; };
        if (stops.some(ok)) return;
        const other = side === "me" ? "friend" : "me";
        // меняем бесплатную остановку, которая не единственная «своя» у второго
        const idx = stops.map((s, i) => i).reverse().find(i => {
            const s = stops[i];
            if (s.spend > 0 || s.must) return false;
            const w = whoFor(s, pair);
            if (w === other && stops.filter(x => { const v = whoFor(x, pair); return v === other || v === "both"; }).length < 2) return false;
            return true;
        });
        if (idx === undefined) return;
        const near = stops[idx].at;
        let best = null, bestD = Infinity;
        pool.forEach(pl => {
            if (used.has(pl.name) || isFoodPlace(pl) || (pl.cost || 0) > 0) return;
            if (!ok(pl)) return;
            const d = kmBetween(near, pl.at);
            if (d < bestD && d < 1.2) { best = pl; bestD = d; }
        });
        if (!best) return;
        used.add(best.name);
        stops[idx] = stopFromPlace(best, 0);
    };
    fix("friend");
    fix("me");
    recalcPlan(walk, start, stops);
}

function labelForTwo(p, stops) {
    const pair = twoPeople(p);
    if (!pair) return;
    stops.forEach(s => { s.who = whoFor(s, pair) || undefined; });
}

function whoLabel(who) {
    const p = (currentRouteWalk && currentRouteWalk.params) || {};
    const friend = p.friendUsername ? "@" + p.friendUsername : "друга";
    return who === "both" ? "вам обоим" : who === "me" ? "для тебя" : who === "friend" ? "для " + friend : "";
}

// ---------- точка посередине ----------
const walkMinutes = (a, b) => Math.max(3, Math.round(kmBetween(a, b) * 1.3 / 4.5 * 60));

// станции метро, куда обоим ехать примерно одинаково
function metroMeetCandidatesOld(a, b, likesA, likesB) {
    const list = TRIP_SPOTS.map(spot => {
        const ta = travelMin(a, spot.at), tb = travelMin(b, spot.at);
        const both = spot.tags.filter(t => likesA.has(t) && likesB.has(t)).length;
        const one = spot.tags.filter(t => likesA.has(t) !== likesB.has(t)).length;
        const score = Math.max(ta, tb) + 0.5 * Math.abs(ta - tb) - 2 * Math.min(both, 2) - 0.6 * Math.min(one, 2);
        return { station: "м. " + spot.station, at: spot.at, about: spot.about, me: ta, friend: tb, score, walk: false };
    });
    const fair = list.filter(x => Math.abs(x.me - x.friend) <= 10);
    return (fair.length >= 3 ? fair : list).sort((x, y) => x.score - y.score);
}

// живут рядом: место посередине пешком — сквер, парк, кафе, улица
async function walkMeetCandidates(a, b, likesA, likesB) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const half = kmBetween(a, b) / 2;
    const radius = Math.min(1.2, Math.max(0.5, half * 0.6));
    let near = PLACES.filter(pl => kmBetween(pl.at, mid) <= radius);
    try {
        const osm = await fetchNearbyPlaces(mid, radius);
        if (osm) near = near.concat(osm.filter(n => !near.some(pl => kmBetween(pl.at, n.at) < 0.15)));
    } catch (e) { /* без OpenStreetMap — только наши места */ }
    const good = ["park", "water", "walkstreet", "viewpoint", "cafe", "attraction"];
    const list = near.filter(pl => pl.name && (good.includes(pl.kind) || (pl.tags || []).includes("nature") || isFoodPlace(pl)))
        .map(pl => {
            const ta = walkMinutes(a, pl.at), tb = walkMinutes(b, pl.at);
            const t = pl.tags || [];
            const both = t.filter(x => likesA.has(x) && likesB.has(x)).length;
            const one = t.filter(x => likesA.has(x) !== likesB.has(x)).length;
            const kindBonus = pl.kind === "park" || pl.kind === "water" ? 1.5 : 0;
            const score = Math.max(ta, tb) + 0.7 * Math.abs(ta - tb) - 2 * Math.min(both, 2) - 0.6 * Math.min(one, 2) - kindBonus;
            return { station: pl.name, at: pl.at, about: pl.note || "", me: ta, friend: tb, score, walk: true };
        })
        .filter(x => Math.abs(x.me - x.friend) <= 8);
    const seen = new Set();
    const out = list.sort((x, y) => x.score - y.score).filter(x => !seen.has(x.station) && seen.add(x.station));
    if (!out.length) {
        const t = walkMinutes(a, mid);
        out.push({ station: "Точка посередине", at: mid, about: "Ровно между вами. Место отметим на карте", me: t, friend: walkMinutes(b, mid), score: t, walk: true });
    }
    return out;
}

// v34.2: раньше время до станции считали по прямой (≈ 2 мин на км) — это почти как на машине.
// Теперь спрашиваем Яндекс Карты, сколько ехать на метро/автобусе, и по этому времени выбираем станцию.
async function transitMin(ymaps, from, to) {
    try {
        const model = new ymaps.multiRouter.MultiRouteModel([from, to], { routingMode: "masstransit" });
        await Promise.race([
            new Promise((res, rej) => {
                model.events.add("requestsuccess", res);
                model.events.add("requestfail", () => rej(new Error("requestfail")));
            }),
            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 12000))
        ]);
        const r = (model.getRoutes() || [])[0];
        const v = r && (r.properties.get("duration") || {}).value;
        return v ? Math.max(1, Math.round(v / 60)) : null;
    } catch (e) {
        console.warn("Яндекс: время на транспорте не пришло", e && e.message);
        return null;
    }
}

// все места, где можно встретиться: интересные места в центре + все станции метро + МЦД/МЦК
function allMeetSpots() {
    const out = TRIP_SPOTS.map(s => ({ label: "м. " + s.station, at: s.at, tags: s.tags, about: s.about, plain: false }));
    const add = (label, at, about) => { if (!out.some(x => kmBetween(x.at, at) < 0.4)) out.push({ label, at, tags: [], about, plain: true }); };
    METRO.forEach(m => add("м. " + m.name, m.at, "станция метро"));
    RAIL_EXTRA.forEach(m => add(m.name + " (" + m.net + ")", m.at, m.net === "МЦК" ? "станция МЦК" : "станция МЦД"));
    return out;
}

// станции, куда обоим ехать примерно одинаково (v34.2: из всех станций, а не только из центра)
function metroMeetCandidates(a, b, likesA, likesB) {
    const list = allMeetSpots().map(spot => {
        const ta = travelMin(a, spot.at), tb = travelMin(b, spot.at);
        const both = spot.tags.filter(t => likesA.has(t) && likesB.has(t)).length;
        const one = spot.tags.filter(t => likesA.has(t) !== likesB.has(t)).length;
        // интересные места чуть ценнее обычной станции — там есть где гулять
        const score = Math.max(ta, tb) + 0.5 * Math.abs(ta - tb) - 2 * Math.min(both, 2) - 0.6 * Math.min(one, 2) + (spot.plain ? 6 : 0);
        return { station: spot.label, at: spot.at, about: spot.about, me: ta, friend: tb, score, walk: false };
    });
    const fair = list.filter(x => Math.abs(x.me - x.friend) <= 10);
    const sorted = (fair.length >= 3 ? fair : list).sort((x, y) => x.score - y.score);
    // разные варианты: не предлагаем три соседние станции
    const out = [];
    for (const x of sorted) {
        if (out.every(y => kmBetween(x.at, y.at) > 1.5)) out.push(x);
        if (out.length >= 8) break;
    }
    return out;
}

async function meetCandidates(a, b, likesA, likesB) {
    const km = kmBetween(a, b);
    if (km <= 3) return meetCandidatesRough(a, b, likesA, likesB);          // рядом — пешком, как раньше
    await Promise.race([loadRailExtra(), new Promise(r => setTimeout(r, 6000))]);   // станции МЦД, если ещё не пришли
    let ymaps = null;
    try { ymaps = await loadYmaps(); } catch (e) { /* без Яндекса — по прямой */ }
    if (!ymaps || !ymaps.multiRouter) return meetCandidatesRough(a, b, likesA, likesB);
    // берём 6 лучших станций по прикидке и уточняем время у Яндекса для обоих
    const rough = metroMeetCandidates(a, b, likesA, likesB).slice(0, 6);
    // по 2 запроса за раз: если отправить все 12 сразу, Яндекс на телефоне часто не успевает ответить
    const jobs = [];
    rough.forEach(x => { jobs.push([a, x.at]); jobs.push([b, x.at]); });
    const res = new Array(jobs.length).fill(null);
    let next = 0;
    await Promise.all([0, 1].map(async () => {
        while (next < jobs.length) { const k = next++; res[k] = await transitMin(ymaps, jobs[k][0], jobs[k][1]); }
    }));
    const real = rough.map((x, n) => {
        const ta = res[2 * n], tb = res[2 * n + 1];
        if (ta == null && tb == null) return x;
        const me = ta != null ? ta : x.me, friend = tb != null ? tb : x.friend;
        const bonus = x.score - (Math.max(x.me, x.friend) + 0.5 * Math.abs(x.me - x.friend));   // интересы — как было
        return { ...x, me, friend, real: true, score: Math.max(me, friend) + 0.5 * Math.abs(me - friend) + bonus };
    });
    const metro = real.sort((x, y) => x.score - y.score);
    const walk = km <= 5 ? (await walkMeetCandidates(a, b, likesA, likesB)).filter(x => Math.max(x.me, x.friend) <= 30) : [];
    if (!walk.length) return metro.slice(0, 3);
    return walk.map(x => ({ ...x, score: x.score - 4 })).concat(metro).sort((x, y) => x.score - y.score).slice(0, 3);
}

// рядом (до 3 км) — пешком, далеко (больше 5 км) — метро, между — и то и другое
async function meetCandidatesRough(a, b, likesA, likesB) {
    const km = kmBetween(a, b);
    const metro = km > 3 ? metroMeetCandidates(a, b, likesA, likesB) : [];
    // пешком — только если идти не дольше 30 минут; при прочих равных пешком лучше (без метро и 75 ₽)
    const walk = km <= 5 ? (await walkMeetCandidates(a, b, likesA, likesB)).filter(x => Math.max(x.me, x.friend) <= 30) : [];
    if (!walk.length) return metro.slice(0, 3);
    if (!metro.length) return walk.slice(0, 3);
    return walk.map(x => ({ ...x, score: x.score - 4 })).concat(metro).sort((x, y) => x.score - y.score).slice(0, 3);
}

function friendSurveyNow() {
    const d = walkDraft;
    if (!d || d.company !== "person") return null;
    return d.personMode === "survey" ? d.friendSurvey : d.personMode === "nick" ? d.nickSurvey : null;
}

function canFriendPickSelf() {
    const d = walkDraft;
    return !!d && d.company === "person" && d.personMode === "nick" && !!d.friendUsername && isFriend(d.friendUsername);
}

function updateMeetBlocks() {
    const d = walkDraft;
    if (!d) return;
    const person = d.company === "person" && !!d.personMode;
    const middle = person && d.meetMode === "middle";
    if (!canFriendPickSelf() && d.friendFromMode === "self") d.friendFromMode = "me";
    const self = middle && d.friendFromMode === "self";
    const set = (id, hidden) => { const el = document.getElementById(id); if (el) el.hidden = hidden; };
    set("meetBlock", !person);
    set("middleBox", !middle);
    set("friendSelfChip", !canFriendPickSelf());
    set("friendFromRow", self);
    set("friendFromPick", self);
    set("meetCard", !middle);
    set("meetFind", self);
    set("meetOptions", self);
    set("meetWhen", !self);
    const fname = d.friendUsername ? "@" + d.friendUsername : "Друг";
    const selfHint = document.getElementById("meetSelfHint");
    if (selfHint) {
        selfHint.hidden = !self;
        selfHint.textContent = fname + " получит приглашение, выберет свою станцию, и мы найдём точку посередине. Маршрут увидите оба.";
    }
    const title = document.getElementById("startTitle");
    if (title) title.textContent = middle ? "Откуда едешь ты?" : "Откуда начинаем?";
    const sub = document.getElementById("startSub");
    if (sub) sub.textContent = middle
        ? "Можно станцию метро или дом: адрес видишь только ты, другу покажем только станцию встречи."
        : "Станция метро, адрес, известное место — или отметь точку на карте.";
    const btn = document.getElementById("builderBtn");
    if (btn && !btn.disabled) btn.textContent = self ? "Позвать " + fname + " →" : "Готово ✓";
    document.querySelectorAll('[data-field="meetMode"], [data-field="friendFromMode"]').forEach(g => {
        g.querySelectorAll(".chip").forEach(c => c.classList.toggle("selected", d[g.dataset.field] === c.dataset.value));
    });
}

function renderMeetOptions() {
    const box = document.getElementById("meetOptions");
    box.innerHTML = "";
    const d = walkDraft;
    const fname = d.friendUsername ? "@" + d.friendUsername : "другу";
    (d.meetOptions || []).forEach(opt => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip opt meet-opt" + (d.meet && d.meet.station === opt.station ? " selected" : "");
        b.innerHTML = '<span class="opt-title"></span><span class="meet-times"></span><span class="opt-desc"></span>';
        b.querySelector(".opt-title").textContent = opt.station;
        b.querySelector(".meet-times").textContent = (opt.walk ? "пешком: " : opt.real ? "на транспорте: " : "") + "тебе ≈ " + opt.me + " мин · " + fname + " ≈ " + opt.friend + " мин";
        b.querySelector(".opt-desc").textContent = opt.about;
        b.addEventListener("click", () => { d.meet = opt; renderMeetOptions(); updateSummaries(); });
        box.appendChild(b);
    });
}

async function findMeetPoints() {
    const d = walkDraft;
    const myText = document.getElementById("builderStart").value.trim();
    const frText = document.getElementById("friendFrom").value.trim();
    hideMsg("meetMsg");
    if (!myText) return showMsg("meetMsg", "Сначала напиши, откуда едешь ты (вопрос 05).");
    if (!frText) return showMsg("meetMsg", "Напиши станцию, откуда едет друг.");
    setLoading("meetFind", true, "Ищем…");
    try {
        const [a, b] = await Promise.all([resolvePoint(myText, "builderStart"), resolvePoint(frText, "friendFrom")]);
        if (!a) return showMsg("meetMsg", "Не нашли «" + myText + "». Напиши станцию метро или выбери точку на карте.");
        if (!b) return showMsg("meetMsg", "Не нашли «" + frText + "». Выбери станцию из подсказок, напиши улицу или отметь точку на карте.");
        const likesA = new Set(surveyTags(currentUser && currentUser.survey));
        const likesB = new Set(surveyTags(friendSurveyNow()));
        d.meetOptions = (await meetCandidates(a, b, likesA, likesB)).map(o => ({ ...o, friendFrom: frText }));
        d.meet = d.meetOptions[0] || null;
        renderMeetOptions();
    } finally {
        setLoading("meetFind", false);
        updateSummaries();
    }
}

// поля «когда»: день + время
function whenFields(prefix) {
    const days = [];
    const now = new Date();
    for (let i = 0; i < 8; i++) {
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        const label = i === 0 ? "Сегодня" : i === 1 ? "Завтра"
            : dt.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" });
        days.push('<option value="' + i + '"' + (i === 1 ? " selected" : "") + ">" + label + "</option>");
    }
    return '<div class="when-row"><select id="' + prefix + 'Day" aria-label="День">' + days.join("") + '</select>' +
        '<input type="time" id="' + prefix + 'Time" value="15:00" step="900" aria-label="Время"></div>';
}

function readWhen(prefix) {
    const day = Number(document.getElementById(prefix + "Day").value) || 0;
    const [h, m] = (document.getElementById(prefix + "Time").value || "15:00").split(":").map(Number);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h || 0, m || 0).toISOString();
}

function fmtWhen(iso) {
    const dt = new Date(iso);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - today) / 86400000);
    const day = diff === 0 ? "сегодня" : diff === 1 ? "завтра"
        : dt.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" });
    return day + ", " + dt.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function inviteParams(p) {
    return {
        time: p.time, budget: p.budget, pace: p.pace, events: p.events || "no",
        middle: !!p.meet || !!p.middle,
        walk: !!(p.meet && p.meet.walk)
    };
}

// места прогулки без точки старта; «для кого» — с точки зрения того, кто зовёт
function publicRoute(stationAt, stops, flip) {
    const swap = { me: "friend", friend: "me", both: "both" };
    return {
        v: 1, start: stationAt,
        stops: stops.map(s => ({
            name: s.name, at: s.at, note: s.note || "", kind: s.kind || null, tags: s.tags || [], cost: s.cost || 0,
            food: !!s.food, dwell: s.dwell, spend: s.spend || 0, todo: s.todo || "", why: s.why || "",
            who: s.who ? (flip ? swap[s.who] : s.who) : undefined
        })),
        plan: stops.plan || null
    };
}

// «Друг укажет сам»: маршрут не строим, сразу зовём
async function sendSelfInvite(startText) {
    const d = walkDraft;
    setLoading("builderBtn", true, "Отправляем…");
    try {
        const a = await resolvePoint(startText, "builderStart");
        if (!a) return builderError("Не нашли «" + startText + "». Напиши станцию метро или выбери точку на карте.");
        const st = nearestStation(a);
        await auth.sendInvite({
            to: d.friendUsername, meetAt: readWhen("meetWhen"),
            station: null, stationAt: null,
            // примерно, с точностью ~400 м: чтобы найти середину пешком, но не показывать дом
            fromHint: { station: "м. " + st.name, at: [Math.round(a[0] / 0.004) * 0.004, Math.round(a[1] / 0.006) * 0.006], min: 0 },
            minutes: null,
            params: { time: Number(d.time), budget: d.budget, pace: d.pace, events: d.events || "no", middle: true },
            route: null
        });
        await loadInvites(true);
        go("home");
        toast("Приглашение отправлено @" + d.friendUsername + " ✓");
    } catch (err) {
        builderError(humanError(err));
    } finally {
        setLoading("builderBtn", false);
        updateMeetBlocks();
    }
}

// ---------- карточка «Позвать на прогулку» под маршрутом ----------
function renderInviteCard(walk, start, stops) {
    const card = document.getElementById("inviteCard");
    const p = (walk && walk.params) || {};
    card.hidden = true;
    card.innerHTML = "";
    if (!p.friendUsername || p.fromInvite || !stops || !stops.length || !isFriend(p.friendUsername)) return;
    const name = "@" + p.friendUsername;
    card.hidden = false;
    const sentId = p.inviteId || sentInvites()[walk.id];
    const sent = (invitesCache || []).find(i => i.id === sentId);
    if (sentId) {
        card.innerHTML = '<div class="profile-title">Приглашение</div><p class="invite-line"></p>';
        card.querySelector(".invite-line").textContent = sent ? inviteStatusText(sent) : "Приглашение отправлено " + name + " ✓";
        return;
    }
    const near = nearestStation(start);
    const station = p.meet ? { name: p.meet.station, at: p.meet.at } : { name: "м. " + near.name, at: near.at };
    card.innerHTML =
        '<div class="profile-title">Позвать ' + escapeText(name) + '</div>' +
        '<p class="invite-line"></p>' +
        '<div class="block-hint">Когда встречаемся?</div>' + whenFields("invWhen") +
        '<div class="row" style="margin-top:14px"><button type="button" class="btn-primary" id="inviteSendBtn">Отправить приглашение</button></div>' +
        '<div class="form-msg" id="inviteMsg"></div>';
    card.querySelector(".invite-line").textContent = p.meet
        ? "Встречаетесь посередине: «" + p.meet.station + "». " + name + " увидит маршрут, станцию и время, а твой адрес нет."
        : "Встречаетесь у «" + station.name + "», рядом со стартом. " + name + " увидит маршрут, станцию и время, а твой адрес нет.";
    card.querySelector("#inviteSendBtn").addEventListener("click", async () => {
        setLoading("inviteSendBtn", true, "Отправляем…");
        try {
            const id = await auth.sendInvite({
                to: p.friendUsername, meetAt: readWhen("invWhen"),
                station: station.name, stationAt: station.at, fromHint: null,
                minutes: p.meet ? { from: p.meet.me, to: p.meet.friend } : null,
                params: inviteParams(p),
                route: publicRoute(station.at, stops, false)
            });
            const map = sentInvites();
            map[walk.id] = id;
            store.set("tv_sent_invites", map);
            await loadInvites(true);
            renderInviteCard(walk, start, stops);
            toast("Приглашение отправлено " + name + " ✓");
        } catch (err) {
            setLoading("inviteSendBtn", false);
            showMsg("inviteMsg", humanError(err));
        }
    });
}

// какие прогулки я уже отправил(а) другу: { id прогулки: id приглашения } (только в этом браузере)
function sentInvites() {
    return store.get("tv_sent_invites") || {};
}

function escapeText(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toast(text) {
    let el = document.getElementById("tvToast");
    if (!el) {
        el = document.createElement("div");
        el.id = "tvToast";
        el.className = "tv-toast";
        el.setAttribute("role", "status");
        document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 3500);
}

