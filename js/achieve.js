/* =============================================================
   v39: ДОСТИЖЕНИЯ
   Считаются по сохранённым прогулкам (Мои маршруты), поэтому одинаковые на всех устройствах.
   В браузере запоминаем только, какие уже показали всплывашкой.
   Названия и фразы — черновик, их правит Маша (ACH ниже).
   Проверить без прогулок: ?ach=frost (или любой id) — покажет всплывашку.
   ============================================================= */

const ACH = [
    { id: "first",    name: "Первый шаг",           hint: "Собрать первую прогулку",            text: "Первая прогулка собрана. Дальше будет только интереснее." },
    { id: "five",     name: "Знаток района",        hint: "Собрать 5 прогулок",                 text: "Пять прогулок! Теперь ты точно знаешь, куда пойти, когда скучно." },
    { id: "together", name: "Вдвоём веселее",       hint: "Собрать прогулку с другом",          text: "С друзьями прогулки запоминаются лучше." },
    { id: "frost",    name: "Устойчивый к морозам", hint: "Погулять, когда ощущается −10° и ниже", text: "Мороз тебе не помеха. Только не забывай про варежки.", fx: "snow" },
    { id: "snow",     name: "Снежный день",         hint: "Погулять в снегопад",                text: "Гулять, когда идёт снег, — отдельное удовольствие.", fx: "snow" },
    { id: "rain",     name: "Под зонтом",           hint: "Погулять в дождь",                   text: "Дождь — не повод сидеть дома." },
    { id: "night",    name: "Ночной житель",        hint: "Секретное",  secret: true,            text: "Город ночью совсем другой, правда?" },
    { id: "ten",      name: "Человек-маршрут",      hint: "Секретное",  secret: true,            text: "Десять прогулок! Ты знаешь Москву лучше многих москвичей." }
];

// маленькие значки: рисуем линиями, без эмодзи
const ACH_ICON = {
    first:    '<path d="M6 21V4M6 4.5c3-1.6 5 1.6 8 0s4-.5 4-.5v8s-1-1.1-4 .5-5-1.6-8 0"/>',
    five:     '<path d="M5 18l4-12 4 8 3-5 3 9z"/>',
    together: '<circle cx="9" cy="9" r="2.6"/><circle cx="15.5" cy="9" r="2.6"/><path d="M4.5 18c.6-3 2.4-4.5 4.5-4.5s3.9 1.5 4.5 4.5M11.5 18c.6-3 2.2-4.5 4-4.5s3.4 1.5 4 4.5"/>',
    frost:    '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2"/>',
    snow:     '<path d="M7 14a4 4 0 01.4-8 5 5 0 019.5 1.5A3.3 3.3 0 0117 14z"/><path d="M8 18h.01M12 17h.01M16 18h.01M10 21h.01M14 21h.01" stroke-width="2.4"/>',
    rain:     '<path d="M4 12a8 8 0 0116 0zM12 12v6a2 2 0 01-4 0"/>',
    night:    '<path d="M16 15.5A7 7 0 018.5 5a7 7 0 107.5 10.5z"/>',
    ten:      '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    locked:   '<path d="M8 11V8a4 4 0 018 0v3M6.5 11h11v8h-11z"/>'
};
function achIcon(id) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ACH_ICON[id] || "") + "</svg>";
}

// час по Москве
function achMskHour(iso) {
    const d = iso ? new Date(iso) : new Date();
    return (d.getUTCHours() + 3) % 24;
}

// какие достижения есть по списку прогулок
function achFromWalks(walks) {
    const got = new Set();
    const routes = walks.filter(w => w.params && w.params.route);
    if (routes.length >= 1) got.add("first");
    if (routes.length >= 5) got.add("five");
    if (routes.length >= 10) got.add("ten");
    routes.forEach(w => {
        const p = w.params, wx = p.route.weather;
        if (p.friendUsername || p.meet || (p.company && p.company !== "solo")) got.add("together");
        const h = achMskHour(w.created_at);
        if (h >= 22 || h < 5) got.add("night");
        if (wx) {
            const c = wx.conds || [];
            if (c.includes("frost") || c.includes("hardfrost") || Number(wx.feels) <= -10) got.add("frost");
            if (c.includes("snow")) got.add("snow");
            if (c.includes("rain")) got.add("rain");
        }
    });
    return got;
}

function achSeenKey() { return "tv_ach_seen_" + ((typeof currentUser !== "undefined" && currentUser && currentUser.id) || "guest"); }

let achGot = new Set();

// проверить после новой прогулки; quiet — первый запуск, без всплывашек
async function achCheck() {
    if (typeof auth === "undefined" || typeof currentUser === "undefined" || !currentUser) return;
    let walks;
    try { walks = await auth.listWalks(); } catch (e) { return; }
    achGot = achFromWalks(walks);
    achBadge();
    const key = achSeenKey();
    const seen = store.get(key);
    if (!seen) {                                          // первый раз: старое не показываем всплывашками
        store.set(key, [...achGot]);
        if (achGot.size) toast("У тебя уже " + achGot.size + " " + achWord(achGot.size) + ". Загляни в меню");
        return;
    }
    const fresh = ACH.filter(a => achGot.has(a.id) && !seen.includes(a.id));
    if (!fresh.length) return;
    store.set(key, [...new Set([...seen, ...fresh.map(a => a.id)])]);
    achPopup(fresh);
}

function achWord(n) {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return "достижение";
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return "достижения";
    return "достижений";
}

function achBadge() {
    const b = document.getElementById("achCount");
    if (!b) return;
    b.textContent = achGot.size;
    b.hidden = !achGot.size;
}

/* ---------- всплывашка ---------- */
function achPopup(list) {
    if (!list.length) return;
    const a = list[0];
    document.querySelectorAll(".ach-pop").forEach(el => el.remove());
    const box = document.createElement("div");
    box.className = "ach-pop";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Новое достижение");
    box.innerHTML = '<div class="ach-pop-card"><div class="ach-ico big"></div><div class="ach-pop-eyebrow">Новое достижение</div>' +
        '<div class="ach-pop-name"></div><p class="ach-pop-text"></p>' +
        '<div class="ach-pop-row"><button class="btn-primary ach-ok">Ура!</button><button class="btn-secondary ach-all">Все достижения</button></div></div>';
    box.querySelector(".ach-ico").innerHTML = achIcon(a.id);
    box.querySelector(".ach-pop-name").textContent = a.name;
    box.querySelector(".ach-pop-text").textContent = a.text;
    const close = () => {
        box.classList.remove("show");
        setTimeout(() => { box.remove(); achPopup(list.slice(1)); }, 260);
    };
    box.querySelector(".ach-ok").onclick = close;
    box.querySelector(".ach-all").onclick = () => { list = []; close(); go("achievements"); };
    box.addEventListener("click", e => { if (e.target === box) close(); });
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add("show"));
    box.querySelector(".ach-ok").focus({ preventScroll: true });
    achBurst(a.fx || "confetti");
}

// конфетти или снежинки, ~2.5 секунды
function achBurst(kind) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrap = document.createElement("div");
    wrap.className = "ach-burst";
    wrap.setAttribute("aria-hidden", "true");
    document.body.appendChild(wrap);
    const W = innerWidth, H = innerHeight, rnd = (a, b) => a + Math.random() * (b - a);
    const colors = ["#6a35d2", "#B0C4DE", "#a77bf3", "#ffffff", "#8b5cf0"];
    const n = kind === "snow" ? 34 : 46;
    for (let i = 0; i < n; i++) {
        const p = document.createElement("i");
        if (kind === "snow") {
            p.className = "ach-flake";
            const s = rnd(5, 11);
            p.style.width = p.style.height = s + "px";
        } else {
            p.className = "ach-conf";
            p.style.background = colors[i % colors.length];
        }
        const x0 = W / 2 + rnd(-40, 40), y0 = H * 0.55;
        p.style.left = x0 + "px"; p.style.top = y0 + "px";
        wrap.appendChild(p);
        const dx = rnd(-W * 0.45, W * 0.45), up = rnd(H * 0.25, H * 0.55);
        const fall = kind === "snow" ? rnd(H * 0.3, H * 0.6) : rnd(H * 0.35, H * 0.7);
        const rot = rnd(-540, 540);
        p.animate([
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            { transform: `translate(${dx * 0.7}px, ${-up}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${dx}px, ${fall - up}px) rotate(${rot}deg)`, opacity: 0 }
        ], { duration: rnd(1800, 2600), easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
    }
    setTimeout(() => wrap.remove(), 2800);
}

/* ---------- экран «Достижения» ---------- */
function renderAchievements() {
    const box = document.getElementById("achList");
    if (!box) return;
    box.innerHTML = "";
    const sum = document.getElementById("achSummary");
    if (sum) sum.textContent = "Открыто " + achGot.size + " из " + ACH.length + ".";
    ACH.forEach(a => {
        const has = achGot.has(a.id);
        const el = document.createElement("div");
        el.className = "ach-item" + (has ? " got" : "");
        el.innerHTML = '<div class="ach-ico"></div><div class="ach-body"><div class="ach-name"></div><div class="ach-hint"></div></div>';
        el.querySelector(".ach-ico").innerHTML = achIcon(has || !a.secret ? a.id : "locked");
        el.querySelector(".ach-name").textContent = has || !a.secret ? a.name : "Секретное достижение";
        el.querySelector(".ach-hint").textContent = has ? a.text : (a.secret ? "Откроется само, когда придёт время" : a.hint);
        box.appendChild(el);
    });
}

(function () {
    if (typeof PRIVATE_SCREENS !== "undefined") PRIVATE_SCREENS.push("achievements");
    const _go = go;
    go = function (id) {
        _go.apply(this, arguments);
        if (currentScreen === "achievements") { renderAchievements(); achCheck().then(renderAchievements); }
    };
    // после входа — тихо пересчитать (значок в меню)
    let tries = 0;
    const wait = setInterval(() => {
        if ((typeof currentUser !== "undefined" && currentUser) || ++tries > 40) { clearInterval(wait); achCheck(); }
    }, 500);
    // проверка вида без прогулок
    const force = new URLSearchParams(location.search).get("ach");
    if (force) {
        const a = ACH.find(x => x.id === force);
        if (a) setTimeout(() => achPopup([a]), 1200);
    }
})();
