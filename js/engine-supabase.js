/* ---------- Supabase-движок ---------- */
const cloud = {
    async profileFor(user) {
        // v30.4: колонка avatar появляется после supabase-profile.sql; без неё читаем как раньше
        // v31: show_routes и bg_symbols появляются после supabase-profile-v31.sql
        let { data, error } = await sb
            .from("profiles")
            .select("username, survey, avatar, show_routes, bg_symbols")
            .eq("id", user.id)
            .maybeSingle();
        if (error) ({ data, error } = await sb
            .from("profiles")
            .select("username, survey, avatar")
            .eq("id", user.id)
            .maybeSingle());
        if (error) {
            ({ data } = await sb
                .from("profiles")
                .select("username, survey")
                .eq("id", user.id)
                .maybeSingle());
        }

        const meta = user.user_metadata || {};
        return {
            id: user.id,
            username: (data && data.username) || meta.username || user.email,
            email: user.email,
            survey: (data && data.survey) || meta.survey || null,
            avatar: (data && data.avatar) || null,
            show_routes: !!(data && data.show_routes),
            bg_symbols: (data && data.bg_symbols) || null,
            created: user.created_at || null
        };
    },

    // v31: ник занят кем-то другим? null — не знаем (нет функции в базе)
    async nickTaken(nick) {
        const { data, error } = await sb.rpc("nick_taken_by_other", { p_username: nick });
        if (error) return null;
        return !!data;
    },

    // v31: профиль друга. null — не друзья или такого нет
    async friendProfile(username) {
        const { data, error } = await sb.rpc("friend_profile", { p_username: username });
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        if (!row) return null;
        return {
            username: row.username,
            avatar: row.avatar || null,
            bg_symbols: row.bg_symbols || null,
            show_routes: !!row.show_routes,
            friends_since: row.friends_since || null,
            walks_count: row.walks_count || 0,
            walk_km: Number(row.walk_km) || 0,
            friends_count: row.friends_count || 0,
            interests: Array.isArray(row.interests) ? row.interests : []
        };
    },

    // v31: маршруты друга (база сама убирает точку старта и проверяет переключатель)
    async friendWalks(username) {
        const { data, error } = await sb.rpc("friend_walks", { p_username: username });
        if (error) throw error;
        return (data || []).map(r => ({
            id: r.id, kind: r.kind, title: r.title, created_at: r.created_at,
            params: { pace: r.pace || null, route: { stops: r.stops || [], plan: r.plan || null } }
        }));
    },

    // v30.4: смена ника и фото. changes = { username } или { avatar }
    async updateProfile(changes) {
        const id = await this.uid();
        if ("username" in changes) {
            const { data: taken, error: rpcError } = await sb.rpc("username_taken", { p_username: changes.username });
            if (!rpcError && taken) throw new Error("USERNAME_TAKEN");
        }
        const { error } = await sb.from("profiles").update(changes).eq("id", id);
        if (error) {
            if (error.code === "23505") throw new Error("USERNAME_TAKEN");
            throw error;
        }
        if ("username" in changes) {
            sb.auth.updateUser({ data: { username: changes.username } }).catch(() => {});
        }
    },

    async restore() {
        const { data } = await sb.auth.getSession();
        return data.session ? this.profileFor(data.session.user) : null;
    },

    async login(identifier, password) {
        let email = identifier.trim();

        // вход по юзернейму: база отдаёт почту, только если пароль верный
        if (!email.includes("@")) {
            const { data, error } = await sb.rpc("email_for_login", { p_username: email, p_password: password });
            if (error) throw error;
            if (!data) throw new Error("Invalid login credentials");
            email = data;
        }

        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return this.profileFor(data.user);
    },

    async signUp(email, username, password, survey, consent) {
        const { data: taken, error: rpcError } = await sb.rpc("username_taken", { p_username: username });
        if (rpcError) throw rpcError;
        if (taken) throw new Error("USERNAME_TAKEN");

        const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: {
                data: { username, survey, consent: consent || null },   // согласие хранится вместе с аккаунтом
                emailRedirectTo: location.origin + location.pathname
            }
        });
        if (error) throw error;

        // Supabase так сообщает, что почта уже занята
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            throw new Error("User already registered");
        }

        return {
            user: { id: data.user && data.user.id, username, email, survey },
            needsConfirm: !data.session
        };
    },

    async resetRequest(email) {
        const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: location.origin + location.pathname
        });
        if (error) throw error;
    },

    async updatePassword(password) {
        const { data, error } = await sb.auth.updateUser({ password });
        if (error) throw error;
        return this.profileFor(data.user);
    },

    async logout() {
        await sb.auth.signOut({ scope: "local" });   // v36.1: выходим только на этом устройстве
    },

    async uid() {
        const { data } = await sb.auth.getUser();
        if (!data || !data.user) throw new Error("Not logged in");
        return data.user.id;
    },

    async updateSurvey(survey) {
        const id = await this.uid();
        const { data, error } = await sb
            .from("profiles")
            .update({ survey })
            .eq("id", id)
            .select("id");
        if (error) throw error;

        // если строки профиля почему-то нет — сохраняем ответы в данные аккаунта
        if (!data || !data.length) {
            const { error: metaError } = await sb.auth.updateUser({ data: { survey } });
            if (metaError) throw metaError;
        }
    },

    // ---------- v32: приглашения и удаление аккаунта ----------
    async sendInvite(o) {
        const { data, error } = await sb.rpc("send_invite", {
            p_username: o.to, p_meet_at: o.meetAt, p_station: o.station, p_station_at: o.stationAt,
            p_from_hint: o.fromHint, p_minutes: o.minutes, p_params: o.params, p_route: o.route
        });
        if (error) throw error;
        return data;
    },

    async myInvites() {
        const { data, error } = await sb.rpc("my_invites");
        if (error) throw error;
        return (data || []).map(r => ({
            id: r.id, direction: r.direction, username: r.username, avatar: r.avatar || null,
            meetAt: r.meet_at, proposedAt: r.proposed_at, proposedByMe: !!r.proposed_by_me,
            station: r.station, stationAt: r.station_at, fromHint: r.from_hint, minutes: r.minutes,
            params: r.params || {}, route: r.route, status: r.status, updatedAt: r.updated_at
        }));
    },

    async answerInvite(id, action, x) {
        x = x || {};
        const { data, error } = await sb.rpc("answer_invite", {
            p_id: id, p_action: action, p_time: x.time || null, p_station: x.station || null,
            p_station_at: x.stationAt || null, p_minutes: x.minutes || null, p_route: x.route || null
        });
        if (error) throw error;
        return data;
    },

    async deleteAccount() {
        const { error } = await sb.rpc("delete_my_account");
        if (error) throw error;
        // аккаунта уже нет — просто забываем вход в этом браузере
        try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* ок */ }
    },

    async listWalks() {
        const { data, error } = await sb
            .from("walks")
            .select("id, kind, title, params, created_at")
            .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async addWalk(walk) {
        const cols = "id, kind, title, params, created_at";
        const row = { kind: walk.kind, title: walk.title, params: walk.params, client_key: walk.key || null };
        const q = walk.key
            ? sb.from("walks").upsert(row, { onConflict: "user_id,client_key", ignoreDuplicates: true })
            : sb.from("walks").insert(row);
        const { data, error } = await q.select(cols);
        if (error) throw error;
        if (data && data.length) return data[0];
        // такая прогулка уже сохранена — отдаём её, а не создаём вторую
        const { data: old, error: e2 } = await sb.from("walks").select(cols).eq("client_key", walk.key).maybeSingle();
        if (e2) throw e2;
        return old;
    },

    async shareWalk(id) {
        const { data, error } = await sb.rpc("share_walk", { p_walk: id });
        if (error) throw error;
        if (!data) throw new Error("no token");
        return data;
    },

    async unshareWalk(id) {
        const { error } = await sb.rpc("unshare_walk", { p_walk: id });
        if (error) throw error;
    },

    async setWalkPath(id, path) {
        const { error } = await sb.rpc("set_walk_path", { p_walk: id, p_path: path });
        if (error) throw error;
    },

    async findFriend(username) {
        const { data, error } = await sb.rpc("survey_for_username", { p_username: username });
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        return row ? { username: row.username, survey: row.survey } : null;
    },

    async listFriends() {
        const { data, error } = await sb.rpc("my_friends");
        if (error) throw error;
        // v31.1: фото приходит только у друзей (база не отдаёт его по заявкам)
        return (data || []).map(r => ({ username: r.username, hasSurvey: r.has_survey, status: r.status || "friend", avatar: r.avatar || null }));
    },

    // { username, status: "outgoing" | "friend" } или null, если такого нет
    async addFriend(username) {
        const { data, error } = await sb.rpc("add_friend", { p_username: username });
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        return row && row.username ? { username: row.username, status: row.status } : null;
    },

    async declineFriend(username) {
        const { error } = await sb.rpc("decline_friend", { p_username: username });
        if (error) throw error;
    },

    async removeFriend(username) {
        const { error } = await sb.rpc("remove_friend", { p_username: username });
        if (error) throw error;
    },

    async deleteWalk(id) {
        const { error } = await sb.from("walks").delete().eq("id", id);
        if (error) throw error;
    },

    async addFeedback(walkId, fb) {
        const { error } = await sb.from("walk_feedback").insert({
            walk_id: walkId, rating: fb.rating, liked: fb.liked, disliked: fb.disliked,
            stops: fb.stops, comment: fb.comment || null
        });
        if (error) throw error;
    },

    async feedbackMap() {
        const { data, error } = await sb
            .from("walk_feedback")
            .select("walk_id, rating, created_at")
            .order("created_at", { ascending: false });
        if (error) return {};        // таблицы ещё нет — просто без оценок
        const map = {};
        (data || []).forEach(r => { if (!map[r.walk_id]) map[r.walk_id] = r; });
        return map;
    }
};

let auth = demo;


/* =============================================================
   ФОРМЫ
   ============================================================= */

