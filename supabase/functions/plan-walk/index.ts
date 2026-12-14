// =============================================================
// ТочкаВстречи — серверная функция «plan-walk» (Supabase Edge Function), v38 (+погода), v36:
// пускает только вошедших (до 20 подборов в час), для двоих просит места под обоих
//
// 1. Собирает свежие места рядом с точкой старта:
//    data.mos.ru (кафе и рестораны Москвы), KudaGo (места и события),
//    OpenStreetMap (парки, музеи, арт и т.д.)
// 2. Просит GigaChat выбрать из них прогулку под интересы человека.
// 3. Возвращает сайту места + выбор нейросети.
//
// Секреты (Supabase → Edge Functions → Secrets):
//   MOS_KEY       — ключ API data.mos.ru
//   GIGACHAT_KEY  — Authorization Key из кабинета GigaChat
//   RU_CA         — (необязательно) корневой сертификат Минцифры, текст .crt
// =============================================================

// сайт и apk открывают https://marydrozd.github.io/…, поэтому другим сайтам доступ не нужен
const ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "https://marydrozd.github.io";
const CORS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
};

// пользователю — короткий код, подробности — в логи функции (расшифровка кодов у владельца)
function fail(errors: string[], code: string, detail: unknown) {
    console.log(code, String((detail as Error)?.message ?? detail));
    if (!errors.includes(code)) errors.push(code);
}
const UA = "TochkaVstrechi/1.0 (school project; tochka.vashei.vstrechi@gmail.com)";

type Place = {
    id: string; name: string; at: [number, number]; kind: string; note: string;
    tags: string[]; cost: number; food?: boolean; source: string; when?: string;
};

// ---------- полезное ----------
function km(a: [number, number], b: [number, number]) {
    const R = 6371, r = Math.PI / 180;
    const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
    let t: number | undefined;
    const timeout = new Promise<T>((_, rej) => { t = setTimeout(() => rej(new Error(label + ": timeout")), ms); });
    try { return await Promise.race([p, timeout]); } finally { clearTimeout(t); }
}

// ---------- OpenStreetMap ----------
// арены, стадионы и концертные залы — не места для прогулки (концерт в тот же день всё равно не купить)
const BIG_VENUE = /арен[аы]|arena|стадион|stadium|концертн|concert|дворец спорта|спорткомплекс|крокус|crocus|холл(\s|$)|\bhall\b/i;

function osmKind(t: Record<string, string>) {
    // реки и каналы — не «посидеть у воды»; арт-объекты не берём совсем: вместо них парки
    if (t.natural === "water" && /^(river|canal|stream|ditch|wastewater|reservoir)$/.test(t.water || "")) return null;
    if (t.tourism === "artwork") return null;
    if (BIG_VENUE.test(t.name || "") || t.amenity === "concert_hall" || t.leisure === "stadium") return null;
    if (t.natural === "water") return { kind: "water", note: "Пруд / озеро", tags: ["nature", "photo", "quiet", "cozy"], cost: 0 };
    if (t.highway === "pedestrian") return { kind: "walkstreet", note: "Пешеходная улица", tags: ["photo", "cozy", "active", "music"], cost: 0 };
    if (t.leisure === "park" || t.leisure === "garden") return { kind: "park", note: "Парк", tags: ["nature", "photo", "cozy"], cost: 0 };
    if (t.tourism === "museum") return { kind: "museum", note: "Музей", tags: ["museums", "arthouse"], cost: 400 };
    if (t.tourism === "gallery" || t.amenity === "arts_centre") return { kind: "gallery", note: "Галерея", tags: ["museums", "arthouse", "street-art"], cost: 0 };
    if (t.tourism === "viewpoint") return { kind: "viewpoint", note: "Смотровая площадка", tags: ["photo", "nature"], cost: 0 };
    if (t.tourism === "attraction") return { kind: "attraction", note: "Достопримечательность", tags: ["photo", "architecture"], cost: 0 };
    if (/^(monument|memorial)$/.test(t.historic || "")) return null;       // памятники подросткам неинтересны
    if (/^(church|monastery)$/.test(t.historic || "")) return { kind: "church", note: "Красивый храм", tags: ["architecture", "dark"], cost: 0 };
    if (t.historic) return { kind: "historic", note: "Старая усадьба", tags: ["architecture", "classic", "atmo"], cost: 0 };
    if (t.amenity === "library") return null;      // обычные районные библиотеки не берём, атмосферные приходят списком с сайта
    if (t.amenity === "theatre") return { kind: "theatre", note: "Театр", tags: ["pop-culture", "architecture"], cost: 0 };
    if (t.amenity === "cafe") return { kind: "cafe", note: "Кофейня", tags: ["food", "cozy"], cost: 350, food: true };
    if (t.amenity === "fast_food") return { kind: "fast_food", note: "Фастфуд", tags: ["food", "active"], cost: 400, food: true };
    if (t.amenity === "restaurant") return { kind: "restaurant", note: "Ресторан", tags: ["food"], cost: 1200, food: true };
    if (t.shop === "mall") return { kind: "mall", note: "Торговый центр", tags: ["crowded", "noisy"], cost: 0 };
    return null;
}

async function fromOSM(start: [number, number], r: number): Promise<Place[]> {
    const dLat = r / 111, dLon = r / (111 * Math.cos(start[0] * Math.PI / 180));
    const f = (x: number) => x.toFixed(5);
    const bb = `(${f(start[0] - dLat)},${f(start[1] - dLon)},${f(start[0] + dLat)},${f(start[1] + dLon)})`;
    const q = `[out:json][timeout:20][maxsize:67108864];(
        nw["leisure"~"^(park|garden)$"]["name"]${bb};
        nw["tourism"~"^(museum|gallery|viewpoint|attraction)$"]["name"]${bb};
        nwr["natural"="water"]["name"]${bb};
        way["highway"="pedestrian"]["name"]${bb};
        nw["historic"~"^(monument|memorial|castle|manor|church|monastery)$"]["name"]${bb};
        nw["amenity"~"^(cafe|fast_food|restaurant)$"]["name"](newer:"2022-01-01T00:00:00Z")${bb};
        nw["amenity"~"^(library|theatre|arts_centre)$"]["name"]${bb};
        nw["shop"="mall"]["name"]${bb};
    );out center qt 300;`;
    const urls = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.private.coffee/api/interpreter",
        "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    ];
    const json: any = await Promise.any(urls.map(async (u) => {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 20_000);
        try {
            const res = await fetch(u, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA, "Accept": "application/json" },
                body: "data=" + encodeURIComponent(q),
                signal: ctrl.signal,
            });
            if (!res.ok) throw new Error(new URL(u).host + " " + res.status);
            return await res.json();
        } finally {
            clearTimeout(t);
        }
    })).catch((e: any) => {
        throw new Error((e?.errors || []).map((x: any) => x?.message || String(x)).join("; ") || String(e));
    });
    const out: Place[] = [];
    for (const el of json.elements || []) {
        const t = el.tags || {};
        const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
        const k = osmKind(t);
        if (!k || lat == null || !t.name) continue;
        out.push({ id: "o" + el.id, name: t.name, at: [lat, lon], source: "osm", ...k });
    }
    return out;
}

// ---------- data.mos.ru: общепит Москвы ----------
const mosCache = new Map<string, { t: number; places: Place[] }>();
async function fromMos(start: [number, number], r: number): Promise<Place[]> {
    const ck = start[0].toFixed(2) + "," + start[1].toFixed(2) + "," + r.toFixed(1);
    const hit = mosCache.get(ck);
    if (hit && Date.now() - hit.t < 6 * 3600_000) return hit.places;     // кэш на 6 часов
    const places = await fromMosRaw(start, r);
    mosCache.set(ck, { t: Date.now(), places });
    return places;
}
async function fromMosRaw(start: [number, number], r: number): Promise<Place[]> {
    const key = Deno.env.get("MOS_KEY");
    if (!key) throw new Error("MOS_KEY не задан");
    const dLat = r / 111, dLon = r / (111 * Math.cos(start[0] * Math.PI / 180));
    const bbox = [start[1] - dLon, start[0] - dLat, start[1] + dLon, start[0] + dLat].map(x => x.toFixed(5)).join(",");
    const url = `https://apidata.mos.ru/v1/datasets/1903/features?api_key=${encodeURIComponent(key)}&bbox=${bbox}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12_000);
    let res: Response;
    try {
        res = await fetch(url + "&$top=300", { headers: { "User-Agent": UA }, signal: ctrl.signal });
    } finally {
        clearTimeout(t);
    }
    if (!res.ok) throw new Error("mos " + res.status);
    const geo: any = await res.json();
    const out: Place[] = [];
    for (const f of geo.features || []) {
        const a = f.properties?.Attributes || f.properties || {};
        const c = f.geometry?.coordinates;
        if (!a.Name || !Array.isArray(c)) continue;
        const type = String(a.TypeObject || "").toLowerCase();
        let kind = "cafe", note = "Кафе", cost = 400;
        if (type.includes("ресторан")) { kind = "restaurant"; note = "Ресторан"; cost = 1300; }
        else if (type.includes("быстрого") || type.includes("закусочн")) { kind = "fast_food"; note = "Фастфуд"; cost = 400; }
        else if (type.includes("бар")) continue;                    // бары — не для школьников
        else if (type.includes("столов") || type.includes("буфет")) continue;
        else if (type.includes("кафетерий") || type.includes("кофе")) { kind = "cafe"; note = "Кофейня"; cost = 350; }
        out.push({
            id: "m" + (a.global_id || a.ID || out.length), name: String(a.Name).replace(/^(кафе|ресторан)\s+/i, ""),
            at: [c[1], c[0]], kind, note, tags: ["food", "cozy"], cost, food: true, source: "mos",
        });
    }
    return out;
}

// ---------- KudaGo: места и события ----------
function kudagoKind(cats: string[]) {
    const has = (...xs: string[]) => xs.some(x => cats.includes(x));
    if (has("park")) return { kind: "park", note: "Парк", tags: ["nature", "photo"], cost: 0 };
    if (has("museums")) return { kind: "museum", note: "Музей", tags: ["museums"], cost: 400 };
    if (has("art-space", "art-centers", "galleries")) return { kind: "gallery", note: "Арт-пространство", tags: ["arthouse", "street-art", "museums"], cost: 0 };
    if (has("photo-places", "sights", "attractions")) return { kind: "attraction", note: "Интересное место", tags: ["photo", "architecture"], cost: 0 };
    if (has("library")) return null;
    if (has("cafe", "coffee", "anticafe")) return { kind: "cafe", note: "Кофейня", tags: ["food", "cozy"], cost: 350, food: true };
    if (has("restaurants")) return { kind: "restaurant", note: "Ресторан", tags: ["food"], cost: 1300, food: true };
    if (has("shops")) return { kind: "mall", note: "Магазин", tags: ["crowded"], cost: 0 };
    return null;
}

async function fromKudaGo(start: [number, number], r: number, minutes: number, withEvents: boolean): Promise<Place[]> {
    const base = "https://kudago.com/public-api/v1.4";
    const radius = Math.round(r * 1000);
    const out: Place[] = [];
    const placesUrl = `${base}/places/?lang=ru&location=msk&lat=${start[0]}&lon=${start[1]}&radius=${radius}` +
        `&fields=id,title,short_title,coords,categories,is_closed&page_size=100`;
    const res = await fetch(placesUrl, { headers: { "User-Agent": UA } });
    if (res.ok) {
        const j: any = await res.json();
        for (const p of j.results || []) {
            if (p.is_closed || !p.coords || BIG_VENUE.test(p.title || "")) continue;
            const k = kudagoKind(p.categories || []);
            if (!k) continue;
            out.push({ id: "k" + p.id, name: p.short_title || p.title, at: [p.coords.lat, p.coords.lon], source: "kudago", ...k });
        }
    }
    if (withEvents) {
        const now = Math.floor(Date.now() / 1000);
        const evUrl = `${base}/events/?lang=ru&location=msk&lat=${start[0]}&lon=${start[1]}&radius=${radius}` +
            `&actual_since=${now}&actual_until=${now + minutes * 60}&fields=id,title,place,dates,price,is_free` +
            `&expand=place&page_size=30`;
        const er = await fetch(evUrl, { headers: { "User-Agent": UA } });
        if (er.ok) {
            const j: any = await er.json();
            for (const e of j.results || []) {
                const pl = e.place;
                if (!pl?.coords) continue;
                const price = e.is_free ? 0 : (parseInt(String(e.price || "").replace(/\D+/g, " ").trim().split(" ")[0]) || 500);
                out.push({
                    id: "e" + e.id, name: String(e.title).replace(/^./, (c: string) => c.toUpperCase()),
                    at: [pl.coords.lat, pl.coords.lon], kind: "event", note: "Событие: " + (pl.title || ""),
                    tags: ["arthouse", "pop-culture"], cost: price, source: "kudago",
                });
            }
        }
    }
    return out;
}

// ---------- GigaChat ----------
let gcToken: { value: string; until: number } | null = null;

let ruClientCache: any = null;
function ruClient(): any {
    let pem = Deno.env.get("RU_CA");
    if (!pem) throw new Error("нужен секрет RU_CA (сертификат Минцифры) — без него Сбер не пускает");
    if (ruClientCache) return ruClientCache;
    pem = pem.replace(/\\n/g, "\n").trim();
    if (!pem.includes("BEGIN CERTIFICATE")) throw new Error("RU_CA вставлен не целиком: нет строки BEGIN CERTIFICATE");
    // @ts-ignore: расширение Deno
    if (typeof Deno.createHttpClient !== "function") throw new Error("на сервере нет Deno.createHttpClient — нужен другой способ");
    // @ts-ignore
    ruClientCache = Deno.createHttpClient({ caCerts: [pem] });
    return ruClientCache;
}

async function gcFetch(url: string, init: RequestInit) {
    const client = ruClient();
    // @ts-ignore: client — расширение Deno
    return await fetch(url, client ? { ...init, client } : init);
}

async function gigachatToken(): Promise<string> {
    if (gcToken && gcToken.until > Date.now() + 60_000) return gcToken.value;
    const key = Deno.env.get("GIGACHAT_KEY");
    if (!key) throw new Error("GIGACHAT_KEY не задан");
    const res = await gcFetch("https://ngw.devices.sberbank.ru:9443/api/v2/oauth", {
        method: "POST",
        headers: {
            "Authorization": "Basic " + key.trim(),
            "RqUID": crypto.randomUUID(),
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        },
        body: "scope=GIGACHAT_API_PERS",
    });
    if (!res.ok) throw new Error("gigachat oauth " + res.status + " " + (await res.text()).slice(0, 200));
    const j: any = await res.json();
    gcToken = { value: j.access_token, until: Number(j.expires_at) || Date.now() + 25 * 60_000 };
    return gcToken.value;
}

const SYSTEM_PROMPT = `Ты — помощник сервиса «ТочкаВстречи». Ты составляешь пешие прогулки по Москве и области.

ГЛАВНОЕ ПРАВИЛО: выбирай места ТОЛЬКО из списка КАНДИДАТЫ и указывай их id.
Никогда не придумывай места, адреса, события или цены.

Правила:
1. Сколько остановок: 30 мин — 1–2; 1 ч — 2–3; 2 ч — 3–4; 3 ч — 4–5; 4+ ч — 5–6.
2. Первая остановка — не дальше 1,5 км от старта, каждая следующая — не дальше 1,5 км от предыдущей, без возвратов назад.
3. Бюджет: если он больше 0 — обязательно включи места, где его можно потратить (кафе, ресторан, музей, событие, ТЦ). Бюджет 0 — только бесплатные места.
4. Мероприятия: yes — ровно одно событие (тип event); maybe — событие только если оно рядом; no — без событий.
5. Еда: не больше одного места с едой, лучше в середине прогулки.
   Кофейня (cafe) — это КОРОТКАЯ остановка: взять кофе и идти дальше (около 10 минут), а не цель прогулки.
   Не ставь кофейню первой остановкой и не ставь её, если прогулка короче 1 часа и человек не просил еду.
6. Учитывай, что человек НЕ ЛЮБИТ: crowds — без толп (тег crowded), noise — без шума (noisy), walking — меньше ходьбы.
7. Основа прогулки — места, где ГУЛЯЮТ: парки, пруды и озёра, набережные, бульвары и пешеходные улицы. Ставь их в первую очередь.
   Атмосферные места (тег atmo: старые переулки, уютные дворики, старые красивые библиотеки, усадьбы) — очень хорошо, ставь их охотно.
   Арт-объекты (статуи, скульптуры, инсталляции) НЕ ставь никогда — вместо них парк или сквер, где можно посидеть на лавочке.
   Музей (museum) или галерея (gallery) — максимум ОДНО на всю прогулку и только если в интересах есть museums.
   Интересы arthouse и strange-place — это необычные места, а не музеи. Интерес «events» — тоже не про музеи.
   Если в интересах есть quiet — больше тихих парков, скверов и прудов, обходи места с тегами crowded и noisy.
   Кофейни и атмосферные места (тег atmo, старые дворы и усадьбы) при этом тоже подходят. Не уводи далеко от старта ради тишины.
   Храм (church) — только если в интересах есть dark (атмосферное, готика), и не больше одного.
   Лучше 3 хорошие остановки, чем 5, из которых половина — таблички и случайные достопримечательности.
8. Прогулка должна быть ПРОГУЛКОЙ: суммарно пройти пешком примерно столько, сколько указано в строке «ПРОЙТИ».
   Не выбирай все места в 300 метрах от старта — расставь их по маршруту.
9. Чередуй типы: не ставь подряд два музея или два одинаковых места.
10. Если гуляют вдвоём — хотя бы одно место под интересы каждого.
11. Если есть строка «НЕДАВНО БЫЛ» — эти места не бери, придумай новую прогулку: человек не должен ходить одним и тем же маршрутом.
12. Интерес music — это НЕ концерты, арены и концертные залы. Это пешеходные улицы, бульвары и парки, где часто играют уличные музыканты.
   В «why» не обещай, что музыкант точно будет: пиши «здесь часто играют уличные музыканты», а не «послушаешь музыкантов».
13. Строка «ПОГОДА» (v38) — учитывай её обязательно. Мороз: на улице не больше 20 минут подряд, потом тёплое место
   (кафе, ТЦ, музей, библиотека), переходы короткие. Сильный мороз: почти всё в помещениях, парки не ставь.
   Дождь: парки и набережные не ставь, больше крытых мест. Сильный ветер: без набережных, мостов и смотровых.
   Гололёд: короткие переходы. Хорошая погода: больше парков, набережных и улиц.

Ответ — ТОЛЬКО JSON без пояснений и без \`\`\`:
{"title": "название прогулки до 5 слов",
 "stops": [{"id": "…", "why": "почему это место, до 12 слов"}],
 "comment": "1–2 дружелюбных предложения на «ты»"}`;

const EXAMPLES = [
    {
        user: `ПАРАМЕТРЫ: время 2 ч; бюджет 500 ₽; темп спокойный; компания вдвоём; мероприятие maybe
ИНТЕРЕСЫ: я — street-art, food; друг — books, quiet
НЕ ЛЮБИТ: crowds
КАНДИДАТЫ:
k1 | event | Лекция о граффити | 1.9 км | 0 ₽ | street-art
m4 | walkstreet | Хохловский переулок | 0.6 км | 0 ₽ | street-art, photo
m6 | museum | Музей истории шоколада | 0.9 км | 300 ₽ | museums
m7 | park | Сквер у Ивановской горки | 0.8 км | 0 ₽ | quiet
o12 | cafe | Кофейня «Зёрна» | 1.0 км | 350 ₽ | food
m2 | attraction | Красная площадь | 1.2 км | 0 ₽ | classic, crowded
m9 | library | Библиотека им. Тургенева | 1.4 км | 0 ₽ | books, quiet`,
        assistant: `{"title": "Граффити и тихие переулки", "stops": [{"id": "m4", "why": "Стены с граффити — как раз для тебя"}, {"id": "m7", "why": "Тихий сквер, чтобы спокойно поговорить"}, {"id": "o12", "why": "Взять кофе с собой и идти дальше"}, {"id": "m9", "why": "Библиотека для друга, тихо и уютно"}], "comment": "Начинаем со стрит-арта, по пути берём кофе и заканчиваем книгами — каждому по любимому месту. Красную площадь обошли: там людно."}`,
    },
    {
        user: `ПАРАМЕТРЫ: время 1 ч; бюджет 0 ₽; темп энергичный; компания один; мероприятие yes
ИНТЕРЕСЫ: nature, photo
НЕ ЛЮБИТ: noise
КАНДИДАТЫ:
k3 | event | Фестиваль цветов | 0.9 км | 0 ₽ | nature, photo
m1 | park | Парк «Музеон» | 0.3 км | 0 ₽ | nature, photo
o5 | fast_food | Бургерная | 0.4 км | 450 ₽ | food, noisy
m3 | park | Пушкинская набережная | 1.1 км | 0 ₽ | nature, quiet`,
        assistant: `{"title": "Цветы у реки", "stops": [{"id": "m1", "why": "Зелень и скульптуры прямо у старта"}, {"id": "k3", "why": "Бесплатный фестиваль цветов идёт как раз сейчас"}, {"id": "m3", "why": "Тихая набережная, чтобы закончить без шума"}], "comment": "Час, бесплатно и много зелени. Бургерную пропустили — там шумно и не по бюджету."}`,
    },
];

async function askGigaChat(userText: string, model = "GigaChat-2-Pro", ms = 25_000) {
    const token = await gigachatToken();
    const messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];
    for (const ex of EXAMPLES) {
        messages.push({ role: "user", content: ex.user }, { role: "assistant", content: ex.assistant });
    }
    messages.push({ role: "user", content: userText });

    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    let res: Response;
    try {
        res = await gcFetch("https://api.giga.chat/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 600 }),
            signal: ctrl.signal,
        });
    } catch (e) {
        throw new Error(model + ": " + ((e as Error).name === "AbortError" ? "timeout" : (e as Error).message));
    } finally {
        clearTimeout(t);
    }
    if (!res.ok) {
        const txt = (await res.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
        throw new Error(model + " " + res.status + (txt ? " " + txt : ""));
    }
    const j: any = await res.json();
    const text: string = j.choices?.[0]?.message?.content || "";
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("gigachat: ответ не JSON");
    return JSON.parse(m[0]);
}

// ---------- v32: только для вошедших и не больше 20 подборов в час ----------
// SUPABASE_URL, SUPABASE_ANON_KEY и SUPABASE_SERVICE_ROLE_KEY Supabase сам даёт каждой функции,
// добавлять их в Secrets не нужно. Журнал — таблица plan_walk_calls из supabase-v32.sql.
const LIMIT_PER_HOUR = 20;
async function checkAccess(req: Request): Promise<Response | null> {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const deny = (status: number, error: string) =>
        new Response(JSON.stringify({ error }), { status, headers: { ...CORS, "Content-Type": "application/json" } });
    if (!url || !anon || !service) return null;          // локальный запуск без Supabase — не проверяем
    if (!jwt) return deny(401, "PW-401");
    // кто это? (проверяет сам Supabase по токену входа)
    const who = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + jwt } });
    if (!who.ok) return deny(401, "PW-401");
    const user = await who.json();
    if (!user || !user.id) return deny(401, "PW-401");
    const rest = { apikey: service, Authorization: "Bearer " + service, "Content-Type": "application/json" };
    const since = new Date(Date.now() - 3600_000).toISOString();
    const cnt = await fetch(url + "/rest/v1/plan_walk_calls?select=at&user_id=eq." + user.id + "&at=gt." + since,
        { method: "HEAD", headers: { ...rest, Prefer: "count=exact" } });
    const total = Number((cnt.headers.get("content-range") || "").split("/")[1] || 0);
    if (total >= LIMIT_PER_HOUR) return deny(429, "PW-429");
    await fetch(url + "/rest/v1/plan_walk_calls", { method: "POST", headers: rest, body: JSON.stringify({ user_id: user.id }) });
    return null;
}

// ---------- главный обработчик ----------
Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    const errors: string[] = [];
    try {
        const denied = await checkAccess(req);
        if (denied) return denied;
        const body = await req.json();
        const start = body.start as [number, number];
        const params = body.params || {};
        const minutes = Number(params.time) || 60;
        const r = Math.min(Math.max(Number(body.radiusKm) || 1.5, 0.8), 3.5);
        if (!Array.isArray(start) || start.length !== 2 || !start.every((x: unknown) => typeof x === "number" && isFinite(x))) {
            return new Response(JSON.stringify({ places: [], ai: null, errors: ["PW-400"] }), {
                headers: { ...CORS, "Content-Type": "application/json" },
            });
        }
        // места, которые прислал браузер: не больше 300, только рядом со стартом, без переносов строк в названии
        const extra: Place[] = Array.isArray(body.extra) ? body.extra.slice(0, 300).filter((p: any) =>
            typeof p?.name === "string" && p.name.length > 0 && p.name.length <= 80 &&
            Array.isArray(p.at) && p.at.length === 2 && p.at.every((x: unknown) => typeof x === "number" && isFinite(x)) &&
            km(start, p.at) < 10
        ).map((p: any) => ({
            ...p,
            name: p.name.replace(/[\n\r|]/g, " ").trim(),
            tags: Array.isArray(p.tags) ? p.tags.slice(0, 10).map(String) : [],
        })) : [];

        // 1. собираем места из трёх источников параллельно
        const settle = async (label: string, p: Promise<Place[]>) => {
            try { return await withTimeout(p, 15_000, label); }
            catch (e) {
                fail(errors, ({ "data.mos.ru": "PW-S1", kudago: "PW-S2", osm: "PW-S3" } as Record<string, string>)[label] ?? "PW-S0", e);
                return [];
            }
        };
        const [mos, kudago, osm] = await Promise.all([
            settle("data.mos.ru", fromMos(start, r)),
            settle("kudago", fromKudaGo(start, r, minutes, params.events !== "no")),
            // браузер уже прислал места из OpenStreetMap — тогда сами не ищем
            extra.length
                ? Promise.resolve(extra)
                : settle("osm", fromOSM(start, r)),
        ]);

        // убираем повторы (одно и то же место рядом и с похожим названием)
        const all: Place[] = [];
        const norm = (s: string) => s.toLowerCase().replace(/[«»"'.,\s-]/g, "");
        for (const p of [...kudago, ...mos, ...osm]) {
            if (BIG_VENUE.test(p.name || "")) continue;
            if (all.some(q => norm(q.name) === norm(p.name) && km(q.at, p.at) < 0.3)) continue;
            all.push(p);
        }

        // 2. просим GigaChat выбрать (до 40 ближайших кандидатов, не больше 8 одного типа)
        let ai = null;
        if (body.useAI !== false && all.length) {
            const kmh = ({ calm: 4, mixed: 4.5, active: 5 } as any)[params.pace] || 4.5;
            const share = ({ calm: 0.5, mixed: 0.6, active: 0.75 } as any)[params.pace] || 0.6;
            const walkKm = (minutes / 60) * kmh * share;
            const perKind: Record<string, number> = {};
            // музеи и храмы — только тем, кто это отметил; усадеб и библиотек не больше трёх, иначе модель набивает ими маршрут
            const surveyVals = [body.survey, body.friendSurvey].filter(Boolean)
                .flatMap((s: any) => ["cityInterests", "vibe", "evening", "spending"].flatMap(k => ([] as string[]).concat(s[k] || [])));
            const likesMuseums = surveyVals.includes("museums");
            const likesDark = surveyVals.includes("dark");
            // арт-объектов нет совсем; музеи, галереи и храмы — только тем, кто это отметил в опросе
            const kindCap = (k: string) => k === "artwork" ? 0
                : (k === "museum" || k === "gallery") ? (likesMuseums ? 3 : 0)
                : k === "church" ? (likesDark ? 2 : 0)
                : k === "library" ? 3
                : k === "historic" ? 3 : 8;
            // места из недавних прогулок убираем, если без них останется из чего выбрать
            const avoid = new Set([].concat(body.avoid || []).map((x: any) => String(x).toLowerCase()));
            const wxConds: string[] = (body.weather && Array.isArray(body.weather.conds)) ? body.weather.conds.map(String) : [];
            const warmNeeded = ["frost", "hardfrost", "cold", "rain"].some(c => wxConds.includes(c));
            const fresh = all.filter(p => !avoid.has(p.name.toLowerCase()));
            const pickFrom = fresh.length >= 15 ? fresh : all;
            const cands = pickFrom
                .map(p => ({ p, d: km(start, p.at) }))
                .sort((a, b) => a.d - b.d)
                .filter(({ d }) => d >= 0.1)
                // v38: обычная библиотека — только в холод и дождь, как место погреться
                .filter(({ p }) => p.kind !== "library" || p.tags.includes("atmo") || warmNeeded)
                .filter(({ p }) => (perKind[p.kind] = (perKind[p.kind] || 0) + 1) <= kindCap(p.kind))
                .slice(0, 40);
            const surveyLine = (s: any) => s ? ["cityInterests", "vibe", "evening", "spending"]
                .flatMap(k => [].concat(s[k] || [])).join(", ") : "";
            const dislikes = [].concat(body.survey?.dislikes || [], body.friendSurvey?.dislikes || []).join(", ");
            const userText =
`ПРОЙТИ: примерно ${walkKm.toFixed(1)} км пешком (переходы между местами по ${(walkKm / Math.max(1, ({30:2,60:3,120:4,180:5,240:6} as any)[minutes] || 3)).toFixed(1)} км)
ПАРАМЕТРЫ: время ${minutes >= 60 ? minutes / 60 + " ч" : minutes + " мин"}; бюджет ${params.budget === "any" ? "неважен" : (params.budget ?? 500) + " ₽"}; темп ${params.pace || "смешанный"}; компания ${params.company || "один"}; мероприятие ${params.events || "maybe"}
ИНТЕРЕСЫ: ${body.friendSurvey ? "я — " + surveyLine(body.survey) + "; друг — " + surveyLine(body.friendSurvey) + " (ГУЛЯЮТ ВДВОЁМ: чаще бери места, которые подходят обоим, и обязательно хотя бы одно место по интересам каждого)" : surveyLine(body.survey)}
НЕ ЛЮБИТ: ${dislikes || "ничего"}
НЕДАВНО БЫЛ: ${[...avoid].slice(0, 20).join(", ") || "нигде"}${body.weather && Array.isArray(body.weather.conds) ? `
ПОГОДА: ${Math.round(Number(body.weather.temp)) || 0}°, ощущается как ${Math.round(Number(body.weather.feels)) || 0}°${body.weather.desc ? ", " + String(body.weather.desc).replace(/[^а-яёa-z ]/gi, "").slice(0, 30) : ""}; ${(body.weather.conds as string[]).map((c: string) => (({ hardfrost: "сильный мороз", frost: "мороз", cold: "холодно", cool: "прохладно", good: "хорошая погода", rain: "дождь", snow: "снегопад", wind: "сильный ветер", ice: "гололёд", heat: "жара" } as any)[c] || "")).filter(Boolean).join(", ") || "обычная"}` : ""}
КАНДИДАТЫ:
${cands.map(({ p, d }) => `${p.id} | ${p.kind} | ${p.name} | ${d.toFixed(1)} км | ${p.cost} ₽ | ${p.tags.join(", ")}`).join("\n")}`;
            try {
                try {
                    ai = await askGigaChat(userText, "GigaChat-2-Pro", 20_000);
                } catch (e1) {
                    // Pro занят или долго думает — пробуем быструю модель
                    console.log("PW-A1", (e1 as Error).message);
                    ai = await askGigaChat(userText, "GigaChat-2", 15_000);
                }
                // оставляем только настоящие id из списка
                const ids = new Set(cands.map(c => c.p.id));
                ai.stops = (ai.stops || []).filter((s: any) => ids.has(s.id));
                // страховка: музей или галерея — одно на прогулку, арт-объектов нет; храм — тоже один, даже если модель не послушалась
                const kindById = new Map(cands.map(c => [c.p.id, c.p.kind]));
                let culture = 0, churches = 0;
                ai.stops = ai.stops.filter((s: any) => {
                    const k = kindById.get(s.id) || "";
                    if (k === "artwork") return false;
                    if (/^(museum|gallery)$/.test(k)) return ++culture <= 1;
                    if (k === "church") return ++churches <= 1;
                    return true;
                });
                // добор: если модель дала слишком мало остановок — ближайшие места для прогулки (парки, пруды, пешеходные улицы)
                const MIN_STOPS: Record<number, number> = { 30: 1, 60: 2, 120: 3, 180: 4, 240: 5 };
                const need = MIN_STOPS[minutes] ?? 2;
                // v38: в сильный мороз и дождь добираем тёплыми местами, а не парками
                const WALKY = (wxConds.includes("hardfrost") || wxConds.includes("rain"))
                    ? new Set(["cafe", "mall", "museum", "gallery", "library", "historic"])
                    : new Set(["park", "water", "walkstreet", "viewpoint", "historic", "attraction"]);
                const chosen = new Set(ai.stops.map((s: any) => s.id));
                const byId = new Map(cands.map(c => [c.p.id, c.p]));
                const freeOnly = params.budget === 0 || params.budget === "0";
                while (ai.stops.length < need) {
                    const lastStop = ai.stops.length ? byId.get(ai.stops[ai.stops.length - 1].id) : null;
                    const last = lastStop ? lastStop.at : start;
                    const next = cands
                        .map(c => c.p)
                        .filter(p => !chosen.has(p.id) && WALKY.has(p.kind) && (!freeOnly || p.cost === 0) && km(last, p.at) <= 1.5)
                        .sort((a, b) => km(last, a.at) - km(last, b.at))[0];
                    if (!next) break;                       // подходящих мест рядом нет — оставляем как есть
                    chosen.add(next.id);
                    ai.stops.push({ id: next.id, why: next.note });
                }
            } catch (e) {
                const m = (e as Error).message || "";
                fail(errors, /timeout/.test(m) ? "PW-A4" : /не JSON/.test(m) ? "PW-A3" : "PW-A2", e);
                ai = null;
            }
        }

        return new Response(JSON.stringify({ places: all, ai, errors }), {
            headers: { ...CORS, "Content-Type": "application/json" },
        });
    } catch (e) {
        fail(errors, "PW-500", e);
        return new Response(JSON.stringify({ places: [], ai: null, errors }), {
            status: 200, headers: { ...CORS, "Content-Type": "application/json" },
        });
    }
});
