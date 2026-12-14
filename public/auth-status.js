(function(){
  let secTimer = null, sec = 0, t0 = 0, busy = false;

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
    busy = false;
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

  async function fastHttpAuth(e) {
    if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (busy) return;
    const uEl = document.getElementById("username-input");
    const pEl = document.getElementById("password-input");
    const email = (uEl?.value || "").trim().toLowerCase();
    const pass = pEl?.value || "";

    if (!isLegitEmail(email)) { showError("Please enter a valid email address (e.g., name@gmail.com)."); return; }
    if (pass.length < 4) { showError("Password must be at least 4 characters."); return; }

    if (uEl) uEl.value = email;
    hideError();
    const { badge } = ensureBoxes();
    busy = true; t0 = Date.now(); sec = 1;
    if (badge) { badge.style.display = "block"; badge.textContent = "⚡ Signing in... (1s)"; }

    if (secTimer) clearInterval(secTimer);
    secTimer = setInterval(() => {
      sec = Math.max(1, Math.floor((Date.now() - t0) / 1000) + 1);
      if (badge && badge.style.display !== "none") badge.textContent = "⚡ Signing in... (" + sec + "s)";
    }, 1000);

    try {
      const res = await fetch("/api/fast-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password: pass })
      });
      const data = await res.json();
      if (!data.ok) { showError(data.error || "Wrong email address or password."); return; }

      localStorage.setItem("msgr_user", email);
      localStorage.setItem("msgr_pass", pass);
      localStorage.setItem("msgr_me", email);
      if (typeof window.socket !== "undefined") {
        if (!window.socket.connected) window.socket.connect();
        window.socket.emit("login account", { username: email, password: pass });
      }
      hideLoading();
      if (badge) { badge.style.display = "block"; badge.textContent = "🟢 Verified! Loading dashboard..."; }
      const authEl = document.getElementById("auth-screen"); if (authEl) authEl.style.display = "none"; const meEl = document.getElementById("me-label"); if (meEl) meEl.textContent = email; let synced = false; const syncDash = () => { if (synced) return; if (typeof window.socket !== "undefined") { if (!window.socket.connected) { window.socket.connect(); return; } synced = true; if (typeof window.submitAuth === "function") window.submitAuth("login account"); else window.socket.emit("login account", { username: email, password: pass }); } }; syncDash(); const retryIv = setInterval(() => { if (synced) { clearInterval(retryIv); return; } syncDash(); }, 500);
    } catch (err) {
      hideLoading(); if (typeof window.submitAuth === "function") window.submitAuth("login account");
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    if (/log in|create|register|sign up/i.test(btn.textContent || "")) fastHttpAuth(e);
  }, true);

  upgradeEmailInput();
  setInterval(() => {
    upgradeEmailInput();
    const auth = document.getElementById("auth-screen");
    if (!auth || window.getComputedStyle(auth).display === "none") hideLoading();
  }, 300);
})();