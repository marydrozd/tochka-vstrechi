// Точка встречи · Telegram-бот (Supabase Edge Function «telegram-bot»)
//
// Сюда приходят три вида запросов:
//   1) от Telegram (нажатия, команды) — с заголовком X-Telegram-Bot-Api-Secret-Token
//   2) от нашей базы (приглашение создано / ответили / пора напомнить) — с заголовком x-tochka-hook
//   3) разовая настройка бота: POST {"kind":"setup"} с заголовком x-tochka-hook
//
// Секреты (Supabase → Edge Functions → Secrets):
//   TELEGRAM_BOT_TOKEN  — токен от @BotFather (вставляет владелец, никому не показывать)
//   (ключи для вебхука и базы SQL сам создаёт в Vault: tg_webhook_secret, tg_hook_secret)
//   APP_URL             — https://marydrozd.github.io/tochka-vstrechi/?tg=1
// SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY Supabase даёт сам.
//
// Деплой: supabase functions deploy telegram-bot --no-verify-jwt

import { createClient } from "jsr:@supabase/supabase-js@2";

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
// ключи для Telegram и для базы лежат в Vault (их создаёт SQL); секреты функции — запасной вариант
let WEBHOOK_SECRET = Deno.env.get("TG_WEBHOOK_SECRET") ?? "";
let HOOK_SECRET = Deno.env.get("TG_HOOK_SECRET") ?? "";
let secretsLoaded = false;
async function loadSecrets() {
    if (secretsLoaded) return;
    const { data, error } = await db.rpc("bot_secrets");
    if (!error && data) {
        WEBHOOK_SECRET = data.tg_webhook_secret || WEBHOOK_SECRET;
        HOOK_SECRET = data.tg_hook_secret || HOOK_SECRET;
        secretsLoaded = true;
    }
}
const APP_URL = Deno.env.get("APP_URL") ?? "https://marydrozd.github.io/tochka-vstrechi/?tg=1";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
});

// ---------- Telegram API ----------
async function tg(method: string, body: Record<string, unknown>) {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) console.log("tg", method, r.status, j.description);
    return j;
}

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const nick = (u: string) => "@" + esc(u);
const app = (q = "") => APP_URL + (q ? (APP_URL.includes("?") ? "&" : "?") + q : "");
const webBtn = (text: string, q = "") => ({ text, web_app: { url: app(q) } });
const cbBtn = (text: string, data: string) => ({ text, callback_data: data });

// «Сб, 28 ноября, 15:00» по Москве
function when(iso: string | null) {
    if (!iso) return "";
    const d = new Date(iso);
    const day = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", weekday: "short", day: "numeric", month: "long" }).format(d);
    const time = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit" }).format(d);
    return day.charAt(0).toUpperCase() + day.slice(1) + ", " + time;
}

// с 23:00 до 9:00 по Москве — без звука
function quiet() {
    const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Moscow", hour: "2-digit", hour12: false }).format(new Date()));
    return h >= 23 || h < 9;
}

async function send(chat: number, text: string, rows: unknown[][] = []) {
    return tg("sendMessage", {
        chat_id: chat,
        text,
        parse_mode: "HTML",
        disable_notification: quiet(),
        link_preview_options: { is_disabled: true },
        ...(rows.length ? { reply_markup: { inline_keyboard: rows } } : {}),
    });
}

// ---------- приглашения ----------
type Side = { id: string; username: string; tg: number | null; notify: boolean; remind: boolean };
type Inv = {
    id: string; status: string; meet_at: string; proposed_at: string | null; station: string | null;
    from_hint: { station?: string } | null; minutes: { from?: number; to?: number } | null;
    params: Record<string, unknown>; has_route: boolean; route_km: number | null; stops: number;
    last_by: string | null; from: Side; to: Side;
};

async function loadInvite(id: string): Promise<Inv | null> {
    const { data, error } = await db.rpc("bot_invite", { p_id: id });
    if (error) console.log("bot_invite", error.message);
    return (data as Inv) ?? null;
}

function meetLine(i: Inv, me: "from" | "to") {
    if (!i.station) return "";
    const m = i.minutes ?? {};
    const mine = me === "from" ? m.from : m.to, theirs = me === "from" ? m.to : m.from;
    const other = me === "from" ? i.to.username : i.from.username;
    let s = `\nВстреча: <b>${esc(i.station)}</b>`;
    if (mine && theirs) s += `\nТебе ${mine} мин, ${nick(other)} ${theirs} мин`;
    return s;
}

function routeLine(i: Inv) {
    if (!i.has_route) return "";
    const km = Number(i.route_km);
    const parts = [];
    if (km) parts.push(km.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " км");
    if (i.stops) parts.push(i.stops + " " + plural(i.stops, "остановка", "остановки", "остановок"));
    return parts.length ? "\nМаршрут: " + parts.join(" · ") : "";
}

function plural(n: number, one: string, few: string, many: string) {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
}

async function notifyInvite(id: string, event: string) {
    const i = await loadInvite(id);
    if (!i) return;
    const F = i.from, T = i.to;
    const ok = (s: Side) => s.tg && s.notify;
    const other = (s: Side) => (s === F ? T : F);
    // кто должен получить сообщение: тот, кто НЕ нажимал последним
    const target = i.last_by === F.id ? T : i.last_by === T.id ? F : T;

    if (event === "new" && ok(T)) {
        const from = i.from_hint?.station ? `\nЕдет от района ${esc(i.from_hint.station)}` : "";
        const goBtn = i.station ? cbBtn("Иду", "a:" + i.id) : webBtn("Иду", "inv=" + i.id + "&do=accept");
        await send(T.tg!, `${nick(F.username)} зовёт гулять\n<b>${when(i.meet_at)}</b>${from}${meetLine(i, "to")}`, [
            [goBtn, webBtn("Другое время", "inv=" + i.id + "&do=time"), cbBtn("Не могу", "d:" + i.id)],
        ]);
    } else if (event === "reschedule" && ok(target)) {
        const who = other(target);
        await send(target.tg!, `${nick(who.username)} предлагает другое время\n<b>${when(i.proposed_at)}</b>`, [
            [cbBtn("Подходит", "a:" + i.id), webBtn("Другое", "inv=" + i.id + "&do=time"), cbBtn("Не могу", "d:" + i.id)],
        ]);
    } else if (event === "pending" && i.last_by === F.id && ok(T)) {
        // отправитель согласился на другое время, но станции ещё нет — другу нужно выбрать, откуда он идёт
        await send(T.tg!, `${nick(F.username)}: время подходит\n<b>${when(i.meet_at)}</b>\nТеперь выбери, откуда поедешь, и я найду точку посередине.`, [
            [webBtn("Выбрать, откуда иду", "inv=" + i.id + "&do=accept"), cbBtn("Не могу", "d:" + i.id)],
        ]);
    } else if (event === "accepted") {
        // договорились — пишем обоим
        for (const s of [F, T]) {
            if (!ok(s)) continue;
            const me = s === F ? "from" : "to";
            const head = i.has_route ? "Маршрут готов" : `${nick(other(s).username)} идёт`;
            const rows = [[webBtn(i.has_route ? "Открыть на карте" : "Открыть", "inv=" + i.id)]];
            await send(s.tg!, `<b>${head}</b>\nС ${nick(other(s).username)}, ${when(i.meet_at)}${meetLine(i, me)}${routeLine(i)}`, rows);
        }
    } else if (event === "declined" && ok(target)) {
        await send(target.tg!, `${nick(other(target).username)} не сможет: ${when(i.proposed_at ?? i.meet_at)}`, [
            [webBtn("Позвать кого-то ещё", "go=invite")],
        ]);
    } else if (event === "cancelled" && ok(T)) {
        await send(T.tg!, `${nick(F.username)} отменяет прогулку: ${when(i.meet_at)}`);
    }
}

async function remind() {
    const { data } = await db.rpc("bot_due_reminders");
    for (const id of (data as string[]) ?? []) {
        const i = await loadInvite(id);
        if (!i) continue;
        for (const s of [i.from, i.to]) {
            if (!s.tg || !s.remind) continue;
            const me = s === i.from ? "from" : "to";
            const o = s === i.from ? i.to : i.from;
            await send(s.tg, `<b>Через 2 часа гуляете с ${nick(o.username)}</b>\n${when(i.meet_at)}${meetLine(i, me)}`, [
                [webBtn("Маршрут", "inv=" + i.id)],
            ]);
        }
    }
}

// ---------- команды и кнопки ----------
async function whois(tgId: number) {
    const { data } = await db.rpc("bot_whois", { p_tg_id: tgId });
    return (data as { user_id: string; username: string; notify: boolean; remind: boolean }[] | null)?.[0] ?? null;
}

const HELLO_NEW =
    "Привет! Это бот <b>«Точки встречи»</b>, планировщика прогулок по Москве.\n\n" +
    "Как это работает:\n" +
    "1. Ты зовёшь друга: выбираешь день и время.\n" +
    "2. Я присылаю ему приглашение, он отвечает одной кнопкой или предлагает другое время.\n" +
    "3. Я нахожу точку встречи посередине и строю маршрут по интересам вас обоих.\n\n" +
    "Чтобы начать, войди в аккаунт прямо здесь или на сайте: <b>Профиль → Подключить Telegram</b>.";

const HELP =
    "<b>Что я умею</b>\n" +
    "/walk — позвать друга гулять\n" +
    "/invites — мои приглашения\n" +
    "/places — мои адреса (дом, учёба)\n" +
    "/settings — уведомления и отвязка\n" +
    "/start — главное меню\n\n" +
    "Кнопка <b>«Открыть»</b> внизу открывает кабинет прямо в Telegram.\n" +
    "Твой адрес другу не показываю, только станцию встречи.\n\n" +
    "Вопросы и идеи: tochka.vashei.vstrechi@gmail.com";

// главное меню: всё, что умеет бот, одними кнопками
function homeMenu(chat: number, username: string, first = false) {
    return send(chat,
        (first ? `Привет, ${nick(username)}! ` : `С возвращением, ${nick(username)}! `) + "Что делаем?\n\n" +
        "Сюда будут приходить приглашения, ответы друзей и напоминание за 2 часа до прогулки.", [
        [webBtn("Позвать гулять", "go=invite")],
        [cbBtn("Мои приглашения", "m:inv"), webBtn("Мои адреса", "go=places")],
        [cbBtn("Настройки", "m:set"), cbBtn("Как это работает", "m:help")],
        [webBtn("Открыть кабинет")],
    ]);
}

async function onMessage(m: any) {
    const chat = m.chat?.id, tgId = m.from?.id;
    if (!chat || m.chat.type !== "private") return;
    const text: string = m.text ?? "";
    const [cmd, arg = ""] = text.trim().split(/\s+/, 2);
    const me = await whois(tgId);

    if (cmd === "/start" && arg.startsWith("link_")) {
        const { data: username } = await db.rpc("bot_link", { p_code: arg.slice(5), p_tg_id: tgId });
        if (!username) return send(chat, "Ссылка устарела. Нажми «Подключить Telegram» на сайте ещё раз, она живёт 15 минут.");
        await send(chat, `Готово, аккаунт подключён. Теперь приглашения будут приходить сюда.`);
        return homeMenu(chat, username as string, true);
    }
    if (!me) return send(chat, HELLO_NEW, [[webBtn("Войти в аккаунт", "go=login")], [cbBtn("Что я умею", "m:help")]]);

    switch (cmd) {
        case "/start":
            return homeMenu(chat, me.username);
        case "/walk":
            return send(chat, "Кого зовём гулять?", [[webBtn("Выбрать друга", "go=invite")]]);
        case "/places":
            return send(chat, "Твои адреса: Дом, Учёба и другие. Их видишь только ты.", [[webBtn("Мои адреса", "go=places")]]);
        case "/invites":
            return listInvites(chat, tgId);
        case "/settings":
            return settings(chat, me);
        case "/help":
            return send(chat, HELP, [[cbBtn("Главное меню", "m:home")]]);
        default:
            await send(chat, "Я пока понимаю только кнопки и команды из меню.");
            return homeMenu(chat, me.username);
    }
}

async function listInvites(chat: number, tgId: number) {
    const { data, error } = await db.rpc("bot_my_invites", { p_tg_id: tgId });
    if (error) return send(chat, "Не получилось загрузить приглашения, попробуй позже.");
    const live = ((data as any[]) ?? []).filter((x) => ["pending", "reschedule", "accepted"].includes(x.status) && new Date(x.meet_at) > new Date());
    if (!live.length) return send(chat, "Пока приглашений нет.", [[webBtn("Позвать гулять", "go=invite")]]);
    const st: Record<string, string> = { pending: "ждёт ответа", reschedule: "другое время", accepted: "договорились" };
    const lines = live.slice(0, 8).map((x) =>
        `${x.direction === "in" ? "Зовёт" : "Ты зовёшь"} ${nick(x.username)} · ${when(x.proposed_at ?? x.meet_at)} · ${st[x.status]}`);
    return send(chat, "<b>Мои приглашения</b>\n" + lines.join("\n"), [[webBtn("Открыть все", "go=invites")]]);
}

function settings(chat: number, me: { notify: boolean; remind: boolean }) {
    return send(chat, "<b>Настройки</b>", [
        [cbBtn((me.notify ? "Вкл" : "Выкл") + " · приглашения и ответы", "s:n")],
        [cbBtn((me.remind ? "Вкл" : "Выкл") + " · напоминание за 2 часа", "s:r")],
        [cbBtn("Отвязать Telegram", "s:u")],
    ]);
}

async function onCallback(q: any) {
    const tgId = q.from?.id, chat = q.message?.chat?.id, msgId = q.message?.message_id;
    const data: string = q.data ?? "";
    const done = (text: string) => tg("answerCallbackQuery", { callback_query_id: q.id, text });
    if (data === "m:help") { await send(chat, HELP, [[cbBtn("Главное меню", "m:home")]]); return done(""); }
    const me = await whois(tgId);
    if (!me) return done("Сначала подключи аккаунт: /start");
    if (data === "m:home") { await homeMenu(chat, me.username); return done(""); }
    if (data === "m:inv") { await listInvites(chat, tgId); return done(""); }
    if (data === "m:set") { await settings(chat, me); return done(""); }

    if (data.startsWith("a:") || data.startsWith("d:")) {
        const action = data[0] === "a" ? "accept" : "decline";
        const id = data.slice(2);
        const { data: status, error } = await db.rpc("bot_answer_invite", { p_tg_id: tgId, p_id: id, p_action: action });
        if (error) {
            if (error.message.includes("need station")) {
                await send(chat, "Сначала выбери, откуда поедешь, — я найду точку посередине.", [[webBtn("Выбрать, откуда иду", "inv=" + id + "&do=accept")]]);
                return done("Выбери, откуда идёшь");
            }
            return done(error.message.includes("closed") ? "Это приглашение уже закрыто" : "Не получилось, открой кабинет");
        }
        // убираем кнопки у старого сообщения и дописываем ответ
        await tg("editMessageReplyMarkup", { chat_id: chat, message_id: msgId, reply_markup: { inline_keyboard: [] } });
        if (status === "pending") {
            await send(chat, "Время подходит. Теперь выбери, откуда поедешь, — я найду точку посередине.", [[webBtn("Выбрать, откуда иду", "inv=" + id + "&do=accept")]]);
            return done("Время подходит");
        }
        await send(chat, action === "accept" ? "Отлично, ты идёшь!" : "Хорошо, передам, что ты не сможешь.");
        return done(action === "accept" ? "Иду" : "Не могу");
    }
    if (data === "s:n" || data === "s:r" || data === "s:u") {
        const args: Record<string, unknown> = { p_tg_id: tgId };
        if (data === "s:n") args.p_notify = !me.notify;
        if (data === "s:r") args.p_remind = !me.remind;
        if (data === "s:u") args.p_unlink = true;
        await db.rpc("bot_settings", args);
        if (data === "s:u") {
            await tg("editMessageText", { chat_id: chat, message_id: msgId, text: "Telegram отвязан. Подключить снова можно в профиле на сайте." });
            return done("Отвязано");
        }
        const fresh = await whois(tgId);
        if (fresh) {
            await tg("editMessageReplyMarkup", {
                chat_id: chat, message_id: msgId,
                reply_markup: { inline_keyboard: [
                    [cbBtn((fresh.notify ? "Вкл" : "Выкл") + " · приглашения и ответы", "s:n")],
                    [cbBtn((fresh.remind ? "Вкл" : "Выкл") + " · напоминание за 2 часа", "s:r")],
                    [cbBtn("Отвязать Telegram", "s:u")],
                ] },
            });
        }
        return done("Сохранено");
    }
    return done("");
}

// ---------- разовая настройка ----------
async function setup(fnUrl: string) {
    const out: Record<string, unknown> = {};
    out.webhook = await tg("setWebhook", {
        url: fnUrl, secret_token: WEBHOOK_SECRET, allowed_updates: ["message", "callback_query"], drop_pending_updates: true,
    });
    out.commands = await setCommands();
    out.menu = await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Открыть", web_app: { url: APP_URL } } });
    // описание бота и картинку владелец меняет сам в @BotFather — здесь их не трогаем, чтобы не затереть
    return out;
}

// только список команд в меню (не трогает вебхук и описание)
function setCommands() {
    return tg("setMyCommands", { commands: [
        { command: "walk", description: "Позвать друга гулять" },
        { command: "invites", description: "Мои приглашения" },
        { command: "places", description: "Мои адреса" },
        { command: "settings", description: "Уведомления" },
        { command: "help", description: "Как это работает" },
        { command: "start", description: "Главное меню" },
    ] });
}

// сравнение секретов без утечки по времени
function same(a: string, b: string) {
    if (!a || !b || a.length !== b.length) return false;
    let x = 0;
    for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return x === 0;
}

Deno.serve(async (req) => {
    if (req.method !== "POST") return new Response("ok");
    const body = await req.json().catch(() => null);
    if (!body) return new Response("bad", { status: 400 });

    try {
        await loadSecrets();
        // от Telegram
        const tgSecret = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
        if (tgSecret) {
            if (!same(tgSecret, WEBHOOK_SECRET)) return new Response("no", { status: 401 });
            if (body.message) await onMessage(body.message);
            else if (body.callback_query) await onCallback(body.callback_query);
            return new Response("ok");
        }
        // от базы
        const hook = req.headers.get("x-tochka-hook") ?? "";
        if (!same(hook, HOOK_SECRET)) return new Response("no", { status: 401 });
        if (body.kind === "invite" && body.id) await notifyInvite(String(body.id), String(body.event));
        else if (body.kind === "remind") await remind();
        else if (body.kind === "commands") return Response.json(await setCommands());
        else if (body.kind === "setup") {
            const url = new URL(req.url);
            const fnUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/telegram-bot`;
            return Response.json(await setup(url.searchParams.get("url") ?? fnUrl));
        }
        return new Response("ok");
    } catch (e) {
        console.log("telegram-bot error", String(e));
        return new Response("ok"); // Telegram не должен повторять один и тот же запрос бесконечно
    }
});
