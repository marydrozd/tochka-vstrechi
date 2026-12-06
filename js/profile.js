/* ---------- согласие и политика ---------- */
// ⚠️ ЗАПОЛНИ перед открытым запуском (152-ФЗ, ст. 9 ч. 4): ФИО и почтовый адрес оператора (папа),
// хостинг в РФ после переезда и номер из реестра Роскомнадзора. Пока поле в [скобках] — оно не заполнено.
const OPERATOR = {
    name: "частное лицо",                       // → «Фамилия Имя Отчество»
    address: "[почтовый адрес — заполнить]",     // → «индекс, г. Москва, …» или абонентский ящик
    email: "tochka.vashei.vstrechi@gmail.com",
    host: "[хостинг в РФ — заполнить после переезда]",   // → напр. ООО «Яндекс.Облако»
    hostAddress: "[адрес хостинга из договора]",
    hostCity: "[город дата-центра]",
    rkn: ""                                      // → номер в реестре операторов ПДн; пусто = строка скрыта
};
const LEGAL_VERSION = "2026-11-06";
let legalBack = "welcome";

function openLegal(id) {
    if (currentScreen !== "consent" && currentScreen !== "privacy") legalBack = currentScreen || "welcome";
    document.querySelectorAll("[data-op]").forEach(el => { el.textContent = OPERATOR[el.dataset.op] || ""; });
    document.querySelectorAll("[data-op-row]").forEach(el => { el.hidden = !OPERATOR[el.dataset.opRow]; });
    document.querySelectorAll("[data-legal-version]").forEach(el => { el.textContent = LEGAL_VERSION.split("-").reverse().join("."); });
    go(id);
}

function legalReturn() {
    go(legalBack);
}

function goHome() {
    go(currentUser ? "home" : "welcome");
}

function tryNow() {
    go(currentUser ? "home" : "authChoice");
}

function fillUserInfo() {
    friendsCache = null;
    if (!currentUser) return;
    const name = currentUser.username || "user";
    const letter = name.charAt(0) || "?";

    document.getElementById("homeUser").textContent = "@" + name;
    document.getElementById("drawerName").textContent = "@" + name;
    document.getElementById("drawerMail").textContent = currentUser.email || "";
    document.getElementById("profileName").textContent = "@" + name;
    document.getElementById("profileMail").textContent = currentUser.email || "";
    ["drawerAvatar", "profileAvatar"].forEach(id => {
        const el = document.getElementById(id);
        el.textContent = letter;
        el.classList.toggle("has-photo", !!currentUser.avatar);
        el.style.backgroundImage = currentUser.avatar ? `url("${currentUser.avatar}")` : "";
    });
    document.getElementById("removeAvatarBtn").hidden = !currentUser.avatar;
    document.getElementById("profileNickWarn").hidden = USER_RE.test(name);
}


/* =============================================================
   v30.4: СМЕНА НИКА И ФОТО
   ============================================================= */
function fillNickEditor() {
    const input = document.getElementById("profileNick");
    const name = (currentUser && currentUser.username) || "";
    input.value = USER_RE.test(name) ? name : cleanNick(name);
    updateNickCount(input);
}

async function saveNick() {
    hideMsg("profileMsg");
    const input = document.getElementById("profileNick");
    const nick = cleanNick(input.value);
    input.value = nick;
    updateNickCount(input);

    if (!USER_RE.test(nick)) {
        markInvalid("profileNick");
        return showMsg("profileMsg", "Ник: 3–20 символов, только латиница, цифры, точка и _.");
    }
    if (nick === currentUser.username) {
        closeNickEdit();
        return;
    }

    setLoading("saveNickBtn", true, "Сохраняю…");
    try {
        await auth.updateProfile({ username: nick });
        currentUser.username = nick;
        fillUserInfo();
        closeNickEdit();
        showMsg("profileMsg", `Готово! Теперь ты @${nick}. Входить можно и по новому нику.`, "ok");
    } catch (err) {
        if (err && err.message === "USERNAME_TAKEN") {
            markInvalid("profileNick");
            showMsg("profileMsg", "Такой ник уже занят. Попробуй другой.");
        } else {
            showMsg("profileMsg", humanError(err));
        }
    } finally {
        setLoading("saveNickBtn", false);
    }
}

function pickAvatar() {
    const file = document.getElementById("avatarFile");
    file.value = "";
    file.click();
}

// уменьшаем фото до квадрата 256×256 (≈15–30 КБ), чтобы оно быстро грузилось и не занимало место
function shrinkPhoto(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const side = Math.min(img.naturalWidth, img.naturalHeight);
            const sx = (img.naturalWidth - side) / 2;
            const sy = (img.naturalHeight - side) / 2;
            const c = document.createElement("canvas");
            c.width = c.height = 256;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, 256, 256);
            ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
            URL.revokeObjectURL(url);
            resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("BAD_IMAGE")); };
        img.src = url;
    });
}

document.getElementById("avatarFile").addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    hideMsg("profileMsg");
    if (!/^image\//.test(file.type)) return showMsg("profileMsg", "Это не похоже на картинку. Выбери фото (JPG или PNG).");
    if (file.size > 15 * 1024 * 1024) return showMsg("profileMsg", "Фото слишком большое (больше 15 МБ). Выбери другое.");
    try {
        const avatar = await shrinkPhoto(file);
        await auth.updateProfile({ avatar });
        currentUser.avatar = avatar;
        fillUserInfo();
        showMsg("profileMsg", "Фото обновлено ✓", "ok");
    } catch (err) {
        showMsg("profileMsg", err && err.message === "BAD_IMAGE"
            ? "Не получилось открыть это фото. Попробуй другое (JPG или PNG)."
            : humanError(err));
    }
});

async function removeAvatar() {
    hideMsg("profileMsg");
    try {
        await auth.updateProfile({ avatar: null });
        currentUser.avatar = null;
        fillUserInfo();
        showMsg("profileMsg", "Фото убрали.", "ok");
    } catch (err) {
        showMsg("profileMsg", humanError(err));
    }
}


/* =============================================================
   v30.4: ЭКРАН «СКАЧАТЬ ПРИЛОЖЕНИЕ»
   ============================================================= */
// файл приложения кладётся на GitHub рядом с index.html под этим именем
const APK_FILE = "tochka-vstrechi.apk";

function downloadApk() {
    const a = document.createElement("a");
    a.href = APK_FILE;
    a.download = APK_FILE;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

function renderDownload() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/.test(ua);
    const inAndroidApp = /TochkaVstrechiApp/.test(ua);
    const standalone = window.navigator.standalone === true ||
        (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);

    const android = document.getElementById("dlAndroid");
    const ios = document.getElementById("dlIos");
    android.classList.toggle("mine", isAndroid);
    ios.classList.toggle("mine", isIOS);
    // карточка «своего» телефона — первой
    if (isIOS) ios.parentNode.insertBefore(ios, android);
    else android.parentNode.insertBefore(android, ios);

    const apkStatus = document.getElementById("apkStatus");
    const apkBtn = document.getElementById("apkBtn");
    // на этой странице и так есть инструкция — всплывающая подсказка для айфона не нужна
    const a2hs = document.getElementById("a2hs");
    if (a2hs) a2hs.classList.remove("show");
    if (inAndroidApp) {
        apkStatus.textContent = "✓ Ты уже в приложении.";
        apkStatus.className = "dl-status ok";
        apkBtn.hidden = true;
    } else if (location.protocol.startsWith("http")) {
        // проверяем, что файл .apk уже лежит рядом с сайтом
        fetch(APK_FILE, { method: "HEAD", cache: "no-store" }).then(r => {
            if (!r.ok) {
                apkBtn.disabled = true;
                apkStatus.textContent = "Файл для Android скоро появится здесь. Загляни чуть позже 💜";
            }
        }).catch(() => {});
    }

    const iosStatus = document.getElementById("iosStatus");
    if (isIOS && standalone) {
        iosStatus.textContent = "✓ Уже на экране «Домой», ты в приложении.";
        iosStatus.className = "dl-status ok";
    } else {
        iosStatus.textContent = "";
        iosStatus.className = "dl-status";
    }
}

async function copySiteLink() {
    const link = location.origin + location.pathname;
    const status = document.getElementById("iosStatus");
    try {
        await navigator.clipboard.writeText(link);
        status.textContent = "Ссылка скопирована. Вставь её в адресную строку Safari.";
    } catch (e) {
        status.textContent = "Ссылка на сайт: " + link;
    }
    status.className = "dl-status ok";
}


/* =============================================================
   ПРОФИЛЬ И ИЗМЕНЕНИЕ ПРЕДПОЧТЕНИЙ
   ============================================================= */
function renderProfilePage() {
    fillUserInfo();
    fillNickEditor();
    renderProfileV31();
    const box = document.getElementById("profilePrefs");

    if (!currentUser || !currentUser.survey) {
        box.innerHTML = "";
        const card = document.createElement("div");
        card.className = "profile-card";
        card.textContent = "Предпочтения пока не заполнены — нажми «Изменить предпочтения», чтобы пройти опрос.";
        box.appendChild(card);
        return;
    }

    renderProfile(box, currentUser.survey, "Твои предпочтения");
}

/* =============================================================
   v31: ПРОФИЛЬ-«ПРОПУСК», ПРОФИЛЬ ДРУГА, СИМВОЛЫ НА ФОНЕ
   ============================================================= */
// наборы символов для фона (только символы, не смайлики: ︎ просит текстовый вид)
const SYMBOL_SETS = [
    { id: "site",    name: "Обычные",  s: ["›", "·", "○", "–", "+", "›", "◦", "›"] },
    { id: "stars",   name: "Звёзды",   s: ["✦", "✧", "★", "☆", "·"] },
    { id: "dots",    name: "Точки",    s: ["•", "◦", "·", "○", "●"] },
    { id: "notes",   name: "Ноты",     s: ["♪", "♫", "♩", "·"] },
    { id: "flowers", name: "Цветы",    s: ["✿", "❀", "❁", "·"] },
    { id: "hearts",  name: "Сердечки", s: ["♡", "♥", "·"] },
    { id: "rhombs",  name: "Ромбы",    s: ["◆", "◇", "❖", "·"] },
    { id: "waves",   name: "Волны",    s: ["~", "≈", "∿", "·"] }
];
const VS15 = "︎";
var fpUser = null;      // чей профиль открыт
var fpData = null;      // данные друга

function symbolSet(id) {
    return SYMBOL_SETS.find(t => t.id === id) || SYMBOL_SETS[0];
}

function applyBgSymbols(id) {
    if (window.glyphSymbols) window.glyphSymbols(symbolSet(id).s.map(c => c === "·" || c === "–" || c === "+" || c === "~" ? c : c + VS15));
}

// псевдослучайные числа, чтобы узор у человека всегда был одинаковый
function seededRandom(seed) {
    let h = 2166136261;
    String(seed || "x").split("").forEach(ch => { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); });
    return () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5) | 0; return ((h >>> 0) % 100000) / 100000; };
}

function drawPattern(el, setId, count, seed, colors) {
    if (!el) return;
    const set = symbolSet(setId).s;
    const r = seededRandom(seed);
    el.innerHTML = "";
    for (let i = 0; i < count; i++) {
        const ch = set[Math.floor(r() * set.length)];
        const it = document.createElement("i");
        it.textContent = ch + VS15;
        it.style.left = (r() * 100).toFixed(1) + "%";
        it.style.top = (r() * 100).toFixed(1) + "%";
        it.style.fontSize = (10 + Math.round(r() * 14)) + "px";
        it.style.color = colors[Math.floor(r() * colors.length)];
        it.style.opacity = (0.14 + r() * 0.22).toFixed(2);
        it.style.transform = "rotate(" + Math.round((r() - 0.5) * 40) + "deg)";
        el.appendChild(it);
    }
}

function drawPassPatterns(prefix, setId, seed) {
    drawPattern(document.getElementById(prefix + "Pattern"), setId, 34, seed + "m", ["#b0c4de", "#c9b3f5", "#8a5ae6", "#6a35d2"]);
    drawPattern(document.getElementById(prefix + "StubPattern"), setId, 18, seed + "s", ["#fff"]);
}

// километры прогулки: минуты пешком × скорость
function walkKm(walk) {
    const p = (walk && walk.params) || {};
    const plan = p.route && p.route.plan;
    if (!plan || !plan.walkMin) return 0;
    return plan.walkMin * walkSpeed(p);
}

function kmText(km) {
    if (!km) return "0";
    return km < 10 ? km.toFixed(1).replace(".", ",") : String(Math.round(km));
}

function minutesText(min) {
    min = Math.round(min || 0);
    if (!min) return "";
    const h = Math.floor(min / 60), m = min % 60;
    return (h ? h + " ч" : "") + (h && m ? " " : "") + (m ? m + " мин" : "");
}

// «с сентября 2026»
function monthYear(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const M = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
    return M[d.getMonth()] + " " + d.getFullYear();
}

// маршрут без точки старта: только места прогулки (так он уходит друзьям)
function publicWalk(walk) {
    const route = walk && walk.params && walk.params.route;
    if (!route) return null;
    const src = Array.isArray(route.legs) && route.legs.length && route.legs[0].stops ? route.legs[0].stops : route.stops;
    const stops = (src || []).filter(s => s && Array.isArray(s.at)).map(s => ({ name: s.name, at: s.at }));
    if (!stops.length) return null;
    return {
        id: walk.id, kind: walk.kind, title: walk.title, created_at: walk.created_at,
        params: { pace: walk.params.pace || null, route: { stops, plan: route.plan || null } }
    };
}

// мини-карта: только места, без дома
function miniMapSvg(walk) {
    const W = 130, H = 150, pad = 26;
    const pw = publicWalk(walk);
    const pts = pw ? pw.params.route.stops.map(s => s.at) : [];
    const r = seededRandom(walk.id || walk.title || "w");
    let svg = `<rect width="${W}" height="${H}" fill="#f4f2fa"/>`;
    svg += `<path d="M0,${H * .8} C${W * .3},${H * .66} ${W * .6},${H * .98} ${W},${H * .74} L${W},${H} L0,${H}Z" fill="#e3eaf4"/>`;
    svg += `<ellipse cx="${W * (.25 + r() * .5)}" cy="${H * (.25 + r() * .25)}" rx="${W * .16}" ry="${H * .17}" fill="#ece5fb"/>`;
    for (let i = 0; i < 6; i++) { const y = r() * H; svg += `<path d="M0,${y} L${W},${y + (r() - .5) * H * .5}" stroke="#fff" stroke-width="${2 + r() * 3}"/>`; }
    for (let i = 0; i < 5; i++) { const x = r() * W; svg += `<path d="M${x},0 L${x + (r() - .5) * W * .3},${H}" stroke="#fff" stroke-width="${2 + r() * 3}"/>`; }
    if (pts.length) {
        const lats = pts.map(p => p[0]), lons = pts.map(p => p[1]);
        const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
        const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
        const spanX = Math.max((maxLon - minLon) * k, 0.002), spanY = Math.max(maxLat - minLat, 0.002);
        const scale = Math.min((W - 2 * pad) / spanX, (H - 2 * pad - 24) / spanY);
        const cx = (minLon + maxLon) / 2, cy = (minLat + maxLat) / 2;
        const xy = pts.map(p => [W / 2 + (p[1] - cx) * k * scale, H / 2 + 12 - (p[0] - cy) * scale]);
        let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
        for (let i = 1; i < xy.length; i++) {
            const a = xy[i - 1], b = xy[i], m = (a[0] + b[0]) / 2;
            d += ` C${m.toFixed(1)},${a[1].toFixed(1)} ${m.toFixed(1)},${b[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
        }
        svg += `<path d="${d}" fill="none" stroke="#6a35d2" stroke-opacity=".18" stroke-width="11" stroke-linecap="round"/>`;
        svg += `<path d="${d}" fill="none" stroke="#6a35d2" stroke-width="4" stroke-linecap="round"/>`;
        xy.slice(0, -1).forEach(q => { svg += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4.5" fill="#fff" stroke="#6a35d2" stroke-width="2.5"/>`; });
        const e = xy[xy.length - 1];
        svg += `<g transform="translate(${(e[0] - 10).toFixed(1)},${(e[1] - 26).toFixed(1)})"><path d="M10 0C4.5 0 0 4.5 0 10c0 7.3 10 16 10 16s10-8.7 10-16C20 4.5 15.5 0 10 0z" fill="#6a35d2"/><circle cx="10" cy="10" r="4" fill="#fff"/></g>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg>`;
}

// карточка-«корешок» маршрута
function routeStub(walk, opts) {
    const card = document.createElement(opts.onClick ? "button" : "div");
    card.className = "route-stub";
    if (opts.onClick) { card.type = "button"; card.addEventListener("click", opts.onClick); }

    const map = document.createElement("div");
    map.className = "mini-map";
    map.innerHTML = miniMapSvg(walk);

    const body = document.createElement("div");
    body.className = "rs-body";
    const title = document.createElement("div");
    title.className = "rs-title";
    title.textContent = walk.title || "Прогулка";
    const meta = document.createElement("div");
    meta.className = "rs-meta";
    const plan = walk.params && walk.params.route && walk.params.route.plan;
    const d = new Date(walk.created_at);
    meta.textContent = [isNaN(d) ? "" : d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }), plan ? minutesText(plan.minutes) : ""].filter(Boolean).join(" · ");
    body.append(title, meta);
    if (opts.goText) {
        const go = document.createElement("button");
        go.type = "button";
        go.className = "rs-go";
        go.textContent = opts.goText;
        go.addEventListener("click", e => { e.stopPropagation(); opts.onGo(go); });
        body.appendChild(go);
    }

    const km = document.createElement("div");
    km.className = "rs-km";
    km.innerHTML = `<b>${kmText(walkKm(walk))}</b><small>км</small>`;

    card.append(map, body, km);
    return card;
}

// v31.1: фото друга (или первая буква ника)
function setPhoto(el, avatar, name) {
    if (!el) return;
    el.textContent = avatar ? "" : String(name || "?").charAt(0).toUpperCase();
    el.style.backgroundImage = avatar ? `url("${avatar}")` : "";
    el.style.backgroundSize = avatar ? "cover" : "";
    el.style.backgroundPosition = avatar ? "center" : "";
    el.classList.toggle("has-photo", !!avatar);
}

function interestTags(list) {
    return (list || []).slice(0, 3).map(k => (labels.cityInterests && labels.cityInterests[k]) || k);
}

function fillTags(el, words) {
    el.innerHTML = "";
    words.forEach(w => {
        const t = document.createElement("span");
        t.className = "tag";
        t.textContent = w;
        el.appendChild(t);
    });
}

/* ---------- свой профиль ---------- */
async function renderProfileV31() {
    if (!currentUser) return;
    closeNickEdit();
    const since = currentUser.created ? monthYear(currentUser.created) : "";
    document.getElementById("profileSince").textContent = since ? "С нами с " + since : "";
    fillTags(document.getElementById("profileTags"), interestTags(currentUser.survey && currentUser.survey.cityInterests));
    setShowRoutesUI(!!currentUser.show_routes);
    renderSymSet();
    drawPassPatterns("profile", currentUser.bg_symbols, currentUser.username);

    // друзья
    let friends = [];
    try { friends = onlyFriends(await loadFriends()); } catch (e) { /* без друзей */ }
    document.getElementById("profileFriendsNum").textContent = friends.length;
    const dots = document.getElementById("profileFriendDots");
    dots.innerHTML = "";
    friends.slice(0, 4).forEach(f => {
        const i = document.createElement("i");
        setPhoto(i, f.avatar, f.username);
        i.title = "@" + f.username;
        dots.appendChild(i);
    });
    if (friends.length > 4) { const i = document.createElement("i"); i.textContent = "+" + (friends.length - 4); dots.appendChild(i); }
    if (!friends.length) { const em = document.createElement("em"); em.style.marginLeft = "0"; em.textContent = "Пока никого — позови друга по нику"; dots.appendChild(em); }

    // маршруты и километры
    const box = document.getElementById("profileRoutes");
    box.innerHTML = '<p class="subtitle">Загружаем…</p>';
    let list = [];
    try { list = await auth.listWalks(); } catch (e) { box.innerHTML = ""; showMsg("profileMsg", humanError(e)); return; }
    const km = list.reduce((a, w) => a + walkKm(w), 0);
    document.getElementById("profileKm").textContent = kmText(km) + " км";
    document.getElementById("profileWalksNum").textContent = list.length;
    const withRoute = list.filter(w => w.params && w.params.route);
    document.getElementById("profileRoutesCount").textContent = withRoute.length > 4 ? "4 из " + withRoute.length : "";
    document.getElementById("profileAllWalks").hidden = !list.length;
    box.innerHTML = "";
    if (!withRoute.length) {
        box.innerHTML = '<div class="pass-empty"><b>Пока ни одного маршрута</b><p>Собери первую прогулку, и она появится на твоём пропуске.</p><div class="row"><button class="btn-primary" onclick="startBuilder()">Построить маршрут</button></div></div>';
        return;
    }
    withRoute.slice(0, 4).forEach(w => box.appendChild(routeStub(w, { onClick: () => openRoute(w) })));
}

/* ---------- смена ника на пропуске ---------- */
let nickCheckTimer = null;
function openNickEdit() {
    document.getElementById("profilePass").classList.add("editing");
    fillNickEditor();
    nickLiveCheck();
    const input = document.getElementById("profileNick");
    input.focus();
    input.select();
}

function closeNickEdit() {
    document.getElementById("profilePass").classList.remove("editing");
}

function setNickHint(text, cls) {
    document.getElementById("profileNickText").textContent = text;
    const hint = document.getElementById("profileNickHint");
    hint.classList.toggle("bad", cls === "bad");
    hint.classList.toggle("ok", cls === "ok");
}

function nickLiveCheck() {
    const input = document.getElementById("profileNick");
    const nick = cleanNick(input.value);
    const btn = document.getElementById("saveNickBtn");
    clearTimeout(nickCheckTimer);
    const base = "3–20 символов: латиница, цифры, точка и _. По нику тебя находят друзья.";
    if (!currentUser || nick === currentUser.username) { setNickHint(base, ""); btn.disabled = false; return; }
    if (nick.length < 3) { setNickHint(nick.length ? "Минимум 3 символа" : base, nick.length ? "bad" : ""); btn.disabled = true; return; }
    btn.disabled = false;
    setNickHint(base, "");
    nickCheckTimer = setTimeout(async () => {
        let taken = null;
        try { taken = await auth.nickTaken(nick); } catch (e) { taken = null; }
        if (cleanNick(input.value) !== nick) return;
        if (taken === true) { setNickHint("Ник @" + nick + " уже занят, попробуй другой", "bad"); btn.disabled = true; }
        else if (taken === false) setNickHint("@" + nick + " свободен", "ok");
    }, 350);
}
document.getElementById("profileNick").addEventListener("input", () => setTimeout(nickLiveCheck, 0));
document.getElementById("profileNick").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); saveNick(); }
    if (e.key === "Escape") closeNickEdit();
});

/* ---------- «Показывать мои маршруты» ---------- */
function setShowRoutesUI(on) {
    const t = document.getElementById("showRoutesToggle");
    t.setAttribute("aria-checked", on ? "true" : "false");
    document.getElementById("showRoutesState").textContent = on ? "Друзья видят маршруты" : "Маршруты видишь только ты";
}

// понятное сообщение, если в базе ещё нет новых колонок
function v31Error(err) {
    const m = String((err && (err.message || err.details)) || "");
    if (/show_routes|bg_symbols|friend_profile|friend_walks|column|schema cache|function/i.test(m)) {
        return "Чтобы это сохранилось, нужно один раз запустить в Supabase файл supabase-profile-v31.sql.";
    }
    return humanError(err);
}

async function toggleShowRoutes() {
    hideMsg("profileMsg");
    const on = !currentUser.show_routes;
    setShowRoutesUI(on);
    try {
        await auth.updateProfile({ show_routes: on });
        currentUser.show_routes = on;
        showMsg("profileMsg", on ? "Готово! Друзья теперь видят твои маршруты (без точки старта)." : "Маршруты скрыты. Их видишь только ты.", "ok");
    } catch (err) {
        setShowRoutesUI(!on);
        showMsg("profileMsg", v31Error(err));
    }
}

/* ---------- символы на фоне ---------- */
function renderSymSet() {
    const box = document.getElementById("symSet");
    const cur = symbolSet(currentUser && currentUser.bg_symbols).id;
    box.innerHTML = "";
    SYMBOL_SETS.forEach(t => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = t.id === cur ? "on" : "";
        b.setAttribute("aria-pressed", t.id === cur ? "true" : "false");
        const sample = t.s.filter(x => x !== "·").slice(0, 2).map(x => x + VS15).join("");
        b.innerHTML = `<b>${sample}</b><small>${t.name}</small>`;
        b.addEventListener("click", () => pickBgSymbols(t.id));
        box.appendChild(b);
    });
}

async function pickBgSymbols(id) {
    hideMsg("profileMsg");
    const before = currentUser.bg_symbols || null;
    const value = id === "site" ? null : id;
    currentUser.bg_symbols = value;
    renderSymSet();
    drawPassPatterns("profile", value, currentUser.username);
    applyBgSymbols(value);
    try {
        await auth.updateProfile({ bg_symbols: value });
    } catch (err) {
        currentUser.bg_symbols = before;
        renderSymSet();
        drawPassPatterns("profile", before, currentUser.username);
        applyBgSymbols(before);
        showMsg("profileMsg", v31Error(err));
    }
}

/* ---------- профиль друга ---------- */
function openFriendProfile(username) {
    fpUser = username;
    fpData = null;
    go("friendProfile");
}

async function renderFriendProfile() {
    const name = fpUser;
    if (!name) return go("friends");
    document.getElementById("fpName").textContent = "@" + name;
    setPhoto(document.getElementById("fpAvatar"), null, name);
    document.getElementById("fpSince").textContent = "";
    document.getElementById("fpTags").innerHTML = "";
    document.getElementById("fpRoutesTitle").textContent = "Маршруты @" + name;
    document.getElementById("fpRoutesCount").textContent = "";
    document.getElementById("fpLocked").hidden = true;
    document.getElementById("fpWalkBtn").onclick = () => walkWithFriend(name);
    ["fpKm", "fpWalksNum", "fpFriendsNum"].forEach(id => { document.getElementById(id).textContent = "…"; });
    drawPassPatterns("fp", null, name);
    const box = document.getElementById("fpRoutes");
    box.innerHTML = '<p class="subtitle">Загружаем…</p>';

    let data;
    try {
        data = await auth.friendProfile(name);
    } catch (err) {
        box.innerHTML = "";
        showMsg("fpMsg", v31Error(err));
        return;
    }
    if (fpUser !== name || currentScreen !== "friendProfile") return;
    if (!data) {
        box.innerHTML = "";
        showMsg("fpMsg", "Профиль видят только друзья. Сначала добавьте друг друга в друзья.");
        return;
    }
    fpData = data;
    setPhoto(document.getElementById("fpAvatar"), data.avatar, data.username);
    applyBgSymbols(data.bg_symbols);
    drawPassPatterns("fp", data.bg_symbols, data.username);
    document.getElementById("fpName").textContent = "@" + data.username;
    document.getElementById("fpSince").textContent = data.friends_since ? "Вы друзья с " + monthYear(data.friends_since) : "Вы друзья";
    fillTags(document.getElementById("fpTags"), interestTags(data.interests));
    document.getElementById("fpKm").textContent = kmText(data.walk_km) + " км";
    document.getElementById("fpWalksNum").textContent = data.walks_count;
    document.getElementById("fpFriendsNum").textContent = data.friends_count;

    if (!data.show_routes) {
        box.innerHTML = "";
        document.getElementById("fpLockedTitle").textContent = "@" + data.username + " пока не показывает маршруты";
        document.getElementById("fpLockedText").textContent = "Когда в профиле включат «Показывать мои маршруты», здесь появятся прогулки. А пока можно позвать гулять вместе.";
        document.getElementById("fpLocked").hidden = false;
        return;
    }

    let walks = [];
    try { walks = await auth.friendWalks(data.username); } catch (err) { box.innerHTML = ""; showMsg("fpMsg", v31Error(err)); return; }
    if (fpUser !== name) return;
    box.innerHTML = "";
    if (!walks.length) {
        document.getElementById("fpLockedTitle").textContent = "Маршрутов пока нет";
        document.getElementById("fpLockedText").textContent = "@" + data.username + " ещё не сохранил(а) ни одной прогулки с маршрутом.";
        document.getElementById("fpLocked").hidden = false;
        return;
    }
    document.getElementById("fpRoutesCount").textContent = walks.length > 6 ? "6 из " + walks.length : "";
    walks.slice(0, 6).forEach(w => box.appendChild(routeStub(w, {
        goText: "Пройти этот маршрут →",
        onGo: btn => walkFriendRoute(w, data.username, btn)
    })));
}

// «Пройти этот маршрут»: копируем маршрут друга к себе (без его старта) и открываем на карте
async function walkFriendRoute(fw, username, btn) {
    const stops = (fw.params.route.stops || []).filter(s => Array.isArray(s.at));
    if (!stops.length) return;
    btn.disabled = true;
    btn.textContent = "Открываем…";
    const first = stops[0];
    const rest = stops.length > 1 ? stops.slice(1) : stops;
    const params = {
        start: first.name || "Первая точка",
        pace: fw.params.pace || undefined,
        fromFriend: username,
        route: { v: 1, start: first.at, stops: rest, plan: fw.params.route.plan || null, ai: null, trip: null }
    };
    try {
        const saved = await auth.addWalk({ kind: "full", title: fw.title || ("Маршрут @" + username), params });
        updateWalksCount();
        openRoute(saved);
    } catch (err) {
        btn.disabled = false;
        btn.textContent = "Пройти этот маршрут →";
        showMsg("fpMsg", humanError(err));
    }
}

function editPreferences() {
    openSurvey("edit", currentUser && currentUser.survey);
}

async function saveSurvey() {
    const btn = document.getElementById("nextBtn");
    const survey = JSON.parse(JSON.stringify(answers));

    btn.disabled = true;
    btn.textContent = "Сохраняем…";

    try {
        await auth.updateSurvey(survey);
        currentUser.survey = survey;
        go("profile");
        showMsg("profileMsg", "Предпочтения обновлены ✓", "ok");
    } catch (err) {
        showMsg("surveyMsg", humanError(err));
        updateNextButton();
    }
}


/* =============================================================
   ПОДПИСИ ДЛЯ ПАРАМЕТРОВ ПРОГУЛКИ
   ============================================================= */
