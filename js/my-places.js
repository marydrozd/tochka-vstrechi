const PLACE_KINDS = [
    { kind: "home", icon: "🏠", label: "Дом" },
    { kind: "work", icon: "💼", label: "Работа" },
    { kind: "study", icon: "🎓", label: "Учёба" },
    { kind: "other", icon: "📍", label: "Другое" }
];
const PLACES_MAX = 6;
const PLACE_FIELDS = ["builderStart", "quickStart"];   // + поля «Откуда поедешь?» в приглашениях

function placesKey() {
    return currentUser ? "tv_places_" + currentUser.id : null;
}

function getPlaces() {
    const k = placesKey();
    if (!k) return [];
    try {
        const list = JSON.parse(localStorage.getItem(k) || "[]");
        return Array.isArray(list) ? list.filter(p => p && p.text) : [];
    } catch (e) { return []; }
}

function setPlaces(list) {
    const k = placesKey();
    if (!k) return;
    try { localStorage.setItem(k, JSON.stringify(list.slice(0, PLACES_MAX))); } catch (e) {}
    renderPlacesCard();
    refreshPlaceRows();
}

function placeKind(kind) {
    return PLACE_KINDS.find(k => k.kind === kind) || PLACE_KINDS[3];
}

function placeName(p) {
    return p.kind === "other" ? (p.name || "Место") : placeKind(p.kind).label;
}

// сохранить адрес; «Дом», «Работа», «Учёба» — по одному (новый заменяет старый)
function savePlace(kind, name, text, at) {
    text = String(text || "").trim().slice(0, 120);
    if (!text) return false;
    let list = getPlaces();
    if (kind !== "other") list = list.filter(p => p.kind !== kind);
    list = list.filter(p => p.text !== text);
    if (list.length >= PLACES_MAX) return false;
    const place = { id: "p" + Date.now().toString(36), kind, text };
    if (kind === "other") place.name = String(name || "").trim().slice(0, 20) || text.slice(0, 20);
    if (Array.isArray(at) && at.length === 2) place.at = [Number(at[0]), Number(at[1])];
    // дом и работа — первыми
    list.push(place);
    list.sort((a, b) => PLACE_KINDS.findIndex(k => k.kind === a.kind) - PLACE_KINDS.findIndex(k => k.kind === b.kind));
    setPlaces(list);
    return true;
}

function removePlace(id) {
    setPlaces(getPlaces().filter(p => p.id !== id));
}

function usePlace(input, p) {
    input.value = p.text;
    if (p.at) pickedStart[input.id] = { text: p.text, at: p.at };
    else delete pickedStart[input.id];
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

/* ---------- ряд «🏠 Дом · 💼 Работа · ＋ Запомнить» под полем адреса ---------- */
function attachPlaceRow(input) {
    if (!input || input.dataset.places) return;
    input.dataset.places = "1";
    const anchor = input.closest(".nick-row") || input.closest(".input-icon") || input;
    const row = document.createElement("div");
    row.className = "place-row";
    row.dataset.for = input.id;
    anchor.insertAdjacentElement("afterend", row);
    input.addEventListener("input", () => renderPlaceRow(row, input));
    renderPlaceRow(row, input);
}

function renderPlaceRow(row, input) {
    const list = getPlaces();
    const text = input.value.trim();
    row.innerHTML = "";
    list.forEach(p => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "place-chip" + (p.text === text ? " selected" : "");
        b.innerHTML = '<span aria-hidden="true"></span>';
        b.firstChild.textContent = placeKind(p.kind).icon;
        b.append(" " + placeName(p));
        b.title = p.text;
        b.addEventListener("click", () => usePlace(input, p));
        row.appendChild(b);
    });
    const known = list.some(p => p.text === text);
    if (text && !known && list.length < PLACES_MAX) {
        const add = document.createElement("button");
        add.type = "button";
        add.className = "place-chip ghost";
        add.textContent = "＋ Запомнить адрес";
        add.addEventListener("click", () => askPlaceKind(row, input));
        row.appendChild(add);
    } else if (!list.length) {
        const tip = document.createElement("span");
        tip.className = "place-tip";
        tip.textContent = "Впиши адрес — и его можно запомнить как «Дом» или «Работу», чтобы не вводить каждый раз.";
        row.appendChild(tip);
    }
}

// «Как назвать?» прямо под полем
function askPlaceKind(row, input) {
    const text = input.value.trim();
    if (!text) return;
    row.innerHTML = '<span class="place-tip strong">Как назвать?</span>';
    PLACE_KINDS.forEach(k => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "place-chip";
        b.textContent = k.icon + " " + k.label;
        b.addEventListener("click", () => {
            const pick = pickedAt(input.id, text);
            if (savePlace(k.kind, k.kind === "other" ? text.slice(0, 20) : "", text, pick)) {
                toast("Запомнили: " + k.label + " — " + text);
            }
        });
        row.appendChild(b);
    });
    const no = document.createElement("button");
    no.type = "button";
    no.className = "place-chip ghost";
    no.textContent = "Отмена";
    no.addEventListener("click", () => renderPlaceRow(row, input));
    row.appendChild(no);
}

function refreshPlaceRows() {
    document.querySelectorAll(".place-row[data-for]").forEach(row => {
        const input = document.getElementById(row.dataset.for);
        if (input) renderPlaceRow(row, input);
        else row.remove();
    });
}

/* ---------- карточка «Мои адреса» в профиле ---------- */
let placeDraftKind = "home";

function renderPlacesCard() {
    const box = document.getElementById("placesList");
    if (!box) return;
    const list = getPlaces();
    box.innerHTML = "";
    if (!list.length) {
        const empty = document.createElement("p");
        empty.className = "hint";
        empty.textContent = "Пока пусто. Добавь дом — и в конструкторе прогулки он будет в одно нажатие.";
        box.appendChild(empty);
    }
    list.forEach(p => {
        const row = document.createElement("div");
        row.className = "place-item";
        const ico = document.createElement("span");
        ico.className = "place-ico";
        ico.textContent = placeKind(p.kind).icon;
        const body = document.createElement("div");
        body.className = "place-body";
        const b = document.createElement("b");
        b.textContent = placeName(p);
        const t = document.createElement("span");
        t.textContent = p.text;
        body.append(b, t);
        const del = document.createElement("button");
        del.type = "button";
        del.className = "place-del";
        del.setAttribute("aria-label", "Удалить адрес «" + placeName(p) + "»");
        del.textContent = "×";
        del.addEventListener("click", () => removePlace(p.id));
        row.append(ico, body, del);
        box.appendChild(row);
    });
    document.getElementById("placeAddBtn").hidden = list.length >= PLACES_MAX || !document.getElementById("placeForm").hidden;
}

function openPlaceForm() {
    placeDraftKind = getPlaces().some(p => p.kind === "home") ? "work" : "home";
    document.getElementById("placeText").value = "";
    document.getElementById("placeName").value = "";
    delete pickedStart.placeText;
    syncPlaceKind();
    document.getElementById("placeForm").hidden = false;
    document.getElementById("placeAddBtn").hidden = true;
    hideMsg("placeMsg");
    document.getElementById("placeText").focus();
}

function closePlaceForm() {
    document.getElementById("placeForm").hidden = true;
    renderPlacesCard();
}

function syncPlaceKind() {
    document.querySelectorAll("#placeKinds .place-chip").forEach(c => c.classList.toggle("selected", c.dataset.kind === placeDraftKind));
    document.getElementById("placeNameWrap").hidden = placeDraftKind !== "other";
}

function submitPlace() {
    const text = document.getElementById("placeText").value.trim();
    if (!text) return showMsg("placeMsg", "Напиши адрес или станцию — или отметь точку на карте.");
    const name = document.getElementById("placeName").value;
    if (!savePlace(placeDraftKind, name, text, pickedAt("placeText", text))) {
        return showMsg("placeMsg", "Можно сохранить до " + PLACES_MAX + " адресов. Удали лишний и попробуй снова.");
    }
    closePlaceForm();
    toast("Адрес сохранён 💜");
}

document.querySelectorAll("#placeKinds .place-chip").forEach(c => c.addEventListener("click", () => {
    placeDraftKind = c.dataset.kind;
    syncPlaceKind();
}));

PLACE_FIELDS.forEach(id => attachPlaceRow(document.getElementById(id)));


/* =============================================================
   ЗАПУСК
   ============================================================= */
