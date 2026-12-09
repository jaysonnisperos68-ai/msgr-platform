(function(){
  var style = document.createElement("style");
  style.textContent = `
    #theme-btn, #tone-btn { display: none !important; }
    #settings-menu {
      display: none; position: fixed; top: 58px; right: 16px;
      background: #1e1e1e; border: 1px solid #3a3a3a; border-radius: 14px;
      padding: 12px; z-index: 99999; min-width: 210px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.6); color: #fff; font-family: sans-serif;
    }
    .set-row {
      width: 100%; background: #2a2a2a; border: 1px solid #444; color: #fff;
      padding: 10px 12px; border-radius: 10px; cursor: pointer; font-size: 13px;
      text-align: left; margin-bottom: 8px; display: flex; justify-content: space-between;
    }
    .set-row:last-child { margin-bottom: 0; }
    .set-row:hover { background: #383838; }
  `;
  document.head.appendChild(style);

  var menu = document.createElement("div");
  menu.id = "settings-menu";
  menu.innerHTML = `
    <div style="font-size:12px;color:#aaa;margin-bottom:8px;font-weight:bold;">CHAT SETTINGS</div>
    <button id="set-theme-row" class="set-row"><span>Chat Theme</span><strong id="set-theme-val">Dark</strong></button>
    <button id="set-tone-row" class="set-row"><span>Notification Tone</span><strong id="set-tone-val">Chime</strong></button>
  `;
  document.body.appendChild(menu);

  document.addEventListener("click", function(e){
    var btn = document.getElementById("settings-btn");
    if (menu.style.display === "block" && !menu.contains(e.target) && e.target !== btn) {
      menu.style.display = "none";
    }
  });

  setInterval(function(){
    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("settings-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "settings-btn";
      btn.title = "Chat Settings";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:15px;margin-left:6px;display:inline-flex;align-items:center;justify-content:center;";
      btn.innerHTML = "&#9881;";
      btn.onclick = function(e) {
        e.stopPropagation();
        menu.style.display = (menu.style.display === "block") ? "none" : "block";
      };
      var callBox = document.getElementById("call-controls");
      if (callBox) h.insertBefore(btn, callBox);
      else h.appendChild(btn);
    }

    var tb = document.getElementById("theme-btn");
    var nb = document.getElementById("tone-btn");
    if (tb) document.getElementById("set-theme-val").textContent = tb.textContent.replace("Theme: ", "");
    if (nb) document.getElementById("set-tone-val").textContent = nb.textContent.replace("Tone: ", "");
  }, 300);

  document.getElementById("set-theme-row").onclick = function(){
    var tb = document.getElementById("theme-btn");
    if (tb) tb.click();
  };
  document.getElementById("set-tone-row").onclick = function(){
    var nb = document.getElementById("tone-btn");
    if (nb) nb.click();
  };
})();
