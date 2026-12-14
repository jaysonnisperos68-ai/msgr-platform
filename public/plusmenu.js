(function(){
  var style = document.createElement("style");
  style.textContent = `
    #msgr-plus-drawer {
      display: none; position: fixed; bottom: 64px; left: 10px; right: 10px; max-width: 420px; margin: 0 auto;
      background: #141418; border: 1px solid #2c2c38; border-radius: 20px; padding: 18px 14px;
      z-index: 2147483590; box-shadow: 0 -8px 30px rgba(0,0,0,0.88); font-family: sans-serif;
    }
    .msgr-plus-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px 10px; text-align: center; }
    .msgr-p-item { background: none; border: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 7px; color: #e5e7eb; padding: 0; }
    .msgr-p-pill { width: 58px; height: 42px; border-radius: 22px; background: #26262e; display: flex; align-items: center; justify-content: center; transition: transform 0.12s, background 0.15s; }
    .msgr-p-item:hover .msgr-p-pill { background: #32323d; transform: scale(1.06); }
    .msgr-p-item span { font-size: 11px; color: #d1d5db; font-weight: 500; }
    #msgr-plus-in-btn.open { color: #3b82f6 !important; }
  `;
  document.head.appendChild(style);

  var drawer = document.createElement("div");
  drawer.id = "msgr-plus-drawer";
  drawer.innerHTML = `
    <div class="msgr-plus-grid">
      <button type="button" class="msgr-p-item" data-act="gallery"><div class="msgr-p-pill" style="color:#3b82f6;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg></div><span>Gallery</span></button>
      <button type="button" class="msgr-p-item" data-act="camera"><div class="msgr-p-pill" style="color:#ffffff;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M9 3L7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/></svg></div><span>Camera</span></button>
      <button type="button" class="msgr-p-item" data-act="location"><div class="msgr-p-pill" style="color:#3b82f6;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21 3L3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z"/></svg></div><span>Location</span></button>
      <button type="button" class="msgr-p-item" data-act="files"><div class="msgr-p-pill" style="color:#a855f7;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></div><span>Files</span></button>
      <button type="button" class="msgr-p-item" data-act="games"><div class="msgr-p-pill" style="color:#38bdf8;"><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M21 6H3a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm4-3a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg></div><span>Games</span></button>
      <button type="button" class="msgr-p-item" data-act="ai"><div class="msgr-p-pill" style="color:#ffffff;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5zM18 8l-1-2-2-1 2-1 1-2 1 2 2 1-2 1-1 2z"/></svg></div><span>AI Images</span></button>
      <button type="button" class="msgr-p-item" data-act="saved"><div class="msgr-p-pill" style="color:#ffffff;"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg></div><span>Saved</span></button>
    </div>
  `;
  document.body.appendChild(drawer);
  var plusSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  var closeSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }
  function getActivePeer() {
    var tEl = document.getElementById("chat-title");
    if (!tEl) return "";
    var raw = tEl.innerText.split(/\r?\n/)[0].replace(/\s*(online|offline).*$/i, "").trim();
    return (raw.toLowerCase().indexOf("global") !== -1) ? "" : raw;
  }
  function sendQuickMsg(text, image) {
    var me = getMe();
    if (!me || typeof socket === "undefined" || !socket) return;
    socket.emit("chat message", { fromUser: me, to: getActivePeer(), text: text || "", image: image || "" });
  }
  function closeDrawer() {
    drawer.style.display = "none";
    var btn = document.getElementById("msgr-plus-in-btn");
    if (btn) { btn.classList.remove("open"); btn.innerHTML = plusSvg; }
  }

  drawer.querySelectorAll(".msgr-p-item").forEach(function(btn){
    btn.onclick = function(e){
      e.stopPropagation();
      var act = btn.dataset.act;
      closeDrawer();
      if (act === "gallery") {
        var f = document.querySelector("#input-bar input[type='file'], #chat-form input[type='file'], input[type='file'][accept*='image']");
        if (f) f.click();
      } else if (act === "camera") {
        var cam = document.createElement("input");
        cam.type = "file"; cam.accept = "image/*"; cam.capture = "environment";
        cam.onchange = function(){
          if (!cam.files || !cam.files[0]) return;
          var r = new FileReader();
          r.onload = function(){ if (r.result) sendQuickMsg("", r.result); };
          r.readAsDataURL(cam.files[0]);
        };
        cam.click();
      } else if (act === "location") { var me = getMe(); if (!me || typeof socket === "undefined" || !socket) return; function sendExact(lat, lon, acc) { fetch("https://nominatim.openstreetmap.org/reverse?format=json&lat=" + lat + "&lon=" + lon).then(function(r){ return r.json(); }).then(function(g){ var addr = (g && g.display_name) ? g.display_name.split(",").slice(0, 3).join(",").trim() : "GPS Pin"; var tag = acc ? addr + " (±" + Math.round(acc) + "m)" : addr; sendQuickMsg("📍 " + tag + ": https://www.google.com/maps?q=" + lat + "," + lon); }).catch(function(){ sendQuickMsg("📍 GPS Pin (±" + Math.round(acc || 0) + "m): https://www.google.com/maps?q=" + lat + "," + lon); }); } if (navigator.geolocation) { navigator.geolocation.getCurrentPosition(function(pos){ sendExact(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy); }, function(){ socket.emit("send location", { fromUser: me, to: getActivePeer() }); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }); } else { socket.emit("send location", { fromUser: me, to: getActivePeer() }); } } else if (act === "files") {
        var fi = document.createElement("input");
        fi.type = "file";
        fi.onchange = function(){
          if (!fi.files || !fi.files[0]) return;
          var file = fi.files[0];
          if (file.type.indexOf("image/") === 0) {
            var r = new FileReader();
            r.onload = function(){ sendQuickMsg("", r.result); };
            r.readAsDataURL(file);
          } else {
            sendQuickMsg("📎 File: " + file.name + " (" + Math.ceil(file.size / 1024) + " KB)");
          }
        };
        fi.click();
      } else if (act === "games") {
        var picks = ["Rock", "Paper", "Scissors"];
        var roll = picks[Math.floor(Math.random() * 3)];
        var dice = Math.floor(Math.random() * 6) + 1;
        sendQuickMsg("🎮 Mini-Game: Rolled 🎲 " + dice + " & threw " + roll + "!");
      } else if (act === "ai") {
        var promptTxt = prompt("Describe an AI image to generate:");
        if (promptTxt && promptTxt.trim()) {
          var aiUrl = "https://pollinations.ai" + encodeURIComponent(promptTxt.trim()) + "?width=512&height=512&nologo=true";
          sendQuickMsg("✨ AI Image: " + promptTxt.trim(), aiUrl);
        }
      } else if (act === "saved") {
        var note = prompt("Quick Saved Note / Message to send:");
        if (note && note.trim()) sendQuickMsg("🔖 " + note.trim());
      }
    };
  });
  document.addEventListener("click", function(e){
    if (drawer.style.display === "block" && !drawer.contains(e.target) && !e.target.closest("#msgr-plus-in-btn")) {
      closeDrawer();
    }
  });

  setInterval(function(){
    var btn = document.getElementById("msgr-plus-in-btn");
    if (btn && !btn._drawerBound) {
      btn._drawerBound = true;
      btn.onclick = function(e){
        e.stopPropagation();
        var stk = document.getElementById("msgr-stk-tray");
        if (stk) stk.style.display = "none";
        if (drawer.style.display === "block") {
          closeDrawer();
        } else {
          drawer.style.display = "block";
          btn.classList.add("open");
          btn.innerHTML = closeSvg;
        }
      };
    }
  }, 300);
})();
setInterval(()=>{document.querySelectorAll("#messages .msgr-msg-text").forEach(e=>{let m=e.textContent.match(/([^:]+):\s*https?:\/\/[^0-9\s]+([-\d.]+),([-\d.]+)/);if(m&&!e.dataset.mapped){e.dataset.mapped=1;let bbl=e.parentElement;if(bbl){bbl.style.background=`rgba(255,255,255,0.08)`;bbl.style.border=`1px solid rgba(255,255,255,0.18)`;}let la=+m[2],lo=+m[3],b=(lo-.012)+","+(la-.008)+","+(lo+.012)+","+(la+.008);e.innerHTML="<div style=\"font-weight:bold;margin-bottom:6px;\">"+m[1]+"</div><iframe src=\"https://www.openstreetmap.org/export/embed.html?bbox="+b+"&layer=mapnik&marker="+la+","+lo+"\" style=\"width:230px;height:145px;border:0;border-radius:10px;display:block;pointer-events:none;\"></iframe><a href=\"https://www.google.com/maps?q="+la+","+lo+"\" target=\"_blank\" style=\"display:inline-block;margin-top:6px;color:#fff;background:rgba(0,0,0,0.28);padding:4px 10px;border-radius:8px;font-size:11px;text-decoration:none;\">Open Direct Map</a>";}},500);})();