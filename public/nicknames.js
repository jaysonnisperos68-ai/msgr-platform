(function(){
  var nickMap = {};

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }

  function openNickModal() {
    var existing = document.getElementById("msgr-nick-modal");
    if (existing) existing.remove();

    var me = getMe();
    var peers = [];
    document.querySelectorAll("#user-list li, .user-item").forEach(function(li){
      var raw = (li.dataset.cleanName || li.innerText.split("\n")[0].replace(/\s*(online|offline)$/i, "")).trim();
      if (raw && raw.toLowerCase() !== me && raw.toLowerCase().indexOf("global") === -1 && peers.indexOf(raw) === -1) {
        peers.push(raw);
      }
    });

    var modal = document.createElement("div");
    modal.id = "msgr-nick-modal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:2147483650;display:flex;align-items:center;justify-content:center;padding:16px;font-family:sans-serif;";
    var rowsHtml = peers.length ? peers.map(function(p){
      var k = p.toLowerCase();
      var cur = nickMap[k] || "";
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #2b2b36;"><div><div style="font-weight:bold;color:#fff;">' + p + '</div><div style="font-size:12px;color:#93c5fd;">' + (cur ? 'Nickname: ' + cur : 'No nickname set') + '</div></div><button type="button" class="nick-edit-row-btn" data-peer="' + p + '" style="background:#0084ff;border:none;color:#fff;padding:6px 12px;border-radius:10px;font-size:12px;font-weight:bold;cursor:pointer;">&#9998; Edit</button></div>';
    }).join("") : '<div style="padding:18px;color:#aaa;text-align:center;">No contacts available yet.</div>';

    modal.innerHTML = '<div style="background:#1c1c24;border:1px solid #3a3a4a;border-radius:16px;width:100%;max-width:380px;max-height:75vh;display:flex;flex-direction:column;overflow:hidden;"><div style="padding:14px 16px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:center;color:#fff;"><strong>&#9998; Chat Nicknames</strong><button id="msgr-nick-close" type="button" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">&#10005;</button></div><div style="overflow-y:auto;">' + rowsHtml + '</div></div>';
    document.body.appendChild(modal);

    document.getElementById("msgr-nick-close").onclick = function(){ modal.remove(); };
    modal.onclick = function(e){ if (e.target === modal) modal.remove(); };

    modal.querySelectorAll(".nick-edit-row-btn").forEach(function(btn){
      btn.onclick = function(){
        var peer = btn.dataset.peer;
        var key = peer.toLowerCase();
        var cur = nickMap[key] || "";
        var next = prompt("Set nickname for " + peer + " (leave blank to remove):", cur);
        if (next === null) return;
        var cleanNext = next.trim();
        if (cleanNext) nickMap[key] = cleanNext;
        else delete nickMap[key];
        if (typeof socket !== "undefined" && socket && me) {
          socket.emit("set nickname", { owner: me, target: key, nickname: cleanNext });
        }
        openNickModal();
      };
    });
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
      socket.emit("get avatars");
    }

    var setBody = document.querySelector("#settings-screen .set-body");
    if (setBody && !document.getElementById("msgr-nick-settings-btn")) {
      var sBtn = document.createElement("button");
      sBtn.id = "msgr-nick-settings-btn";
      sBtn.type = "button";
      sBtn.className = "set-card";
      sBtn.innerHTML = '<div><div style="font-weight:bold;">&#9998; Chat Nicknames</div><div style="font-size:12px;color:#aaa;margin-top:2px;">Set custom nicknames for your contacts</div></div><strong style="color:#60a5fa;">Edit</strong>';
      sBtn.onclick = openNickModal;
      setBody.appendChild(sBtn);
    }

    var tEl = document.getElementById("chat-title");
    if (!tEl) return;

    var rawHeader = tEl.innerText.split(/\r?\n/)[0].trim();
    if (!rawHeader || rawHeader.toLowerCase().indexOf("global") !== -1) {
      var oldExt = document.getElementById("msgr-nick-ext");
      if (oldExt) oldExt.remove();
      return;
    }

    var origPeer = rawHeader.replace(/\s*(online|offline).*$/i, "").trim();
    if (!origPeer) return;
    var customNick = nickMap[origPeer.toLowerCase()] || "";

    var ext = document.getElementById("msgr-nick-ext");
    if (customNick) {
      if (!ext) {
        ext = document.createElement("span");
        ext.id = "msgr-nick-ext";
        ext.style.cssText = "font-size:13px;color:#93c5fd;font-weight:600;margin-left:6px;vertical-align:middle;";
        tEl.insertAdjacentElement("afterend", ext);
      }
      ext.textContent = "(" + customNick + ")";
    } else if (ext) {
      ext.remove();
    }
  }, 500);
})();
