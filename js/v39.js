/* v39: мелкие анимации — круг от нажатия, счётчики, логотип */
(function () {
    const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

    // круг от нажатия на кнопках
    document.addEventListener("pointerdown", e => {
        if (reduce()) return;
        const b = e.target.closest && e.target.closest(".btn-primary, .btn-secondary");
        if (!b || b.disabled) return;
        const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
        const s = document.createElement("span");
        s.className = "tv-ripple";
        s.style.width = s.style.height = size + "px";
        s.style.left = (e.clientX - r.left - size / 2) + "px";
        s.style.top = (e.clientY - r.top - size / 2) + "px";
        b.appendChild(s);
        setTimeout(() => s.remove(), 600);
    }, { passive: true });

    // счётчики в меню подпрыгивают, когда меняется число
    document.querySelectorAll(".count-badge, .drawer-badge").forEach(el => {
        let last = el.textContent;
        new MutationObserver(() => {
            if (el.textContent === last) return;
            last = el.textContent;
            el.classList.remove("tv-bump"); void el.offsetWidth; el.classList.add("tv-bump");
        }).observe(el, { childList: true, characterData: true, subtree: true });
    });

    // логотип
    const logo = document.getElementById("logo");
    if (logo) logo.addEventListener("click", () => {
        logo.classList.remove("tv-hop"); void logo.offsetWidth; logo.classList.add("tv-hop");
    });
})();

/* v39: «Готово» с пропущенным вопросом больше не кидает наверх страницы.
   Показываем подсказку и плавно едем к вопросу, который пропущен, он мигает рамкой. */
(function () {
    if (typeof builderError !== "function") return;
    function missingCard() {
        const d = (typeof walkDraft !== "undefined" && walkDraft) || {};
        const field = !d.company ? "company"
            : d.company === "person" && !d.personMode ? "personMode"
            : !d.time ? "time" : !d.budget ? "budget" : !d.pace ? "pace" : !d.events ? "events" : null;
        let el = field && document.querySelector('#walkBuilder [data-field="' + field + '"]');
        if (!el && !document.getElementById("builderStart").value.trim()) el = document.getElementById("builderStart");
        if (!el && d.company === "person") el = document.getElementById("friendFrom") || document.getElementById("personBlock");
        return el ? (el.closest(".q-card") || el) : null;
    }
    builderError = function (text) {
        showMsg("builderMsg", text);
        const card = missingCard();
        if (!card) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
        toast(text);
        const t = document.getElementById("tvToast");          // над нижней панелью с кнопкой «Готово»
        if (t) { t.style.bottom = "120px"; clearTimeout(t._b); t._b = setTimeout(() => { t.style.bottom = ""; }, 3500); }
        card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        card.classList.remove("tv-need"); void card.offsetWidth; card.classList.add("tv-need");
        setTimeout(() => card.classList.remove("tv-need"), 1800);
    };
})();

/* v39.1: меню короче — редкие пункты в «Другое», тема — в профиле, в «Настройках» */
function toggleDrawerMore(force) {
    const btn = document.getElementById("drawerMore"), list = document.getElementById("drawerMoreList");
    if (!btn || !list) return;
    const open = typeof force === "boolean" ? force : btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    list.hidden = !open;
    if (open && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        [...list.children].forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }],
            { duration: 240, delay: i * 35, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
        setTimeout(() => list.lastElementChild && list.lastElementChild.scrollIntoView({ block: "nearest", behavior: "smooth" }), 120);
    }
}
(function () {
    document.querySelectorAll(".drawer-sub[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go)));
    // тема: переключатель из меню переносим в профиль
    const theme = document.querySelector("#drawer .drawer-theme .theme-seg"), slot = document.getElementById("settingsTheme");
    if (theme && slot) { slot.appendChild(theme); document.querySelector("#drawer .drawer-theme").remove(); }
    // при закрытии меню «Другое» сворачивается
    if (typeof closeMenu === "function") {
        const _close = closeMenu;
        closeMenu = function () { _close.apply(this, arguments); toggleDrawerMore(false); };
    }
})();
