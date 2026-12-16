/* =============================================================
   v39: ОБУЧАЛКА «Как пользоваться»
   Открывается из меню. Новым людям — один раз сама, на главной.
   Тексты шагов — в TUT, их можно править.
   ============================================================= */

const TUT = [
    { t: "Привет! Это ТочкаВстречи", d: "Мы собираем прогулку по Москве и Подмосковью за минуту: места под твой вкус, время на каждой остановке и бюджет.", art: "hello" },
    { t: "Собери прогулку", d: "«Построить маршрут» — несколько вопросов, и маршрут подобран точно под тебя. «Быстрый маршрут» — только время и точка старта.", art: "build" },
    { t: "Маршрут готов", d: "На карте — путь и остановки, рядом — сколько идти, что там делать и сколько это стоит. Погода подскажет, как одеться.", art: "route" },
    { t: "Гуляй с подсказками", d: "Нажми «Начать прогулку» — покажем, где ты и куда идти дальше. Или открой весь маршрут в Яндекс Картах.", art: "nav" },
    { t: "Зови друзей", d: "Добавь друга в «Друзьях» — подберём место встречи посередине и пришлём ему приглашение.", art: "friends" },
    { t: "Всё сохраняется", d: "Прогулки лежат в «Моих маршрутах». А за прогулки в мороз, ночью и с друзьями открываются достижения — некоторые секретные.", art: "ach" }
];

const TUT_ART = {
    hello: `<svg viewBox="0 0 280 150"><ellipse class="ta-shadow" cx="140" cy="128" rx="34" ry="7"/>
        <path class="ta-dash" d="M30 120 C 70 90, 90 135, 140 112 S 220 70, 255 95"/>
        <g class="ta-drop"><path class="ta-pin" d="M140 30c-15 0-26 11-26 25 0 19 26 45 26 45s26-26 26-45c0-14-11-25-26-25z"/><circle cx="140" cy="55" r="9" fill="#fff"/></g>
        <circle class="ta-spark s1" cx="98" cy="40" r="4"/><circle class="ta-spark s2" cx="186" cy="36" r="3"/><circle class="ta-spark s3" cx="196" cy="70" r="4"/></svg>`,
    build: `<svg viewBox="0 0 280 150"><g class="ta-card c1"><rect x="26" y="22" width="108" height="106" rx="16"/><path class="ta-line" d="M44 96 C60 70 80 100 116 54"/><circle class="ta-dot" cx="116" cy="54" r="6"/><rect class="ta-bar" x="44" y="108" width="58" height="8" rx="4"/></g>
        <g class="ta-card c2"><rect x="146" y="22" width="108" height="106" rx="16"/><circle class="ta-clock" cx="200" cy="66" r="24"/><path class="ta-hand" d="M200 66V50"/><path d="M200 66l10 6" class="ta-hand2"/><rect class="ta-bar" x="164" y="108" width="58" height="8" rx="4"/></g>
        <g class="ta-tap"><circle cx="0" cy="0" r="10"/></g></svg>`,
    route: `<svg viewBox="0 0 280 150"><rect class="ta-map" x="16" y="12" width="248" height="126" rx="18"/>
        <path class="ta-road" d="M16 100 L264 60 M90 12 L120 138 M200 12 L180 138"/>
        <path class="ta-path" pathLength="1" d="M42 118 C 70 90, 90 96, 104 74 S 150 40, 172 58 S 220 92, 240 40"/>
        <circle class="ta-start" cx="42" cy="118" r="7"/>
        <g class="ta-num n1"><circle cx="104" cy="74" r="11"/><text x="104" y="78">1</text></g>
        <g class="ta-num n2"><circle cx="172" cy="58" r="11"/><text x="172" y="62">2</text></g>
        <g class="ta-num n3"><circle cx="240" cy="40" r="11"/><text x="240" y="44">3</text></g></svg>`,
    nav: `<svg viewBox="0 0 280 150"><rect class="ta-map" x="16" y="12" width="248" height="126" rx="18"/>
        <path class="ta-dash" id="taNavPath" d="M40 112 C 90 112, 90 50, 140 60 S 200 110, 244 42"/>
        <circle class="ta-goal" cx="244" cy="42" r="8"/>
        <g class="ta-me"><circle class="ta-ring" r="14"/><circle class="ta-you" r="7"/></g>
        <g class="ta-tip"><rect x="150" y="104" width="100" height="24" rx="12"/><text x="200" y="120">ещё 300 м</text></g></svg>`,
    friends: `<svg viewBox="0 0 280 150"><path class="ta-dash" d="M30 110 Q 90 60 140 92 Q 190 60 250 110"/>
        <g class="ta-f a"><circle cx="0" cy="0" r="16"/><text x="0" y="5">Я</text></g>
        <g class="ta-f b"><circle cx="0" cy="0" r="16"/><text x="0" y="5">Д</text></g>
        <g class="ta-meet"><path class="ta-pin" d="M140 34c-12 0-21 9-21 20 0 15 21 36 21 36s21-21 21-36c0-11-9-20-21-20z"/><circle cx="140" cy="54" r="7" fill="#fff"/></g></svg>`,
    ach: `<svg viewBox="0 0 280 150"><g class="ta-medal"><circle cx="140" cy="68" r="38"/><path fill="#fff" d="M140 46l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z"/></g>
        <circle class="ta-conf k1" cx="140" cy="68" r="4"/><circle class="ta-conf k2" cx="140" cy="68" r="3"/><rect class="ta-conf k3" x="137" y="65" width="6" height="8" rx="1"/><rect class="ta-conf k4" x="137" y="65" width="6" height="8" rx="1"/><circle class="ta-conf k5" cx="140" cy="68" r="3"/><rect class="ta-conf k6" x="137" y="65" width="6" height="8" rx="1"/>
        <rect class="ta-row" x="70" y="118" width="140" height="10" rx="5"/></svg>`
};

let tutI = 0;
function openTutor(auto) {
    closeMenu && closeMenu();
    document.querySelectorAll(".tut").forEach(el => el.remove());
    const box = document.createElement("div");
    box.className = "tut";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Как пользоваться");
    box.innerHTML = `<div class="tut-card">
        <button class="tut-skip" type="button">${auto ? "Пропустить" : "Закрыть"}</button>
        <div class="tut-track">${TUT.map((s, i) => `<section class="tut-step" data-i="${i}"><div class="tut-art">${TUT_ART[s.art]}</div><h2></h2><p></p></section>`).join("")}</div>
        <div class="tut-dots">${TUT.map((s, i) => `<button type="button" class="tut-dot" aria-label="Шаг ${i + 1}" data-i="${i}"></button>`).join("")}</div>
        <div class="tut-row"><button type="button" class="btn-secondary tut-back">Назад</button><button type="button" class="btn-primary tut-next">Дальше</button></div>
    </div>`;
    box.querySelectorAll(".tut-step").forEach((sec, i) => {
        sec.querySelector("h2").textContent = TUT[i].t;
        sec.querySelector("p").textContent = TUT[i].d;
    });
    document.body.appendChild(box);
    document.body.classList.add("tut-open");
    const close = () => {
        box.classList.remove("show");
        document.body.classList.remove("tut-open");
        document.removeEventListener("keydown", onKey);
        setTimeout(() => box.remove(), 280);
    };
    const show = i => {
        tutI = Math.max(0, Math.min(TUT.length - 1, i));
        box.querySelectorAll(".tut-step").forEach((s, k) => {
            s.classList.toggle("on", k === tutI);
            s.classList.toggle("left", k < tutI);
            s.setAttribute("aria-hidden", k === tutI ? "false" : "true");
        });
        box.querySelectorAll(".tut-dot").forEach((d, k) => d.classList.toggle("on", k === tutI));
        box.querySelector(".tut-back").style.visibility = tutI ? "visible" : "hidden";
        box.querySelector(".tut-next").textContent = tutI === TUT.length - 1 ? "Поехали!" : "Дальше";
    };
    const onKey = e => {
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight") show(tutI + 1);
        if (e.key === "ArrowLeft") show(tutI - 1);
    };
    document.addEventListener("keydown", onKey);
    box.querySelector(".tut-skip").onclick = close;
    box.querySelector(".tut-back").onclick = () => show(tutI - 1);
    box.querySelector(".tut-next").onclick = () => {
        if (tutI < TUT.length - 1) return show(tutI + 1);
        close();
        if (typeof currentUser !== "undefined" && currentUser) startBuilder(); else go("authChoice");   // v39.3: как кнопка на главной — с новым черновиком прогулки
    };
    box.querySelectorAll(".tut-dot").forEach(d => d.onclick = () => show(+d.dataset.i));
    box.addEventListener("click", e => { if (e.target === box) close(); });
    // свайп на телефоне
    let x0 = null;
    box.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) show(tutI + (dx < 0 ? 1 : -1));
        x0 = null;
    });
    show(0);
    requestAnimationFrame(() => box.classList.add("show"));
    box.querySelector(".tut-next").focus({ preventScroll: true });
}

// новым людям — один раз, когда впервые попали на главную
function tutMaybeAuto() {
    if (currentScreen !== "home" || typeof currentUser === "undefined" || !currentUser) return;
    const key = "tv_tut_seen_" + currentUser.id;
    if (store.get(key)) return;
    store.set(key, 1);
    setTimeout(() => { if (currentScreen === "home" && !document.querySelector(".tut, .ach-pop")) openTutor(true); }, 900);
}
(function () {
    const _go = go;
    go = function () {
        _go.apply(this, arguments);
        tutMaybeAuto();
    };
    // вход мог случиться раньше, чем загрузился этот файл
    setTimeout(tutMaybeAuto, 600);
})();
