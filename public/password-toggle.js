(function(){
  function attachEye() {
    document.querySelectorAll('#login-screen input[type="password"], #auth-box input[type="password"], input[data-msgr-eye="1"]').forEach(inp => {
      if (inp.dataset.msgrEye === "1") return;
      inp.dataset.msgrEye = "1";

      const wrap = document.createElement("div");
      wrap.style.cssText = "position:relative;width:100%;display:flex;align-items:center;";
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);

      inp.style.paddingRight = "44px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Show or hide password");
      btn.textContent = "👁";
      btn.style.cssText = "position:absolute;right:12px;top:50%;transform:translateY(-50%);width:auto !important;min-width:0 !important;padding:4px 6px !important;margin:0 !important;background:transparent !important;border:none !important;box-shadow:none !important;color:#9aa4b2;font-size:17px;line-height:1;cursor:pointer;z-index:2;opacity:0.85;";

      btn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        const isHidden = inp.type === "password";
        inp.type = isHidden ? "text" : "password";
        btn.textContent = isHidden ? "🙈" : "👁";
        btn.style.color = isHidden ? "#4da6ff" : "#9aa4b2";
      };

      wrap.appendChild(btn);
    });
  }

  attachEye();
  new MutationObserver(attachEye).observe(document.body, { childList: true, subtree: true });
})();
