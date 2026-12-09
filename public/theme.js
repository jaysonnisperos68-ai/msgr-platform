(function(){
  var themes = ["Dark", "Ocean Blue", "Midnight Purple"];
  var currentTheme = localStorage.getItem("msgr_theme") || "Dark";

  var styleTag = document.createElement("style");
  styleTag.id = "msgr-custom-theme";
  document.head.appendChild(styleTag);

  function applyTheme(name) {
    if (name === "Ocean Blue") {
      styleTag.textContent = `
        body, #app, #chat-screen, #main-chat, #messages { background: #071928 !important; color: #e6f4ff !important; }
        #sidebar, #chat-header, #input-bar, #chat-form { background: #0b253a !important; border-color: #163d5c !important; }
        #msg-input, input { background: #10324d !important; color: #ffffff !important; border-color: #1c4c73 !important; }
      `;
    } else if (name === "Midnight Purple") {
      styleTag.textContent = `
        body, #app, #chat-screen, #main-chat, #messages { background: #130924 !important; color: #f3e8ff !important; }
        #sidebar, #chat-header, #input-bar, #chat-form { background: #1e0f38 !important; border-color: #361d63 !important; }
        #msg-input, input { background: #29154d !important; color: #ffffff !important; border-color: #482782 !important; }
      `;
    } else {
      styleTag.textContent = "";
    }
  }

  applyTheme(currentTheme);

  setInterval(function(){
    var h = document.getElementById("chat-header");
    if (!h || document.getElementById("theme-btn")) return;
    var btn = document.createElement("button");
    btn.id = "theme-btn";
    btn.title = "Change chat theme";
    btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;padding:6px 10px;border-radius:16px;cursor:pointer;font-size:12px;margin-left:6px;";
    btn.textContent = "Theme: " + currentTheme;
    btn.onclick = function() {
      var idx = (themes.indexOf(currentTheme) + 1) % themes.length;
      currentTheme = themes[idx];
      localStorage.setItem("msgr_theme", currentTheme);
      btn.textContent = "Theme: " + currentTheme;
      applyTheme(currentTheme);
    };
    var toneBtn = document.getElementById("tone-btn");
    var callBox = document.getElementById("call-controls");
    if (toneBtn) h.insertBefore(btn, toneBtn);
    else if (callBox) h.insertBefore(btn, callBox);
    else h.appendChild(btn);
  }, 400);
})();
