// ---------- ВХОД ----------
document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    hideMsg("loginMsg");

    const id = document.getElementById("loginId").value.trim();
    const pass = document.getElementById("loginPass").value;

    if (!id) {
        markInvalid("loginId");
        return showMsg("loginMsg", "Введи почту или юзернейм.");
    }
    if (!pass) {
        markInvalid("loginPass");
        return showMsg("loginMsg", "Введи пароль.");
    }

    setLoading("loginBtn", true, "Входим…");
    try {
        const user = await auth.login(id, pass);
        enterApp(user);
        document.getElementById("loginForm").reset();
    } catch (err) {
        showMsg("loginMsg", humanError(err));
    } finally {
        setLoading("loginBtn", false);
    }
});


// ---------- РЕГИСТРАЦИЯ ----------
document.getElementById("registerForm").addEventListener("submit", async e => {
    e.preventDefault();
    hideMsg("registerMsg");

    const email = document.getElementById("regEmail").value.trim();
    const username = document.getElementById("regUser").value.trim().replace(/^@+/, "");
    const pass = document.getElementById("regPass").value;
    const pass2 = document.getElementById("regPass2").value;

    if (!EMAIL_RE.test(email)) {
        markInvalid("regEmail");
        return showMsg("registerMsg", "Похоже, в почте ошибка. Пример: maria@mail.ru");
    }
    if (!USER_RE.test(username)) {
        markInvalid("regUser");
        return showMsg("registerMsg", "Юзернейм: 3–20 символов, только латиница, цифры, точка и _.");
    }
    if (pass.length < 6) {
        markInvalid("regPass");
        return showMsg("registerMsg", "Пароль должен быть не короче 6 символов.");
    }
    if (pass !== pass2) {
        markInvalid("regPass2");
        return showMsg("registerMsg", "Пароли не совпадают.");
    }

    if (!document.getElementById("regConsent").checked) {
        return showMsg("registerMsg", "Чтобы создать аккаунт, отметь галочку согласия на обработку данных.");
    }
    if (!document.getElementById("regAge").checked) {
        return showMsg("registerMsg", "Регистрация доступна с 14 лет. Отметь галочку про возраст, если тебе уже есть 14.");
    }

    const survey = store.get("tochkaVstrechiProfile") || answers;
    const consent = { version: LEGAL_VERSION, at: new Date().toISOString(), consentPD: true, age14: true };

    setLoading("registerBtn", true, "Создаём аккаунт…");
    try {
        const result = await auth.signUp(email, username, pass, survey, consent);
        document.getElementById("registerForm").reset();

        if (result.needsConfirm) {
            document.getElementById("checkEmailAddr").textContent = email;
            go("checkEmail");
        } else {
            enterApp(result.user);
            if (window.tvCelebrate) window.tvCelebrate();   // v35: «взрыв» и меню — только после регистрации
        }
    } catch (err) {
        if (err && err.message === "USERNAME_TAKEN") {
            markInvalid("regUser");
            showMsg("registerMsg", "Такой юзернейм уже занят — придумай другой.");
        } else {
            showMsg("registerMsg", humanError(err));
        }
    } finally {
        setLoading("registerBtn", false);
    }
});


// ---------- ЗАБЫЛИ ПАРОЛЬ ----------
document.getElementById("forgotForm").addEventListener("submit", async e => {
    e.preventDefault();
    hideMsg("forgotMsg");

    const email = document.getElementById("forgotEmail").value.trim();
    if (!EMAIL_RE.test(email)) {
        markInvalid("forgotEmail");
        return showMsg("forgotMsg", "Похоже, в почте ошибка. Пример: maria@mail.ru");
    }

    setLoading("forgotBtn", true, "Отправляем…");
    try {
        await auth.resetRequest(email);
        // специально не говорим, есть ли такой аккаунт — так безопаснее
        showMsg(
            "forgotMsg",
            auth === demo
                ? "Готово! В демо-режиме письма не отправляются — подключи Supabase, и сюда будет приходить настоящая ссылка."
                : "Если аккаунт с этой почтой существует, мы отправили письмо со ссылкой. Проверь и папку «Спам».",
            "ok"
        );
        document.getElementById("forgotForm").reset();
    } catch (err) {
        showMsg("forgotMsg", humanError(err));
    } finally {
        setLoading("forgotBtn", false);
    }
});


// ---------- НОВЫЙ ПАРОЛЬ ----------
document.getElementById("newPassForm").addEventListener("submit", async e => {
    e.preventDefault();
    hideMsg("newPassMsg");

    const pass = document.getElementById("newPass").value;
    const pass2 = document.getElementById("newPass2").value;

    if (pass.length < 6) {
        markInvalid("newPass");
        return showMsg("newPassMsg", "Пароль должен быть не короче 6 символов.");
    }
    if (pass !== pass2) {
        markInvalid("newPass2");
        return showMsg("newPassMsg", "Пароли не совпадают.");
    }

    setLoading("newPassBtn", true, "Сохраняем…");
    try {
        const user = await auth.updatePassword(pass);
        document.getElementById("newPassForm").reset();
        enterApp(user);
    } catch (err) {
        showMsg("newPassMsg", err.message && err.message.startsWith("В демо") ? err.message : humanError(err));
    } finally {
        setLoading("newPassBtn", false);
    }
});


/* =============================================================
   ВОШЛИ / ВЫШЛИ
   ============================================================= */
function enterApp(user) {
    currentUser = user;
    document.body.classList.add("logged");
    fillUserInfo();
    go("home");
    applyBgSymbols(user.bg_symbols);
    loadFriends(true).catch(() => {});
    renderInvites().catch(() => {});
    checkConsent().catch(() => {});
}

/* ---------- v36: повторное согласие (новая редакция документов или согласия не было) ---------- */
async function checkConsent() {
    if (auth !== cloud || !currentUser || !sb) return;
    const { data, error } = await sb.from("consents")
        .select("version").eq("user_id", currentUser.id)
        .order("at", { ascending: false }).limit(1);
    if (error) return;                                   // таблицы нет или сеть упала — не мешаем
    if (data.length && data[0].version === LEGAL_VERSION) return;
    document.getElementById("reconsentLead").textContent = data.length
        ? "Мы обновили политику и согласие. Прочитай, что изменилось, и подтверди, чтобы продолжить."
        : "Подтверди согласие на обработку данных — без него сервисом пользоваться нельзя.";
    document.getElementById("reconsentPD").checked = false;
    document.getElementById("reconsentAge").checked = false;
    hideMsg("reconsentMsg");
    document.getElementById("reconsent").hidden = false;
}

async function acceptReconsent() {
    const pd = document.getElementById("reconsentPD").checked;
    const age = document.getElementById("reconsentAge").checked;
    if (!pd || !age) return showMsg("reconsentMsg", "Отметь обе галочки");
    setLoading("reconsentOk", true);
    const { error } = await sb.from("consents")
        .insert({ user_id: currentUser.id, version: LEGAL_VERSION, age14: true, source: "reconsent" });
    setLoading("reconsentOk", false);
    if (error) return showMsg("reconsentMsg", humanError(error));
    sb.auth.updateUser({ data: { consent: { version: LEGAL_VERSION, at: new Date().toISOString(), consentPD: true, age14: true } } })
        .catch(() => {});                                // копия для старого кода, не обязательна
    document.getElementById("reconsent").hidden = true;
}

function declineReconsent() {
    document.getElementById("reconsent").hidden = true;
    go("profile");
    openDeleteAccount();
}

async function logout() {
    try {
        await auth.logout();
    } catch (e) { /* ничего страшного */ }
    currentUser = null;
    invitesCache = null;
    document.body.classList.remove("logged");
    applyBgSymbols(null);
    closeMenu();
    go("welcome");
}


/* =============================================================
   МЕНЮ СПРАВА
   ============================================================= */
function openMenu() {
    document.getElementById("drawer").classList.add("open");
    document.getElementById("drawerOverlay").classList.add("open");
    document.getElementById("drawer").setAttribute("aria-hidden", "false");
}

function closeMenu() {
    document.getElementById("drawer").classList.remove("open");
    document.getElementById("drawerOverlay").classList.remove("open");
    document.getElementById("drawer").setAttribute("aria-hidden", "true");
}

document.querySelectorAll(".drawer-item[data-go]").forEach(btn => {
    btn.addEventListener("click", () => go(btn.dataset.go));
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeMenu();
});

