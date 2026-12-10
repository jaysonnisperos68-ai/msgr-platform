(function(){
  var nickMap = {};

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }

  function getRawPeer() {
    var tEl = document.getElementById("chat-title");
    if (!tEl) return "";
    if (tEl.dataset.origPeer) return tEl.dataset.origPeer;
    var firstLine = tEl.innerText.split(/\r?\n/)[0].replace(/\s*(online|offline|✎).*$/i, "").trim();
    if (!firstLine || firstLine.toLowerCase().indexOf("global") !== -1) return "";
    return firstLine;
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
    var headerTxt = tEl.innerText.split(/\r?\n/)[0].trim();
    if (headerTxt.toLowerCase().indexOf("global") !== -1) {
      delete tEl.dataset.origPeer;
      var oldBtn = document.getElementById("msgr-nick-btn");
      if (oldBtn) oldBtn.remove();
      return;
    }

    var currentClean = headerTxt.replace(/\s*(online|offline|✎).*$/i, "").trim();
    if (!tEl.dataset.origPeer || (currentClean && !Object.values(nickMap).includes(currentClean) && currentClean !== tEl.dataset.origPeer)) {
      tEl.dataset.origPeer = currentClean;
    }

    var origPeer = tEl.dataset.origPeer;
    if (!origPeer) return;
    var key = origPeer.toLowerCase();
    var customNick = nickMap[key] || "";
    var wantDisplay = customNick || origPeer;

    var walker = document.createTreeWalker(tEl, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var val = node.nodeValue.trim();
      if (val && (val === origPeer || val === tEl.dataset.lastNick)) {
        node.nodeValue = node.nodeValue.replace(val, wantDisplay);
        tEl.dataset.lastNick = wantDisplay;
        break;
      }
    }

    var btn = document.getElementById("msgr-nick-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "msgr-nick-btn";
      btn.type = "button";
      btn.title = "Set Nickname";
      btn.innerHTML = "&#9998;";
      btn.style.cssText = "background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#d1d5db;border-radius:50%;width:22px;height:22px;font-size:11px;cursor:pointer;margin-left:6px;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;";
      btn.onclick = function(e){
        e.stopPropagation();
        var cur = nickMap[key] || "";
        var next = prompt("Set custom nickname for " + origPeer + " (leave blank to reset):", cur);
        if (next === null) return;
        var cleanNext = next.trim();
        if (cleanNext) nickMap[key] = cleanNext;
        else delete nickMap[key];
        if (typeof socket !== "undefined" && socket && me) {
          socket.emit("set nickname", { owner: me, target: key, nickname: cleanNext });
        }
      };
      tEl.appendChild(btn);
    }

    document.querySelectorAll("#user-list li, .user-item").forEach(function(li){
      var baseName = (li.dataset.cleanName || li.innerText.split("\n")[0].replace(/\s*(online|offline)$/i, "")).trim();
      if (!baseName) return;
      if (!li.dataset.cleanName) li.dataset.cleanName = baseName;
      var k = li.dataset.cleanName.toLowerCase();
      var targetNick = nickMap[k] || li.dataset.cleanName;
      var w2 = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, null, false);
      var n2;
      while ((n2 = w2.nextNode())) {
        var v2 = n2.nodeValue.trim();
        if (v2 && (v2 === li.dataset.cleanName || v2 === li.dataset.appliedNick)) {
          n2.nodeValue = n2.nodeValue.replace(v2, targetNick);
          li.dataset.appliedNick = targetNick;
          break;
        }
      }
    });
  }, 500);
})();
