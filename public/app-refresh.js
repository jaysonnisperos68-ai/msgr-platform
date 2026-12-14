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

  function syncRefreshBtn() {
    let b = document.getElementById("msgr-hard-refresh-btn");
    if (!b) {
      b = document.createElement("button");
      b.id = "msgr-hard-refresh-btn";
      b.type = "button";
      b.title = "Refresh App";
      b.textContent = "↻";
      b.style.cssText = "position:fixed;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,0.18);background:rgba(24,26,38,0.9);color:#5bb2ff;font-size:19px;font-weight:700;cursor:pointer;z-index:99999;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.4);";
      b.onclick = hardReloadApp;
      document.body.appendChild(b);
    }
    const auth = document.getElementById("auth-screen");
    const visible = auth && window.getComputedStyle(auth).display !== "none";
    b.style.display = visible ? "flex" : "none";
  }

  syncRefreshBtn();
  setInterval(syncRefreshBtn, 400);
})();
