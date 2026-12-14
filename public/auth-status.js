(function(){
  let slowTimer = null;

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

  function showLoading(label) {
    const badge = ensureBadge();
    if (!badge) return;
    badge.style.display = "block";
    badge.textContent = "⏳ " + label + "...";
    if (slowTimer) clearTimeout(slowTimer);
    slowTimer = setTimeout(() => {
      if (badge.style.display !== "none") {
        badge.textContent = "⏳ Waking up cloud server (free tier)... please wait ~20s";
      }
    }, 4000);
  }

  function hideLoading() {
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = null; }
    const badge = document.getElementById("msgr-auth-loading-sign");
    if (badge) badge.style.display = "none";
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    if (/log in/i.test(txt)) showLoading("Logging in");
    else if (/create|register|sign up/i.test(txt)) showLoading("Creating account");
  }, true);

  setInterval(() => {
    const auth = document.getElementById("auth-screen");
    const err = document.getElementById("auth-error");
    const authHidden = !auth || window.getComputedStyle(auth).display === "none";
    const hasErr = err && (err.textContent || "").trim().length > 0 && window.getComputedStyle(err).display !== "none";
    if (authHidden || hasErr) hideLoading();
  }, 300);
})();
