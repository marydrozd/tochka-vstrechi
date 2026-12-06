/* ---------- прогулка в реальном времени: где я и куда дальше ---------- */
let navWatch = null;
let navMark = null;
let navStops = [];
let navNext = 0;
let navFirstFix = true;
let navSteps = [];
let navStepIdx = 0;

function toggleNav() {
    if (navWatch !== null) { stopNav(); return; }
    const info = document.getElementById("navInfo");
    if (!navigator.geolocation) {
        info.textContent = "Браузер не умеет определять местоположение.";
        return;
    }
    navNext = 0;
    navStepIdx = 0;
    navFirstFix = true;
    document.querySelectorAll("#routeStops li.done").forEach(li => li.classList.remove("done"));
    info.textContent = "Определяем, где ты…";
    // v36: после «Начать» остаётся только «Завершить» (выход из навигации — через него)
    document.getElementById("navBtn").hidden = true;
    document.getElementById("finishBtn").hidden = false;
    navWatch = navigator.geolocation.watchPosition(onNavPosition, () => {
        info.textContent = "Не получилось узнать местоположение — разреши доступ к геопозиции в браузере.";
        stopNav(true);
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}

function stopNav(keepText) {
    if (navWatch !== null) navigator.geolocation.clearWatch(navWatch);
    navWatch = null;
    if (navMark && routeMap) routeMap.geoObjects.remove(navMark);
    navMark = null;
    const info = document.getElementById("navInfo");
    if (info && !keepText && navStops.length) info.textContent = "Включи, когда выйдешь на прогулку: покажем, где ты и куда идти дальше.";
}

function onNavPosition(pos) {
    if (!routeMap || !window.ymaps) return;
    const at = [pos.coords.latitude, pos.coords.longitude];
    if (!navMark) {
        navMark = new ymaps.Placemark(at, { hintContent: "Ты здесь" }, { preset: "islands#blueCircleDotIcon" });
        routeMap.geoObjects.add(navMark);
    } else {
        navMark.geometry.setCoordinates(at);
    }
    if (navFirstFix) { routeMap.setCenter(at, 16); navFirstFix = false; }

    // дошли до остановки (ближе 60 м) — отмечаем и ведём к следующей
    const items = document.querySelectorAll("#routeStops li:not(.start)");
    while (navNext < navStops.length && kmBetween(at, navStops[navNext].at) < 0.06) {
        if (items[navNext]) items[navNext].classList.add("done");
        navNext++;
    }

    const info = document.getElementById("navInfo");
    if (navNext >= navStops.length) {
        info.textContent = "Маршрут пройден — классная прогулка!";
        return;
    }
    const next = navStops[navNext];
    const m = Math.round(kmBetween(at, next.at) * 1000);
    const dist = m >= 1000 ? (m / 1000).toFixed(1).replace(".", ",") + " км" : m + " м";
    let turn = "";
    if (navSteps.length) {
        // пропускаем повороты, мимо которых уже прошли (ближе 25 м)
        const stepsLis = document.querySelectorAll("#routeStepsList li");
        while (navStepIdx < navSteps.length - 1 && kmBetween(at, navSteps[navStepIdx].at) < 0.025) {
            if (stepsLis[navStepIdx]) stepsLis[navStepIdx].classList.add("passed");
            navStepIdx++;
        }
        const st = navSteps[navStepIdx];
        turn = " Сейчас: " + st.text + " (через " + fmtDist(kmBetween(at, st.at) * 1000) + ").";
    }
    info.textContent = "Дальше: " + next.name + " — " + dist + "." + (turn || " Иди по фиолетовой линии.");
}

/* ---------- выбор точки старта на карте ---------- */
const pickedStart = {};          // { builderStart: { text, at: [lat, lon] } }
const MOSCOW_CENTER = [55.7558, 37.6176];
let pickerField = null;
let pickerMap = null;
let pickerMark = null;
let pickerChoice = null;         // { text, at }

// координаты сохраняем, только если текст в поле не меняли после выбора
function pickedAt(fieldId, text) {
    const pick = pickedStart[fieldId];
    return pick && pick.text === text ? pick.at : null;
}

// примерные границы Москвы + Московской области (вместе с Новой Москвой)
const REGION_BOUNDS = [[54.25, 35.14], [56.96, 40.21]];

function inMoscow(at) {
    const [[s, w], [n, e]] = REGION_BOUNDS;
    return at[0] > s && at[0] < n && at[1] > w && at[1] < e;
}

async function openPicker(fieldId) {
    pickerField = fieldId;
    pickerChoice = pickedStart[fieldId] || null;
    document.getElementById("pickerTitle").textContent = fieldId === "builderMust" ? "Куда обязательно зайти?" : fieldId === "friendFrom" ? "Откуда едет друг?" : fieldId === "placeText" ? "Где этот адрес?" : String(fieldId).indexOf("invFrom_") === 0 ? "Откуда поедешь?" : "Откуда начинаем?";
    const box = document.getElementById("picker");
    box.classList.add("open");
    box.setAttribute("aria-hidden", "false");
    document.getElementById("pickerAddr").textContent = pickerChoice ? pickerChoice.text : "Точка не выбрана";
    document.getElementById("pickerOk").disabled = !pickerChoice;

    let ymaps;
    try {
        ymaps = await loadYmaps();
    } catch (e) {
        document.getElementById("pickerMsg").textContent = "Не получилось загрузить Яндекс Карты. Проверь интернет.";
        return;
    }
    document.getElementById("pickerMsg").classList.add("hidden");

    const center = pickerChoice ? pickerChoice.at : MOSCOW_CENTER;
    if (!pickerMap) {
        pickerMap = new ymaps.Map("pickerMap", {
            center,
            zoom: pickerChoice ? 15 : 10,
            controls: ["zoomControl", "searchControl"]
        }, {
            suppressMapOpenBlock: true,
            restrictMapArea: [[54.0, 34.8], [57.2, 40.6]]
        });
        pickerMap.events.add("click", e => setPickerPoint(e.get("coords")));
    } else {
        pickerMap.container.fitToViewport();
        pickerMap.setCenter(center, pickerChoice ? 15 : 10);
    }
    if (pickerMark) { pickerMap.geoObjects.remove(pickerMark); pickerMark = null; }
    if (pickerChoice) placePickerMark(pickerChoice.at);
}

function placePickerMark(at) {
    const ymaps = window.ymaps;
    if (!pickerMark) {
        pickerMark = new ymaps.Placemark(at, {}, { preset: "islands#violetDotIcon", draggable: true });
        pickerMark.events.add("dragend", () => setPickerPoint(pickerMark.geometry.getCoordinates()));
        pickerMap.geoObjects.add(pickerMark);
    } else {
        pickerMark.geometry.setCoordinates(at);
    }
}

async function setPickerPoint(at) {
    const addr = document.getElementById("pickerAddr");
    const ok = document.getElementById("pickerOk");
    at = [Number(at[0].toFixed(6)), Number(at[1].toFixed(6))];
    placePickerMark(at);

    if (!inMoscow(at)) {
        pickerChoice = null;
        ok.disabled = true;
        addr.textContent = "Пока строим прогулки только по Москве и Московской области — выбери точку в регионе.";
        return;
    }

    addr.textContent = "Ищем адрес…";
    let text = "Точка на карте";
    try {
        const res = await window.ymaps.geocode(at, { results: 1 });
        const obj = res.geoObjects.get(0);
        if (obj) text = obj.properties.get("name") || text;
    } catch (e) {
        console.warn("reverse geocode", e);
    }
    pickerChoice = { text, at };
    addr.textContent = text;
    ok.disabled = false;
}

function pickerLocate() {
    const btn = document.getElementById("pickerGeo");
    const addr = document.getElementById("pickerAddr");
    if (!navigator.geolocation) {
        addr.textContent = "Браузер не умеет определять местоположение.";
        return;
    }
    btn.disabled = true;
    addr.textContent = "Определяем, где ты…";
    navigator.geolocation.getCurrentPosition(pos => {
        btn.disabled = false;
        const at = [pos.coords.latitude, pos.coords.longitude];
        if (pickerMap) pickerMap.setCenter(at, 15);
        setPickerPoint(at);
    }, () => {
        btn.disabled = false;
        addr.textContent = "Не получилось узнать местоположение — разреши доступ к геопозиции или выбери точку вручную.";
    }, { enableHighAccuracy: true, timeout: 10000 });
}

function confirmPicker() {
    if (!pickerChoice || !pickerField) return;
    pickedStart[pickerField] = pickerChoice;
    const input = document.getElementById(pickerField);
    input.value = pickerChoice.text;
    input.dispatchEvent(new Event("input"));
    closePicker();
}

function closePicker() {
    const box = document.getElementById("picker");
    box.classList.remove("open");
    box.setAttribute("aria-hidden", "true");
}

document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.getElementById("picker").classList.contains("open")) closePicker();
});


function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
}


/* =============================================================
   ЗАВЕРШИТЬ ПРОГУЛКУ И ОЦЕНИТЬ
   ============================================================= */


// v36: при открытии маршрута — снова только «Начать прогулку»
function resetNavButtons() {
    const nb = document.getElementById("navBtn"), fb = document.getElementById("finishBtn");
    if (nb) nb.hidden = false;
    if (fb) fb.hidden = true;
    const un = document.getElementById("unshareLinkBtn");
    if (un) un.hidden = !(currentRouteWalk && currentRouteWalk.share_token);
}
