(function(){
  var palettes = [
    "linear-gradient(135deg,#0084ff,#00c6ff)",
    "linear-gradient(135deg,#ec4899,#f43f5e)",
    "linear-gradient(135deg,#8b5cf6,#6366f1)",
    "linear-gradient(135deg,#10b981,#059669)",
    "linear-gradient(135deg,#f59e0b,#ea580c)",
    "linear-gradient(135deg,#14b8a6,#0284c7)"
  ];

  function colorFor(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
    return palettes[Math.abs(h) % palettes.length];
  }

  function makeBadge(name, size) {
    var clean = (name || "?").trim();
    var initials = clean.slice(0, 2).toUpperCase();
    var span = document.createElement("span");
    span.className = "msgr-avatar-badge";
    span.textContent = initials;
    span.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:" + size + "px;height:" + size + "px;border-radius:50%;background:" + colorFor(clean.toLowerCase()) + ";color:#fff;font-weight:bold;font-size:" + Math.floor(size * 0.42) + "px;margin-right:9px;flex-shrink:0;text-transform:uppercase;box-shadow:0 2px 6px rgba(0,0,0,0.35);";
    return span;
  }

  setInterval(function(){
    var items = document.querySelectorAll("#user-list li, .user-item");
    items.forEach(function(el){
      if (el.querySelector(".msgr-avatar-badge")) return;
      var raw = el.innerText.split("\n")[0].trim();
      if (!raw) return;
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.insertBefore(makeBadge(raw, 32), el.firstChild);
    });

    var title = document.getElementById("chat-title");
    if (title) {
      var name = title.innerText.split("\n")[0].trim();
      var existing = title.querySelector(".msgr-avatar-badge");
      if (name && (!existing || existing.dataset.forUser !== name)) {
        if (existing) existing.remove();
        var badge = makeBadge(name, 34);
        badge.dataset.forUser = name;
        title.style.display = "flex";
        title.style.alignItems = "center";
        title.insertBefore(badge, title.firstChild);
      }
    }
  }, 350);
})();
