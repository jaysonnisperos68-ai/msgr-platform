(function(){
  var seenMap = {};

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }

  function getActivePeer() {
    var tEl = document.getElementById("chat-title");
    if (!tEl) return "";
    var name = tEl.innerText.split(/\r?\n/)[0].replace(/\s*(online|offline).*$/i, "").trim().toLowerCase();
    return (name.indexOf("global") !== -1) ? "" : name;
  }

  var lastEmittedSig = "";

  setInterval(function(){
    if (typeof socket !== "undefined" && socket && !socket._seenBound) {
      socket._seenBound = true;
      socket.on("seen map", function(m){ if (m) seenMap = Object.assign(seenMap, m); });
      socket.on("seen updated", function(d){ if (d && d.pairKey) seenMap[d.pairKey] = { seenBy: d.seenBy, seenAt: d.seenAt }; });
      socket.emit("get seen");
    }

    var me = getMe();
    var peer = getActivePeer();
    var box = document.getElementById("messages");
    if (!me || !peer || !box) {
      var oldBadge = document.getElementById("msgr-seen-badge");
      if (oldBadge) oldBadge.remove();
      return;
    }

    var children = Array.from(box.children).filter(function(el){ return el.id !== "msgr-seen-badge" && el.style.display !== "none"; });
    var lastEl = children[children.length - 1];
    if (!lastEl) return;

    var cs = window.getComputedStyle(lastEl);
    var isLastMine = (cs.alignSelf === "flex-end" || cs.marginLeft === "auto" || (lastEl.className && /me|self|sent|right/i.test(lastEl.className)) || lastEl.getBoundingClientRect().right > window.innerWidth - 70);

    if (!isLastMine && document.visibilityState === "visible") {
      var sig = me + "_" + peer + "_" + children.length;
      if (sig !== lastEmittedSig && typeof socket !== "undefined" && socket) {
        lastEmittedSig = sig;
        socket.emit("mark seen", { fromUser: me, peer: peer });
      }
    }

    var pairKey = [me, peer].sort().join("_");
    var info = seenMap[pairKey];
    var badge = document.getElementById("msgr-seen-badge");

    if (isLastMine && info && info.seenBy === peer) {
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "msgr-seen-badge";
        badge.style.cssText = "align-self:flex-end;display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#9ca3af;margin-top:2px;margin-right:4px;font-family:sans-serif;";
      }
      var avHtml = "";
      if (typeof window.msgrRenderOneLetterAvatar === "function") {
        var avNode = window.msgrRenderOneLetterAvatar(peer, 15);
        avHtml = avNode.outerHTML;
      }
      badge.innerHTML = '<span>Seen</span>' + avHtml;
      if (box.lastElementChild !== badge) box.appendChild(badge);
    } else if (badge) {
      badge.remove();
    }
  }, 500);
})();
