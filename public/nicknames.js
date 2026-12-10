(function(){
  var nickMap = {};

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }

  setInterval(function(){
    var me = getMe();
    if (typeof socket !== "undefined" && socket && !socket._nickBound) {
      socket._nickBound = true;
      socket.on("nicknames map", function(m){ if (m) nickMap = Object.assign(nickMap, m); });
      socket.on("nickname updated", function(d){
        if (!d || !d.target) return;
        if (d.nickname) nickMap[d.target] = d.nickname;
        else delete nickMap[d.target];
      });
      if (me) socket.emit("get nicknames", { owner: me });
      socket.emit("get avatars");
    }

    var tEl = document.getElementById("chat-title");
    if (!tEl) return;

    var innerWrap = document.getElementById("msgr-nick-wrap");
    if (innerWrap && tEl.contains(innerWrap)) innerWrap.remove();

    var rawHeader = tEl.innerText.split(/\r?\n/)[0].trim();
    if (!rawHeader || rawHeader.toLowerCase().indexOf("global") !== -1) {
      var oldExt = document.getElementById("msgr-nick-ext");
      if (oldExt) oldExt.remove();
      return;
    }

    var origPeer = rawHeader.replace(/\s*(online|offline).*$/i, "").trim();
    if (!origPeer) return;
    var key = origPeer.toLowerCase();
    var customNick = nickMap[key] || "";

    var ext = document.getElementById("msgr-nick-ext");
    if (!ext) {
      ext = document.createElement("div");
      ext.id = "msgr-nick-ext";
      ext.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-left:8px;vertical-align:middle;";
      ext.innerHTML = '<span id="msgr-nick-label" style="font-size:13px;color:#93c5fd;font-weight:600;"></span><button id="msgr-nick-btn" type="button" title="Edit Nickname" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.25);color:#fff;border-radius:50%;width:24px;height:24px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">&#9998;</button>';
      tEl.insertAdjacentElement("afterend", ext);
    }

    var lbl = document.getElementById("msgr-nick-label");
    if (lbl) lbl.textContent = customNick ? "(" + customNick + ")" : "";

    var btn = document.getElementById("msgr-nick-btn");
    if (btn) {
      btn.onclick = function(e){
        e.stopPropagation();
        var cur = nickMap[key] || "";
        var next = prompt("Set nickname for " + origPeer + " (leave blank to remove):", cur);
        if (next === null) return;
        var cleanNext = next.trim();
        if (cleanNext) nickMap[key] = cleanNext;
        else delete nickMap[key];
        if (typeof socket !== "undefined" && socket && me) {
          socket.emit("set nickname", { owner: me, target: key, nickname: cleanNext });
        }
      };
    }
  }, 500);
})();
