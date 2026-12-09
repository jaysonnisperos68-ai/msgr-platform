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

  function hashPrompt(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function buildAiCss(prompt) {
    var p = prompt.toLowerCase();
    var h1 = hashPrompt(p) % 360, h2 = (h1 + 55) % 360, h3 = (h1 + 140) % 360;
    if (p.includes("sunset") || p.includes("fire") || p.includes("love") || p.includes("rose")) { h1 = 340; h2 = 22; h3 = 280; }
    else if (p.includes("ocean") || p.includes("beach") || p.includes("water") || p.includes("sky")) { h1 = 195; h2 = 220; h3 = 170; }
    else if (p.includes("forest") || p.includes("nature") || p.includes("green") || p.includes("mint")) { h1 = 145; h2 = 175; h3 = 110; }
    else if (p.includes("sakura") || p.includes("pink") || p.includes("cute")) { h1 = 325; h2 = 345; h3 = 290; }
    else if (p.includes("galaxy") || p.includes("space") || p.includes("neon") || p.includes("cyber")) { h1 = 265; h2 = 310; h3 = 195; }
    else if (p.includes("gold") || p.includes("coffee") || p.includes("autumn")) { h1 = 32; h2 = 18; h3 = 45; }

    return `
      #main-chat, #messages {
        background: radial-gradient(circle at 20% 20%, hsla(${h1}, 75%, 24%, 0.95), transparent 60%),
                    radial-gradient(circle at 80% 75%, hsla(${h2}, 80%, 20%, 0.95), transparent 65%),
                    linear-gradient(135deg, hsl(${h3}, 60%, 10%), hsl(${h1}, 55%, 12%)) !important;
        color: #ffffff !important;
      }
      #chat-header, #input-bar, #chat-form {
        background: hsla(${h1}, 55%, 13%, 0.92) !important;
        border-color: hsla(${h2}, 65%, 35%, 0.45) !important;
      }
      #msg-input, #input-bar input {
        background: hsla(${h2}, 50%, 18%, 0.9) !important;
        color: #ffffff !important;
        border-color: hsla(${h1}, 70%, 45%, 0.5) !important;
      }
    `;
  }

  function applyTheme(name) {
    if (!name || name === "Dark") styleTag.textContent = "";
    else if (name === "Ocean Blue") styleTag.textContent = "#main-chat,#messages{background:#071928!important;color:#e6f4ff!important;}#chat-header,#input-bar,#chat-form{background:#0b253a!important;border-color:#163d5c!important;}#msg-input,#input-bar input{background:#10324d!important;color:#fff!important;border-color:#1c4c73!important;}";
    else if (name === "Midnight Purple") styleTag.textContent = "#main-chat,#messages{background:#130924!important;color:#f3e8ff!important;}#chat-header,#input-bar,#chat-form{background:#1e0f38!important;border-color:#361d63!important;}#msg-input,#input-bar input{background:#29154d!important;color:#fff!important;border-color:#482782!important;}";
    else if (name.indexOf("AI: ") === 0) styleTag.textContent = buildAiCss(name.slice(4));
  }

  window.msgrSetCustomTheme = function(themeName) {
    var activePk = getPairKey();
    themeCache[activePk] = themeName;
    applyTheme(themeName);
    if (typeof socket !== "undefined" && socket) socket.emit("set chat theme", { pairKey: activePk, theme: themeName });
  };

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
    var pk = getPairKey(), curTheme = themeCache[pk] || "Dark";
    if (pk !== lastPairKey) {
      lastPairKey = pk;
      applyTheme(curTheme);
      if (typeof socket !== "undefined" && socket) socket.emit("get chat theme", { pairKey: pk });
    }
    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("theme-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "theme-btn";
      btn.onclick = function() {
        var activePk = getPairKey(), cur = themeCache[activePk] || "Dark";
        var next = themes[(themes.indexOf(cur) + 1) % themes.length];
        window.msgrSetCustomTheme(next);
        btn.textContent = "Theme: " + next;
      };
      h.appendChild(btn);
    }
    btn.textContent = "Theme: " + curTheme;
  }, 300);
})();
