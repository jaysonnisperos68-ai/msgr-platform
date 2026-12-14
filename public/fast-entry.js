(function(){
  let busy = false;

  async function runInstantAuth(e) {
    const uEl = document.getElementById("username-input");
    const pEl = document.getElementById("password-input");
    const errEl = document.getElementById("auth-error");
    const username = (uEl?.value || "").trim();
    const password = pEl?.value || "";

    if (!username || !password) return;
    if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (busy) return;
    busy = true;

    if (errEl) {
      errEl.textContent = "⚡ Opening dashboard...";
      errEl.style.color = "#5bb2ff";
      errEl.style.display = "block";
    }

    try {
      const res = await fetch("/api/fast-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!data.ok) {
        busy = false;
        if (errEl) {
          errEl.textContent = "❌ " + (data.error || "Wrong username or password.");
          errEl.style.color = "#ff7875";
          errEl.style.display = "block";
        }
        return;
      }

      if (errEl) {
        errEl.textContent = "🟢 Loading rooms & calls...";
        errEl.style.color = "#52c41a";
      }

      const triggerDashboard = () => {
        if (typeof window.submitAuth === "function") {
          window.submitAuth("login account");
        } else if (typeof submitAuth === "function") {
          submitAuth("login account");
        }
      };

      triggerDashboard();
      const syncIv = setInterval(() => {
        const auth = document.getElementById("auth-screen");
        if (!auth || window.getComputedStyle(auth).display === "none") {
          clearInterval(syncIv);
          busy = false;
          if (errEl) errEl.textContent = "";
          return;
        }
        triggerDashboard();
      }, 600);
    } catch (err) {
      busy = false;
      if (typeof submitAuth === "function") submitAuth("login account");
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    if (/log in|create|register/i.test(btn.textContent || "")) {
      runInstantAuth(e);
    }
  }, true);

  document.addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
      const active = document.activeElement;
      if (active && (active.id === "username-input" || active.id === "password-input")) {
        runInstantAuth(e);
      }
    }
  }, true);
})();
