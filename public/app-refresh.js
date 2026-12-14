(function(){
  async function hardReloadApp() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.update()));
      }
    } catch (e) {}
    const url = new URL(window.location.href);
    url.searchParams.set("refresh", Date.now());
    window.location.replace(url.toString());
  }

  function mountRefreshBtn() {
    if (document.getElementById("msgr-hard-refresh-btn")) return;
    const b = document.createElement("button");
    b.id = "msgr-hard-refresh-btn";
    b.type = "button";
    b.title = "Refresh App";
    b.textContent = "↻";
    b.style.cssText = "position:fixed;top:12px;right:12px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,0.16);background:rgba(24,26,38,0.85);color:#5bb2ff;font-size:18px;font-weight:700;cursor:pointer;z-index:9998;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);box-shadow:0 4px 12px rgba(0,0,0,0.35);";
    b.onclick = hardReloadApp;
    document.body.appendChild(b);
  }

  function toggleVisibility() {
    const btn = document.getElementById("msgr-hard-refresh-btn");
    if (!btn) return;
    const login = document.getElementById("login-screen");
    const loginVisible = login && window.getComputedStyle(login).display !== "none";
    btn.style.display = loginVisible ? "flex" : "none";
  }

  mountRefreshBtn();
  toggleVisibility();
  setInterval(() => { mountRefreshBtn(); toggleVisibility(); }, 500);
})();
