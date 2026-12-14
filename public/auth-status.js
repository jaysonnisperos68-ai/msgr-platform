(function(){
  let t0 = 0, timer = null, pendingType = null;

  function setupInputs() {
    const u = document.getElementById("username-input");
    if (u && !u.dataset.msgrReady) {
      u.dataset.msgrReady = "1";
      u.type = "email";
      u.placeholder = "Email Address (e.g., jayson@gmail.com)";
    }
    const err = document.getElementById("auth-error");
    if (err && !err.dataset.msgrStyled) {
      err.dataset.msgrStyled = "1";
      err.style.cssText = "margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(255,77,79,0.16);border:1px solid rgba(255,77,79,0.45);color:#ff7875;font-size:13px;font-weight:600;text-align:center;";
    }
  }

  function getBadge() {
    const auth = document.getElementById("auth-screen");
    if (!auth) return null;
    let b = document.getElementById("msgr-live-status");
    if (!b) {
      b = document.createElement("div");
      b.id = "msgr-live-status";
      b.style.cssText = "display:none;margin-top:12px;padding:9px 12px;border-radius:10px;background:rgba(0,132,255,0.16);border:1px solid rgba(0,132,255,0.4);color:#6ec1ff;font-size:13px;font-weight:700;text-align:center;";
      const err = document.getElementById("auth-error");
      if (err && err.parentElement) err.parentElement.appendChild(b);
      else auth.appendChild(b);
    }
    return b;
  }

  function stopStatus() {
    pendingType = null;
    if (timer) { clearInterval(timer); timer = null; }
    const b = document.getElementById("msgr-live-status");
    if (b) b.style.display = "none";
  }

  function isValidEmail(v) {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v) && !/(example|test|fake|sample|email|mail|asdf)\.com$/i.test(v);
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    const isLogin = /log in/i.test(txt);
    const isReg = /create|register|sign up/i.test(txt);
    if (!isLogin && !isReg) return;

    const uEl = document.getElementById("username-input");
    const pEl = document.getElementById("password-input");
    const errEl = document.getElementById("auth-error");
    const email = (uEl?.value || "").trim().toLowerCase();
    const pass = pEl?.value || "";

    if (!isValidEmail(email)) {
      e.preventDefault(); e.stopImmediatePropagation();
      stopStatus();
      if (errEl) { errEl.textContent = "❌ Please enter a valid email address (e.g., name@gmail.com)."; errEl.style.display = "block"; }
      return;
    }
    if (pass.length < 4) {
      e.preventDefault(); e.stopImmediatePropagation();
      stopStatus();
      if (errEl) { errEl.textContent = "❌ Password must be at least 4 characters."; errEl.style.display = "block"; }
      return;
    }

    if (uEl) uEl.value = email;
    if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }

    pendingType = isLogin ? "login account" : "register account";
    t0 = Date.now();
    const b = getBadge();
    if (b) { b.style.display = "block"; b.textContent = "⚡ Signing in... (1s)"; }

    if (typeof window.socket !== "undefined" && !window.socket.connected) window.socket.connect();

    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      const s = Math.max(1, Math.floor((Date.now() - t0) / 1000) + 1);
      const auth = document.getElementById("auth-screen");
      const errTxt = (document.getElementById("auth-error")?.textContent || "").trim();
      if (!auth || window.getComputedStyle(auth).display === "none" || errTxt) {
        if (errTxt && errEl) { errEl.style.display = "block"; if (!errEl.textContent.startsWith("❌")) errEl.textContent = "❌ " + errTxt; }
        stopStatus();
        return;
      }
      if (b) b.textContent = (typeof window.socket !== "undefined" && window.socket.connected) ? "⚡ Verifying account... (" + s + "s)" : "⏳ Connecting to server... (" + s + "s)";
      if (s % 4 === 0 && pendingType && typeof window.submitAuth === "function") {
        window.submitAuth(pendingType);
      }
    }, 1000);
  }, true);

  setupInputs();
  setInterval(setupInputs, 400);
})();