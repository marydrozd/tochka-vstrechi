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
