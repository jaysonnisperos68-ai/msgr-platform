(function(){
  let secTimer = null, sec = 0, t0 = 0, pendingAuth = null, autoSwitched = false;
  fetch("/ping", { cache: "no-store" }).catch(() => {});

  function upgradeEmailInput() {
    const inp = document.getElementById("username-input");
    if (!inp || inp.dataset.msgrEmailUpgraded === "1") return;
    inp.dataset.msgrEmailUpgraded = "1";
    inp.type = "email";
    inp.placeholder = "Email Address (e.g., jayson@gmail.com)";
    inp.setAttribute("inputmode", "email");
  }

  function isLegitEmail(email) {
    if (!email || email.length < 6 || email.length > 100) return false;
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!re.test(email)) return false;
    const domain = email.split("@")[1].toLowerCase();
    return !["example.com", "test.com", "fake.com", "sample.com", "email.com", "mail.com", "asdf.com"].includes(domain);
  }

  function ensureBoxes() {
    const auth = document.getElementById("auth-screen");
    if (!auth) return {};
    const errBox = document.getElementById("auth-error");
    if (errBox && !errBox.dataset.msgrStyled) {
      errBox.dataset.msgrStyled = "1";
      errBox.style.cssText = "margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(255,77,79,0.15);border:1px solid rgba(255,77,79,0.45);color:#ff7875;font-size:13px;font-weight:600;text-align:center;line-height:1.35;display:none;";
    }
    let badge = document.getElementById("msgr-auth-loading-sign");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "msgr-auth-loading-sign";
      badge.style.cssText = "display:none;margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(0,132,255,0.16);border:1px solid rgba(0,132,255,0.4);color:#6ec1ff;font-size:13px;font-weight:700;text-align:center;line-height:1.35;";
      if (errBox && errBox.parentElement) errBox.parentElement.appendChild(badge);
      else auth.appendChild(badge);
    }
    return { badge, errBox };
  }

  function hideLoading() {
    pendingAuth = null;
    autoSwitched = false;
    if (secTimer) { clearInterval(secTimer); secTimer = null; }
    const badge = document.getElementById("msgr-auth-loading-sign");
    if (badge) badge.style.display = "none";
  }

  function showError(msg) {
    hideLoading();
    const { errBox } = ensureBoxes();
    if (!errBox) return;
    errBox.textContent = "❌ " + msg.replace(/^❌\s*/, "");
    errBox.style.display = "block";
  }

  function hideError() {
    const errBox = document.getElementById("auth-error");
    if (errBox) { errBox.textContent = ""; errBox.style.display = "none"; }
  }

  function startAuthWatch(eventType, e) {
    const uEl = document.getElementById("username-input");
    const pEl = document.getElementById("password-input");
    const email = (uEl?.value || "").trim().toLowerCase();
    const pass = pEl?.value || "";

    if (!isLegitEmail(email)) {
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
      showError("Please enter a valid email address (e.g., name@gmail.com).");
      return;
    }
    if (pass.length < 4) {
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
      showError("Password must be at least 4 characters.");
      return;
    }

    if (uEl) uEl.value = email;
    hideError();
    const { badge } = ensureBoxes();
    if (!badge) return;

    t0 = Date.now(); sec = 1; autoSwitched = false;
    pendingAuth = { eventType, username: email, password: pass };
    badge.style.display = "block";
    badge.textContent = "⚡ Entering dashboard... (1s)";

    if (typeof window.socket !== "undefined" && !window.socket.connected) window.socket.connect();
    fetch("/ping", { cache: "no-store" }).catch(() => {});

    if (secTimer) clearInterval(secTimer);
    secTimer = setInterval(() => {
      sec = Math.max(1, Math.floor((Date.now() - t0) / 1000) + 1);
      if (!badge || badge.style.display === "none") return;
      const connected = typeof window.socket !== "undefined" && window.socket.connected;
      if (!connected) {
        badge.textContent = "⏳ Connecting to server... (" + sec + "s)";
        if (typeof window.socket !== "undefined") window.socket.connect();
      } else {
        badge.textContent = "⚡ Entering dashboard... (" + sec + "s)";
        if (sec % 4 === 0 && pendingAuth) {
          window.socket.emit(pendingAuth.eventType, { username: pendingAuth.username, password: pendingAuth.password });
        }
      }
    }, 1000);
  }

  function bindSocket() {
    if (typeof window.socket === "undefined" || window.socket._msgrAuthHooked) return;
    window.socket._msgrAuthHooked = true;
    window.socket.on("connect", () => {
      if (pendingAuth) window.socket.emit(pendingAuth.eventType, { username: pendingAuth.username, password: pendingAuth.password });
    });
    window.socket.on("auth error", (msg) => {
      const m = String(msg || "");
      if (/not found|exist|no user/i.test(m) && pendingAuth && !autoSwitched) {
        autoSwitched = true;
        pendingAuth.eventType = "register account";
        const { badge } = ensureBoxes();
        if (badge) badge.textContent = "✨ Creating account & entering dashboard...";
        window.socket.emit("register account", { username: pendingAuth.username, password: pendingAuth.password });
        return;
      }
      if (/taken|already/i.test(m) && pendingAuth && !autoSwitched) {
        autoSwitched = true;
        pendingAuth.eventType = "login account";
        window.socket.emit("login account", { username: pendingAuth.username, password: pendingAuth.password });
        return;
      }
      if (/password|invalid|incorrect/i.test(m)) showError("Wrong password for this email address.");
      else showError(m || "Wrong email address or password.");
    });
    window.socket.on("login success", () => { hideError(); hideLoading(); });
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    if (/log in/i.test(txt)) startAuthWatch("login account", e);
    else if (/create|register|sign up/i.test(txt)) startAuthWatch("register account", e);
  }, true);

  upgradeEmailInput();
  bindSocket();
  setInterval(() => {
    upgradeEmailInput();
    bindSocket();
    const auth = document.getElementById("auth-screen");
    if (!auth || window.getComputedStyle(auth).display === "none") hideLoading();
  }, 300);
})();