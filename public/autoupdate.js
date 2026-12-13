(function(){
  let baselineSig = null;

  async function checkForDeploy() {
    if (document.hidden) return;
    const callOverlay = document.getElementById("call-overlay");
    if (callOverlay && callOverlay.style.display && callOverlay.style.display !== "none") return;

    try {
      const res = await fetch("/index.html?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const html = await res.text();
      const sig = html.length + ":" + html.slice(-300);
      if (baselineSig === null) {
        baselineSig = sig;
      } else if (sig !== baselineSig) {
        baselineSig = sig;
        location.reload();
      }
    } catch (e) {}
  }

  setTimeout(checkForDeploy, 20000);
  setInterval(checkForDeploy, 15000);
})();
