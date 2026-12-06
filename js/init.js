function loadScript(src, integrity) {
    return new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; }
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

let recoveryMode = false;

async function init() {
    if (isConfigured) {
        try {
            // v36: точная версия и проверка целостности — подменённый файл браузер не запустит
            const SB_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
            const SB_SRI = "sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV";
            // медленная сеть: одна повторная попытка, прежде чем уйти в демо-режим
            await loadScript(SB_JS, SB_SRI).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => loadScript(SB_JS, SB_SRI)));
            sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            auth = cloud;

            // человек пришёл по ссылке «сбросить пароль» из письма
            sb.auth.onAuthStateChange(event => {
                if (event === "PASSWORD_RECOVERY") {
                    recoveryMode = true;
                    go("newPassword");
                }
            });
        } catch (e) {
            console.warn("Supabase не загрузился — включаю демо-режим", e);
            auth = demo;
        }
    }

    document.getElementById("demoBadge").classList.toggle("show", auth === demo);

    const isRecovery = recoveryMode || location.hash.includes("type=recovery");

    try {
        const user = await auth.restore();
        if (user && !isRecovery && !recoveryMode) {
            enterApp(user);
        }
    } catch (e) {
        console.warn(e);
    }

    // v36: ссылка на прогулку (?walk=…) открывается и без входа
    const shareToken = new URLSearchParams(location.search).get("walk");
    if (shareToken && sb && await openSharedWalk(shareToken)) return;

    if (isRecovery) go("newPassword");
    // ссылку на документ открыли в новой вкладке (#privacy, #consent)
    else if (location.hash === "#privacy" || location.hash === "#consent") openLegal(location.hash.slice(1));
    // v30.4: прямая ссылка на страницу «Скачать» (…/#download)
    else if (location.hash === "#download") go("download");
}


/* =============================================================
   v34: TELEGRAM — кнопка «Подключить Telegram», «Мои адреса» в аккаунте,
   режим мини-приложения (?tg=1): сразу кабинет, вход без пароля
   ============================================================= */
const TG_BOT = "tochka_vstrechi_app";
const TG_LOGIN_URL = SUPABASE_URL ? SUPABASE_URL.replace(/\/+$/, "") + "/functions/v1/telegram-login" : "";
// v36: скрипт Telegram грузится асинхронно (без document.write), поэтому TGA выставляется в init()
let TGA = null;
function readTGA() {
    TGA = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) ? window.Telegram.WebApp : null;
}
readTGA();
const TG_PARAMS = new URLSearchParams(location.search);
let tgState = null;          // {linked, notify, remind} или null, если SQL v34 ещё не запущен

async function tgLoginCall(action, extraHeaders) {
    const r = await fetch(TG_LOGIN_URL, {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json", apikey: SUPABASE_KEY }, extraHeaders || {}),
        body: JSON.stringify({ action, initData: TGA.initData })
    });
    return r.json();
}

// ---------- «Мои адреса» в аккаунте (таблица user_places) ----------
async function placesPull() {
    if (auth !== cloud || !currentUser) return;
    const k = placesKey();
    const { data, error } = await sb.from("user_places").select("places").eq("user_id", currentUser.id).maybeSingle();
    if (error) return;                         // SQL v34 ещё не запущен — адреса живут на устройстве, как в v33
    if (data && Array.isArray(data.places)) {
        try { localStorage.setItem(k, JSON.stringify(data.places)); } catch (e) {}
        if (typeof renderPlacesCard === "function") { renderPlacesCard(); refreshPlaceRows(); }
    } else {
        const local = getPlaces();
        if (local.length) placesPush(local);   // перенос адресов с устройства в аккаунт
    }
    const hint = document.querySelector("#placesCard .hint");
    if (hint) hint.textContent = "Сохрани дом или работу один раз — и выбирай их в маршруте и в Telegram одним нажатием. Адреса видишь только ты, друзьям мы показываем только станцию.";
}

function placesPush(list) {
    if (auth !== cloud || !currentUser || !sb) return;
    sb.from("user_places").upsert({ user_id: currentUser.id, places: list.slice(0, PLACES_MAX), updated_at: new Date().toISOString() })
        .then(({ error }) => { if (error) console.warn("user_places", error.message); });
}

const _setPlacesV33 = setPlaces;
setPlaces = function (list) {
    _setPlacesV33(list);
    placesPush(getPlaces());
};

// ---------- карточка «Telegram» в профиле ----------
async function tgLoad() {
    if (auth === demo) return { linked: false, demo: true };
    const { data, error } = await sb.rpc("my_telegram");
    if (error) return null;
    return (Array.isArray(data) ? data[0] : data) || { linked: false };
}

async function renderTgCard() {
    const card = document.getElementById("tgCard");
    if (!card || !currentUser) return;
    tgState = await tgLoad().catch(() => null);
    if (!tgState) { card.hidden = true; return; }
    card.hidden = false;
    const text = document.getElementById("tgText"), btns = document.getElementById("tgBtns");
    btns.innerHTML = "";
    const mk = (label, cls, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = cls; b.textContent = label;
        b.addEventListener("click", fn);
        btns.appendChild(b);
        return b;
    };
    if (tgState.linked) {
        card.classList.add("on");
        text.textContent = "Подключён. Приглашения и ответы друзей приходят в @" + TG_BOT + ".";
        mk(tgState.remind ? "Напоминать за 2 часа: да" : "Напоминать за 2 часа: нет", "btn-secondary", async e => {
            e.target.disabled = true;
            await sb.rpc("telegram_settings", { p_remind: !tgState.remind });
            renderTgCard();
        });
        mk("Отвязать", "btn-secondary soft", async e => {
            e.target.disabled = true;
            await sb.rpc("telegram_unlink");
            toast("Telegram отвязан");
            renderTgCard();
        });
    } else {
        card.classList.remove("on");
        text.textContent = "Приглашения от друзей будут приходить в Telegram, а ответить можно одной кнопкой. Номер телефона не нужен.";
        mk(TGA ? "Подключить этот Telegram" : "Подключить Telegram", "btn-primary", tgConnect);
    }
}

async function tgConnect(e) {
    const b = e && e.target;
    if (auth === demo) return toast("В демо-режиме Telegram не подключить");
    if (b) b.disabled = true;
    try {
        if (TGA) {
            // мы уже внутри Telegram — привязываем сразу
            const { data } = await sb.auth.getSession();
            const res = await tgLoginCall("link", { Authorization: "Bearer " + data.session.access_token });
            if (!res.linked) throw new Error(res.error || "link");
            toast("Telegram подключён ✓");
            return renderTgCard();
        }
        const { data: code, error } = await sb.rpc("telegram_link_code");
        if (error) throw error;
        const url = "https://t.me/" + TG_BOT + "?start=link_" + code;
        const w = window.open(url, "_blank");
        if (!w) location.href = url;
        const text = document.getElementById("tgText");
        text.textContent = "Открыли бота — нажми там «Старт». Потом вернись сюда, карточка обновится.";
        // ждём, пока человек нажмёт «Старт» в боте (до 2 минут)
        let tries = 0;
        const t = setInterval(async () => {
            tries++;
            const st = await tgLoad().catch(() => null);
            if ((st && st.linked) || tries > 24 || currentScreen !== "profile") {
                clearInterval(t);
                renderTgCard();
                if (st && st.linked) toast("Telegram подключён ✓");
            }
        }, 5000);
    } catch (err) {
        if (b) b.disabled = false;
        toast("Не получилось подключить Telegram. Попробуй ещё раз.");
        console.warn(err);
    } finally {
        if (b && !TGA) setTimeout(() => { b.disabled = false; }, 3000);
    }
}

// ---------- переходы ----------
const _enterAppV33 = enterApp;
enterApp = function (user) {
    _enterAppV33(user);
    placesPull().catch(() => {});
    if (TGA) tgAfterLogin().catch(e => console.warn(e));
};

const _goV33 = go;
go = function (id) {
    _goV33(id);
    if (id === "profile") renderTgCard();
    if (TGA && TGA.BackButton) {
        if (["home", "welcome", "login", "authChoice"].includes(currentScreen)) TGA.BackButton.hide();
        else TGA.BackButton.show();
    }
};

// ---------- мини-приложение ----------
let tgLinkTried = false;
async function tgAfterLogin() {
    // вошли ником и паролем внутри Telegram — сразу привязываем этот Telegram
    if (!tgLinkTried && auth === cloud) {
        tgLinkTried = true;
        const st = await tgLoad().catch(() => null);
        if (st && !st.linked) {
            const { data } = await sb.auth.getSession();
            const res = await tgLoginCall("link", { Authorization: "Bearer " + data.session.access_token }).catch(() => ({}));
            if (res.linked) toast("Telegram подключён ✓ Приглашения будут приходить в бот");
        }
    }
    tgOpenTarget();
}

// куда вести из кнопки бота: ?go=invite|invites|places|login, ?inv=<id>&do=accept|time
let tgTargetDone = false;
async function tgOpenTarget() {
    if (tgTargetDone) return;
    tgTargetDone = true;
    const where = TG_PARAMS.get("go"), inv = TG_PARAMS.get("inv"), act = TG_PARAMS.get("do");
    if (where === "invite") return go("friends");
    if (where === "places") {
        go("profile");
        setTimeout(() => { const c = document.getElementById("placesCard"); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 200);
        return;
    }
    if (inv) {
        go("home");
        await renderInvites().catch(() => {});
        const card = document.querySelector('#homeInvites .invite[data-inv="' + CSS.escape(inv) + '"]');
        if (!card) return toast("Это приглашение уже закрыто");
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        const want = act === "accept" ? ["Иду", "Подходит"] : act === "time" ? ["Другое время"] : ["Открыть маршрут →", "Маршрут →"];
        const b = [...card.querySelectorAll(".invite-btns button")].find(x => want.includes(x.textContent));
        if (b && act) b.click();
        else if (b && !act) b.click();
    }
}

function tgPaint() {
    if (!TGA) return;
    const c = document.documentElement.dataset.theme === "dark" ? "#110e1c" : "#f9f9fb";
    try {
        if (TGA.setHeaderColor) TGA.setHeaderColor(c);
        if (TGA.setBackgroundColor) TGA.setBackgroundColor(c);
    } catch (e) {}
}
function setupTg() {
    if (!TGA) return;
    document.documentElement.classList.add("tg");
    try {
        TGA.ready();
        TGA.expand();
        tgPaint();
        if (TGA.disableVerticalSwipes) TGA.disableVerticalSwipes();     // свайп вниз не закрывает приложение во время прокрутки
        if (TGA.BackButton) TGA.BackButton.onClick(() => go(currentUser ? "home" : "welcome"));
    } catch (e) {}
}

const _initV33 = init;
init = async function () {
    if (window.tgReady) { await window.tgReady; readTGA(); setupTg(); }
    if (!navigator.onLine) showOfflineRoute();
    await _initV33();
    if (!TGA) return;
    if (currentUser) return;                    // уже вошли раньше на этом телефоне
    if (auth !== cloud || !TG_LOGIN_URL) return go("authChoice");
    // вход без пароля: Telegram подтверждает, кто открыл приложение
    try {
        const res = await tgLoginCall("session");
        if (res.linked && res.token_hash) {
            const { error } = await sb.auth.verifyOtp({ token_hash: res.token_hash, type: "magiclink" });
            if (!error) {
                const user = await auth.restore();
                if (user) return enterApp(user);
            }
        }
    } catch (e) { console.warn("telegram-login", e); }
    // Telegram ещё не привязан: один раз входим ником и паролем (или регистрируемся)
    go(TG_PARAMS.get("go") === "login" ? "login" : "authChoice");
    toast("Войди один раз — дальше приложение будет открываться само");
};

init().catch(e => console.warn(e)).finally(() => document.documentElement.classList.remove("booting"));
// на всякий случай: если интернет совсем медленный, через 8 секунд показываем сайт как есть
setTimeout(() => document.documentElement.classList.remove("booting"), 8000);


// v36: без интернета — последний маршрут списком
function showOfflineRoute() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem("tv_last_route") || "null"); } catch (e) { /* ок */ }
    if (!last || !Array.isArray(last.stops) || !last.stops.length) return;
    document.getElementById("offlineTitle").textContent = last.title || "Последняя прогулка";
    const ol = document.getElementById("offlineStops");
    ol.textContent = "";
    last.stops.forEach(s => {
        const li = document.createElement("li");
        li.textContent = s.name + (s.todo ? " — " + s.todo : "");
        ol.appendChild(li);
    });
    document.getElementById("offlineRoute").hidden = false;
}
