(function(){
  var avatarMap = {};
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

  function getMe() {
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
  }

  window.msgrUploadAvatar = function(dataUrl) {
    var me = getMe();
    if (!me) {
      var el = document.getElementById("my-username");
      if (el) me = el.textContent.trim().toLowerCase();
    }
    if (!me) return;
    avatarMap[me] = dataUrl;
    if (typeof socket !== "undefined" && socket) {
      socket.emit("set avatar", { username: me, dataUrl: dataUrl });
    }
  };

  function makeBadge(name, size) {
    var clean = (name || "?").trim();
    var key = clean.toLowerCase();
    var pic = avatarMap[key];
    var span = document.createElement("span");
    span.className = "msgr-avatar-badge";
    span.dataset.forUser = key;
    span.dataset.hasPic = pic ? "1" : "0";
    if (pic) {
      span.style.cssText = "display:inline-block;width:" + size + "px;height:" + size + "px;border-radius:50%;background:url('" + pic + "') center/cover no-repeat;margin-right:9px;flex-shrink:0;border:1.5px solid rgba(255,255,255,0.25);box-shadow:0 2px 6px rgba(0,0,0,0.35);";
    } else {
      span.textContent = clean.slice(0, 2).toUpperCase();
      span.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:" + size + "px;height:" + size + "px;border-radius:50%;background:" + colorFor(key) + ";color:#fff;font-weight:bold;font-size:" + Math.floor(size * 0.42) + "px;margin-right:9px;flex-shrink:0;text-transform:uppercase;box-shadow:0 2px 6px rgba(0,0,0,0.35);";
    }
    return span;
  }

  setInterval(function(){
    if (typeof socket !== "undefined" && socket && !socket._avBound) {
      socket._avBound = true;
      socket.on("avatars map", function(map){ if (map) avatarMap = Object.assign(avatarMap, map); });
      socket.on("avatar updated", function(d){ if (d && d.username && d.dataUrl) avatarMap[d.username.toLowerCase()] = d.dataUrl; });
      socket.emit("get avatars");
    }

    var items = document.querySelectorAll("#user-list li, .user-item");
    items.forEach(function(el){
      var raw = el.innerText.split("\n")[0].trim();
      if (!raw) return;
      var key = raw.toLowerCase();
      var hasPic = avatarMap[key] ? "1" : "0";
      var old = el.querySelector(".msgr-avatar-badge");
      if (old && old.dataset.forUser === key && old.dataset.hasPic === hasPic) return;
      if (old) old.remove();
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.insertBefore(makeBadge(raw, 32), el.firstChild);
    });

    var title = document.getElementById("chat-title");
    if (title) {
      var name = title.innerText.split("\n")[0].trim();
      var key = name.toLowerCase();
      var hasPic = avatarMap[key] ? "1" : "0";
      var existing = title.querySelector(".msgr-avatar-badge");
      if (name && (!existing || existing.dataset.forUser !== key || existing.dataset.hasPic !== hasPic)) {
        if (existing) existing.remove();
        title.style.display = "flex";
        title.style.alignItems = "center";
        title.insertBefore(makeBadge(name, 34), title.firstChild);
      }
    }
  }, 350);
})();
