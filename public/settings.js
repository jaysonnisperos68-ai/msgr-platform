(function(){
  var style = document.createElement("style");
  style.textContent = `
    #theme-btn, #tone-btn { display: none !important; }
    #settings-screen { display: none; position: fixed; inset: 0; background: #121212; z-index: 2147483000; flex-direction: column; color: #fff; font-family: sans-serif; overflow-y: auto; }
    .set-top { display: flex; align-items: center; gap: 12px; padding: 16px 18px; background: #1c1c1c; border-bottom: 1px solid #2e2e2e; }
    .set-back { background: #2a2a2a; border: 1px solid #444; color: #fff; padding: 8px 14px; border-radius: 20px; cursor: pointer; font-size: 14px; font-weight: bold; }
    .set-body { padding: 20px 18px; max-width: 520px; width: 100%; margin: 0; box-sizing: border-box; }
    .set-card { width: 100%; background: #1e1e1e; border: 1px solid #333; color: #fff; padding: 16px 18px; border-radius: 14px; cursor: pointer; font-size: 15px; text-align: left; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; box-sizing: border-box; }
    .set-card:hover { background: #292929; }
    .ai-box { width: 100%; background: #1e1e1e; border: 1px solid #3a2d5c; color: #fff; padding: 16px 18px; border-radius: 14px; margin-bottom: 12px; box-sizing: border-box; }
    .ai-row { display: flex; gap: 8px; margin-top: 10px; }
    .ai-inp { flex: 1; background: #121212; border: 1px solid #444; color: #fff; padding: 10px 12px; border-radius: 10px; font-size: 14px; outline: none; }
    .ai-btn { background: linear-gradient(135deg, #0084ff, #a855f7); border: none; color: #fff; padding: 10px 16px; border-radius: 10px; font-weight: bold; cursor: pointer; font-size: 14px; }
  `;
  document.head.appendChild(style);

  var screen = document.createElement("div");
  screen.id = "settings-screen";
  screen.innerHTML = `
    <div class="set-top">
      <button id="set-back-btn" class="set-back">&#8592; Back</button>
      <h2 style="margin:0;font-size:19px;">Settings</h2>
    </div>
    <div class="set-body">
      <div style="font-size:12px;color:#999;margin-bottom:10px;letter-spacing:0.5px;">PROFILE &amp; PREFERENCES</div>
      <div class="set-card" style="cursor:default;gap:12px;">
        <img id="set-av-preview" src="" style="display:none;width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #0084ff;flex-shrink:0;" />
        <div style="flex:1;"><div style="font-weight:bold;">Profile Picture</div><div id="set-av-status" style="font-size:12px;color:#aaa;margin-top:2px;">Tap Upload to choose a photo</div></div>
        <label for="avatar-file-inp" style="background:#0084ff;color:#fff;padding:8px 14px;border-radius:10px;font-weight:bold;font-size:13px;cursor:pointer;flex-shrink:0;">Upload</label>
        <input id="avatar-file-inp" type="file" accept="image/*" style="display:none;" />
      </div>
      <button id="set-theme-row" class="set-card">
        <div><div style="font-weight:bold;">Preset Chat Theme</div><div style="font-size:12px;color:#aaa;margin-top:2px;">Cycle Dark, Ocean Blue, or Midnight Purple</div></div>
        <strong id="set-theme-val" style="color:#0084ff;">Dark</strong>
      </button>
      <div class="ai-box">
        <div style="font-weight:bold;font-size:15px;">&#10024; AI Theme Generator</div>
        <div style="font-size:12px;color:#aaa;margin-top:2px;">Type any mood or vibe (Tagalog or English)</div>
        <div class="ai-row">
          <input id="ai-theme-input" class="ai-inp" type="text" placeholder="Describe a theme..." />
          <button id="ai-theme-gen" class="ai-btn">Generate</button>
        </div>
      </div>
      <button id="set-tone-row" class="set-card">
        <div><div style="font-weight:bold;">Notification Tone</div><div style="font-size:12px;color:#aaa;margin-top:2px;">Incoming message alert sound</div></div>
        <strong id="set-tone-val" style="color:#31a24c;">Chime</strong>
      </button>
    <button id="msgr-rt-settings-row" type="button" class="set-card" onclick="if(window.msgrOpenRingtoneModal)window.msgrOpenRingtoneModal()"><div><div style="font-weight:bold;">🔔 Call Ringtone</div><div style="font-size:12px;color:#aaa;margin-top:2px;">Choose cellphone ring or upload custom audio</div></div><strong style="color:#4da6ff;">Customize ›</strong></button>

    </div>
  `;
  document.body.appendChild(screen);

  document.getElementById("set-back-btn").onclick = function() { screen.style.display = "none"; };

  document.getElementById("avatar-file-inp").onchange = function(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var st = document.getElementById("set-av-status");
    st.style.color = "#f59e0b";
    st.textContent = "Uploading photo...";
    var reader = new FileReader();
    reader.onload = function(ev) {
      var img = new Image();
      img.onload = function() {
        var c = document.createElement("canvas");
        c.width = 800; c.height = 800;
        var ctx = c.getContext("2d");
        var min = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - min)/2, (img.height - min)/2, min, min, 0, 0, 800, 800);
        var dataUrl = c.toDataURL("image/jpeg", 0.90);
        var prev = document.getElementById("set-av-preview");
        prev.src = dataUrl;
        prev.style.display = "block";
        if (typeof window.msgrUploadAvatar === "function") window.msgrUploadAvatar(dataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  document.getElementById("ai-theme-gen").onclick = function() {
    var inp = document.getElementById("ai-theme-input");
    var prompt = (inp.value || "").trim();
    if (!prompt) return;
    var label = "AI: " + prompt;
    if (typeof window.msgrSetCustomTheme === "function") window.msgrSetCustomTheme(label);
    document.getElementById("set-theme-val").textContent = label;
    inp.value = "";
    screen.style.display = "none";
  };

  setInterval(function(){
    if (typeof socket !== "undefined" && socket && !socket._avAckBound) {
      socket._avAckBound = true;
      socket.on("avatar saved", function(res){
        var st = document.getElementById("set-av-status");
        if (!st) return;
        if (res && res.ok) {
          st.style.color = "#31a24c";
          st.textContent = "Success! Profile picture saved for " + res.username;
        } else {
          st.style.color = "#ff3b30";
          st.textContent = "Failed: " + ((res && res.msg) || "Try again");
        }
      });
    }
    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("settings-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "settings-btn";
      btn.title = "Settings";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:15px;margin-left:6px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;";
      btn.innerHTML = "&#9881;";
      btn.onclick = function() { screen.style.display = "flex"; };
      var callBox = document.getElementById("call-controls");
      if (callBox) h.insertBefore(btn, callBox);
      else h.appendChild(btn);
    }
    var tb = document.getElementById("theme-btn"), nb = document.getElementById("tone-btn");
    if (tb) document.getElementById("set-theme-val").textContent = tb.textContent.replace("Theme: ", "");
    if (nb) document.getElementById("set-tone-val").textContent = nb.textContent.replace("Tone: ", "");
  }, 300);

  document.getElementById("set-theme-row").onclick = function(){ var tb = document.getElementById("theme-btn"); if (tb) tb.click(); };
  document.getElementById("set-tone-row").onclick = function(){ var nb = document.getElementById("tone-btn"); if (nb) nb.click(); };
})();






;(function(){
  const st = document.createElement("style");
  st.textContent = `
    #msgr-sb-bottom-bar { position: absolute !important; left: 0 !important; bottom: 18px !important; width: 100% !important; max-width: 270px !important; padding: 10px 12px 14px 12px !important; border-top: 1px solid #262626 !important; background: #141418 !important; z-index: 60 !important; box-sizing: border-box !important; }
    @media (max-width: 700px) {
      #msgr-sb-bottom-bar { bottom: 78px !important; display: none !important; pointer-events: none !important; }
      #sidebar.open #msgr-sb-bottom-bar { display: block !important; pointer-events: auto !important; }
    }
    #msgr-sb-settings-btn { width: 100%; padding: 11px 12px; border-radius: 10px; border: 1px solid #2e2e3a; background: #1e1e26; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    #msgr-sb-settings-btn:hover, #msgr-sb-settings-btn:active { background: #2a2a36; }
    #chat-header button[data-orig-gear="1"] { display: none !important; }
    #msgr-inside-logout-btn { width: 100%; margin-top: 14px; padding: 14px; border-radius: 14px; border: 1px solid #ff3b30; background: rgba(255,59,48,0.16); color: #ff453a; font-size: 15px; font-weight: bold; cursor: pointer; }
    #msgr-inside-logout-btn:hover { background: #ff3b30; color: #fff; }
  `;
  document.head.appendChild(st);

  function syncSettingsUI() {
    const sb = document.getElementById("sidebar");
    if (sb && !document.getElementById("msgr-sb-bottom-bar")) {
      const bar = document.createElement("div");
      bar.id = "msgr-sb-bottom-bar";
      const btn = document.createElement("button");
      btn.id = "msgr-sb-settings-btn";
      btn.type = "button";
      btn.innerHTML = "<span>⚙</span><span>Settings</span>";
      btn.onclick = function() {
        const scr = document.getElementById("settings-screen");
        if (scr) scr.style.display = "flex";
        if (sb) sb.classList.remove("open", "active", "show");
      };
      bar.appendChild(btn);
      sb.appendChild(bar);
    }

    document.querySelectorAll("#chat-header button").forEach(b => {
      if ((b.textContent || "").trim() === "⚙") b.dataset.origGear = "1";
    });

    let origLogout = null;
    document.querySelectorAll("button").forEach(b => {
      if (b.id === "msgr-inside-logout-btn") return;
      if ((b.textContent || "").trim().toLowerCase() === "log out") {
        origLogout = b;
        b.style.display = "none";
      }
    });

    const setBody = document.querySelector("#settings-screen .set-body");
    if (setBody && !document.getElementById("msgr-inside-logout-btn")) {
      const lBtn = document.createElement("button");
      lBtn.id = "msgr-inside-logout-btn";
      lBtn.type = "button";
      lBtn.textContent = "Log out";
      lBtn.onclick = function() {
        if (origLogout) origLogout.click();
        else { localStorage.clear(); location.reload(); }
      };
      setBody.appendChild(lBtn);
    }
  }

  syncSettingsUI();
  setInterval(syncSettingsUI, 1000);
})();
