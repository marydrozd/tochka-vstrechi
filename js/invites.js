// ---------- приглашения: список, ответы ----------
let invitesCache = null;

async function loadInvites(force) {
    if (!auth.myInvites) return [];
    if (!invitesCache || force) {
        try { invitesCache = await auth.myInvites(); }
        catch (e) { console.warn("Приглашения не загрузились:", e); invitesCache = invitesCache || []; }
    }
    updateFriendBadge();
    return invitesCache;
}

// ждёт ли приглашение ответа от меня
function inviteNeedsMe(i) {
    return (i.direction === "in" && i.status === "pending") || (i.status === "reschedule" && !i.proposedByMe);
}

function inviteStatusText(i) {
    const who = "@" + i.username;
    if (i.status === "accepted") return (i.direction === "out" ? who + " идёт ✓ " : "Ты идёшь ✓ ") + (i.station ? "Встречаетесь: «" + i.station + "», " : "") + fmtWhen(i.meetAt) + ".";
    if (i.status === "declined") return i.proposedByMe ? "Ты отказался(лась) от этой прогулки." : who + " не сможет в этот раз.";
    if (i.status === "cancelled") return i.direction === "out" ? "Ты отменил(а) приглашение." : who + " отменил(а) прогулку.";
    if (i.status === "reschedule") return i.proposedByMe
        ? "Ты предложил(а) другое время: " + fmtWhen(i.proposedAt) + ". Ждём, что скажет " + who + "."
        : who + " предлагает другое время: " + fmtWhen(i.proposedAt) + ".";
    return i.direction === "out" ? "Ты позвал(а) " + who + ", ждём ответа." : "";
}

function inviteFacts(i) {
    const p = i.params || {};
    const bits = [];
    if (p.time) bits.push(TIME_LABELS[p.time]);
    if (p.budget) bits.push(BUDGET_LABELS[p.budget]);
    if (p.pace) bits.push(PACE_LABELS[p.pace]);
    return bits.join(" · ");
}

async function renderInvites() {
    const boxes = ["homeInvites", "friendsInvites"].map(id => document.getElementById(id)).filter(Boolean);
    if (!boxes.length || !currentUser) return;
    const list = await loadInvites(true);
    const show = list.filter(i => {
        const fresh = Date.now() - new Date(i.updatedAt).getTime() < 3 * 86400000;
        if (i.status === "declined" || i.status === "cancelled") return fresh && !i.proposedByMe;
        return new Date(i.status === "reschedule" && i.proposedAt ? i.proposedAt : i.meetAt).getTime() > Date.now() - 6 * 3600000;
    });
    boxes.forEach(box => {
        box.innerHTML = "";
        if (!show.length) return;
        const h = document.createElement("div");
        h.className = "invites-head";
        h.textContent = "Прогулки с друзьями";
        box.appendChild(h);
        show.forEach(i => box.appendChild(inviteCardEl(i)));
    });
}

function inviteCardEl(i) {
    const el = document.createElement("div");
    el.dataset.inv = i.id;
    el.className = "invite" + (inviteNeedsMe(i) ? " needs" : "") + (i.status === "declined" || i.status === "cancelled" ? " closed" : "");
    const p = i.params || {};
    const who = "@" + i.username;
    const ava = document.createElement("div");
    ava.className = "walk-ic friend-ic invite-ava";
    setPhoto(ava, i.avatar || null, i.username);
    const body = document.createElement("div");
    body.className = "invite-body";
    const title = document.createElement("div");
    title.className = "invite-title";
    title.textContent = i.direction === "in"
        ? who + (p.middle ? " зовёт гулять посередине" : " зовёт гулять")
        : "Прогулка с " + who + (p.middle ? " посередине" : "");
    const when = document.createElement("div");
    when.className = "invite-when";
    when.textContent = (i.station || "Место встречи выберешь ты") + " · " + fmtWhen(i.meetAt);
    if (!i.station && i.direction === "out") when.textContent = "Ждём, когда " + who + " выберет, откуда идёт · " + fmtWhen(i.meetAt);
    const facts = document.createElement("div");
    facts.className = "invite-facts";
    let travel = "";
    if (i.minutes) travel = " · " + (i.direction === "in" ? "тебе" : who) + (p.walk ? " идти" : " ехать") + " ≈ " + (i.minutes.to) + " мин";
    facts.textContent = inviteFacts(i) + travel;
    body.append(title, when, facts);
    const stops = i.route && i.route.stops || [];
    if (stops.length) {
        const pl = document.createElement("div");
        pl.className = "invite-places";
        pl.textContent = stops.slice(0, 3).map(s => "«" + s.name + "»").join(", ") + (stops.length > 3 ? " и ещё " + (stops.length - 3) : "");
        body.appendChild(pl);
    }
    const st = inviteStatusText(i);
    if (st) {
        const s = document.createElement("div");
        s.className = "invite-status";
        s.textContent = st;
        body.appendChild(s);
    }
    const btns = document.createElement("div");
    btns.className = "invite-btns";
    const extra = document.createElement("div");
    extra.className = "invite-extra";
    const msg = document.createElement("div");
    msg.className = "form-msg";
    msg.id = "invMsg_" + i.id;
    const btn = (text, cls, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = cls;
        b.textContent = text;
        b.addEventListener("click", fn);
        btns.appendChild(b);
        return b;
    };
    const act = async (b, action, extraArgs) => {
        b.disabled = true;
        try {
            await auth.answerInvite(i.id, action, extraArgs || {});
            if (action === "accept") await saveInviteWalk({ ...i, status: "accepted" });
            await renderInvites();
            if (action === "accept") toast("Записали прогулку в «Мои маршруты» ✓");
        } catch (err) {
            b.disabled = false;
            showMsg(msg.id, humanError(err));
        }
    };
    const askTime = () => {
        extra.innerHTML = '<div class="block-hint">Когда тебе удобно?</div>' + whenFields("resch_" + i.id) +
            '<div class="row" style="margin-top:10px"><button type="button" class="btn-primary">Предложить</button></div>';
        extra.querySelector("button").addEventListener("click", e => act(e.target, "reschedule", { time: readWhen("resch_" + i.id) }));
    };
    if (i.direction === "in" && i.status === "pending") {
        btn("Иду", "btn-primary", e => i.station ? act(e.target, "accept") : askStation(i, extra, msg));
        btn("Другое время", "btn-secondary", askTime);
        btn("Не могу", "btn-secondary soft", e => act(e.target, "decline"));
    } else if (i.status === "reschedule" && !i.proposedByMe) {
        btn("Подходит", "btn-primary", e => act(e.target, "accept"));
        btn("Другое время", "btn-secondary", askTime);
        btn("Не могу", "btn-secondary soft", e => act(e.target, "decline"));
    } else if (i.status === "accepted") {
        btn("Открыть маршрут →", "btn-primary", () => openInviteWalk(i));
        btn("Не смогу", "btn-secondary soft", e => act(e.target, "decline"));
    } else if (i.direction === "out" && (i.status === "pending" || i.status === "reschedule")) {
        if (i.route) btn("Маршрут →", "btn-secondary", () => openInviteWalk(i));
        btn("Отменить", "btn-secondary soft", e => act(e.target, "cancel"));
    }
    body.append(btns, extra, msg);
    el.append(ava, body);
    return el;
}

// «Друг укажет сам»: друг выбирает свою станцию, мы находим точку посередине и строим маршрут
function askStation(i, extra, msg) {
    extra.innerHTML =
        '<div class="block-hint">Откуда поедешь? Напиши станцию, улицу или посёлок, или отметь точку на карте, если рядом нет метро (адрес другу не покажем).</div>' +
        '<div class="nick-row"><div class="input-icon"><input type="text" list="metroList" maxlength="120" placeholder="м. Тёплый Стан или пос. Внуково"></div>' +
        '<button type="button" class="btn-primary">Найти точку</button></div>' +
        '<button type="button" class="pick-btn inv-pick"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg> Выбрать на карте</button><div class="meet-options"></div>';
    const input = extra.querySelector("input");
    const fid = "invFrom_" + i.id;
    input.id = fid;
    attachPlaceRow(input);
    extra.querySelector(".inv-pick").addEventListener("click", () => openPicker(fid));
    const opts = extra.querySelector(".meet-options");
    extra.querySelector(".btn-primary").addEventListener("click", async () => {
        hideMsg(msg.id);
        const text = input.value.trim();
        const b = text ? await resolvePoint(text, fid) : null;
        if (!b) return showMsg(msg.id, "Не нашли «" + text + "». Выбери станцию из подсказок, напиши улицу или отметь точку на карте.");
        const a = i.fromHint && i.fromHint.at;
        if (!a) return showMsg(msg.id, "В приглашении нет станции друга. Попроси позвать ещё раз.");
        let sender = null;
        try { sender = await auth.findFriend(i.username); } catch (e) { /* без его интересов */ }
        const likesMe = new Set(surveyTags(currentUser && currentUser.survey));
        const likesHim = new Set(surveyTags(sender && sender.survey));
        // время друга до его станции прибавляем к его дороге
        const add = Number(i.fromHint.min) || 0;
        const list = (await meetCandidates(b, a, likesMe, likesHim)).map(o => ({ ...o, friend: o.friend + add }));
        opts.innerHTML = "";
        list.forEach((o, k) => {
            const c = document.createElement("button");
            c.type = "button";
            c.className = "chip opt meet-opt";
            c.innerHTML = '<span class="opt-title"></span><span class="meet-times"></span><span class="opt-desc"></span>';
            c.querySelector(".opt-title").textContent = o.station;
            c.querySelector(".meet-times").textContent = (o.walk ? "пешком: " : "") + "тебе ≈ " + o.me + " мин · @" + i.username + " ≈ " + o.friend + " мин";
            c.querySelector(".opt-desc").textContent = (k === 0 ? "Самый честный вариант. " : "") + o.about;
            c.addEventListener("click", () => buildFromInvite(i, o, sender, text));
            opts.appendChild(c);
        });
    });
}

function buildFromInvite(i, meet, sender, myFrom) {
    const p = i.params || {};
    const params = {
        company: "person", people: 2, personMode: "nick",
        friendUsername: i.username, friendSurvey: sender && sender.survey || null,
        time: Number(p.time) || 120, budget: p.budget || "500", pace: p.pace || "mixed", events: p.events || "no",
        start: meet.station, startAt: meet.at, travel: "no", multi: "no",
        meet: { station: meet.station, at: meet.at, me: meet.me, friend: meet.friend, walk: !!meet.walk, friendFrom: i.fromHint.station },
        myStart: myFrom, fromInvite: i.id, pendingInviteId: i.id
    };
    openRoute({ draft: true, kind: "full", key: "inv:" + i.id, title: "Прогулка с @" + i.username + " · " + (TIME_LABELS[params.time] || ""), params, created_at: new Date().toISOString() });
}

// маршрут построен у друга → отправляем его обратно в приглашение
async function completeSelfInvite(walk, stops) {
    const p = walk.params;
    try {
        await auth.answerInvite(p.pendingInviteId, "accept", {
            station: p.meet.station, stationAt: p.meet.at,
            minutes: { from: p.meet.friend, to: p.meet.me },
            route: publicRoute(p.meet.at, stops, true)
        });
        loadInvites(true);
        toast("Готово! @" + p.friendUsername + " увидит станцию и маршрут ✓");
    } catch (err) {
        toast("Маршрут сохранён, но ответ другу не ушёл: " + humanError(err));
    }
}

// приняли приглашение → копия маршрута у себя в «Моих маршрутах»
async function saveInviteWalk(i) {
    if (!i.route || !i.station) return null;
    const mine = await auth.listWalks();
    const map = sentInvites();
    const have = mine.find(w => (w.params && w.params.fromInvite === i.id) || map[w.id] === i.id);
    if (have) return have;
    const p = i.params || {};
    const flip = i.direction === "in";
    const swap = { me: "friend", friend: "me", both: "both" };
    const route = { ...i.route, stops: (i.route.stops || []).map(s => ({ ...s, who: s.who ? (flip ? swap[s.who] : s.who) : undefined })) };
    let survey = null;
    try { const f = await auth.findFriend(i.username); survey = f && f.survey; } catch (e) { /* ок */ }
    return auth.addWalk({
        kind: "full",
        key: "inv:" + i.id,
        title: "Прогулка с @" + i.username + " · " + (TIME_LABELS[p.time] || ""),
        params: {
            company: "person", people: 2, personMode: "nick", friendUsername: i.username, friendSurvey: survey,
            time: p.time, budget: p.budget, pace: p.pace, events: p.events || "no",
            start: i.station, startAt: i.stationAt, travel: "no",
            meet: i.minutes ? { station: i.station, at: i.stationAt, walk: !!p.walk, me: flip ? i.minutes.to : i.minutes.from, friend: flip ? i.minutes.from : i.minutes.to } : null,
            fromInvite: i.id, route
        }
    });
}

async function openInviteWalk(i) {
    try {
        const w = await saveInviteWalk(i);
        if (!w) return toast("Маршрута пока нет: ждём, когда @" + i.username + " выберет станцию.");
        updateWalksCount();
        openRoute(w);
    } catch (err) {
        toast(humanError(err));
    }
}

// ---------- удалить аккаунт ----------
function openDeleteAccount() {
    const m = document.getElementById("delModal");
    document.getElementById("delNickShow").textContent = "@" + (currentUser ? currentUser.username : "");
    document.getElementById("delNick").value = "";
    document.getElementById("delBtn").disabled = true;
    hideMsg("delMsg");
    m.hidden = false;
    document.body.classList.add("modal-open");
    setTimeout(() => document.getElementById("delNick").focus(), 50);
}

function closeDeleteAccount() {
    document.getElementById("delModal").hidden = true;
    document.body.classList.remove("modal-open");
}

document.getElementById("delNick").addEventListener("input", e => {
    if (e.target.value.startsWith("@")) e.target.value = e.target.value.replace(/^@+/, "");
    const ok = !!currentUser && e.target.value.trim().toLowerCase() === String(currentUser.username).toLowerCase();
    document.getElementById("delBtn").disabled = !ok;
});
document.getElementById("delModal").addEventListener("click", e => { if (e.target.id === "delModal") closeDeleteAccount(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !document.getElementById("delModal").hidden) closeDeleteAccount(); });

async function doDeleteAccount() {
    setLoading("delBtn", true, "Удаляем…");
    try {
        await auth.deleteAccount();
        // всё, что сайт хранил в этом браузере про аккаунт
        try {
            Object.keys(localStorage).forEach(k => {
                if (auth === demo) return;
                if (/^tv_|^sb-|supabase/.test(k)) localStorage.removeItem(k);
            });
        } catch (e) { /* ок */ }
        currentUser = null;
        friendsCache = null;
        invitesCache = null;
        document.body.classList.remove("logged");
        applyBgSymbols(null);
        closeDeleteAccount();
        go("welcome");
        toast("Аккаунт и все данные удалены. Будем рады, если вернёшься 💜");
    } catch (err) {
        setLoading("delBtn", false);
        showMsg("delMsg", humanError(err));
    }
}


/* =============================================================
   v33: МОИ АДРЕСА («Дом», «Работа»…) — подставить в маршрут одним нажатием
   Адреса хранятся только на этом устройстве (localStorage), в базу не уходят.
   ============================================================= */
