/* =============================================================
   v38: ПОГОДА В МАРШРУТЕ
   Прогноз — Open-Meteo (бесплатно, без ключа, подпись «Погода: Open-Meteo» обязательна).
   Правила и фразы — из документа «Погода в маршруте (v38)», их правила Маша.
   Проверить на телефоне любую погоду: открыть сайт с ?wx=frost (или hardfrost, cold, cool,
   good, rain, snow, wind, ice, heat), построить маршрут.
   ============================================================= */

// условия по порядку важности: первые два попадают в совет
const WX = {
    hardfrost: { label: "сильный мороз", tip: "Сегодня очень холодно! Надень всё самое тёплое: шапку, варежки и шарф на лицо." },
    frost:     { label: "мороз",         tip: "Оденься очень тепло, чтобы не заболеть." },
    ice:       { label: "гололёд",       tip: "Очень скользко, пожалуйста, будь осторожнее, чтобы не упасть." },
    snow:      { label: "снегопад",      tip: "Не забудь про капюшон или шапку, чтобы не промокнуть. Снег будет красивый." },
    rain:      { label: "дождь",         tip: "Возьми зонтик и непромокаемую обувь." },
    wind:      { label: "сильный ветер", tip: "Оденься более закрыто, чтобы не продуло." },
    heat:      { label: "жара",          tip: "Не забудь SPF и оденься полегче." },
    cold:      { label: "холодно",       tip: "Сегодня холодно: шапка и перчатки точно пригодятся." },
    cool:      { label: "прохладно",     tip: "Возьми лёгкую куртку или шарфик, чтобы не замёрзнуть, если что." },
    good:      { label: "хорошая погода", tip: "Сегодня будет очень хорошая погода!" }
};
const WX_ORDER = Object.keys(WX);

// места, где тепло и сухо
const WX_INDOOR = new Set(["museum", "gallery", "mall", "cinema", "cafe", "fast_food", "restaurant", "library", "church", "event"]);
// места, где погреться можно бесплатно
const WX_WARM_FREE = new Set(["library", "mall", "gallery"]);
function wxIndoor(pl) { return WX_INDOOR.has(pl.kind) || (!pl.kind && isFoodPlace(pl)); }

let tvWx = null;            // погода для маршрута, который сейчас строится

/* ---------- прогноз ---------- */
const WX_CODES = {
    0: "ясно", 1: "почти ясно", 2: "облачно", 3: "пасмурно", 45: "туман", 48: "туман",
    51: "морось", 53: "морось", 55: "морось", 56: "ледяная морось", 57: "ледяная морось",
    61: "дождь", 63: "дождь", 65: "сильный дождь", 66: "ледяной дождь", 67: "ледяной дождь",
    71: "снег", 73: "снег", 75: "сильный снег", 77: "снежная крупа",
    80: "ливень", 81: "ливень", 82: "сильный ливень", 85: "снегопад", 86: "сильный снегопад",
    95: "гроза", 96: "гроза с градом", 99: "гроза с градом"
};

async function tvWeatherFor(at, minutes) {
    const force = new URLSearchParams(location.search).get("wx");
    if (force && WX[force]) return wxFake(force);
    if (!at) return null;
    const lat = (Math.round(at[0] * 20) / 20).toFixed(2), lon = (Math.round(at[1] * 20) / 20).toFixed(2);
    const key = "tv_wx_" + lat + "_" + lon;
    let data = null;
    try {
        const c = JSON.parse(sessionStorage.getItem(key) || "null");
        if (c && Date.now() - c.t < 30 * 60e3) data = c.d;           // один прогноз — 30 минут
    } catch (e) {}
    if (!data) {
        const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
            "&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,rain,showers,snowfall,wind_gusts_10m,weather_code" +
            "&past_hours=12&forecast_hours=12&wind_speed_unit=ms&timezone=Europe%2FMoscow";
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);          // не ждём погоду дольше 3 секунд
        try {
            const r = await fetch(url, { signal: ctrl.signal });
            if (!r.ok) throw new Error("open-meteo " + r.status);
            data = await r.json();
            try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
        } catch (e) {
            console.warn("Погода не загрузилась:", e && e.message);
            return null;                                             // строим без погоды, как раньше
        } finally { clearTimeout(timer); }
    }
    try { return wxClassify(data, minutes || 60); } catch (e) { console.warn("погода:", e); return null; }
}

// часы прогулки → какие условия сегодня есть
function wxClassify(data, minutes) {
    const h = data.hourly;
    const now = new Date();
    const msk = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Moscow" }));
    const hourKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "T" + String(d.getHours()).padStart(2, "0") + ":00";
    let i0 = h.time.indexOf(hourKey(msk));
    if (i0 < 0) i0 = Math.min(12, h.time.length - 1);
    const n = Math.max(1, Math.ceil(minutes / 60));
    const win = [];
    for (let i = i0; i < Math.min(h.time.length, i0 + n); i++) win.push(i);
    const past = [];
    for (let i = Math.max(0, i0 - 12); i < i0; i++) past.push(i);
    const v = (name, i) => Number(h[name] && h[name][i]) || 0;
    const max = name => Math.max(...win.map(i => v(name, i)));
    const min = name => Math.min(...win.map(i => v(name, i)));

    const feelsMin = Math.round(min("apparent_temperature")), feelsMax = Math.round(max("apparent_temperature"));
    const temp = Math.round(v("temperature_2m", i0)), feels = Math.round(v("apparent_temperature", i0));
    const wet = win.some(i => v("precipitation_probability", i) >= 60 && v("rain", i) + v("showers", i) >= 0.5);
    const snowy = win.some(i => v("snowfall", i) >= 2.5);
    const anyPrecip = win.some(i => v("precipitation", i) > 0.1);
    const t2min = min("temperature_2m"), t2max = max("temperature_2m");
    const pastPrecip = past.reduce((a, i) => a + v("precipitation", i), 0);
    const hour = msk.getHours();

    const c = new Set();
    if (feelsMin <= -17) c.add("hardfrost");
    else if (feelsMin <= -10) c.add("frost");
    else if (feelsMin <= -1) c.add("cold");
    if (t2max >= -3 && t2min <= 1 && pastPrecip > 0.2) c.add("ice");
    if (snowy) c.add("snow");
    if (wet) c.add("rain");
    if (max("wind_gusts_10m") >= 15) c.add("wind");
    if (feelsMax >= 28) c.add("heat");
    if (!anyPrecip && feelsMin >= 0 && feelsMax <= 11) c.add("cool");
    if (!anyPrecip && feelsMin >= 12 && feelsMax <= 27) c.add("good");

    return wxSnap([...c], temp, feels, WX_CODES[v("weather_code", i0)] || "", hour);
}

function wxSnap(conds, temp, feels, desc, hour) {
    conds.sort((a, b) => WX_ORDER.indexOf(a) - WX_ORDER.indexOf(b));
    return { conds, temp, feels, desc, hour: hour === undefined ? new Date().getHours() : hour, t: Date.now() };
}

// для проверки на телефоне: ?wx=frost и т. п.
function wxFake(cond) {
    const s = {
        hardfrost: [-21, -28, "ясно"], frost: [-11, -16, "облачно"], cold: [-4, -8, "пасмурно"], cool: [6, 3, "облачно"],
        good: [19, 19, "ясно"], rain: [9, 6, "дождь"], snow: [-3, -7, "снег"], wind: [4, -2, "пасмурно"],
        ice: [0, -4, "пасмурно"], heat: [31, 33, "ясно"]
    }[cond];
    const extra = cond === "snow" ? ["cold"] : cond === "wind" || cond === "ice" ? ["cold"] : cond === "rain" ? ["cool"] : [];
    return wxSnap([cond, ...extra.filter(x => x !== cond)], s[0], s[1], s[2]);
}

/* ---------- что погода меняет в подборе мест ---------- */
function wxHas(c) { return !!(tvWx && tvWx.conds.includes(c)); }
function wxCold() { return wxHas("frost") || wxHas("hardfrost"); }

// ограничения: сколько можно быть на улице подряд, длина перехода, сколько стоять на улице
function wxLimits() {
    if (!tvWx || !tvWx.conds.length) return null;
    const lim = { maxOutdoor: Infinity, maxLeg: Infinity, outdoorDwell: 1 };
    const set = (o, l, d) => { lim.maxOutdoor = Math.min(lim.maxOutdoor, o); lim.maxLeg = Math.min(lim.maxLeg, l); lim.outdoorDwell = Math.min(lim.outdoorDwell, d); };
    if (wxHas("good")) set(Infinity, 25, 1);
    if (wxHas("cool")) set(60, Infinity, 1);
    if (wxHas("cold")) set(40, Infinity, 0.85);
    if (wxHas("frost")) set(20, 15, 0.5);
    if (wxHas("hardfrost")) set(10, 10, 0.3);
    if (wxHas("snow")) set(wxCold() ? 20 : 40, 12, 0.7);
    if (wxHas("ice")) set(Infinity, 12, 1);
    if (wxHas("heat") && tvWx.hour >= 11 && tvWx.hour < 16) set(Infinity, 15, 1);
    return lim;
}

// бонус к месту в зависимости от погоды
function wxScore(pl) {
    if (!tvWx) return 0;
    const k = pl.kind, indoor = wxIndoor(pl);
    let s = 0;
    if (wxHas("hardfrost")) s += indoor ? 2.2 : -3.5;
    else if (wxHas("frost")) s += indoor ? 1.6 : -0.8;
    else if (wxHas("cold")) s += indoor ? 0.4 : 0;
    if (wxHas("rain")) s += indoor ? 1.4 : (k === "park" || k === "water" || k === "viewpoint" ? -1.8 : -0.8);
    if (wxHas("snow") && !wxCold()) s += k === "park" ? 0.4 : 0;          // снег — это красиво, парки оставляем
    if (wxHas("wind") && (k === "water" || k === "viewpoint")) s -= 3;   // набережные, мосты, смотровые
    if (wxHas("heat")) s += (k === "park" || k === "water") ? 1 : (indoor && pl.food ? 0.6 : 0);
    if (wxHas("good")) s += indoor ? -0.3 : 0.6;
    if (wxCold() && WX_WARM_FREE.has(k)) s += 0.8;                       // тёплые точки
    return s;
}

// при сильном ветре смотровые не ставим совсем
function wxAllowed(pl) {
    if (wxHas("wind") && pl.kind === "viewpoint") return false;
    return true;
}

// маршрут от нейросети подходит под погоду? (она про погоду пока не знает)
function wxFitsStops(start, stops, speed) {
    const lim = wxLimits();
    if (!lim) return true;
    let here = start, run = 0, outdoorStops = 0;
    for (const st of stops) {
        const leg = (kmBetween(here, st.at) * 1.3) / speed;
        if (leg > lim.maxLeg * 1.3) return false;
        const indoor = wxIndoor(st);
        if (!indoor) outdoorStops++;
        run = indoor ? 0 : run + leg + st.dwell;
        if (run > lim.maxOutdoor * 1.3) return false;
        here = st.at;
    }
    if (wxHas("hardfrost") && outdoorStops > 1) return false;
    if (wxHas("rain") && outdoorStops > stops.length / 2) return false;
    return true;
}

// v39: в холод — отметить тёплые точки и дать посидеть в кофейне подольше.
// minutes — сколько человек хотел гулять: дольше этого остановки не растягиваем.
// Тёплые точки ставим только если они правда нашлись рядом, ничего не обещаем зря.
const WX_COZY_FOOD = new Set(["cafe", "fast_food", "restaurant"]);
function wxIsCozy(st) { return WX_COZY_FOOD.has(st.kind); }
function wxMarkWarm(stops, minutes) {
    if (!tvWx || (!wxCold() && !wxHas("cold"))) return;
    stops.forEach(st => { if (WX_WARM_FREE.has(st.kind) && !st.spend) st.warm = true; });
    const extra = wxHas("hardfrost") ? 20 : wxHas("frost") ? 15 : 10;
    const plan = stops.plan;
    let room = Infinity;
    if (plan && minutes) room = Math.max(0, minutes - (plan.walkMin || 0) - (plan.dwell || 0));
    stops.forEach(st => {
        if (!wxIsCozy(st) || st.cozy) return;
        st.cozy = true;
        const add = Math.min(extra, room);
        if (add >= 5) { st.dwell += add; room -= add; if (plan) { plan.dwell = (plan.dwell || 0) + add; plan.minutes = (plan.minutes || 0) + add; } }
    });
}

// что сказать про тепло: есть бесплатные тёплые места / есть кофейня / ничего нет
function wxWarmLine(snap, stops) {
    if (!snap || !stops) return "";
    const c = snap.conds || [];
    if (!c.some(x => x === "cold" || x === "frost" || x === "hardfrost")) return "";
    if (stops.some(st => st.warm)) return "Мы добавили места, где можно погреться.";
    if (stops.some(st => st.cozy || wxIsCozy(st))) return "Если станет холодно, в кофейне можно посидеть подольше.";
    if (c.includes("cold")) return "";
    return "Тёплых мест рядом почти нет, поэтому прогулку сделали покороче. Если замёрзнешь, лучше закончить пораньше.";
}

/* ---------- плашка с погодой ---------- */
function renderWxCard(snap, stops) {
    const card = document.getElementById("wxCard");
    if (!card) return;
    if (!snap) { card.hidden = true; card.innerHTML = ""; return; }
    const deg = x => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x) + "°";
    const bits = [];
    if (snap.feels !== snap.temp) bits.push("ощущается как " + deg(snap.feels));
    if (snap.desc) bits.push(snap.desc);
    const tips = snap.conds.slice(0, 2).map(c => WX[c] && WX[c].tip).filter(Boolean);
    const warmLine = wxWarmLine(snap, stops);
    if (warmLine) tips.push(warmLine);
    card.className = "wx-card " + (snap.conds[0] ? "wxc-" + snap.conds[0] : "");
    card.innerHTML = '<div class="wx-main"><span class="wx-temp"></span><span class="wx-desc"></span></div>' +
        tips.map(() => '<p class="wx-tip"></p>').join("") +
        '<div class="wx-src">Погода: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></div>';
    card.querySelector(".wx-temp").textContent = deg(snap.temp);
    card.querySelector(".wx-desc").textContent = bits.join(" · ");
    card.querySelectorAll(".wx-tip").forEach((p, i) => { p.textContent = tips[i]; });
    card.hidden = false;
}

/* ---------- эффекты: иней, капли, снежинки ---------- */
let wxFxEl = null, wxFxTimer = 0;
function wxStopFx() {
    clearTimeout(wxFxTimer);
    if (wxFxEl) { wxFxEl.remove(); wxFxEl = null; }
}
function wxStartFx(snap) {
    wxStopFx();
    if (!snap) return;
    const c = snap.conds;
    const kind = (c.includes("frost") || c.includes("hardfrost")) ? "frost" : c.includes("snow") ? "snow" : c.includes("rain") ? "rain" : null;
    if (!kind) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    wxFxEl = document.createElement("div");
    wxFxEl.className = "wx-fx wx-fx-" + kind;
    wxFxEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(wxFxEl);
    const W = innerWidth, H = innerHeight, rnd = (a, b) => a + Math.random() * (b - a);

    if (kind === "frost") {
        ["tl", "tr", "bl", "br"].forEach(pos => {
            const f = document.createElement("i");
            f.className = "wx-frost " + pos;
            wxFxEl.appendChild(f);
        });
        if (!reduce) wxFxEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2000, easing: "ease-out", fill: "both" });
        return;
    }
    if (kind === "rain") {
        if (reduce) { wxStopFx(); return; }
        for (let i = 0; i < 12; i++) {
            const d = document.createElement("i");
            d.className = "wx-drop";
            const edge = i % 2 ? rnd(0, 0.1) : rnd(0.9, 1);
            d.style.left = (edge * W) + "px";
            wxFxEl.appendChild(d);
            const dur = rnd(2200, 3400);
            d.animate([{ transform: "translateY(-30px)", opacity: 0 }, { opacity: .8, offset: .1 }, { transform: `translateY(${H + 30}px)`, opacity: .6 }],
                { duration: dur, delay: rnd(0, 1500), iterations: Math.max(1, Math.floor(6000 / dur)), easing: "cubic-bezier(.5,0,.9,.6)", fill: "both" });
        }
        wxFxTimer = setTimeout(() => {
            if (!wxFxEl) return;
            const el = wxFxEl;
            el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" }).finished.then(() => { if (wxFxEl === el) wxStopFx(); }, () => {});
        }, 6800);
        return;
    }
    // снег: падает 6 секунд, потом лежит внизу экрана
    for (let i = 0; i < 26; i++) {
        const s = document.createElement("i");
        s.className = "wx-flake";
        const size = rnd(4, 9);
        s.style.width = s.style.height = size + "px";
        s.style.left = rnd(0, W - 8) + "px";
        wxFxEl.appendChild(s);
        const rest = H - rnd(2, 12) - size;
        if (reduce) { s.style.transform = `translateY(${rest}px)`; continue; }
        const sway = rnd(-30, 30);
        s.animate([{ transform: "translate(0,-20px)" }, { transform: `translate(${sway}px, ${rest * 0.5}px)` }, { transform: `translate(${sway * 0.4}px, ${rest}px)` }],
            { duration: rnd(3600, 5600), delay: rnd(0, 2200), easing: "linear", fill: "both" });
    }
}

// значок «тёплое место» у остановки (cozy — кофейня, где можно посидеть подольше)
function wxWarmBadge(li, cozy) {
    if (!li) return;
    let badges = li.querySelector(".stop-badges");
    if (!badges) { badges = document.createElement("div"); badges.className = "stop-badges"; li.appendChild(badges); }
    const b = document.createElement("span");
    b.className = "stop-warm";
    b.textContent = cozy ? "можно посидеть подольше" : "погреться бесплатно";
    badges.prepend(b);
}

// эффекты только на экране маршрута
(function () {
    const _go = go;
    go = function () {
        _go.apply(this, arguments);
        if (currentScreen !== "routeSoon") wxStopFx();
    };
})();
