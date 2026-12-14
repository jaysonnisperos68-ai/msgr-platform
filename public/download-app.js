(function(){
  if (window.Capacitor) return;
  function mountBtn() {
    if (document.getElementById("msgr-apk-dl")) return;
    const target = document.querySelector("#login-screen, #auth-box, #sidebar");
    if (!target) return;
    const a = document.createElement("a");
    a.id = "msgr-apk-dl";
    a.href = "/MSGR.apk";
    a.download = "MSGR.apk";
    a.textContent = "📲 Download Android App (.APK)";
    a.style.cssText = "display:block;text-align:center;margin:10px 12px;padding:10px 14px;border-radius:10px;background:linear-gradient(135deg,#0084ff,#00c6ff);color:#fff;font-weight:700;font-size:13px;text-decoration:none;box-shadow:0 4px 12px rgba(0,132,255,0.3);";
    target.appendChild(a);
  }
  mountBtn();
  setInterval(mountBtn, 1500);
})();
