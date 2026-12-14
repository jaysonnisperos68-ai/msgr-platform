(function(){
  function attachEye() {
    const inp = document.getElementById("password-input");
    if (!inp || inp.dataset.msgrEye === "1") return;
    inp.dataset.msgrEye = "1";

    const parent = inp.parentElement;
    if (parent && window.getComputedStyle(parent).position === "static") {
      parent.style.position = "relative";
    }
    inp.style.paddingRight = "44px";

    const btn = document.createElement("button");
    btn.id = "msgr-eye-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", "Show or hide password");
    btn.textContent = "👁";
    btn.style.cssText = "position:absolute;right:14px;width:auto !important;min-width:0 !important;padding:4px 6px !important;margin:0 !important;background:transparent !important;border:none !important;box-shadow:none !important;color:#9aa4b2;font-size:17px;line-height:1;cursor:pointer;z-index:5;";

    function syncPos() {
      btn.style.top = (inp.offsetTop + (inp.offsetHeight / 2) - 12) + "px";
    }

    btn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      const isHidden = inp.type === "password";
      inp.type = isHidden ? "text" : "password";
      btn.textContent = isHidden ? "🙈" : "👁";
      btn.style.color = isHidden ? "#4da6ff" : "#9aa4b2";
    };

    parent.appendChild(btn);
    syncPos();
    window.addEventListener("resize", syncPos);
    setInterval(syncPos, 400);
  }
  attachEye();
  new MutationObserver(attachEye).observe(document.body, { childList: true, subtree: true });
})();
