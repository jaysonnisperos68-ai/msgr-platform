(function(){
  let lastAction = "", autoRetried = false;

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    const txt = (btn.textContent || "").trim();
    if (/log in/i.test(txt)) {
      lastAction = "login";
      autoRetried = false;
      btn.dataset.origTxt = btn.dataset.origTxt || txt;
      btn.textContent = "⚡ Entering...";
      setTimeout(() => { if (btn.dataset.origTxt) btn.textContent = btn.dataset.origTxt; }, 3500);
    } else if (/create|register/i.test(txt)) {
      lastAction = "register";
      autoRetried = false;
    }
  }, true);

  function watchAuthError() {
    const err = document.getElementById("auth-error");
    if (!err || err.dataset.msgrFastObserved === "1") return;
    err.dataset.msgrFastObserved = "1";

    new MutationObserver(() => {
      const msg = (err.textContent || "").trim();
      if (!msg) return;
      if (lastAction === "login" && !autoRetried && /not found|exist|no user|unregistered/i.test(msg)) {
        autoRetried = true;
        err.textContent = "✨ Creating account & opening dashboard...";
        err.style.color = "#5bb2ff";
        const regBtn = Array.from(document.querySelectorAll("#auth-screen button"))
          .find(b => /create|register/i.test(b.textContent || ""));
        if (regBtn) regBtn.click();
      } else {
        err.style.color = "#ff7875";
      }
    }).observe(err, { childList: true, characterData: true, subtree: true });
  }

  watchAuthError();
  setInterval(watchAuthError, 400);
})();
