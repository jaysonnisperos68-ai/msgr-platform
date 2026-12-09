(function(){
  var themes = ["Dark", "Ocean Blue", "Midnight Purple"];
  var themeCache = {};
  var lastPairKey = "";

  var styleTag = document.createElement("style");
  styleTag.id = "msgr-custom-theme";
  document.head.appendChild(styleTag);

  function getMe() {
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
  }

  function getPairKey() {
    var el = document.getElementById("chat-title");
    if (!el) return "global";
    var peer = el.innerText.split("\n")[0].trim().toLowerCase();
    if (!peer || peer.indexOf("global") !== -1) return "global";
    var me = getMe();
    if (!me) return "chat_" + peer.replace(/[^a-z0-9]/g, "_");
    return [me, peer].sort().join("__");
  }

  function applyTheme(name) {
    if (name === "Ocean Blue") {
      styleTag.textContent = `
        #main-chat, #messages { background: #071928 !important; color: #e6f4ff !important; }
        #chat-header, #input-bar, #chat-form { background: #0b253a !important; border-color: #163d5c !important; }
        #msg-input, #input-bar input { background: #10324d !important; color: #ffffff !important; border-color: #1c4c73 !important; }
      `;
    } else if (name === "Midnight Purple") {
      styleTag.textContent = `
        #main-chat, #messages { background: #130924 !important; color: #f3e8ff !important; }
        #chat-header, #input-bar, #chat-form { background: #1e0f38 !important; border-color: #361d63 !important; }
        #msg-input, #input-bar input { background: #29154d !important; color: #ffffff !important; border-color: #482782 !important; }
      `;
    } else {
      styleTag.textContent = "";
    }
  }

  setInterval(function(){
    if (typeof socket !== "undefined" && socket && !socket._themeBound) {
      socket._themeBound = true;
      socket.on("chat theme updated", function(d){
        if (!d || !d.pairKey) return;
        themeCache[d.pairKey] = d.theme || "Dark";
        if (d.pairKey === getPairKey()) {
          applyTheme(themeCache[d.pairKey]);
          var b = document.getElementById("theme-btn");
          if (b) b.textContent = "Theme: " + themeCache[d.pairKey];
        }
      });
    }

    var pk = getPairKey();
    var curTheme = themeCache[pk] || "Dark";
    if (pk !== lastPairKey) {
      lastPairKey = pk;
      applyTheme(curTheme);
      if (typeof socket !== "undefined" && socket) {
        socket.emit("get chat theme", { pairKey: pk });
      }
    }

    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("theme-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "theme-btn";
      btn.title = "Change shared theme for both of you";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;padding:6px 10px;border-radius:16px;cursor:pointer;font-size:12px;margin-left:6px;";
      btn.onclick = function() {
        var activePk = getPairKey();
        var cur = themeCache[activePk] || "Dark";
        var next = themes[(themes.indexOf(cur) + 1) % themes.length];
        themeCache[activePk] = next;
        btn.textContent = "Theme: " + next;
        applyTheme(next);
        if (typeof socket !== "undefined" && socket) {
          socket.emit("set chat theme", { pairKey: activePk, theme: next });
        }
      };
      var toneBtn = document.getElementById("tone-btn");
      var callBox = document.getElementById("call-controls");
      if (toneBtn) h.insertBefore(btn, toneBtn);
      else if (callBox) h.insertBefore(btn, callBox);
      else h.appendChild(btn);
    }
    btn.textContent = "Theme: " + curTheme;
  }, 300);
})();
