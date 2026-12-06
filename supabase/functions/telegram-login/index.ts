// Точка встречи · вход в мини-приложение Telegram (Supabase Edge Function «telegram-login»)
//
// Мини-приложение присылает initData — строку, которую Telegram подписал токеном бота.
// Мы проверяем подпись, поэтому подделать «я — этот Telegram» нельзя.
//
// POST {action: "session", initData}
//      → {linked: false}                       — Telegram ещё не привязан
//      → {linked: true, username, token_hash}  — сайт входит: supabase.auth.verifyOtp({token_hash, type: "magiclink"})
// POST {action: "link", initData}  + заголовок Authorization: Bearer <токен вошедшего пользователя>
//      → {linked: true, username}              — привязали этот Telegram к вошедшему аккаунту
//
// Секреты: TELEGRAM_BOT_TOKEN, ALLOWED_ORIGIN (https://marydrozd.github.io)
// Деплой: supabase functions deploy telegram-login --no-verify-jwt

import { createClient } from "jsr:@supabase/supabase-js@2";

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "https://marydrozd.github.io";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
});

const cors = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
};
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: cors });

const enc = new TextEncoder();
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
    const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

// проверка подписи Telegram (core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
async function checkInitData(initData: string): Promise<number | null> {
    const p = new URLSearchParams(initData);
    const hash = p.get("hash");
    if (!hash) return null;
    p.delete("hash");
    const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
    const secret = await hmac(enc.encode("WebAppData"), TOKEN);
    const mine = hex(await hmac(secret, check));
    if (mine.length !== hash.length) return null;
    let diff = 0;
    for (let i = 0; i < mine.length; i++) diff |= mine.charCodeAt(i) ^ hash.charCodeAt(i);
    if (diff) return null;
    const age = Date.now() / 1000 - Number(p.get("auth_date") ?? 0);
    if (!(age >= 0 && age < 24 * 3600)) return null;          // подпись не старше суток
    try { return Number(JSON.parse(p.get("user") ?? "{}").id) || null; } catch { return null; }
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await req.json().catch(() => ({}));
    const tgId = await checkInitData(String(body.initData ?? ""));
    if (!tgId) return json({ error: "bad initData" }, 401);

    if (body.action === "session") {
        const { data: who } = await db.rpc("bot_whois", { p_tg_id: tgId });
        const me = (who as { user_id: string; username: string }[] | null)?.[0];
        if (!me) return json({ linked: false });
        const { data: u, error: e1 } = await db.auth.admin.getUserById(me.user_id);
        if (e1 || !u?.user?.email) return json({ error: "no user" }, 500);
        // одноразовая ссылка входа: письмо НЕ отправляется, токен сразу отдаём мини-приложению
        const { data: link, error: e2 } = await db.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
        if (e2 || !link?.properties?.hashed_token) return json({ error: "no link" }, 500);
        return json({ linked: true, username: me.username, token_hash: link.properties.hashed_token });
    }

    if (body.action === "link") {
        const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
        const { data: u, error } = await db.auth.getUser(jwt);
        if (error || !u?.user) return json({ error: "not logged in" }, 401);
        const { error: e2 } = await db.rpc("bot_link_user", { p_user: u.user.id, p_tg_id: tgId });
        if (e2) return json({ error: "link failed" }, 500);
        const { data: p } = await db.from("profiles").select("username").eq("id", u.user.id).single();
        return json({ linked: true, username: p?.username ?? null });
    }

    return json({ error: "action" }, 400);
});
