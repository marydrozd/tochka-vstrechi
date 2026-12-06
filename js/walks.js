const STAR_LABELS = ["", "Совсем не то", "Так себе", "Нормально", "Хорошо", "Очень круто!"];
let fbWalk = null;
let fbDraft = null;

/* =============================================================
   ПОДЕЛИТЬСЯ ПРОГУЛКОЙ: карточка для сторис (1080×1920)
   ============================================================= */
function drawLogoMark(ctx, x, y, w) {
    // логотип «метка с орбитой» (как logo/logo-static.svg), в белом цвете
    const k = w / 290;
    ctx.save();
    ctx.translate(x - 58 * k, y - 52 * k);
    ctx.scale(k, k);
    ctx.lineCap = "round";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "rgba(255,255,255,.6)";
    ctx.stroke(new Path2D("M170 196 C 92 200, 52 236, 86 263 C 128 296, 238 302, 322 314"));
    ctx.stroke(new Path2D("M176 214 C 122 218, 98 238, 118 254 C 152 280, 236 288, 312 298"));
    ctx.strokeStyle = "#fff";
    ctx.stroke(new Path2D("M244 203 C 318 210, 352 238, 322 264"));
    ctx.stroke(new Path2D("M240 222 C 290 226, 306 244, 286 258"));
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(334, 316, 11, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(200, 232, 30, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fill(new Path2D("M200 236 C 182 210, 142 172, 142 120 A 58 58 0 1 1 258 120 C 258 172, 218 210, 200 236 Z M176 118 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0 Z"), "evenodd");
    ctx.restore();
}

// переносим текст по словам, не больше maxLines строк
function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const word of words) {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = test;
        }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
        lines.length = maxLines;
        lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    }
    return lines;
}

function drawShareCard(walk) {
    const route = walk.params && walk.params.route;
    const stops = (route && route.stops) || [];
    const plan = (route && route.plan) || {};
    const W = 1080, H = 1920;
    const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // фон: фиолетовый градиент и мягкие круги
    const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
    g.addColorStop(0, "#7b45dd");
    g.addColorStop(1, "#4b22a8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.lineWidth = 4;
    [180, 300, 420].forEach(r => { ctx.beginPath(); ctx.arc(W - 60, 260, r, 0, Math.PI * 2); ctx.stroke(); });

    // шапка: логотип, название, день недели
    drawLogoMark(ctx, 90, 110, 120);
    ctx.fillStyle = "#fff";
    ctx.font = "800 44px " + FONT;
    ctx.fillText("ТочкаВстречи", 236, 170);
    const day = new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.font = "600 34px " + FONT;
    ctx.fillText(day, 236, 218);

    // заголовок: остановки через стрелку
    const names = stops.slice(0, 4).map(st => String(st.name || "").trim()).filter(Boolean);
    const title = names.length ? names.join(" → ") : (walk.title || "Моя прогулка");
    ctx.fillStyle = "#fff";
    ctx.font = "800 76px " + FONT;
    const lines = wrapLines(ctx, title, W - 180, 4);
    lines.forEach((ln, i) => ctx.fillText(ln, 90, 380 + i * 92));

    // километры считаем по настоящим координатам
    const pts = [route && route.start].concat(stops.map(st => st.at)).filter(p => Array.isArray(p));
    let km = 0;
    for (let i = 1; i < pts.length; i++) km += kmBetween(pts[i - 1], pts[i]);
    km *= 1.25;   // по улицам идти дальше, чем по прямой

    // v34.2: линия — как на мини-карте в профиле: настоящая форма прогулки по координатам мест.
    // Дом (старт) не рисуем, как и в профиле, — по сторис нельзя понять, где человек живёт.
    const box = { x: 150, y: 380 + lines.length * 92 + 130, w: W - 300, h: 0 };
    box.h = 1490 - box.y;
    const mp = stops.filter(st => Array.isArray(st.at)).map(st => st.at);
    // лёгкие «улицы» на фоне — как на мини-карте в профиле
    const rnd = seededRandom(walk.id || walk.title || "w");
    ctx.save();
    ctx.beginPath(); ctx.roundRect(90, box.y - 70, W - 180, box.h + 140, 40); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,.06)";
    ctx.fillRect(90, box.y - 70, W - 180, box.h + 140);
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    for (let i = 0; i < 6; i++) { const y = box.y - 70 + rnd() * (box.h + 140); ctx.lineWidth = 6 + rnd() * 10; ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(W - 90, y + (rnd() - .5) * 400); ctx.stroke(); }
    for (let i = 0; i < 5; i++) { const x = 90 + rnd() * (W - 180); ctx.lineWidth = 6 + rnd() * 10; ctx.beginPath(); ctx.moveTo(x, box.y - 70); ctx.lineTo(x + (rnd() - .5) * 260, box.y + box.h + 70); ctx.stroke(); }
    ctx.restore();
    if (mp.length) {
        const lats = mp.map(q => q[0]), lons = mp.map(q => q[1]);
        const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
        const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
        const spanX = Math.max((maxLon - minLon) * k, 0.002), spanY = Math.max(maxLat - minLat, 0.002);
        const scale = Math.min(box.w / spanX, box.h / spanY);
        const cx = (minLon + maxLon) / 2, cy = (minLat + maxLat) / 2;
        const xy = mp.map(q => [box.x + box.w / 2 + (q[1] - cx) * k * scale, box.y + box.h / 2 - (q[0] - cy) * scale]);
        const trace = () => {
            ctx.beginPath();
            ctx.moveTo(xy[0][0], xy[0][1]);
            for (let i = 1; i < xy.length; i++) {
                const a = xy[i - 1], b = xy[i], m = (a[0] + b[0]) / 2;
                ctx.bezierCurveTo(m, a[1], m, b[1], b[0], b[1]);
            }
        };
        ctx.lineCap = ctx.lineJoin = "round";
        if (xy.length > 1) {
            ctx.strokeStyle = "rgba(255,255,255,.18)";
            ctx.lineWidth = 46;
            trace(); ctx.stroke();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 14;
            trace(); ctx.stroke();
        }
        // места — кружки с номерами, последнее — метка
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "800 32px " + FONT;
        xy.slice(0, -1).forEach(([x, y], i) => {
            ctx.fillStyle = "#5a2cc4";
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 8;
            ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fff";
            ctx.fillText(String(i + 1), x, y + 2);
        });
        const [ex, ey] = xy[xy.length - 1];
        ctx.save();
        ctx.translate(ex - 34, ey - 88);
        ctx.scale(3.4, 3.4);
        ctx.fillStyle = "#fff";
        ctx.fill(new Path2D("M10 0C4.5 0 0 4.5 0 10c0 7.3 10 16 10 16s10-8.7 10-16C20 4.5 15.5 0 10 0z"));
        ctx.fillStyle = "#5a2cc4";
        ctx.beginPath(); ctx.arc(10, 10, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
    }

    // цифры: километры, время, траты
    const minutes = (plan.walkMin || 0) + (plan.dwell || 0) || plan.minutes || 0;
    const spent = (plan.spent || 0) + (plan.trip ? plan.trip.fare : 0);
    const stats = [
        [km ? km.toFixed(1).replace(".", ",") : "—", "км пешком"],
        [minutes ? fmtMinutes(minutes) : "—", "гуляли"],
        [spent ? spent + " ₽" : "0 ₽", "потрачено"]
    ];
    const bw = (W - 180 - 40) / 3;
    stats.forEach(([big, small], i) => {
        const x = 90 + i * (bw + 20), y = 1580;
        ctx.fillStyle = "rgba(255,255,255,.14)";
        ctx.beginPath();
        ctx.roundRect(x, y, bw, 170, 28);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "800 " + (big.length > 6 ? 44 : 56) + "px " + FONT;
        ctx.fillText(big, x + bw / 2, y + 88);
        ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.font = "600 30px " + FONT;
        ctx.fillText(small, x + bw / 2, y + 136);
        ctx.textAlign = "left";
    });

    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.font = "600 30px " + FONT;
    ctx.textAlign = "center";
    ctx.fillText("Собрано в «Точке встречи» · marydrozd.github.io", W / 2, 1850);
    ctx.textAlign = "left";
    return canvas;
}

async function shareWalk() {
    const walk = currentRouteWalk;
    const btn = document.getElementById("shareBtn");
    if (!walk || walk.draft || !(walk.params && walk.params.route)) {
        alertSoft("Маршрут ещё строится или сохраняется — подожди пару секунд и нажми снова.");
        return;
    }
    const canvas = drawShareCard(walk);
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], "progulka.png", { type: "image/png" });

    // телефон: системное меню «Поделиться» (сторис, мессенджеры, галерея)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title: "Моя прогулка" });
        } catch (e) {
            // человек закрыл меню — ничего страшного
        }
        return;
    }
    // компьютер: просто скачиваем картинку
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "progulka.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (btn) {
        btn.textContent = "Картинка сохранена ✓";
        setTimeout(() => { btn.textContent = "Поделиться прогулкой"; }, 2500);
    }
}

function finishWalk() {
    stopNav(true);
    if (!currentRouteWalk) return;
    if (currentRouteWalk.draft) {
        alertSoft("Прогулка ещё сохраняется — подожди пару секунд и нажми снова.");
        return;
    }
    openFeedback(currentRouteWalk);
}

function alertSoft(text) {
    const sub = document.getElementById("routeSubtitle");
    if (sub) sub.textContent = text;
}

function openFeedback(walk) {
    fbWalk = walk;
    fbDraft = { rating: 0, liked: [], disliked: [], stops: {} };
    document.getElementById("fbWalkTitle").textContent =
        (walk.title || "Прогулка") + " — расскажи, как прошло. Так следующие прогулки будут точнее.";
    document.getElementById("fbComment").value = "";

    // остановки сохранённого маршрута
    const box = document.getElementById("fbStops");
    box.innerHTML = "";
    const stops = (walk.params && walk.params.route && walk.params.route.stops) || [];
    document.getElementById("fbStopsCard").style.display = stops.length ? "" : "none";
    stops.forEach((st, i) => {
        const row = document.createElement("div");
        row.className = "fb-stop";
        const name = document.createElement("div");
        name.className = "fb-stop-name";
        name.textContent = (i + 1) + ". " + st.name;
        const chips = document.createElement("div");
        chips.className = "chips";
        [["up", "Понравилось"], ["down", "Не очень"]].forEach(([v, t]) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "chip";
            b.textContent = t;
            b.addEventListener("click", () => {
                fbDraft.stops[st.name] = fbDraft.stops[st.name] === v ? undefined : v;
                chips.querySelectorAll(".chip").forEach(c => c.classList.remove("selected"));
                if (fbDraft.stops[st.name]) b.classList.add("selected");
            });
            chips.appendChild(b);
        });
        row.append(name, chips);
        box.appendChild(row);
    });
    syncFeedback();
    go("feedback");
}

function syncFeedback() {
    document.querySelectorAll("#fbStars .fb-star").forEach(b =>
        b.classList.toggle("on", Number(b.dataset.value) <= fbDraft.rating));
    document.getElementById("fbStarsLabel").textContent =
        fbDraft.rating ? STAR_LABELS[fbDraft.rating] : "Нажми на звёздочку";
    document.querySelectorAll(".fb-chips").forEach(group => {
        const list = fbDraft[group.dataset.fb];
        group.querySelectorAll(".chip").forEach(c => c.classList.toggle("selected", list.includes(c.dataset.value)));
    });
    const sum = document.getElementById("fbSummary");
    sum.innerHTML = "";
    if (fbDraft.rating) {
        const b = document.createElement("b");
        b.textContent = "★".repeat(fbDraft.rating) + "☆".repeat(5 - fbDraft.rating);
        sum.append("Оценка: ", b);
    } else {
        sum.textContent = "Поставь оценку";
    }
}

document.querySelectorAll("#fbStars .fb-star").forEach(b => b.addEventListener("click", () => {
    if (!fbDraft) return;
    fbDraft.rating = Number(b.dataset.value);
    hideMsg("fbMsg");
    syncFeedback();
}));

document.querySelectorAll(".fb-chips").forEach(group => {
    group.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => {
        if (!fbDraft) return;
        const key = group.dataset.fb, v = c.dataset.value;
        fbDraft[key] = fbDraft[key].includes(v) ? fbDraft[key].filter(x => x !== v) : [...fbDraft[key], v];
        syncFeedback();
    }));
});

async function submitFeedback() {
    if (!fbWalk || !fbDraft) return;
    if (!fbDraft.rating) {
        showMsg("fbMsg", "Поставь оценку от 1 до 5 звёзд.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }
    const stops = Object.entries(fbDraft.stops)
        .filter(([, v]) => v)
        .map(([name, v]) => ({ name, like: v === "up" }));
    setLoading("fbBtn", true, "Сохраняем…");
    try {
        await auth.addFeedback(fbWalk.id, {
            rating: fbDraft.rating,
            liked: fbDraft.liked,
            disliked: fbDraft.disliked,
            stops,
            comment: document.getElementById("fbComment").value.trim()
        });
        fbWalk = null;
        fbDraft = null;
        go("myWalks");
        showMsg("walksMsg", "Спасибо за отзыв! Учтём его в следующих прогулках 💜", "ok");
    } catch (err) {
        showMsg("fbMsg", humanError(err));
    } finally {
        setLoading("fbBtn", false);
    }
}


/* =============================================================
   МОИ МАРШРУТЫ
   ============================================================= */
async function updateWalksCount() {
    const badge = document.getElementById("walksCount");
    if (!badge) return;
    try {
        const list = (await auth.listWalks()).filter(w => w.params && w.params.route);
        badge.textContent = list.length;
        badge.hidden = list.length === 0;
    } catch (e) {
        badge.hidden = true;
    }
}

function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) +
        ", " + d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

async function renderWalks() {
    const box = document.getElementById("walksList");
    box.innerHTML = '<p class="subtitle">Загружаем…</p>';

    let list;
    try {
        list = await auth.listWalks();
    } catch (err) {
        box.innerHTML = "";
        showMsg("walksMsg", humanError(err));
        return;
    }

    box.innerHTML = "";

    if (!list.length) {
        const empty = document.createElement("div");
        empty.className = "profile-card empty-walks";
        empty.innerHTML =
            '<div class="profile-title">Пока ничего нету</div>' +
            '<p class="subtitle" style="margin-bottom:16px">Собери первую прогулку — она появится здесь.</p>' +
            '<div class="row">' +
            '<button class="btn-primary" onclick="startBuilder()">🧭 Построить маршрут</button>' +
            '<button class="btn-secondary" onclick="startQuick()">⚡ Быстрый маршрут</button>' +
            '</div>';
        box.appendChild(empty);
        return;
    }

    let feedback = {};
    try { feedback = await auth.feedbackMap(); } catch (e) { /* без оценок */ }

    list.forEach(walk => {
        const card = document.createElement("div");
        card.className = "walk-card";

        const ic = document.createElement("div");
        ic.className = "walk-ic" + (walk.kind === "quick" ? " quick" : "");
        ic.textContent = walk.kind === "quick" ? "⚡" : "🧭";

        const body = document.createElement("div");
        body.className = "walk-body";

        const title = document.createElement("div");
        title.className = "walk-title";
        title.textContent = walk.title || "Прогулка";
        const status = document.createElement("span");
        status.className = "status";
        status.textContent = "на карте";
        title.appendChild(status);
        const fbr = feedback[walk.id];
        if (fbr) {
            const r = document.createElement("span");
            r.className = "status walk-rate";
            r.textContent = "★".repeat(fbr.rating) + "☆".repeat(5 - fbr.rating);
            title.appendChild(r);
        }

        const meta = document.createElement("div");
        meta.className = "walk-meta";
        meta.textContent = formatDate(walk.created_at);

        const tags = document.createElement("div");
        tags.className = "tags";
        renderTags(tags, walkTags(walk));

        const open = document.createElement("button");
        open.className = "walk-open";
        open.textContent = "Показать на карте →";
        open.addEventListener("click", () => openRoute(walk));
        let rate = null;
        if (!fbr) {
            rate = document.createElement("button");
            rate.className = "walk-open";
            rate.style.marginLeft = "16px";
            rate.textContent = "Оценить прогулку";
            rate.addEventListener("click", () => openFeedback(walk));
        }

        body.append(title, meta, tags, open);
        if (rate) body.append(rate);

        const del = document.createElement("button");
        del.className = "walk-del";
        del.textContent = "Удалить";
        del.addEventListener("click", async () => {
            if (!del.classList.contains("confirm")) {
                del.classList.add("confirm");
                del.textContent = "Точно удалить?";
                setTimeout(() => {
                    del.classList.remove("confirm");
                    del.textContent = "Удалить";
                }, 3000);
                return;
            }
            try {
                await auth.deleteWalk(walk.id);
                renderWalks();
                updateWalksCount();
            } catch (err) {
                showMsg("walksMsg", humanError(err));
            }
        });

        card.append(ic, body, del);
        box.appendChild(card);
    });
}



/* =============================================================
   v32: ВСТРЕЧА ПОСЕРЕДИНЕ, ИНТЕРЕСЫ ДВОИХ, ПРИГЛАШЕНИЯ, УДАЛЕНИЕ АККАУНТА
   ============================================================= */

// станции метро Москвы (координаты примерные) — чтобы понять, откуда едет друг,
// и чтобы в приглашении была станция, а не адрес


/* =============================================================
   v36: ССЫЛКА НА ПРОГУЛКУ (открывается без аккаунта, без точки старта и ника)
   ============================================================= */
async function shareLink() {
    const walk = currentRouteWalk;
    if (!walk || walk.draft || !walk.id) return alertSoft("Маршрут ещё сохраняется — подожди пару секунд.");
    let token;
    try { token = await auth.shareWalk(walk.id); } catch (err) { return alertSoft(humanError(err)); }
    walk.share_token = token;
    document.getElementById("unshareLinkBtn").hidden = false;
    const url = location.origin + location.pathname + "?walk=" + token;
    if (navigator.share) { navigator.share({ title: walk.title || "Прогулка", url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); toast("Ссылка скопирована ✓"); }
    catch (e) { prompt("Скопируй ссылку", url); }
}

async function unshareLink() {
    const walk = currentRouteWalk;
    if (!walk || !walk.id) return;
    try { await auth.unshareWalk(walk.id); } catch (err) { return alertSoft(humanError(err)); }
    walk.share_token = null;
    document.getElementById("unshareLinkBtn").hidden = true;
    toast("Ссылка больше не работает");
}

async function openSharedWalk(token) {
    if (!/^[0-9a-f]{24}$/.test(token || "") || !sb) return false;
    const { data, error } = await sb.rpc("shared_walk", { p_token: token });
    const w = Array.isArray(data) ? data[0] : data;
    if (error || !w) { toast("Ссылка устарела или прогулку удалили"); return false; }
    document.getElementById("swTitle").textContent = w.title || "Прогулка";
    document.getElementById("swMeta").textContent = w.plan && w.plan.minutes ? "≈ " + fmtMinutes(w.plan.minutes) + " вместе с остановками" : "";
    const ol = document.getElementById("swStops");
    ol.textContent = "";
    (w.stops || []).forEach(s => {
        const li = document.createElement("li");
        li.textContent = s.name + (s.todo ? " — " + s.todo : "");
        ol.appendChild(li);
    });
    const pts = (w.stops || []).filter(s => Array.isArray(s.at));
    const ya = document.getElementById("swYa");
    ya.hidden = !pts.length;
    ya.href = "https://yandex.ru/maps/?mode=routes&rtt=pd&rtext=" + pts.map(s => s.at[0] + "," + s.at[1]).join("~");
    go("sharedWalk");
    return true;
}
