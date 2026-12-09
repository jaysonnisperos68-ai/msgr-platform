(function(){
  var themes = ["Dark", "Ocean Blue", "Midnight Purple"];
  var lastChatKey = "";

  var styleTag = document.createElement("style");
  styleTag.id = "msgr-custom-theme";
  document.head.appendChild(styleTag);

  function getActiveChatKey() {
    var el = document.getElementById("chat-title");
    if (!el) return "msgr_theme_global";
    var raw = el.innerText.split("\n")[0].trim().toLowerCase().replace(/[^a-z0-9]/g, "_");
    return "msgr_theme_" + (raw || "global");
  }

  function getChatTheme() {
    return localStorage.getItem(getActiveChatKey()) || "Dark";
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
    var key = getActiveChatKey();
    var currentTheme = getChatTheme();
    if (key !== lastChatKey) {
      lastChatKey = key;
      applyTheme(currentTheme);
    }

    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("theme-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "theme-btn";
      btn.title = "Change private theme for this chat";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;padding:6px 10px;border-radius:16px;cursor:pointer;font-size:12px;margin-left:6px;";
      btn.onclick = function() {
        var activeKey = getActiveChatKey();
        var cur = localStorage.getItem(activeKey) || "Dark";
        var next = themes[(themes.indexOf(cur) + 1) % themes.length];
        localStorage.setItem(activeKey, next);
        btn.textContent = "Theme: " + next;
        applyTheme(next);
      };
      var toneBtn = document.getElementById("tone-btn");
      var callBox = document.getElementById("call-controls");
      if (toneBtn) h.insertBefore(btn, toneBtn);
      else if (callBox) h.insertBefore(btn, callBox);
      else h.appendChild(btn);
    }
    btn.textContent = "Theme: " + currentTheme;
  }, 300);
})();
