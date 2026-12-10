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
    var isMobileView = window.innerWidth <= 700;
    var h = document.getElementById("chat-header");
    var sb = document.getElementById("sidebar");
    if (!h && !sb) return;
    var sbFooter = document.getElementById("msgr-sidebar-footer");
    if (!sbFooter && sb) {
      sbFooter = document.createElement("div");
      sbFooter.id = "msgr-sidebar-footer";
      sbFooter.style.cssText = "padding:12px 14px;border-top:1px solid #2b2b2b;display:flex;align-items:center;justify-content:flex-start;margin-top:auto;flex-shrink:0;";
      sb.appendChild(sbFooter);
    }
    var btn = document.getElementById("settings-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "settings-btn";
      btn.title = "Settings";
      btn.innerHTML = "&#9881;";
      btn.onclick = function() { screen.style.display = "flex"; };
    }
    if (isMobileView && h) {
      if (sbFooter) sbFooter.style.display = "none";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:15px;margin-left:6px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;";
      var callBox = document.getElementById("call-controls");
      if (callBox) { if (btn.nextSibling !== callBox) h.insertBefore(btn, callBox); }
      else if (btn.parentNode !== h) h.appendChild(btn);
    } else if (sbFooter) {
      sbFooter.style.display = "flex";
      btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;width:38px;height:38px;border-radius:50%;cursor:pointer;font-size:17px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;";
      if (btn.parentNode !== sbFooter) sbFooter.appendChild(btn);
    }
    var tb = document.getElementById("theme-btn"), nb = document.getElementById("tone-btn");
    if (tb) document.getElementById("set-theme-val").textContent = tb.textContent.replace("Theme: ", "");
    if (nb) document.getElementById("set-tone-val").textContent = nb.textContent.replace("Tone: ", "");
  }, 300);

  document.getElementById("set-theme-row").onclick = function(){ var tb = document.getElementById("theme-btn"); if (tb) tb.click(); };
  var toneRow = document.getElementById("set-tone-row");
  if (toneRow && toneRow.parentNode && !document.getElementById("set-logout-row")) {
    var loRow = document.createElement("div");
    loRow.id = "set-logout-row";
    loRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:13px 14px;margin-top:14px;background:rgba(255,59,48,0.14);border:1px solid rgba(255,59,48,0.4);border-radius:12px;cursor:pointer;color:#ff453a;font-weight:bold;font-size:14px;";
    loRow.innerHTML = '<span>🚪 Log out</span><span style="font-size:12px;opacity:0.85;">Exit account</span>';
    loRow.onclick = function() {
      if (confirm("Log out of MSGR?")) {
        var orig = document.querySelector(".logout-btn");
        if (orig) orig.click();
        else if (typeof logout === "function") logout();
      }
    };
    toneRow.parentNode.appendChild(loRow);
  }
  document.getElementById("set-tone-row").onclick = function(){ var nb = document.getElementById("tone-btn"); if (nb) nb.click(); };
})();
