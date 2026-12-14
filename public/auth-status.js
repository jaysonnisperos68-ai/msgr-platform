(function(){
  let slowTimer = null, pendingAuth = null;

  function ensureBadge() {
    const auth = document.getElementById("auth-screen");
    if (!auth) return null;
    let badge = document.getElementById("msgr-auth-loading-sign");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "msgr-auth-loading-sign";
      badge.style.cssText = "display:none;margin-top:12px;padding:9px 12px;border-radius:10px;background:rgba(0,132,255,0.14);border:1px solid rgba(0,132,255,0.35);color:#6ec1ff;font-size:12.5px;font-weight:600;text-align:center;line-height:1.35;";
      const errBox = document.getElementById("auth-error");
      if (errBox && errBox.parentElement) errBox.parentElement.appendChild(badge);
      else auth.appendChild(badge);
    }
    return badge;
  }

  function hideLoading() {
    pendingAuth = null;
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = null; }
    const badge = document.getElementById("msgr-auth-loading-sign");
    if (badge) badge.style.display = "none";
  }

  function startAuthWatch(eventType) {
    const badge = ensureBadge();
    if (!badge) return;
    const u = (document.getElementById("username-input")?.value || "").trim();
    const p = document.getElementById("password-input")?.value || "";
    if (!u || !p) return;

    pendingAuth = { eventType, username: u, password: p };
    badge.style.display = "block";
    badge.textContent = (typeof socket !== "undefined" && socket.connected)
      ? "⏳ Signing in..."
      : "⏳ Connecting to server...";

    fetch("/ping", { cache: "no-store" }).then(() => {
      if (pendingAuth && typeof socket !== "undefined" && !socket.connected) {
        badge.textContent = "🟢 Server awake! Connecting chat...";
        socket.connect();
      }
    }).catch(() => {});

    if (typeof socket !== "undefined" && !socket.connected) {
      socket.connect();
    }

    if (slowTimer) clearTimeout(slowTimer);
    slowTimer = setTimeout(() => {
      if (badge.style.display !== "none") {
        badge.textContent = "⏳ Waking up Render free server... almost ready!";
      }
    }, 4500);
  }

  function bindSocketRetry() {
    if (typeof socket === "undefined" || socket._msgrAuthHooked) return;
    socket._msgrAuthHooked = true;
    socket.on("connect", () => {
      if (pendingAuth) {
        const badge = ensureBadge();
        if (badge) badge.textContent = "🟢 Connected! Logging you in...";
        socket.emit(pendingAuth.eventType, { username: pendingAuth.username, password: pendingAuth.password });
      }
    });
    socket.on("auth error", () => hideLoading());
    socket.on("login success", () => hideLoading());
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    if (/log in/i.test(txt)) startAuthWatch("login account");
    else if (/create|register|sign up/i.test(txt)) startAuthWatch("register account");
  }, true);

  bindSocketRetry();
  setInterval(() => {
    bindSocketRetry();
    const auth = document.getElementById("auth-screen");
    const err = document.getElementById("auth-error");
    const authHidden = !auth || window.getComputedStyle(auth).display === "none";
    const hasErr = err && (err.textContent || "").trim().length > 0 && window.getComputedStyle(err).display !== "none";
    if (authHidden || hasErr) hideLoading();
  }, 300);
})();
