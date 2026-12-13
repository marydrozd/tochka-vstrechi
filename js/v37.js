/* =============================================================
   v37: БЫСТРЕЕ И ПЛАВНЕЕ
   - полоса «два пути сходятся» на главной рисуется, когда до неё доскроллили
   - Яндекс Карты начинают грузиться заранее, пока человек отвечает на вопросы
   ============================================================= */
(function v37() {
    /* ---------- полоса внизу главной ---------- */
    const strip = document.querySelector("#home .home-strip");
    const seen = ("IntersectionObserver" in window && strip) ? new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.classList.add("in");
            seen.unobserve(en.target);
        });
    }, { rootMargin: "0px 0px -12% 0px" }) : null;
    function watchStrip() {
        if (!strip) return;
        if (!seen) { strip.classList.add("in"); return; }
        strip.classList.remove("in");
        seen.unobserve(strip);
        seen.observe(strip);
    }

    /* ---------- карта заранее ---------- */
    // Скрипт Карт весит много. Раньше он начинал грузиться только после «Построить»,
    // теперь — пока человек заполняет вопросы, в свободную минуту браузера.
    let warmed = false;
    function warmMaps() {
        if (warmed || typeof loadYmaps !== "function") return;
        warmed = true;
        const run = () => { try { loadYmaps().catch(() => { warmed = false; }); } catch (e) { warmed = false; } };
        if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 2500 });
        else setTimeout(run, 600);
    }
    // на медленном интернете или с экономией трафика — не грузим заранее
    const conn = navigator.connection || {};
    const saveData = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");

    const MAP_SCREENS = ["walkBuilder", "quickWalk", "routeSoon"];
    const _go = go;
    go = function (id) {
        _go.apply(this, arguments);
        if (currentScreen === "home") watchStrip();
        if (!saveData && MAP_SCREENS.includes(currentScreen)) warmMaps();
    };

    if (currentScreen === "home") watchStrip();
})();
