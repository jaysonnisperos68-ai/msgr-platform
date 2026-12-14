(function(){
  let slowTimer = null, pendingAuth = null;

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
    const blocked = ["example.com", "test.com", "fake.com", "sample.com", "email.com", "mail.com", "asdf.com"];
    return !blocked.includes(domain);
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
      badge.style.cssText = "display:none;margin-top:12px;padding:9px 12px;border-radius:10px;background:rgba(0,132,255,0.14);border:1px solid rgba(0,132,255,0.35);color:#6ec1ff;font-size:12.5px;font-weight:600;text-align:center;line-height:1.35;";
      if (errBox && errBox.parentElement) errBox.parentElement.appendChild(badge);
      else auth.appendChild(badge);
    }
    return { badge, errBox };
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

  function hideLoading() {
    pendingAuth = null;
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = null; }
    const badge = document.getElementById("msgr-auth-loading-sign");
    if (badge) badge.style.display = "none";
  }

  function fastAutoResume() {
    const u = localStorage.getItem("msgr_user");
    const p = localStorage.getItem("msgr_pass");
    const auth = document.getElementById("auth-screen");
    if (u && p && auth && window.getComputedStyle(auth).display !== "none") {
      auth.style.display = "none";
      const meLbl = document.getElementById("me-label");
      if (meLbl) meLbl.textContent = u;
    }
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

    pendingAuth = { eventType, username: email, password: pass };
    badge.style.display = "block";
    badge.textContent = "⚡ Signing in...";

    fetch("/ping", { cache: "no-store" }).then(() => {
      if (pendingAuth && typeof socket !== "undefined" && !socket.connected) {
        socket.connect();
      }
    }).catch(() => {});

    if (typeof socket !== "undefined") {
      if (!socket.connected) socket.connect();
      else socket.emit(eventType, { username: email, password: pass });
    }

    if (slowTimer) clearTimeout(slowTimer);
    slowTimer = setTimeout(() => {
      if (badge.style.display !== "none") {
        badge.textContent = "⏳ Connecting to cloud server... almost in!";
      }
    }, 3000);
  }

  function bindSocketRetry() {
    if (typeof socket === "undefined" || socket._msgrAuthHooked) return;
    socket._msgrAuthHooked = true;
    socket.on("connect", () => {
      if (pendingAuth) {
        socket.emit(pendingAuth.eventType, { username: pendingAuth.username, password: pendingAuth.password });
      }
    });
    socket.on("auth error", (msg) => {
      const auth = document.getElementById("auth-screen");
      if (auth) auth.style.display = "flex";
      const m = String(msg || "Wrong email address or password.");
      if (/not found|exist|no user/i.test(m)) showError("Email address not registered. Tap 'Create Permanent Account' first.");
      else if (/password|invalid|incorrect/i.test(m)) showError("Wrong password for this email address.");
      else if (/taken|already/i.test(m)) showError("This email address is already registered. Tap 'Log In'.");
      else showError(m);
    });
    socket.on("login success", () => { hideError(); hideLoading(); });
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    if (/log in/i.test(txt)) startAuthWatch("login account", e);
    else if (/create|register|sign up/i.test(txt)) startAuthWatch("register account", e);
  }, true);

  upgradeEmailInput();
  fastAutoResume();
  bindSocketRetry();
  setInterval(() => {
    upgradeEmailInput();
    bindSocketRetry();
    const auth = document.getElementById("auth-screen");
    if (!auth || window.getComputedStyle(auth).display === "none") hideLoading();
  }, 250);
})();
