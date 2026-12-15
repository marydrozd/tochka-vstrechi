/* =============================================================
   v35: ТЁМНАЯ ТЕМА, МЯГКИЕ АНИМАЦИИ, ВИБРАЦИЯ, «ВЗРЫВ» ПОСЛЕ РЕГИСТРАЦИИ
   ============================================================= */
(function v35() {
    const root = document.documentElement;

    /* ---------- самообновление: если на GitHub уже новая версия, а телефон показал старую из кэша ---------- */
    // v36: версия записана в index.html (meta tv-version) — меняй её и ?v= при каждом релизе
    const verMeta = document.querySelector('meta[name="tv-version"]');
    const TV_VERSION = verMeta ? verMeta.content : '';
    try {
        fetch(location.pathname + "?vcheck=" + Date.now(), { cache: "no-store" })
            .then(r => r.ok ? r.text() : "")
            .then(t => {
                const m = t.match(/TV_VERSION = '([^']+)'/);
                if (!m || m[1] === TV_VERSION) return;
                const key = "tv_reloaded_" + m[1];
                if (sessionStorage.getItem(key)) return;
                sessionStorage.setItem(key, "1");
                location.reload();
            }).catch(() => {});
    } catch (e) {}
    // v36: офлайн-режим (sw.js)
    if ("serviceWorker" in navigator && location.protocol === "https:") {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const EASE = "cubic-bezier(.22,.9,.28,1)";
    const SPRING = "cubic-bezier(.34,1.2,.64,1)";
    const ls = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
    };
    const anim = (el, kf, opt) => (!reduce && el && el.animate) ? el.animate(kf, opt) : null;

    /* ---------- вибрация ---------- */
    // Android: navigator.vibrate. iPhone (Safari) так не умеет: на iOS 18+ работает только
    // лёгкий «тик» от переключателя, и только прямо в момент нажатия.
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const canVibrate = typeof navigator.vibrate === "function" && navigator.maxTouchPoints > 0;
    let hapLabel = null;
    if (!canVibrate && isIOS) {
        const sw = document.createElement("input");
        sw.type = "checkbox"; sw.setAttribute("switch", ""); sw.id = "tvHapSwitch"; sw.className = "tv-hap";
        sw.tabIndex = -1; sw.setAttribute("aria-hidden", "true");
        hapLabel = document.createElement("label");
        hapLabel.htmlFor = "tvHapSwitch"; hapLabel.className = "tv-hap"; hapLabel.setAttribute("aria-hidden", "true");
        [sw, hapLabel].forEach(n => { n.addEventListener("click", e => e.stopPropagation()); document.body.appendChild(n); });
    }
    function buzz(pattern) {
        if (canVibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
        else if (hapLabel) { try { hapLabel.click(); } catch (e) {} }
    }
    window.tvBuzz = buzz;

    /* ---------- тема ---------- */
    const sysDark = matchMedia("(prefers-color-scheme: dark)");
    const metaThemes = document.querySelectorAll('meta[name="theme-color"]');
    function themeChoice() { const t = ls.get("tv_theme"); return t === "dark" || t === "light" ? t : "auto"; }
    function resolved(choice) { return choice === "auto" ? (sysDark.matches ? "dark" : "light") : choice; }
    function paint() {
        root.dataset.theme = resolved(themeChoice());
        metaThemes.forEach(m => m.setAttribute("content", root.dataset.theme === "dark" ? "#110e1c" : "#f9f9fb"));
        if (typeof tgPaint === "function") tgPaint();
        document.querySelectorAll(".theme-seg button").forEach(b => b.classList.toggle("on", b.dataset.t === themeChoice()));
    }
    function setTheme(choice, fromEl) {
        const before = root.dataset.theme;
        const apply = () => { ls.set("tv_theme", choice === "auto" ? null : choice); paint(); };
        if (resolved(choice) === before || reduce || !document.startViewTransition || !fromEl) { apply(); return; }
        const r = fromEl.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(apply).ready.then(() => {
            root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
                { duration: 500, easing: EASE, pseudoElement: "::view-transition-new(root)" });
        }).catch(() => {});
    }
    if (sysDark.addEventListener) sysDark.addEventListener("change", () => { if (themeChoice() === "auto") paint(); });

    // переключатель в меню
    const drawer = document.getElementById("drawer");
    const sep = drawer && drawer.querySelector(".drawer-sep");
    if (sep) {
        const row = document.createElement("div");
        row.className = "drawer-theme";
        row.innerHTML = '<span class="ic">🌗</span><span class="lbl">Тема</span><div class="theme-seg" role="group" aria-label="Тема">' +
            '<button type="button" data-t="auto">Авто</button><button type="button" data-t="light">Светлая</button><button type="button" data-t="dark">Тёмная</button></div>';
        sep.parentNode.insertBefore(row, sep);
        row.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { buzz(8); setTheme(b.dataset.t, b); hideNote(); }));
    }
    paint();

    // плашка: один раз, если тёмная тема включилась сама по настройке телефона
    const note = document.createElement("div");
    note.className = "tv-note"; note.setAttribute("role", "status");
    note.innerHTML = '<p><b>Тёмная тема, как на телефоне</b><span>Поменять можно в профиле → «Настройки».</span></p><button type="button">Понятно</button>';
    document.body.appendChild(note);
    function hideNote() { note.classList.remove("show"); ls.set("tv_theme_note", "1"); }
    note.querySelector("button").addEventListener("click", () => { buzz(8); hideNote(); });
    if (themeChoice() === "auto" && root.dataset.theme === "dark" && !ls.get("tv_theme_note")) {
        setTimeout(() => note.classList.add("show"), 1600);
    }

    /* ---------- всплытие деталей экрана ---------- */
    function riseIn(els, base) {
        if (reduce) return;
        els.forEach((el, i) => anim(el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
            { duration: 360, delay: (base || 0) + Math.min(i, 6) * 32, easing: EASE, fill: "backwards" }));   // v37: быстрее и короче
    }
    const io = ("IntersectionObserver" in window) ? new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            io.unobserve(en.target);
            anim(en.target, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: EASE });
        });
    }, { rootMargin: "0px 0px -8% 0px" }) : null;

    function revealScreen(id) {
        const s = document.getElementById(id);
        if (!s || reduce) return;
        // v37: завитки не трогаем — у них своё покачивание, иначе в конце они дёргались
        let kids = [...s.children].filter(el => el.offsetParent !== null && !el.classList.contains("question") && !el.classList.contains("curl"));
        if (id === "survey") kids = kids.concat([...(s.querySelector(".question.active") || s).children]);
        const inView = [], below = [];
        kids.forEach(el => (el.getBoundingClientRect().top < innerHeight ? inView : below).push(el));
        riseIn(inView.slice(0, 12));
        if (io) below.forEach(el => io.observe(el));
    }
    const _go = go;
    go = function (id) {
        const prev = currentScreen;
        _go.apply(this, arguments);
        if (currentScreen !== prev) revealScreen(currentScreen);
    };

    /* ---------- опросник: вопрос уходит, следующий всплывает ---------- */
    let dir = 1, busy = false;
    function leaveThen(d, fn) {
        const within = d > 0 ? currentQuestion < questions.length - 1 : currentQuestion > 0;
        if (reduce || !within || busy || currentScreen !== "survey") { dir = d; return fn(); }
        busy = true; dir = d;
        const q = questions[currentQuestion];
        const a = anim(q, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${d > 0 ? -18 : 18}px) scale(.98)` }],
            { duration: 180, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
        const done = () => { if (a) a.cancel(); busy = false; fn(); };
        a ? a.finished.then(done, done) : done();
    }
    const _next = nextQuestion, _prev = previousQuestion, _upd = updateScreen, _sel = selectOption;
    nextQuestion = function () { buzz(10); leaveThen(1, () => _next()); };
    previousQuestion = function () { buzz(8); leaveThen(-1, () => _prev()); };
    updateScreen = function () {
        _upd();
        const q = questions[currentQuestion];
        if (!q || reduce || currentScreen !== "survey") return;
        anim(q, [{ opacity: 0, transform: `translateY(${dir > 0 ? 26 : -26}px) scale(.97)` }, { opacity: 1, transform: "none" }],
            { duration: 440, easing: SPRING });
        riseIn([...q.querySelectorAll(".question-number, h1, .subtitle, .option")], 90);
        dir = 1;
    };
    // вопрос с одним ответом — сам переходит дальше
    let autoT = 0;
    selectOption = function (option) {
        _sel(option);
        const q = option.closest(".question");
        clearTimeout(autoT);
        if (q && q.dataset.multiple !== "true" && currentScreen === "survey" && currentQuestion < questions.length - 1) {
            autoT = setTimeout(() => { if (questions[currentQuestion] === q && !document.getElementById("nextBtn").disabled) nextQuestion(); }, 420);
        }
    };

    /* ---------- отклик на выбор вариантов ---------- */
    document.addEventListener("click", e => {
        const t = e.target.closest && e.target.closest(".option, .chip, .tag-pick, .opt");
        if (!t) return;
        buzz(10);
        // v39.2: большие карточки с рамкой не сжимаем — на iPhone от этого оставались куски серой рамки.
        // У них подпрыгивает кружок выбора и мягко светится рамка (css/v39.css, .tv-tap)
        if (t.matches(".option, .chip.opt, .chip.meet-opt")) {
            t.classList.remove("tv-tap"); void t.offsetWidth; t.classList.add("tv-tap");
            clearTimeout(t._tapT); t._tapT = setTimeout(() => t.classList.remove("tv-tap"), 700);
            return;
        }
        anim(t, [{ transform: "scale(1)" }, { transform: "scale(.97)" }, { transform: "scale(1.012)" }, { transform: "scale(1)" }],
            { duration: 380, easing: "ease-out" });
    }, true);

    /* ---------- меню: пункты выезжают по очереди ---------- */
    const _open = openMenu;
    openMenu = function () {
        _open.apply(this, arguments);
        buzz(8);
        if (!drawer || reduce) return;
        [...drawer.querySelectorAll(".drawer-item, .drawer-theme")].filter(el => el.offsetParent !== null).forEach((el, i) =>
            anim(el, [{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }],
                { duration: 320, delay: 40 + i * 25, easing: EASE, fill: "backwards" }));
    };

    /* ---------- регистрация: зажать кнопку ---------- */
    const form = document.getElementById("registerForm");
    const btn = document.getElementById("registerBtn");
    let boomFrom = null;
    if (form && btn) {
        btn.classList.add("hold-btn");
        const hint = document.createElement("p");
        hint.className = "hold-hint"; hint.textContent = "Зажми кнопку и подержи секунду";
        btn.insertAdjacentElement("afterend", hint);
        const HOLD = 900;
        let t0 = 0, raf = 0, holding = false, next = 0;
        const set = v => btn.style.setProperty("--hold", v);
        function down(e) {
            if (btn.disabled || holding) return;
            if (e.type === "pointerdown" && e.button !== 0) return;
            holding = true; t0 = performance.now(); next = 0;
            btn.classList.remove("releasing"); btn.classList.add("pressing"); hint.classList.remove("nudge"); hint.textContent = "Держи…";
            buzz(10);
            raf = requestAnimationFrame(loop);
        }
        function loop(now) {
            if (!holding) return;
            const p = Math.min(1, (now - t0) / HOLD);
            set((1 - Math.pow(1 - p, 2)).toFixed(3));
            if (canVibrate && now - t0 >= next) { try { navigator.vibrate(6 + p * 14); } catch (e) {} next += 190 - p * 130; }
            if (p >= 1) {
                holding = false; btn.classList.remove("pressing");
                const r = btn.getBoundingClientRect();
                boomFrom = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                hint.textContent = "Зажми кнопку и подержи секунду";
                set(0);
                form.requestSubmit ? form.requestSubmit(btn) : form.dispatchEvent(new Event("submit", { cancelable: true }));
                return;
            }
            raf = requestAnimationFrame(loop);
        }
        function up() {
            if (!holding) return;
            holding = false; cancelAnimationFrame(raf); btn.classList.remove("pressing");
            btn.classList.add("releasing"); set(0);
            setTimeout(() => btn.classList.remove("releasing"), 420);
            hint.textContent = "Чуть рано — подержи около секунды"; hint.classList.add("nudge");
            if (canVibrate) try { navigator.vibrate(0); } catch (e) {}
        }
        btn.addEventListener("pointerdown", down);
        ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, up));
        btn.addEventListener("contextmenu", e => e.preventDefault());
        // обычный тап мышью/пальцем не отправляет форму; Enter с клавиатуры — отправляет как раньше
        btn.addEventListener("click", e => {
            if (e.detail === 0) return;
            e.preventDefault();
        });
        btn.addEventListener("keydown", e => { if (e.key === " " && !e.repeat) { e.preventDefault(); down(e); } });
        btn.addEventListener("keyup", e => { if (e.key === " ") up(); });
    }

    /* ---------- «взрыв» и меню (только сразу после регистрации) ---------- */
    let boomEl = null;
    function buildBoom() {
        boomEl = document.createElement("div");
        boomEl.className = "tv-boom"; boomEl.setAttribute("role", "dialog"); boomEl.setAttribute("aria-modal", "true");
        boomEl.innerHTML = '<div class="tvb-bg"></div><div class="tvb-fx"></div><div class="tvb-menu">' +
            '<h2 class="tvb-hello"></h2><p class="tvb-sub">Аккаунт создан. С чего начнём?</p>' +
            '<button class="tvb-item" data-go="walkBuilder"><i>🗺️</i>Построить прогулку</button>' +
            '<button class="tvb-item" data-go="quickWalk"><i>⚡</i>Быстрый маршрут</button>' +
            '<button class="tvb-item" data-go="friends"><i>👋</i>Позвать друзей</button>' +
            '<button class="tvb-item" data-go="profile"><i>🙂</i>Мой профиль</button>' +
            '<button class="tvb-close" data-go="home">Позже, на главную</button></div>';
        document.body.appendChild(boomEl);
        boomEl.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => closeBoom(b.dataset.go)));
    }
    let origin = { x: 0, y: 0 };
    const reach = () => Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y));
    window.tvCelebrate = function () {
        if (!boomEl) buildBoom();
        origin = boomFrom || { x: innerWidth / 2, y: innerHeight * 0.7 };
        boomFrom = null;
        const name = (typeof currentUser !== "undefined" && currentUser && currentUser.username) ? "@" + currentUser.username : "";
        boomEl.querySelector(".tvb-hello").textContent = name ? `Ты с нами, ${name}!` : "Ты с нами!";
        const bg = boomEl.querySelector(".tvb-bg"), end = reach();
        bg.style.width = bg.style.height = end * 2 + "px";
        bg.style.left = origin.x - end + "px"; bg.style.top = origin.y - end + "px";
        boomEl.classList.add("open");
        buzz([40, 40, 80]);
        if (reduce) { bg.style.transform = "scale(1)"; return; }
        bg.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 700, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
        burst(boomEl.querySelector(".tvb-fx"));
        boomEl.querySelectorAll(".tvb-hello, .tvb-sub, .tvb-item, .tvb-close").forEach((n, i) =>
            n.animate([{ opacity: 0, transform: "translateY(24px) scale(.96)" }, { opacity: 1, transform: "none" }],
                { duration: 520, delay: 520 + i * 70, easing: "cubic-bezier(.34,1.25,.64,1)", fill: "both" }));
    };
    function closeBoom(target) {
        buzz(10);
        go(target);
        if (reduce) { boomEl.classList.remove("open"); return; }
        boomEl.querySelectorAll(".tvb-hello, .tvb-sub, .tvb-item, .tvb-close").forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "both" }));
        const bg = boomEl.querySelector(".tvb-bg");
        bg.animate([{ transform: "scale(1)" }, { transform: "scale(0)" }], { duration: 520, delay: 120, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" })
            .finished.then(() => boomEl.classList.remove("open"), () => boomEl.classList.remove("open"));
    }
    // лёгкие искры: несколько точек и кольцо, двигаются только transform/opacity (плавно и на iPhone)
    function burst(fx) {
        fx.innerHTML = "";
        const colors = ["#ffffff", "#e9dcff", "#c9a8ff", "#ffc9ec", "#fff2b8"];
        const ring = document.createElement("span");
        ring.className = "tvb-ring"; ring.style.left = origin.x + "px"; ring.style.top = origin.y + "px";
        fx.appendChild(ring);
        ring.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: .8 }, { transform: "translate(-50%,-50%) scale(9)", opacity: 0 }],
            { duration: 750, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
        const N = 18;
        for (let i = 0; i < N; i++) {
            const s = document.createElement("span");
            s.className = "tvb-spark";
            s.style.left = origin.x + "px"; s.style.top = origin.y + "px"; s.style.background = colors[i % colors.length];
            const size = 6 + Math.random() * 6; s.style.width = s.style.height = size + "px";
            fx.appendChild(s);
            const a = (i / N) * Math.PI * 2 + Math.random() * .3, d = 90 + Math.random() * 120;
            const x = Math.cos(a) * d, y = Math.sin(a) * d;
            s.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
                       { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.4)`, opacity: 0 }],
                { duration: 700 + Math.random() * 300, easing: "cubic-bezier(.15,.8,.3,1)", fill: "forwards" });
        }
        setTimeout(() => { fx.innerHTML = ""; }, 1200);
    }

    // первый экран при загрузке тоже всплывает
    requestAnimationFrame(() => revealScreen(currentScreen));
})();

