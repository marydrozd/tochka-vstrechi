/* ---------- Демо-движок ---------- */
async function hashPassword(text) {
    try {
        const data = new TextEncoder().encode("tv::" + text);
        const buf = await crypto.subtle.digest("SHA-256", data);
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    } catch (e) {
        // запасной простой хэш, если браузер не дал crypto.subtle
        let h = 0;
        for (const ch of "tv::" + text) h = (h * 31 + ch.charCodeAt(0)) | 0;
        return "x" + h;
    }
}

const demo = {
    users() {
        return store.get("tv_users") || [];
    },
    save(users) {
        store.set("tv_users", users);
    },
    find(identifier) {
        const id = identifier.trim().toLowerCase();
        return this.users().find(u =>
            u.email.toLowerCase() === id || u.username.toLowerCase() === id
        );
    },

    async restore() {
        const id = store.get("tv_session");
        const user = id && this.users().find(u => u.id === id);
        return user ? this.me(user) : null;
    },

    // v31: что знаем о себе (+ настройки профиля)
    me(user) {
        return {
            id: user.id, username: user.username, email: user.email, survey: user.survey,
            avatar: user.avatar || null, show_routes: !!user.show_routes,
            bg_symbols: user.bg_symbols || null, created: user.created || null
        };
    },

    async login(identifier, password) {
        const user = this.find(identifier);
        if (!user || user.pass !== await hashPassword(password)) {
            throw new Error("Invalid login credentials");
        }
        store.set("tv_session", user.id);
        return this.me(user);
    },

    async signUp(email, username, password, survey, consent) {
        const users = this.users();
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            throw new Error("User already registered");
        }
        if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
            throw new Error("USERNAME_TAKEN");
        }
        const user = {
            id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            email,
            username,
            pass: await hashPassword(password),
            survey,
            consent: consent || null,
            created: new Date().toISOString()
        };
        users.push(user);
        this.save(users);
        store.set("tv_session", user.id);
        return { user: { id: user.id, username, email, survey }, needsConfirm: false };
    },

    async resetRequest() {
        // в демо письма не отправляются — просто показываем успех
        await new Promise(r => setTimeout(r, 500));
    },

    async updatePassword() {
        throw new Error("В демо-режиме смена пароля по ссылке недоступна.");
    },

    async logout() {
        store.remove("tv_session");
    },

    async updateSurvey(survey) {
        const users = this.users();
        const user = users.find(u => u.id === store.get("tv_session"));
        if (!user) throw new Error("Not logged in");
        user.survey = survey;
        this.save(users);
    },

    // v30.4: смена ника и фото. changes = { username } или { avatar }
    async updateProfile(changes) {
        const users = this.users();
        const user = users.find(u => u.id === store.get("tv_session"));
        if (!user) throw new Error("Not logged in");
        if ("username" in changes) {
            const name = changes.username;
            if (users.some(u => u.id !== user.id && u.username.toLowerCase() === name.toLowerCase())) {
                throw new Error("USERNAME_TAKEN");
            }
            user.username = name;
        }
        if ("avatar" in changes) user.avatar = changes.avatar || null;
        if ("show_routes" in changes) user.show_routes = !!changes.show_routes;
        if ("bg_symbols" in changes) user.bg_symbols = changes.bg_symbols || null;
        this.save(users);
    },

    // v31: ник занят кем-то другим?
    async nickTaken(nick) {
        const me = store.get("tv_session");
        return this.users().some(u => u.id !== me && u.username.toLowerCase() === nick.toLowerCase());
    },

    // v31: профиль друга (только если он в друзьях)
    async friendProfile(username) {
        const user = this.users().find(u => u.username.toLowerCase() === username.toLowerCase());
        const mine = store.get(this.friendsKey()) || [];
        if (!user || !mine.some(n => n.toLowerCase() === user.username.toLowerCase())) return null;
        const walks = store.get("tv_walks_" + user.id) || [];
        return {
            username: user.username,
            avatar: user.avatar || null,
            bg_symbols: user.bg_symbols || null,
            show_routes: !!user.show_routes,
            friends_since: null,
            walks_count: walks.length,
            walk_km: walks.reduce((a, w) => a + walkKm(w), 0),
            friends_count: (store.get("tv_friends_" + user.id) || []).length,
            interests: (user.survey && user.survey.cityInterests) || []
        };
    },

    // v31: маршруты друга — без точки старта
    async friendWalks(username) {
        const user = this.users().find(u => u.username.toLowerCase() === username.toLowerCase());
        if (!user || !user.show_routes) return [];
        return (store.get("tv_walks_" + user.id) || []).map(publicWalk).filter(Boolean);
    },


    // ---------- v32: приглашения и удаление (демо: всё в этом браузере) ----------
    meName() {
        const u = this.users().find(x => x.id === store.get("tv_session"));
        return u ? u.username : null;
    },

    async sendInvite(o) {
        const me = this.meName();
        if (!me) throw new Error("not logged in");
        const mine = store.get(this.friendsKey()) || [];
        if (!mine.some(n => n.toLowerCase() === String(o.to).toLowerCase())) throw new Error("invite: only friends");
        const all = store.get("tv_invites") || [];
        const day = Date.now() - 86400000;
        if (all.filter(i => i.from === me && new Date(i.created).getTime() > day).length >= 10) throw new Error("too many invites");
        const id = "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        all.unshift({
            id, from: me, to: o.to, meetAt: o.meetAt, proposedAt: null, station: o.station, stationAt: o.stationAt,
            fromHint: o.fromHint, minutes: o.minutes, params: o.params, route: o.route,
            status: "pending", lastBy: null, created: new Date().toISOString(), updatedAt: new Date().toISOString()
        });
        store.set("tv_invites", all);
        return id;
    },

    async myInvites() {
        const me = (this.meName() || "").toLowerCase();
        const users = this.users();
        return (store.get("tv_invites") || [])
            .filter(i => i.from.toLowerCase() === me || i.to.toLowerCase() === me)
            .map(i => {
                const out = i.from.toLowerCase() === me;
                const other = out ? i.to : i.from;
                const u = users.find(x => x.username.toLowerCase() === other.toLowerCase());
                return {
                    id: i.id, direction: out ? "out" : "in", username: u ? u.username : other, avatar: u && u.avatar || null,
                    meetAt: i.meetAt, proposedAt: i.proposedAt, proposedByMe: (i.lastBy || "").toLowerCase() === me,
                    station: i.station, stationAt: i.stationAt, fromHint: i.fromHint, minutes: i.minutes,
                    params: i.params, route: i.route, status: i.status, updatedAt: i.updatedAt
                };
            });
    },

    async answerInvite(id, action, x) {
        x = x || {};
        const me = this.meName();
        const all = store.get("tv_invites") || [];
        const i = all.find(v => v.id === id && (v.from === me || v.to === me));
        if (!i) throw new Error("invite: not found");
        if (i.status === "declined" || i.status === "cancelled") throw new Error("invite: closed");
        if (action === "accept") {
            if (!((i.status === "pending" && i.to === me) || (i.status === "reschedule" && i.lastBy !== me))) throw new Error("invite: cannot accept");
            if (i.status === "reschedule" && i.proposedAt) i.meetAt = i.proposedAt;
            i.proposedAt = null;
            i.station = i.station || x.station || null;
            i.stationAt = i.stationAt || x.stationAt || null;
            i.minutes = x.minutes || i.minutes;
            i.route = i.route || x.route || null;
            i.status = "accepted";
        } else if (action === "decline") {
            i.status = "declined";
        } else if (action === "reschedule") {
            i.status = "reschedule";
            i.proposedAt = x.time;
        } else if (action === "cancel") {
            if (i.from !== me) throw new Error("invite: not yours");
            i.status = "cancelled";
        }
        i.lastBy = me;
        i.updatedAt = new Date().toISOString();
        store.set("tv_invites", all);
        return i.status;
    },

    async deleteAccount() {
        const id = store.get("tv_session");
        const users = this.users();
        const user = users.find(u => u.id === id);
        if (!user) throw new Error("not logged in");
        const name = user.username.toLowerCase();
        this.save(users.filter(u => u.id !== id));
        store.remove("tv_walks_" + id);
        store.remove("tv_friends_" + id);
        users.forEach(u => {
            const fl = store.get("tv_friends_" + u.id);
            if (fl) store.set("tv_friends_" + u.id, fl.filter(n => n.toLowerCase() !== name));
        });
        store.set("tv_invites", (store.get("tv_invites") || []).filter(i => i.from.toLowerCase() !== name && i.to.toLowerCase() !== name));
        store.remove("tv_session");
    },

    walksKey() {
        return "tv_walks_" + store.get("tv_session");
    },

    async listWalks() {
        return store.get(this.walksKey()) || [];
    },

    async addWalk(walk) {
        const list = await this.listWalks();
        if (walk.key) {
            const have = list.find(w => w.key === walk.key);
            if (have) return have;
        }
        const item = {
            ...walk,
            id: "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            created_at: new Date().toISOString()
        };
        list.unshift(item);
        store.set(this.walksKey(), list);
        return item;
    },

    async shareWalk() { throw new Error("В демо-режиме ссылки не работают"); },
    async unshareWalk() {},
    async setWalkPath(id, path) {
        const list = await this.listWalks();
        const w = list.find(x => x.id === id);
        if (w && w.params && w.params.route) { w.params.route.path = path; store.set(this.walksKey(), list); }
    },

    async findFriend(username) {
        const user = this.users().find(u => u.username.toLowerCase() === username.toLowerCase());
        return user ? { username: user.username, survey: user.survey } : null;
    },

    friendsKey() {
        return "tv_friends_" + store.get("tv_session");
    },

    async listFriends() {
        const users = this.users();
        return (store.get(this.friendsKey()) || [])
            .map(n => users.find(u => u.username.toLowerCase() === n.toLowerCase()))
            .filter(Boolean)
            .map(u => ({ username: u.username, hasSurvey: !!u.survey, status: "friend", avatar: u.avatar || null }));
    },

    // без базы второго человека нет, поэтому заявка сразу считается принятой
    async addFriend(username) {
        const user = this.users().find(u => u.username.toLowerCase() === username.toLowerCase());
        if (!user) return null;
        const list = store.get(this.friendsKey()) || [];
        if (!list.some(n => n.toLowerCase() === user.username.toLowerCase())) list.unshift(user.username);
        store.set(this.friendsKey(), list);
        return { username: user.username, status: "friend" };
    },

    async declineFriend(username) {
        return this.removeFriend(username);
    },

    async removeFriend(username) {
        const list = store.get(this.friendsKey()) || [];
        store.set(this.friendsKey(), list.filter(n => n.toLowerCase() !== username.toLowerCase()));
    },

    async deleteWalk(id) {
        const list = await this.listWalks();
        store.set(this.walksKey(), list.filter(w => w.id !== id));
    },

    async addFeedback(walkId, fb) {
        const list = await this.listWalks();
        const w = list.find(x => x.id === walkId);
        if (w) w.feedback = { ...fb, created_at: new Date().toISOString() };
        store.set(this.walksKey(), list);
    },

    async feedbackMap() {
        const map = {};
        (await this.listWalks()).forEach(w => { if (w.feedback) map[w.id] = w.feedback; });
        return map;
    }
};


