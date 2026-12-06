/* =============================================================
   НАСТРОЙКИ SUPABASE
   -------------------------------------------------------------
   Ключи теперь хранятся в отдельном файле config.js
   (он лежит рядом с index.html). Если файла нет или он пустой,
   сайт работает в ДЕМО-РЕЖИМЕ: аккаунты только в этом браузере.
   ============================================================= */
const CONFIG = window.TV_CONFIG || {};
const SUPABASE_URL = (CONFIG.url || "").trim();
const SUPABASE_KEY = (CONFIG.key || "").trim();


/* =============================================================
   ЭКРАНЫ
   ============================================================= */
const screens = [...document.querySelectorAll(".screen")];
let currentScreen = "welcome";

const PRIVATE_SCREENS = ["home", "walkBuilder", "quickWalk", "routeSoon", "myWalks", "friends", "profile", "friendProfile", "feedback"];

function go(id) {
    // экраны после входа не открываются без аккаунта
    if (PRIVATE_SCREENS.includes(id) && !currentUser) id = "welcome";

    screens.forEach(s => s.classList.toggle("active", s.id === id));
    currentScreen = id;
    window.scrollTo(0, 0);
    closeMenu();

    document.querySelectorAll(".drawer-item[data-go]").forEach(b => {
        b.classList.toggle("active", b.dataset.go === id);
    });

    if (window.glyphWake) window.glyphWake();
    if (id === "myWalks") renderWalks();
    if (id === "download") renderDownload();
    if (id === "friends") renderFriends();
    if (id === "profile") renderProfilePage();
    if (id === "profile" && typeof renderPlacesCard === "function") { document.getElementById("placeForm").hidden = true; renderPlacesCard(); }
    if ((id === "walkBuilder" || id === "quickWalk") && typeof refreshPlaceRows === "function") refreshPlaceRows();
    if (id === "friendProfile") renderFriendProfile();
    // v31: символы на фоне — свои, а в профиле друга — его
    if (typeof applyBgSymbols === "function") applyBgSymbols(id === "friendProfile" && fpData ? fpData.bg_symbols : (currentUser && currentUser.bg_symbols));
    if (id === "home") updateWalksCount();
    if (id === "home" || id === "friends") renderInvites();
    if (id === "routeSoon" && currentRouteWalk) showRoute(currentRouteWalk);
    else if (typeof stopNav === "function") stopNav();

    // сбрасываем сообщения форм при переходе
    document.querySelectorAll(".form-msg").forEach(m => {
        m.className = "form-msg";
        m.textContent = "";
    });
}

document.getElementById("logo").addEventListener("click", () => goHome());

// карточки-кнопки открываются и с клавиатуры (Enter / пробел)
document.querySelectorAll('[role="button"]').forEach(el => {
    el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            el.click();
        }
    });
});


/* =============================================================
   ЧАСЫ «МОСКВА 14:32»
   ============================================================= */
function tickClock() {
    const c2 = document.getElementById("clock2");
    if (c2) c2.textContent = new Date().toLocaleTimeString("ru-RU", { timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit" });
    document.getElementById("clock").textContent =
        new Date().toLocaleTimeString("ru-RU", {
            timeZone: "Europe/Moscow",
            hour: "2-digit",
            minute: "2-digit"
        });
}
tickClock();
setInterval(tickClock, 10000);


/* =============================================================
   ФОН: СИМВОЛЫ, КОТОРЫЕ ПРОЯВЛЯЮТСЯ ЗА КУРСОРОМ
   ============================================================= */
(function glyphField() {
    const canvas = document.getElementById("glyphs");
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const CELL = 22;                  // размер клетки сетки
    const RADIUS = 140;               // радиус вокруг курсора
    let SYMBOLS = ["›", "·", "○", "–", "+", "›", "◦", "›"];   // v31: набор меняется в профиле
    const COLORS = ["#b0c4de", "#c9b3f5", "#8a5ae6", "#6a35d2"];

    let w, h, cols, rows, energy, glyph, dpr;
    let sprites = [];                 // заранее нарисованные символы — так намного быстрее
    const active = new Set();         // только клетки, которые сейчас светятся
    const pointer = { x: 0, y: 0, moved: 0 };
    let running = false;
    let lastMove = -1e9;

    function buildSprites() {
        const size = Math.ceil(CELL * dpr);
        sprites = COLORS.map(color => SYMBOLS.map(symbol => {
            const c = document.createElement("canvas");
            c.width = c.height = size;
            const x = c.getContext("2d");
            x.scale(dpr, dpr);
            x.font = "600 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
            x.textAlign = "center";
            x.textBaseline = "middle";
            x.fillStyle = color;
            x.fillText(symbol, CELL / 2, CELL / 2);
            return c;
        }));
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = Math.ceil(w / CELL) + 1;
        rows = Math.ceil(h / CELL) + 1;
        energy = new Float32Array(cols * rows);
        glyph = new Uint8Array(cols * rows).map(() => Math.floor(Math.random() * SYMBOLS.length));
        active.clear();
        buildSprites();
        wake();
    }

    function excite(px, py, strength) {
        const c0 = Math.max(0, Math.floor((px - RADIUS) / CELL));
        const c1 = Math.min(cols - 1, Math.ceil((px + RADIUS) / CELL));
        const r0 = Math.max(0, Math.floor((py - RADIUS) / CELL));
        const r1 = Math.min(rows - 1, Math.ceil((py + RADIUS) / CELL));
        const R2 = RADIUS * RADIUS;

        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                const dx = c * CELL + CELL / 2 - px;
                const dy = r * CELL + CELL / 2 - py;
                const d2 = dx * dx + dy * dy;
                if (d2 > R2) continue;

                let f = 1 - Math.sqrt(d2) / RADIUS;
                f = f * f * strength * (0.75 + Math.random() * 0.25);

                const i = r * cols + c;
                if (f > energy[i]) {
                    energy[i] = f;
                    active.add(i);
                }
            }
        }
    }

    // «призрак» гуляет по экрану только на заставке и только если мышь не двигается
    function ghostOn(now) {
        return !reduceMotion &&
            typeof currentScreen !== "undefined" && currentScreen === "welcome" &&
            now - lastMove > 2500 &&
            !document.hidden;
    }

    function frame(now) {
        ctx.clearRect(0, 0, w, h);

        if (now - lastMove < 120) {
            excite(pointer.x, pointer.y, 1);
        } else if (ghostOn(now)) {
            const gx = w * (0.5 + 0.36 * Math.sin(now / 5200));
            const gy = h * (0.5 + 0.30 * Math.sin(now / 3700 + 1.3));
            excite(gx, gy, 0.55);
        }

        for (const i of active) {
            const e = energy[i];
            if (e < 0.03) {
                energy[i] = 0;
                active.delete(i);
                continue;
            }
            if (Math.random() < 0.02) glyph[i] = Math.floor(Math.random() * SYMBOLS.length);

            const c = i % cols;
            const r = (i - c) / cols;
            const colorIndex = Math.min(COLORS.length - 1, Math.floor(e * COLORS.length));

            ctx.globalAlpha = Math.min(1, e * 1.15);
            ctx.drawImage(sprites[colorIndex][glyph[i]], c * CELL, r * CELL, CELL, CELL);
            energy[i] = e * 0.955;
        }
        ctx.globalAlpha = 1;

        // ничего не светится и курсор стоит — останавливаемся, чтобы не грузить компьютер
        if (active.size === 0 && now - lastMove >= 120 && !ghostOn(now)) {
            running = false;
            return;
        }
        requestAnimationFrame(frame);
    }

    function wake() {
        if (!running) {
            running = true;
            requestAnimationFrame(frame);
        }
    }
    window.glyphWake = wake;

    // v31: поменять набор символов (из профиля)
    window.glyphSymbols = function (list) {
        if (!list || !list.length || list.join("") === SYMBOLS.join("")) return;
        SYMBOLS = list.slice();
        if (glyph) glyph = glyph.map(() => Math.floor(Math.random() * SYMBOLS.length));
        if (dpr) buildSprites();
    };

    function onMove(x, y) {
        pointer.x = x;
        pointer.y = y;
        lastMove = performance.now();
        wake();
    }

    window.addEventListener("pointermove", e => onMove(e.clientX, e.clientY), { passive: true });
    window.addEventListener("touchmove", e => {
        const p = e.touches[0];
        if (p) onMove(p.clientX, p.clientY);
    }, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });

    resize();
})();


/* =============================================================
   ХРАНИЛИЩЕ В БРАУЗЕРЕ (с защитой от ошибок)
   ============================================================= */
const memoryStore = {};
const store = {
    get(key) {
        try {
            const raw = localStorage.getItem(key);
            return raw === null ? null : JSON.parse(raw);
        } catch (e) {
            return key in memoryStore ? memoryStore[key] : null;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            memoryStore[key] = value;
        }
    },
    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            delete memoryStore[key];
        }
    }
};


/* =============================================================
   ОПРОСНИК (логика как в исходном файле)
   ============================================================= */
const questions = [...document.querySelectorAll(".question")];

let currentQuestion = 0;

const emptyAnswers = () => ({
    vibe: [],
    aesthetics: [],
    cityInterests: [],
    evening: [],
    spontaneity: null,
    time: [],
    spending: [],
    dislikes: []
});

let answers = emptyAnswers();

const labels = {
    vibe: {
        dark: "Тёмный и атмосферный",
        cozy: "Мягкий и уютный",
        active: "Активный вечер",
        arthouse: "Артхаусный",
        nature: "Свободный и природный"
    },
    aesthetics: {
        gothic: "Gothic",
        "dark-academia": "Dark academia",
        "light-academia": "Light academia",
        grunge: "Grunge",
        y2k: "Y2K",
        street: "Street",
        indie: "Indie",
        punk: "Punk",
        coquette: "Coquette",
        minimalism: "Minimalism",
        vintage: "Vintage",
        angelcore: "Angelcore",
        cottagecore: "Cottagecore",
        none: "Не ориентируюсь на конкретные эстетики"
    },
    cityInterests: {
        architecture: "Архитектура",
        "street-art": "Стрит-арт",
        nature: "Природа",
        books: "Книги",
        music: "Музыка",
        food: "Еда",
        photo: "Красивые места",
        "pop-culture": "Поп-культура"
    },
    evening: {
        "walk-talk": "Долгая прогулка + разговор",
        "strange-place": "Странные и незнакомые места",
        inside: "Зайти куда-нибудь",
        "beautiful-city": "Красивый вечерний город",
        "active-evening": "Активный вечер",
        quiet: "Тихий вечер"
    },
    spontaneity: {
        plan: "Мне нужен план",
        flexible: "Планируем, но можем отклониться",
        spontaneous: "Чем неожиданнее, тем лучше"
    },
    time: {
        day: "Днём",
        afternoon: "Ближе к вечеру",
        evening: "Вечером",
        "late-evening": "Поздним вечером"
    },
    spending: {
        food: "Еда и напитки",
        events: "Мероприятия",
        museums: "Выставки и музеи",
        shops: "Магазины",
        entertainment: "Развлечения",
        free: "Предпочитаю бесплатные варианты"
    },
    dislikes: {
        crowds: "Слишком много людей",
        noise: "Шум",
        walking: "Слишком много ходьбы",
        expensive: "Дорогие места",
        schedule: "Слишком плотный план",
        boring: "Скучные достопримечательности",
        transport: "Слишком много транспорта",
        none: "Ничего из этого"
    }
};

// режимы опроса: "register" — при регистрации, "edit" — изменение
// предпочтений в профиле, "friend" — опрос за другого человека
let surveyMode = "register";

const SURVEY_MODES = {
    register: { label: "Знакомство", note: "", done: "Готово ✓" },
    edit: { label: "Изменение предпочтений", note: "Твои прошлые ответы уже отмечены — поменяй то, что хочется.", done: "Сохранить ✓" },
    friend: { label: "Опрос за друга", note: "Отвечай так, как ответил(а) бы человек, с которым идёшь гулять.", done: "Готово ✓" }
};

function openSurvey(mode, preset) {
    surveyMode = mode;
    answers = Object.assign(emptyAnswers(), preset ? JSON.parse(JSON.stringify(preset)) : {});
    currentQuestion = 0;

    const cfg = SURVEY_MODES[mode];
    document.getElementById("surveyLabel").textContent = cfg.label;
    const note = document.getElementById("surveyNote");
    note.textContent = cfg.note;
    note.hidden = !cfg.note;

    go("survey");
    updateScreen();
}

function startSurvey() {
    openSurvey("register");
}

function backToSurvey() {
    surveyMode = "register";
    currentQuestion = questions.length - 1;
    go("survey");
    updateScreen();
}

function updateScreen() {
    questions.forEach((question, index) => {
        question.classList.toggle("active", index === currentQuestion);
    });

    const progress = ((currentQuestion + 1) / questions.length) * 100;
    document.getElementById("progressBar").style.width = progress + "%";
    document.getElementById("stepCounter").textContent =
        `${currentQuestion + 1} / ${questions.length}`;

    restoreCurrentSelections();
    updateNextButton();
}

function updateNextButton() {
    const question = questions[currentQuestion];
    const key = question.dataset.key;

    const hasAnswer = question.dataset.multiple === "true"
        ? answers[key].length > 0
        : answers[key] !== null;

    const nextBtn = document.getElementById("nextBtn");
    nextBtn.disabled = !hasAnswer;
    nextBtn.textContent = currentQuestion === questions.length - 1
        ? SURVEY_MODES[surveyMode].done
        : "Далее →";
}

function restoreCurrentSelections() {
    const question = questions[currentQuestion];
    const key = question.dataset.key;

    question.querySelectorAll(".option").forEach(option => {
        const value = option.dataset.value;
        option.classList.toggle(
            "selected",
            question.dataset.multiple === "true"
                ? answers[key].includes(value)
                : answers[key] === value
        );
    });
}

function selectOption(option) {
    const question = option.closest(".question");
    const key = question.dataset.key;
    const value = option.dataset.value;

    if (question.dataset.multiple === "true") {
        if (value === "none") {
            answers[key] = ["none"];
        } else {
            answers[key] = answers[key].filter(item => item !== "none");
            if (answers[key].includes(value)) {
                answers[key] = answers[key].filter(item => item !== value);
            } else {
                answers[key].push(value);
            }
        }
    } else {
        answers[key] = value;
    }

    restoreCurrentSelections();
    updateNextButton();
}

questions.forEach(q => {
    q.querySelectorAll(".option").forEach(option => {
        option.setAttribute("tabindex", "0");
        option.addEventListener("click", () => selectOption(option));
        option.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectOption(option);
            }
        });
    });
});

function nextQuestion() {
    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        updateScreen();
        window.scrollTo(0, 0);
    } else if (surveyMode === "edit") {
        saveSurvey();
    } else if (surveyMode === "friend") {
        walkDraft.friendSurvey = JSON.parse(JSON.stringify(answers));
        go("walkBuilder");
        updateFriendStatus();
    } else {
        // опрос пройден → переходим к созданию аккаунта
        store.set("tochkaVstrechiProfile", answers);
        go("register");
    }
}

function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        updateScreen();
    } else if (surveyMode === "edit") {
        go("profile");
    } else if (surveyMode === "friend") {
        go("walkBuilder");
        updateFriendStatus();
    } else {
        go("registerIntro");
    }
}

function renderProfile(container, data, labelText = "Твой профиль") {
    container.innerHTML = "";
    if (!data) return;

    const sections = [
        { title: "Твой вайб", key: "vibe" },
        { title: "Эстетика", key: "aesthetics" },
        { title: "Что искать в городе", key: "cityInterests" },
        { title: "Идеальный вечер", key: "evening" },
        { title: "Спонтанность", key: "spontaneity" },
        { title: "Когда гулять", key: "time" },
        { title: "На что тратить деньги", key: "spending" },
        { title: "Что лучше избегать", key: "dislikes" }
    ];

    const label = document.createElement("div");
    label.className = "section-label";
    label.textContent = labelText;
    container.appendChild(label);

    sections.forEach(section => {
        const values = data[section.key];
        if (values === null || values === undefined || (Array.isArray(values) && values.length === 0)) {
            return;
        }

        const card = document.createElement("div");
        card.className = "profile-card";

        const title = document.createElement("div");
        title.className = "profile-title";
        title.textContent = section.title;
        card.appendChild(title);

        const tags = document.createElement("div");
        tags.className = "tags";

        (Array.isArray(values) ? values : [values]).forEach(item => {
            const tag = document.createElement("span");
            tag.className = "tag";
            tag.textContent = (labels[section.key] && labels[section.key][item]) || item;
            tags.appendChild(tag);
        });

        card.appendChild(tags);
        container.appendChild(card);
    });
}


/* =============================================================
   ПРОВЕРКИ ПОЛЕЙ И СООБЩЕНИЯ
   ============================================================= */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NICK_MAX = 20;
const USER_RE = /^[a-zA-Z0-9_.]{3,20}$/;

// v30.4: одно правило для ника везде (регистрация, профиль, поиск друга):
// убираем «@» в начале, пробелы и кириллицу, не даём ввести больше 20 символов
function cleanNick(v) {
    return String(v || "").trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9_.]/g, "").slice(0, NICK_MAX);
}
function updateNickCount(input) {
    const cnt = input.dataset.nick && document.getElementById(input.dataset.nick);
    if (!cnt) return;
    cnt.textContent = input.value.length + "/" + NICK_MAX;
    cnt.classList.toggle("full", input.value.length >= NICK_MAX);
}
document.querySelectorAll("input[data-nick]").forEach(input => {
    input.addEventListener("input", () => {
        const before = input.value;
        const after = cleanNick(before);
        if (after !== before) {
            input.value = after;
            const hint = input.dataset.nick && document.getElementById(input.dataset.nick).parentElement;
            const dropped = before.replace(/^\s*@+/, "").replace(/\s+$/, "").length > NICK_MAX ? "long" : "chars";
            if (hint) {
                hint.classList.add("bad");
                clearTimeout(input._nickT);
                input._nickT = setTimeout(() => hint.classList.remove("bad"), 1800);
            }
            input.title = dropped === "long" ? "Максимум 20 символов" : "Только латиница, цифры, точка и _";
        }
        updateNickCount(input);
    });
});

function showMsg(id, text, type = "error") {
    const el = document.getElementById(id);
    el.textContent = text;
    el.className = "form-msg show " + type;
}

function hideMsg(id) {
    document.getElementById(id).className = "form-msg";
}

function markInvalid(...inputs) {
    document.querySelectorAll("input.invalid").forEach(i => i.classList.remove("invalid"));
    inputs.forEach(i => {
        const el = document.getElementById(i);
        if (el) el.classList.add("invalid");
    });
    if (inputs[0]) document.getElementById(inputs[0]).focus();
}

function setLoading(btnId, loading, text) {
    const btn = document.getElementById(btnId);
    if (loading) {
        btn.dataset.text = btn.textContent;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>' + (text || "Секунду…");
    } else {
        btn.disabled = false;
        btn.textContent = btn.dataset.text || btn.textContent;
    }
}

document.querySelectorAll("input").forEach(i => {
    i.addEventListener("input", () => i.classList.remove("invalid"));
});

document.querySelectorAll(".toggle-pass").forEach(btn => {
    btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.for);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "скрыть" : "показать";
    });
});

// понятные сообщения вместо английских ошибок Supabase
function humanError(err) {
    const raw = (err && (err.message || err.error_description || err.code)) || String(err || "");
    const m = raw.toLowerCase();
    console.warn("Ошибка:", err);

    if (m.includes("invalid login")) return "Неверный логин или пароль.";
    if (m.includes("too many attempts")) return "Слишком много неверных паролей для этого ника. Войди по почте: так можно сразу. Или подожди 15 минут.";
    if (m.includes("too many invites")) return "Сегодня уже 10 приглашений, это максимум. Завтра можно снова.";
    if (m.includes("too many friend requests")) return "За сутки можно отправить до 30 заявок в друзья. Попробуй завтра.";
    if (m.includes("invite: only friends")) return "Позвать можно только друга: вы должны быть друзьями друг у друга.";
    if (m.includes("invite: closed")) return "Это приглашение уже закрыто.";
    if (m.includes("invite: bad time")) return "Выбери время в ближайшие два месяца.";
    if (m.includes("invite:")) return "С приглашением что-то не так. Обнови страницу.";
    if ((m.includes("could not find the function") || m.includes("schema cache")) && /invite|delete_my_account/.test(m))
        return "База не обновлена: в Supabase → SQL Editor запусти файл supabase-v32.sql.";
    if (m.includes("already registered") || m.includes("already exists")) return "Аккаунт с такой почтой уже есть. Попробуй войти.";
    if (m.includes("email not confirmed")) return "Почта ещё не подтверждена — открой письмо и перейди по ссылке.";
    if (m.includes("error sending") || m.includes("sending confirmation") || m.includes("sending recovery"))
        return "Supabase не смог отправить письмо. Выключи «Confirm email» в Authentication → Sign In / Providers (или подключи свою почту SMTP).";
    if (m.includes("rate limit") || m.includes("too many")) return "Слишком много попыток. Подожди немного и попробуй снова.";
    if (m.includes("avatar") && (m.includes("column") || m.includes("schema cache")))
        return "Чтобы сохранять фото, в Supabase → SQL Editor запусти файл supabase-profile.sql.";
    if (m.includes("profiles_username_format") || m.includes("check constraint"))
        return "Ник: 3–20 символов, только латиница, цифры, точка и _.";
    if (m.includes("could not find the function") || m.includes("schema cache") || m.includes("does not exist"))
        return "База не настроена: в Supabase → SQL Editor запусти недостающий SQL-файл (supabase-friends.sql, supabase-friends-list.sql или supabase-walks.sql).";
    if (m.includes("permission denied") || m.includes("row-level security"))
        return "Нет доступа к таблице. Запусти ещё раз supabase-walks.sql в Supabase → SQL Editor.";
    if (m.includes("database error saving new user"))
        return "Ошибка базы при создании профиля. Проверь, что supabase-setup.sql запущен полностью, без ошибок.";
    if (m.includes("invalid api key") || m.includes("no api key") || m.includes("jwt"))
        return "Неверный ключ Supabase. Проверь строку SUPABASE_KEY в index.html.";
    if (m.includes("signups not allowed") || m.includes("signup is disabled"))
        return "В Supabase выключена регистрация. Включи «Allow new users to sign up» в Authentication → Sign In / Providers.";
    if (m.includes("password") && m.includes("6")) return "Пароль должен быть не короче 6 символов.";
    if (m.includes("same") && m.includes("password")) return "Новый пароль должен отличаться от старого.";
    if (m.includes("failed to fetch") || m.includes("network") || m.includes("load failed"))
        return "Нет связи с Supabase. Проверь интернет и строку SUPABASE_URL в index.html.";

    return "Что-то пошло не так. Техническая причина: " + raw;
}


/* =============================================================
   АККАУНТЫ: два «движка»
   1) Supabase — настоящая база (если вставлены ключи)
   2) Демо — localStorage, только для показа на одном устройстве
   ============================================================= */
let currentUser = null;     // { username, email, survey }
let sb = null;              // клиент Supabase

const isConfigured = SUPABASE_URL.trim() !== "" && SUPABASE_KEY.trim() !== "";




/* =============================================================
   v36: ОШИБКИ С САЙТА → таблица client_errors (коды в ERROR_CODES.md у владельца)
   ============================================================= */
let errSent = 0;
function reportError(code, msg) {
    if (!sb || errSent >= 5) return;                     // не больше 5 записей за сеанс
    errSent++;
    try {
        sb.rpc("log_client_error", {
            p_code: code,
            p_message: String(msg || "").slice(0, 300),
            p_path: (currentScreen || "") + (location.search.includes("tg=1") ? " tg" : "")
        }).then(() => {}, () => {});
    } catch (e) { /* не мешаем */ }
}
window.addEventListener("error", e =>
    reportError("CL-JS", (e.message || "") + " @" + String(e.filename || "").split("/").pop() + ":" + e.lineno));
window.addEventListener("unhandledrejection", e =>
    reportError("CL-PR", e.reason && (e.reason.message || e.reason)));
