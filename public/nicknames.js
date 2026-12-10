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
    }

    var tEl = document.getElementById("chat-title");
    if (!tEl) return;

    var rawHeader = tEl.innerText.split(/\r?\n/)[0].trim();
    if (!rawHeader || rawHeader.toLowerCase().indexOf("global") !== -1) {
      var oldWrap = document.getElementById("msgr-nick-wrap");
      if (oldWrap) oldWrap.remove();
      return;
    }

    var origPeer = rawHeader.replace(/\(.*?\)/g, "").replace(/\s*(online|offline|✎).*$/i, "").trim();
    if (!origPeer) return;
    var key = origPeer.toLowerCase();
    var customNick = nickMap[key] || "";

    var wrap = document.getElementById("msgr-nick-wrap");
    if (!wrap) {
      wrap = document.createElement("span");
      wrap.id = "msgr-nick-wrap";
      wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-left:6px;vertical-align:middle;";
      wrap.innerHTML = '<span id="msgr-nick-label" style="font-size:13px;color:#93c5fd;font-weight:600;"></span><button id="msgr-nick-btn" type="button" title="Edit Nickname" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#d1d5db;border-radius:50%;width:22px;height:22px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">&#9998;</button>';
      tEl.appendChild(wrap);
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
