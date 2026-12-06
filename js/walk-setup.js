const TIME_LABELS = { 30: "30 мин", 60: "1 ч", 120: "2 ч", 180: "3 ч", 240: "4+ ч" };
const TRAVEL_LABELS = { no: "гуляем рядом", "20": "на метро до 20 мин", any: "на метро хоть куда" };
const BUDGET_LABELS = { "0": "0 ₽", "500": "до 500 ₽", "1500": "до 1500 ₽", "3000": "до 3000 ₽", any: "бюджет неважен" };
const GOAL_LABELS = {
    walk: "походить", sit: "посидеть", eat: "поесть",
    shop: "что-нибудь купить", see: "интересные места", fun: "развлечься"
};
const EVENTS_LABELS = { yes: "с мероприятием", maybe: "событие — если по пути", no: "без мероприятий" };
const PACE_LABELS = { calm: "спокойная", active: "энергичная", mixed: "смешанная" };
const COMPANY_LABELS = { solo: "один / одна", friends: "с друзьями", person: "с конкретным человеком" };


/* =============================================================
   ПОСТРОИТЬ МАРШРУТ / БЫСТРЫЙ МАРШРУТ
   ============================================================= */
let walkDraft = null;
let quickDraft = null;

function newWalkDraft() {
    return {
        company: null,
        people: 3,
        personMode: null,
        friendSurvey: null,
        friendUsername: null,
        nickSurvey: null,
        meetMode: "near",
        friendFromMode: "me",
        meet: null,
        meetOptions: null,
        time: null,
        budget: null,
        pace: null,
        events: "no",
        travel: "no",
        multi: "yes"
    };
}

function draftFor(name) {
    return name === "quick" ? quickDraft : walkDraft;
}

function syncChips(draftName) {
    const draft = draftFor(draftName);
    if (!draft) return;

    document.querySelectorAll(`.chips[data-draft="${draftName}"]`).forEach(group => {
        const value = draft[group.dataset.field];
        group.querySelectorAll(".chip").forEach(chip => {
            chip.classList.toggle(
                "selected",
                Array.isArray(value) ? value.includes(chip.dataset.value) : value === chip.dataset.value
            );
        });
    });
}

document.querySelectorAll(".chips[data-field]").forEach(group => {
    group.querySelectorAll(".chip").forEach(chip => {
        chip.addEventListener("click", () => {
            const draft = draftFor(group.dataset.draft);
            const field = group.dataset.field;
            const value = chip.dataset.value;
            if (!draft) return;

            if (group.hasAttribute("data-single")) {
                draft[field] = value;
            } else {
                draft[field] = draft[field].includes(value)
                    ? draft[field].filter(v => v !== value)
                    : [...draft[field], value];
            }

            syncChips(group.dataset.draft);

            if (field === "company") updateCompanyBlocks();
            if (field === "time" || field === "travel") updateMultiCard();
            updateSummaries();
            if (field === "personMode") {
                updateFriendStatus();
                if (value === "nick") renderFriendPick();
                if (value === "survey") openSurvey("friend", walkDraft.friendSurvey);
            }
        });
    });
});

// «несколько районов» имеет смысл только для 3+ часов и с метро
function updateMultiCard() {
    const card = document.getElementById("multiCard");
    if (card && walkDraft) card.hidden = !MULTI_ENABLED || !(Number(walkDraft.time) >= 180 && walkDraft.travel && walkDraft.travel !== "no");
}

function updateCompanyBlocks() {
    document.getElementById("friendsBlock").hidden = walkDraft.company !== "friends";
    document.getElementById("personBlock").hidden = walkDraft.company !== "person";
    document.getElementById("peopleCount").textContent = walkDraft.people;
    updateFriendStatus();
}

function changeCount(delta) {
    walkDraft.people = Math.min(20, Math.max(2, walkDraft.people + delta));
    document.getElementById("peopleCount").textContent = walkDraft.people;
    updateSummaries();
}

function updateFriendStatus() {
    const el = document.getElementById("friendStatus");
    el.classList.remove("bad");
    document.getElementById("nickBlock").hidden = walkDraft.personMode !== "nick";

    if (walkDraft.personMode === "nick") {
        el.textContent = walkDraft.friendUsername
            ? `✓ Нашли @${walkDraft.friendUsername} — учтём его интересы.`
            : "";
    } else if (walkDraft.personMode === "survey") {
        el.textContent = walkDraft.friendSurvey
            ? "✓ Опрос за друга пройден — учтём его интересы. Нажми ещё раз, чтобы изменить ответы."
            : "";
    } else if (walkDraft.personMode === "mine") {
        el.textContent = "Подберём прогулку по твоим интересам.";
    } else {
        el.textContent = "";
    }
}

async function findFriend() {
    const input = document.getElementById("friendNick");
    const el = document.getElementById("friendStatus");
    const nick = input.value.trim().replace(/^@/, "");

    walkDraft.friendUsername = null;
    walkDraft.nickSurvey = null;
    el.classList.remove("bad");

    if (!USER_RE.test(nick)) {
        el.classList.add("bad");
        el.textContent = "Юзернейм: 3–20 символов, латиница, цифры, точка и _.";
        input.focus();
        return;
    }
    if (currentUser && nick.toLowerCase() === (currentUser.username || "").toLowerCase()) {
        el.classList.add("bad");
        el.textContent = "Это твой юзернейм 🙂 Для себя выбери «По моим интересам».";
        return;
    }

    setLoading("findBtn", true, "Ищем…");
    try {
        const friend = await auth.findFriend(nick);
        if (!friend) {
            el.classList.add("bad");
            el.textContent = auth === demo
                ? `Пользователя @${nick} не нашли. Проверь юзернейм или пройди опрос за него.`
                : `@${nick} нет среди твоих друзей. Интересы видны только друзьям: отправь заявку или пройди опрос за него.`;
            if (auth !== demo) offerAddFriend(nick);
        } else if (!friend.survey) {
            el.classList.add("bad");
            el.textContent = `@${friend.username} ещё не заполнил(а) опрос. Пройди опрос за него.`;
        } else {
            walkDraft.friendUsername = friend.username;
            walkDraft.nickSurvey = friend.survey;
            updateFriendStatus();
            offerAddFriend(friend.username);
        }
    } catch (err) {
        el.classList.add("bad");
        el.textContent = humanError(err);
    } finally {
        setLoading("findBtn", false);
        updateSummaries();
        markPickedFriend();
    }
}

["builderStart", "friendFrom"].forEach(id => document.getElementById(id).addEventListener("input", () => {
    if (!walkDraft || !walkDraft.meet) return;
    walkDraft.meet = null;
    walkDraft.meetOptions = null;
    document.getElementById("meetOptions").innerHTML = "";
}));

document.getElementById("friendNick").addEventListener("input", e => {
    // «@» уже нарисован слева — второй не нужен
    if (e.target.value.startsWith("@")) e.target.value = e.target.value.replace(/^@+/, "");
});

document.getElementById("friendNick").addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        findFriend();
    }
});

/* ---------- друзья ---------- */
let friendsCache = null;     // список друзей, чтобы не грузить его на каждый клик

// в кэше и друзья, и заявки: status = "friend" | "incoming" | "outgoing"
async function loadFriends(force) {
    if (!friendsCache || force) friendsCache = await auth.listFriends();
    updateFriendBadge();
    return friendsCache;
}

function onlyFriends(list) {
    return (list || []).filter(f => f.status === "friend");
}

function friendEntry(username) {
    return (friendsCache || []).find(f => f.username.toLowerCase() === String(username).toLowerCase());
}

function isFriend(username) {
    const f = friendEntry(username);
    return !!f && f.status === "friend";
}

// счётчик входящих заявок в меню
function updateFriendBadge() {
    const n = (friendsCache || []).filter(f => f.status === "incoming").length
        + (invitesCache || []).filter(inviteNeedsMe).length;
    const badge = document.getElementById("friendBadge");
    if (!badge) return;
    badge.textContent = n;
    badge.hidden = !n;
}

// конструктор: кнопки с друзьями над полем для ника
async function renderFriendPick() {
    const box = document.getElementById("friendPick");
    box.innerHTML = "";
    let list = [];
    try { list = onlyFriends(await loadFriends()); } catch (e) { console.warn("Друзья не загрузились:", e); }

    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = list.length
        ? "Выбери из друзей или введи юзернейм ниже:"
        : "Друзей пока нет — добавь их в меню «Друзья», чтобы выбирать одним нажатием. Или введи юзернейм:";
    box.appendChild(hint);

    list.forEach(f => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "friend-chip";
        b.dataset.username = f.username;
        b.textContent = "@" + f.username;
        b.addEventListener("click", () => {
            document.getElementById("friendNick").value = f.username;
            findFriend();
        });
        box.appendChild(b);
    });
    markPickedFriend();
}

function markPickedFriend() {
    const picked = (walkDraft && walkDraft.friendUsername || "").toLowerCase();
    document.querySelectorAll("#friendPick .friend-chip").forEach(b => {
        b.classList.toggle("selected", !!picked && b.dataset.username.toLowerCase() === picked);
    });
}

// нашли человека по нику, а в друзьях его нет — предлагаем добавить
function offerAddFriend(username) {
    if (!friendsCache) return;
    const el = document.getElementById("friendStatus");
    const known = friendEntry(username);
    if (known && known.status === "friend") return;
    if (known && known.status === "outgoing") {
        el.append(" Заявка в друзья уже отправлена.");
        return;
    }
    const b = document.createElement("button");
    b.type = "button";
    b.className = "friend-add-link";
    b.textContent = known ? "Принять заявку в друзья" : "Позвать в друзья";
    b.addEventListener("click", async () => {
        try {
            const res = await auth.addFriend(username);
            await loadFriends(true);
            const done = !res ? " Такого юзернейма нет." : res.status === "friend" ? " Теперь вы друзья ✓" : " Заявка отправлена ✓";
            b.replaceWith(document.createTextNode(done));
            renderFriendPick();
        } catch (err) {
            b.replaceWith(document.createTextNode(" " + humanError(err)));
        }
    });
    el.append(" ", b);
}

// экран «Друзья»: входящие заявки, друзья, мои заявки
async function renderFriends() {
    const box = document.getElementById("friendsList");
    box.innerHTML = '<p class="subtitle">Загружаем…</p>';

    let list;
    try {
        list = await loadFriends(true);
    } catch (err) {
        box.innerHTML = "";
        showMsg("friendsMsg", humanError(err));
        return;
    }

    box.innerHTML = "";
    const incoming = list.filter(f => f.status === "incoming");
    const friends = list.filter(f => f.status === "friend");
    const outgoing = list.filter(f => f.status === "outgoing");

    if (incoming.length) {
        friendsHeading(box, "Заявки в друзья");
        incoming.forEach(f => {
            const accept = document.createElement("button");
            accept.className = "walk-open";
            accept.textContent = "Принять";
            accept.addEventListener("click", () => friendAction(accept, async () => {
                await auth.addFriend(f.username);
                showMsg("friendsMsg", `Теперь вы с @${f.username} друзья ✓`, "ok");
            }));
            const decline = confirmButton("Отклонить", "Точно отклонить?", () => auth.declineFriend(f.username));
            box.appendChild(friendCard(f, "Хочет добавить тебя в друзья", accept, decline));
        });
    }

    friendsHeading(box, "Друзья");
    if (!friends.length) {
        const empty = document.createElement("div");
        empty.className = "profile-card";
        empty.innerHTML =
            '<div class="profile-title">Пока никого нет</div>' +
            '<p class="subtitle" style="margin-bottom:0">Спроси у друга его юзернейм на сайте и отправь заявку выше. Когда он её примет, вы появитесь друг у друга в списке.</p>';
        box.appendChild(empty);
    }
    friends.forEach(f => {
        const walkBtn = document.createElement("div");
        walkBtn.className = "friend-btns";
        const profBtn = document.createElement("button");
        profBtn.className = "walk-open";
        profBtn.textContent = "Профиль →";
        profBtn.addEventListener("click", () => openFriendProfile(f.username));
        const goBtn = document.createElement("button");
        goBtn.className = "walk-open";
        goBtn.textContent = "Гулять вместе →";
        goBtn.addEventListener("click", () => walkWithFriend(f.username));
        walkBtn.append(profBtn, goBtn);
        const meta = f.hasSurvey
            ? "Опрос пройден — учтём его интересы"
            : "Ещё не прошёл(ла) опрос — подберём по твоим интересам";
        const del = confirmButton("Убрать", "Точно убрать?", () => auth.removeFriend(f.username));
        box.appendChild(friendCard(f, meta, walkBtn, del));
    });

    if (outgoing.length) {
        friendsHeading(box, "Ждут ответа");
        outgoing.forEach(f => {
            const cancel = confirmButton("Отменить", "Точно отменить?", () => auth.removeFriend(f.username));
            box.appendChild(friendCard(f, "Заявка отправлена, ждём, когда примет", null, cancel));
        });
    }
}

function friendsHeading(box, text) {
    const h = document.createElement("div");
    h.className = "friends-heading";
    h.textContent = text;
    box.appendChild(h);
}

function friendCard(f, metaText, actionBtn, sideBtn) {
    const card = document.createElement("div");
    card.className = "walk-card";

    const ic = document.createElement("div");
    ic.className = "walk-ic friend-ic";
    setPhoto(ic, f.status === "friend" ? f.avatar : null, f.username);

    const body = document.createElement("div");
    body.className = "walk-body";

    const title = document.createElement("div");
    title.className = "walk-title";
    title.textContent = "@" + f.username;

    const meta = document.createElement("div");
    meta.className = "walk-meta";
    meta.textContent = metaText;

    body.append(title, meta);
    if (actionBtn) body.appendChild(actionBtn);
    card.append(ic, body, sideBtn);
    return card;
}

// кнопка, которая просит нажать второй раз для подтверждения
function confirmButton(label, confirmLabel, action) {
    const b = document.createElement("button");
    b.className = "walk-del";
    b.textContent = label;
    b.addEventListener("click", () => {
        if (!b.classList.contains("confirm")) {
            b.classList.add("confirm");
            b.textContent = confirmLabel;
            setTimeout(() => {
                b.classList.remove("confirm");
                b.textContent = label;
            }, 3000);
            return;
        }
        friendAction(b, action);
    });
    return b;
}

async function friendAction(btn, action) {
    hideMsg("friendsMsg");
    btn.disabled = true;
    try {
        await action();
        renderFriends();
    } catch (err) {
        btn.disabled = false;
        showMsg("friendsMsg", humanError(err));
    }
}

async function addFriend() {
    const input = document.getElementById("addFriendNick");
    const nick = input.value.trim().replace(/^@/, "");
    hideMsg("friendsMsg");

    if (!USER_RE.test(nick)) {
        showMsg("friendsMsg", "Юзернейм: 3–20 символов, латиница, цифры, точка и _.");
        input.focus();
        return;
    }
    if (currentUser && nick.toLowerCase() === (currentUser.username || "").toLowerCase()) {
        showMsg("friendsMsg", "Это твой юзернейм 🙂");
        return;
    }

    setLoading("addFriendBtn", true, "Отправляем…");
    try {
        const res = await auth.addFriend(nick);
        if (!res) {
            showMsg("friendsMsg", `Пользователя @${nick} не нашли. Проверь юзернейм.`);
        } else {
            input.value = "";
            showMsg("friendsMsg", res.status === "friend"
                ? `Теперь вы с @${res.username} друзья ✓`
                : `Заявка отправлена @${res.username} ✓ Когда примет, появится в друзьях.`, "ok");
            renderFriends();
        }
    } catch (err) {
        showMsg("friendsMsg", humanError(err));
    } finally {
        setLoading("addFriendBtn", false);
    }
}

document.getElementById("addFriendNick").addEventListener("input", e => {
    if (e.target.value.startsWith("@")) e.target.value = e.target.value.replace(/^@+/, "");
});

document.getElementById("addFriendNick").addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        addFriend();
    }
});

// «Гулять вместе»: открываем конструктор, где друг уже выбран
function walkWithFriend(username) {
    startBuilder();
    walkDraft.company = "person";
    walkDraft.personMode = "nick";
    syncChips("walk");
    updateCompanyBlocks();
    document.getElementById("friendNick").value = username;
    renderFriendPick();
    findFriend();
}

function startBuilder() {
    walkDraft = newWalkDraft();
    document.getElementById("friendFrom").value = "";
    document.getElementById("meetOptions").innerHTML = "";
    document.getElementById("meetWhenFields").innerHTML = whenFields("meetWhen");
    document.getElementById("builderStart").value = "";
    delete pickedStart.builderStart;
    document.getElementById("builderMust").value = "";
    delete pickedStart.builderMust;
    document.getElementById("moreSettings").open = false;
    document.getElementById("friendNick").value = "";
    syncChips("walk");
    updateCompanyBlocks();
    updateMultiCard();
    updateSummaries();
    go("walkBuilder");
}

function startQuick() {
    quickDraft = { time: null };
    document.getElementById("quickStart").value = "";
    delete pickedStart.quickStart;
    syncChips("quick");
    updateSummaries();
    go("quickWalk");
}

function updateSummaries() {
    updateMeetBlocks();
    if (walkDraft) {
        const d = walkDraft;
        const parts = [];
        if (d.company === "friends") parts.push(`с друзьями, ${d.people} чел.`);
        else if (d.company === "person" && d.friendUsername) parts.push("с @" + d.friendUsername);
        else if (d.company) parts.push(COMPANY_LABELS[d.company]);
        if (d.time) parts.push(TIME_LABELS[d.time]);
        if (d.budget) parts.push(BUDGET_LABELS[d.budget]);
        if (d.pace) parts.push(PACE_LABELS[d.pace]);
        if (d.events && d.events !== "no") parts.push(EVENTS_LABELS[d.events]);
        if (d.travel && d.travel !== "no") parts.push(TRAVEL_LABELS[d.travel]);
        if (isMultiParams({ time: d.time, travel: d.travel, multi: d.multi })) parts.push("несколько районов");
        const more = document.getElementById("moreSummary");
        if (more) more.textContent = [EVENTS_LABELS[d.events], TRAVEL_LABELS[d.travel || "no"]]
            .filter(Boolean).join(" · ");
        const el = document.getElementById("builderSummary");
        el.innerHTML = "";
        if (parts.length) {
            const b = document.createElement("b");
            b.textContent = parts.join(" · ");
            el.append("Сегодня: ", b);
        } else {
            el.textContent = "Ответь на вопросы выше";
        }
    }
    if (quickDraft) {
        const el = document.getElementById("quickSummary");
        const start = document.getElementById("quickStart").value.trim();
        const parts = [];
        if (quickDraft.time) parts.push(TIME_LABELS[quickDraft.time]);
        if (start) parts.push("от «" + start + "»");
        el.innerHTML = "";
        if (parts.length) {
            const b = document.createElement("b");
            b.textContent = parts.join(" · ");
            el.append(b);
        } else {
            el.textContent = "Выбери время и точку старта";
        }
    }
}

document.getElementById("quickStart").addEventListener("input", updateSummaries);

function builderError(text) {
    showMsg("builderMsg", text);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function submitBuilder() {
    const d = walkDraft;
    const start = document.getElementById("builderStart").value.trim();
    const must = document.getElementById("builderMust").value.trim();

    if (!d.company) return builderError("Выбери, с кем сегодня гуляешь.");
    if (d.company === "person" && !d.personMode) return builderError("Выбери, чьи интересы учитывать.");
    if (d.company === "person" && d.personMode === "nick" && !d.friendUsername) {
        return builderError("Введи юзернейм друга и нажми «Найти» — или выбери другой вариант.");
    }
    if (d.company === "person" && d.personMode === "survey" && !d.friendSurvey) {
        return builderError("Пройди короткий опрос за друга или выбери «Подобрать по моим интересам».");
    }
    if (!d.time) return builderError("Выбери, сколько времени на прогулку.");
    if (!d.budget) return builderError("Выбери бюджет.");
    if (!d.pace) return builderError("Выбери, какой будет прогулка.");
    if (!d.events) return builderError("Скажи, хочешь ли заглянуть на мероприятие.");
    if (!start) {
        document.getElementById("builderStart").focus();
        return builderError(d.meetMode === "middle" && d.company === "person" ? "Напиши, откуда едешь ты." : "Напиши, откуда начинаем.");
    }

    // v32: встреча посередине
    let meet = null;
    if (d.company === "person" && d.meetMode === "middle") {
        if (d.friendFromMode === "self" && canFriendPickSelf()) return sendSelfInvite(start);
        if (!document.getElementById("friendFrom").value.trim()) {
            document.getElementById("friendFrom").focus();
            return builderError("Напиши, с какой станции едет друг, или выбери «От моей точки».");
        }
        if (!d.meet) {
            await findMeetPoints();
            if (d.meet) document.getElementById("meetCard").scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        meet = d.meet;
    }

    const params = {
        company: d.company,
        people: d.company === "friends" ? d.people : (d.company === "person" ? 2 : 1),
        personMode: d.company === "person" ? d.personMode : null,
        friendSurvey: d.company !== "person" ? null
            : d.personMode === "survey" ? d.friendSurvey
            : d.personMode === "nick" ? d.nickSurvey
            : null,
        friendUsername: d.company === "person" && d.personMode === "nick" ? d.friendUsername : null,
        time: Number(d.time),
        budget: d.budget,
        pace: d.pace,
        events: d.events,
        start,
        startAt: pickedAt("builderStart", start),
        travel: d.travel || "no",
        multi: d.multi || "yes",
        must: must || null,
        mustAt: must ? pickedAt("builderMust", must) : null
    };
    if (meet) Object.assign(params, {
        start: meet.station, startAt: meet.at, travel: "no", myStart: start,
        meet: { station: meet.station, at: meet.at, me: meet.me, friend: meet.friend, walk: !!meet.walk, friendFrom: meet.friendFrom, real: !!meet.real }
    });

    const companyShort = { solo: "соло", friends: "с друзьями", person: "вдвоём" }[d.company];
    const title = params.friendUsername
        ? `Прогулка с @${params.friendUsername} · ${TIME_LABELS[params.time]}`
        : `Прогулка ${companyShort} · ${TIME_LABELS[params.time]}`;

    await saveWalk("full", title, params, "builderBtn", "builderMsg");
}

async function submitQuick() {
    const start = document.getElementById("quickStart").value.trim();

    if (!quickDraft.time) return showMsg("quickMsg", "Выбери, сколько времени на прогулку.");
    if (!start) {
        document.getElementById("quickStart").focus();
        return showMsg("quickMsg", "Напиши, откуда начинаем.");
    }

    const params = { time: Number(quickDraft.time), start, startAt: pickedAt("quickStart", start) };
    const title = `Быстрая прогулка · ${TIME_LABELS[params.time]}`;

    await saveWalk("quick", title, params, "quickBtn", "quickMsg");
}

async function saveWalk(kind, title, params, btnId, msgId) {
    setLoading(btnId, true, "Сохраняем…");
    try {
        // сохраняем после того, как маршрут построится (вместе с ним)
        openRoute({ draft: true, kind, title, params, key: newWalkKey(), created_at: new Date().toISOString() });
    } catch (err) {
        showMsg(msgId, humanError(err));
    } finally {
        setLoading(btnId, false);
    }
}

function walkTags(walk) {
    const p = walk.params || {};
    const tags = [];

    if (walk.kind === "quick") tags.push({ text: "быстрый маршрут", blue: true });
    if (p.fromFriend) tags.push({ text: "маршрут от @" + p.fromFriend, blue: true });
    if (p.meet) tags.push({ text: "встреча посередине", blue: true });
    if (p.time) tags.push({ text: TIME_LABELS[p.time], blue: true });
    if (p.start) tags.push({ text: "старт: " + p.start, blue: true });
    if (p.must) tags.push({ text: "через: " + p.must, blue: true });
    if (p.travel && p.travel !== "no") tags.push({ text: TRAVEL_LABELS[p.travel] });

    if (p.company) {
        let text = COMPANY_LABELS[p.company];
        if (p.company === "friends") text += ` · ${p.people} чел.`;
        tags.push({ text });
    }
    if (p.personMode === "survey") tags.push({ text: "учтём интересы друга" });
    if (p.personMode === "nick" && p.friendUsername) tags.push({ text: "интересы @" + p.friendUsername });
    if (p.personMode === "mine") tags.push({ text: "по моим интересам" });
    if (p.budget) tags.push({ text: BUDGET_LABELS[p.budget] });
    if (p.pace) tags.push({ text: PACE_LABELS[p.pace] + " прогулка" });
    if (p.events) tags.push({ text: EVENTS_LABELS[p.events] });
    if (walk.kind === "quick") tags.push({ text: "по твоему профилю" });

    return tags;
}

function renderTags(container, tags) {
    container.innerHTML = "";
    tags.forEach(t => {
        const span = document.createElement("span");
        span.className = "tag" + (t.blue ? " blue" : "");
        span.textContent = t.text;
        container.appendChild(span);
    });
}


/* =============================================================
   КАРТЫ: подбор мест + маршрут на Яндекс Картах
   ============================================================= */
// Ключ Яндекс Карт (JavaScript API и HTTP Геокодер).
// Его можно хранить в открытом коде — он защищён ограничением по сайту.


// v36: ключ прогулки — двойное нажатие или повторное сохранение не создадут вторую
function newWalkKey() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "k" + Date.now().toString(36) + Math.random().toString(36).slice(2);
}
