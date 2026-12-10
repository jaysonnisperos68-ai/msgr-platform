(function(){
  var reactMap = {};
  var palette = ["❤️", "😆", "😮", "😢", "👍", "🔥"];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-react-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
    .msgr-react-pill { background: rgba(30,30,40,0.88); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 12px; padding: 1px 7px; font-size: 12px; cursor: pointer; }
    #messages > .sent .msgr-side-meta, #messages > .me .msgr-side-meta, #messages > .self .msgr-side-meta { left: auto !important; right: calc(100% + 8px) !important; flex-direction: row-reverse !important; }
    .msgr-side-meta { position: absolute; top: 50%; transform: translateY(-50%); left: calc(100% + 8px); display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #9ca3af; background: transparent !important; white-space: nowrap; pointer-events: auto; }
    .msgr-dots-btn { background: transparent; border: none; color: #9ca3af; cursor: pointer; font-size: 14px; padding: 2px 5px; border-radius: 50%; line-height: 1; }
    .msgr-dots-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
    #msgr-dots-menu { display: none; position: fixed; background: #1e1e26; border: 1px solid #444; border-radius: 12px; padding: 6px; z-index: 2147483550; min-width: 125px; box-shadow: 0 8px 24px rgba(0,0,0,0.75); font-family: sans-serif; }
    #msgr-dots-menu button { display: block; width: 100%; background: transparent; border: none; color: #fff; text-align: left; padding: 8px 12px; font-size: 13px; border-radius: 8px; cursor: pointer; }
    #msgr-dots-menu button:hover { background: rgba(255,255,255,0.12); }
    #msgr-react-picker { display: none; position: fixed; background: #1e1e26; border: 1px solid #444; border-radius: 24px; padding: 8px 12px; gap: 10px; z-index: 2147483500; box-shadow: 0 8px 24px rgba(0,0,0,0.75); font-size: 22px; user-select: none; }
    #msgr-react-picker span { cursor: pointer; transition: transform 0.12s; }
    #msgr-react-picker span:hover { transform: scale(1.3); }
    #msgr-fwd-modal, #msgr-audit-modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.78); z-index: 2147483650; align-items: center; justify-content: center; padding: 16px; font-family: sans-serif; }
    .msgr-modal-card { background: #1c1c24; border: 1px solid #3a3a4a; border-radius: 16px; width: 100%; max-width: 380px; max-height: 75vh; display: flex; flex-direction: column; color: #fff; overflow: hidden; }
    .msgr-fwd-item { display: flex; justify-content: space-between; align-items: center; padding: 11px 14px; border-bottom: 1px solid #2b2b36; cursor: pointer; }
    .msgr-fwd-item:hover { background: #292936; }
    #messages > * { user-select: none; -webkit-user-select: none; }

    #messages { overflow-x: hidden !important; box-sizing: border-box !important; }
    #messages > * { max-width: min(65%, 560px) !important; word-break: break-word !important; overflow-wrap: anywhere !important; box-sizing: border-box !important; }
    @media (max-width: 600px) {
      #messages { padding-left: 10px !important; padding-right: 10px !important; }
      #messages > * { max-width: calc(100vw - 148px) !important; font-size: 14px !important; }
      #messages > .sent, #messages > .me, #messages > .my { margin-left: 88px !important; }
      .msgr-side-meta { font-size: 10px !important; gap: 2px !important; }
    }
    @media (min-width: 601px) and (max-width: 1024px) {
      #messages > * { max-width: min(70%, 480px) !important; }
    }

  `;
  document.head.appendChild(style);

  var picker = document.createElement("div");
  picker.id = "msgr-react-picker";
  picker.innerHTML = palette.map(function(e){ return '<span data-em="' + e + '">' + e + '</span>'; }).join("");
  document.body.appendChild(picker);

  var dotsMenu = document.createElement("div");
  dotsMenu.id = "msgr-dots-menu";
  dotsMenu.innerHTML = '<button data-act="edit">&#9998; Edit</button><button data-act="forward">&#10148; Forward</button><button data-act="delete" style="color:#ff5c5c;">&#128465; Delete</button>';
  document.body.appendChild(dotsMenu);

  var fwdModal = document.createElement("div");
  fwdModal.id = "msgr-fwd-modal";
  fwdModal.innerHTML = '<div class="msgr-modal-card"><div style="padding:14px 16px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:center;"><strong>Forward Message To</strong><button id="msgr-fwd-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">&#10005;</button></div><div id="msgr-fwd-list" style="overflow-y:auto;"></div></div>';
  document.body.appendChild(fwdModal);
  document.getElementById("msgr-fwd-close").onclick = function(){ fwdModal.style.display = "none"; };

  var auditModal = document.createElement("div");
  auditModal.id = "msgr-audit-modal";
  auditModal.innerHTML = '<div class="msgr-modal-card" style="max-width:100vw;width:100vw;height:100dvh;max-height:100dvh;border-radius:0;border:none;"><div style="padding:14px 16px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:center;"><strong>&#128274; Creator Edit History (Private)</strong><button id="msgr-audit-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">&#10005;</button></div><div id="msgr-audit-list" style="overflow-y:auto;padding:12px;font-size:13px;"></div></div>';
  document.body.appendChild(auditModal);
  document.getElementById("msgr-audit-close").onclick = function(){ auditModal.style.display = "none"; };
  var activeTargetKey = "", activeEl = null, pickerOpenedAt = 0;

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "guest";
  }

  function sendToggle(msgKey, emoji) {
    if (!msgKey || !emoji) return;
    if (typeof socket !== "undefined" && socket) socket.emit("toggle reaction", { msgKey: msgKey, emoji: emoji, user: getMe() });
  }

  function openPickerAt(el, clientX, clientY) {
    activeTargetKey = el.dataset.rKey;
    var rect = el.getBoundingClientRect();
    picker.style.left = Math.min(window.innerWidth - 250, Math.max(12, (clientX || rect.left) - 90)) + "px";
    picker.style.top = Math.max(12, (clientY || rect.top) - 56) + "px";
    picker.style.display = "flex";
    pickerOpenedAt = Date.now();
  }

  function openForwardPicker(textToSend) {
    var listEl = document.getElementById("msgr-fwd-list");
    listEl.innerHTML = "";
    var me = getMe();
    var users = [];
    document.querySelectorAll("#user-list li, .user-item").forEach(function(li){
      var clean = (li.dataset.cleanName || li.innerText.split("\n")[0].replace(/\s*(online|offline)$/i, "")).trim();
      if (clean && clean.toLowerCase() !== me && clean.toLowerCase().indexOf("global") === -1 && users.indexOf(clean) === -1) {
        users.push(clean);
      }
    });
    if (!users.length) {
      listEl.innerHTML = '<div style="padding:16px;color:#aaa;text-align:center;">No other contacts found.</div>';
    } else {
      users.forEach(function(recipient){
        var row = document.createElement("div");
        row.className = "msgr-fwd-item";
        row.innerHTML = '<span>' + recipient + '</span><span style="background:#0084ff;color:#fff;padding:4px 12px;border-radius:14px;font-size:12px;font-weight:bold;">Send</span>';
        row.onclick = function() {
          if (typeof socket !== "undefined" && socket) {
            socket.emit("chat message", { fromUser: me, to: recipient, text: "Forwarded: " + textToSend });
          }
          fwdModal.style.display = "none";
        };
        listEl.appendChild(row);
      });
    }
    fwdModal.style.display = "flex";
  }

  picker.onclick = function(e) {
    var em = e.target && e.target.dataset && e.target.dataset.em;
    if (em && activeTargetKey) { sendToggle(activeTargetKey, em); picker.style.display = "none"; }
  };

  dotsMenu.onclick = function(e) {
    var act = e.target && e.target.dataset && e.target.dataset.act;
    if (!act || !activeEl) return;
    var rKey = activeEl.dataset.rKey;
    var bodySpan = activeEl.querySelector(".msgr-msg-text");
    var oldTxt = bodySpan ? bodySpan.textContent : activeEl.innerText.trim();
    dotsMenu.style.display = "none";

    if (act === "edit") {
      var updated = prompt("Edit message:", oldTxt);
      if (updated && updated.trim()) {
        var cleanNew = updated.trim();
        if (bodySpan) bodySpan.textContent = cleanNew;
        if (typeof socket !== "undefined" && socket) {
          socket.emit("msg action", { msgKey: rKey, type: "edit", user: getMe(), oldText: oldTxt, newText: cleanNew });
        }
      }
    } else if (act === "forward") {
      openForwardPicker(oldTxt);
    } else if (act === "delete") {
      activeEl.style.display = "none";
      if (typeof socket !== "undefined" && socket) socket.emit("msg action", { msgKey: rKey, type: "delete", user: getMe(), oldText: oldTxt, newText: "[DELETED MESSAGE]" });
    }
  };

  document.addEventListener("click", function(e){
    if (picker.style.display === "flex" && (Date.now() - pickerOpenedAt > 350) && !picker.contains(e.target)) picker.style.display = "none";
    if (dotsMenu.style.display === "block" && !dotsMenu.contains(e.target) && !e.target.classList.contains("msgr-dots-btn")) dotsMenu.style.display = "none";
  });

  function hashMsg(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "m_" + Math.abs(h);
  }

  setInterval(function(){
    var me = getMe();
    if (me === "allan" || me === "jayson") {
      var setBody = document.querySelector("#settings-screen .set-body");
      if (setBody && !document.getElementById("creator-audit-btn")) {
        var cBtn = document.createElement("button");
        cBtn.id = "creator-audit-btn";
        cBtn.className = "set-card";
        cBtn.style.borderColor = "#a855f7";
        cBtn.innerHTML = '<div><div style="font-weight:bold;color:#d8b4fe;">&#128274; Creator Master Logs (All Convos & Edits)</div><div style="font-size:12px;color:#aaa;margin-top:2px;">View all app conversations, edits, and deleted messages</div></div><strong style="color:#d8b4fe;">Open</strong>';
        cBtn.onclick = function() {
          var al = document.getElementById("msgr-audit-list");
          al.innerHTML = '<div style="padding:18px 10px;text-align:center;">' +
            '<div style="font-size:28px;margin-bottom:8px;">&#128274;</div>' +
            '<div style="font-weight:bold;margin-bottom:4px;">Enter Creator Security PIN</div>' +
            '<div style="font-size:12px;color:#aaa;margin-bottom:14px;">Protected master logs (Creator only)</div>' +
            '<input id="creator-pin-inp" type="password" inputmode="numeric" placeholder="••••" style="width:160px;text-align:center;letter-spacing:6px;font-size:18px;padding:10px;border-radius:10px;border:1px solid #555;background:#121218;color:#fff;outline:none;" />' +
            '<div id="creator-pin-err" style="color:#ff5c5c;font-size:12px;margin-top:8px;min-height:16px;"></div>' +
            '<button id="creator-pin-submit" style="margin-top:10px;background:#a855f7;border:none;color:#fff;padding:9px 22px;border-radius:10px;font-weight:bold;cursor:pointer;">Unlock</button>' +
          '</div>';
          auditModal.style.display = "flex";
          setTimeout(function(){
            var inp = document.getElementById("creator-pin-inp");
            var sub = document.getElementById("creator-pin-submit");
            if (inp) {
              inp.focus();
              inp.onkeydown = function(ev){ if (ev.key === "Enter") sub.click(); };
            }
            if (sub) sub.onclick = function(){
              var val = (inp.value || "").trim();
              if (!val) return;
              if (typeof socket !== "undefined" && socket) socket.emit("get edit logs", { user: me, pin: val });
            };
          }, 50);
        };
        setBody.appendChild(cBtn);
      }
    }

    if (typeof socket !== "undefined" && socket && !socket._reactBound) {
      socket._reactBound = true;
      socket.on("reactions map", function(map){ if (map) reactMap = Object.assign(reactMap, map); });
      socket.on("reaction updated", function(d){ if (d && d.msgKey) reactMap[d.msgKey] = d.emojis || {}; });
      socket.on("edit logs denied", function(){
        var err = document.getElementById("creator-pin-err");
        if (err) err.textContent = "Incorrect PIN. Access denied.";
      });
      socket.on("edit logs list", function(payload){
        var al = document.getElementById("msgr-audit-list");
        if (!al) return;
        var logs = Array.isArray(payload) ? payload : (payload.logs || []);
        var msgs = (payload && payload.allMsgs) || [];
        var html = '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
          '<button id="tab-all-convos" style="flex:1;padding:8px;border-radius:8px;border:none;background:#0084ff;color:#fff;font-weight:bold;cursor:pointer;">All Convos (' + msgs.length + ')</button>' +
          '<button id="tab-edit-del" style="flex:1;padding:8px;border-radius:8px;border:none;background:#2a2a38;color:#fff;font-weight:bold;cursor:pointer;">Edits/Deletes (' + logs.length + ')</button>' +
        '</div><div id="audit-tab-content"></div>';
        al.innerHTML = html;

        function renderConvos() {
          var box = document.getElementById("audit-tab-content");
          if (!msgs.length) { box.innerHTML = '<div style="color:#aaa;">No messages found.</div>'; return; }
          box.innerHTML = msgs.map(function(m){
            var target = m.to ? (' &rarr; <strong>' + m.to + '</strong>') : ' &rarr; <strong>Global</strong>';
            var body = m.image ? ' ' + (m.text || '') : (m.text || '');
            return '<div style="background:#23232f;padding:9px 11px;border-radius:10px;margin-bottom:7px;border-left:3px solid #0084ff;">' +
              '<div style="font-size:11px;color:#93c5fd;"><strong>' + (m.fromUser || 'user') + '</strong>' + target + ' &bull; ' + new Date(m.createdAt).toLocaleString() + '</div>' +
              '<div style="color:#fff;margin-top:3px;word-break:break-word;">' + body + '</div></div>';
          }).join("");
        }

        function renderEdits() {
          var box = document.getElementById("audit-tab-content");
          if (!logs.length) { box.innerHTML = '<div style="color:#aaa;">No edits or deletes recorded yet.</div>'; return; }
          box.innerHTML = logs.map(function(l){
            return '<div style="background:#262632;padding:10px;border-radius:10px;margin-bottom:8px;border-left:3px solid #a855f7;">' +
              '<div style="font-size:11px;color:#d8b4fe;font-weight:bold;">' + (l.user || 'user') + ' &bull; ' + new Date(l.createdAt).toLocaleString() + '</div>' +
              '<div style="color:#fca5a5;margin-top:4px;">Original: ' + (l.oldText || '') + '</div>' +
              '<div style="color:#86efac;margin-top:2px;">Updated: ' + (l.newText || '') + '</div></div>';
          }).join("");
        }

        renderConvos();
        document.getElementById("tab-all-convos").onclick = function(){
          this.style.background = "#0084ff";
          document.getElementById("tab-edit-del").style.background = "#2a2a38";
          renderConvos();
        };
        document.getElementById("tab-edit-del").onclick = function(){
          this.style.background = "#a855f7";
          document.getElementById("tab-all-convos").style.background = "#2a2a38";
          renderEdits();
        };
      });
      socket.on("msg action sync", function(d){
        if (!d || !d.msgKey) return;
        var target = document.querySelector('[data-r-key="' + d.msgKey + '"]');
        if (!target) return;
        if (d.type === "delete") target.style.display = "none";
        if (d.type === "edit" && d.newText) {
          var bs = target.querySelector(".msgr-msg-text");
          if (bs) bs.textContent = d.newText;
        }
      });
      socket.emit("get reactions");
    }

    
    var hdr = document.getElementById("chat-header");
    var tEl = document.getElementById("chat-title");
    var box = document.getElementById("messages");
    if (hdr && tEl && box) {
      var isGlobHeader = tEl.innerText.toLowerCase().indexOf("global") !== -1;
      var barEl = document.getElementById("msgr-global-banner");
      if (isGlobHeader) {
        if (!barEl) {
          barEl = document.createElement("div");
          barEl.id = "msgr-global-banner";
          barEl.style.cssText = "display:none !important;width:100%;padding:8px 14px;background:rgba(24,24,32,0.92);border-bottom:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;gap:8px;font-weight:bold;font-size:15px;color:#fff;box-sizing:border-box;flex-shrink:0;";
          barEl.innerHTML = '<span id="msgr-globe-ico" style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;transition:all 0.25s;">&#127760;</span><span>Global Room</span>';
          box.parentNode.insertBefore(barEl, box);
        }
        barEl.style.display = "flex";
        var statusTxt = (hdr.innerText || "") + " " + (document.body.innerText.slice(0, 600) || "");
        var onMatch = statusTxt.match(/(\d+)\s*online/i);
        var onlineCount = onMatch ? parseInt(onMatch[1], 10) : 0;
        var gIco = document.getElementById("msgr-globe-ico");
        if (gIco) {
          if (onlineCount >= 2) {
            gIco.style.filter = "hue-rotate(255deg) saturate(2.4) brightness(1.15)";
            gIco.style.boxShadow = "0 0 10px rgba(34, 197, 94, 0.85)";
            gIco.style.background = "rgba(34, 197, 94, 0.22)";
          } else {
            gIco.style.filter = "grayscale(1)";
            gIco.style.boxShadow = "none";
            gIco.style.background = "transparent";
          }
        }
        tEl.style.display = "none";
      } else {
        if (barEl) barEl.style.display = "none";
        tEl.style.display = "flex";
        tEl.style.position = "";
        tEl.style.top = "";
        tEl.style.left = "";
        tEl.style.transform = "";
        tEl.style.justifyContent = "";
        tEl.style.textAlign = "";
        tEl.style.pointerEvents = "";
        tEl.style.zIndex = "";
      }
    }
    if (!box) return;
    Array.from(box.children).forEach(function(el, idx){
      if (!el.dataset.rKey) {
        var rawFull = (el.innerText || "").trim();
        if (!rawFull && !el.querySelector("img")) return;
        var timeMatch = rawFull.match(/(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i);
        var timeStr = timeMatch ? timeMatch[1] : "";
        var cleanBody = rawFull.replace(/(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i, "").replace(/•\s*Unsend/i, "").trim();
        el.dataset.rKey = hashMsg(idx + "_" + cleanBody.slice(0, 60));

        if (!el.querySelector("img") && cleanBody) {
          el.innerHTML = '<span class="msgr-msg-text"></span>';
          el.querySelector(".msgr-msg-text").textContent = cleanBody;
        }

        var side = document.createElement("span");
        side.className = "msgr-side-meta";
        side.innerHTML = (timeStr ? '<span>' + timeStr + '</span>' : '') + '<button type="button" class="msgr-dots-btn" title="More">&#8942;</button>';
        side.querySelector(".msgr-dots-btn").onclick = function(e) {
          var csBg2 = window.getComputedStyle(el).backgroundColor || ""; var csBg2 = window.getComputedStyle(el).backgroundColor || ""; var isMine = (csBg2.indexOf("0, 132, 255") !== -1 || csBg2.indexOf("0, 123, 255") !== -1 || el.className.indexOf("my") !== -1 || el.className.indexOf("sent") !== -1 || el.className.indexOf("me") !== -1 || window.getComputedStyle(el).marginLeft === "auto" || window.getComputedStyle(el).alignSelf === "flex-end");
          dotsMenu.querySelector('[data-act="edit"]').style.display = isMine ? "block" : "none";
          dotsMenu.querySelector('[data-act="delete"]').style.display = isMine ? "block" : "none";
          e.stopPropagation();
          activeEl = el;
          var r = e.target.getBoundingClientRect();
          dotsMenu.style.left = Math.min(window.innerWidth - 140, Math.max(10, r.left - 80)) + "px";
          dotsMenu.style.top = Math.min(window.innerHeight - 130, r.bottom + 4) + "px";
          dotsMenu.style.display = "block";
        };
        el.style.position = "relative";
        el.style.overflow = "visible";
        if (el.getBoundingClientRect().left > window.innerWidth * 0.45) {
          side.style.left = "auto";
          side.style.right = "calc(100% + 8px)"; el.style.marginLeft = "88px"; el.style.marginLeft = "86px";
          side.style.flexDirection = "row-reverse";
        }
        var bgCheck = window.getComputedStyle(el).backgroundColor || "";
        var isBlueSent = (bgCheck.indexOf("0, 132, 255") !== -1 || bgCheck.indexOf("0, 123, 255") !== -1 || el.style.marginLeft === "auto" || window.getComputedStyle(el).alignSelf === "flex-end");
        if (isBlueSent) {
          side.style.left = "auto";
          side.style.right = "calc(100% + 8px)";
          side.style.flexDirection = "row-reverse";
          el.style.marginLeft = "88px";
          el.style.maxWidth = "calc(100vw - 148px)";
        }
        el.appendChild(side);

        el.ondblclick = function() { sendToggle(el.dataset.rKey, "❤️"); };
        var pressTimer = null;
        var startPress = function(ev) {
          var pt = ev.touches ? ev.touches[0] : ev;
          var cx = pt.clientX, cy = pt.clientY;
          pressTimer = setTimeout(function(){ openPickerAt(el, cx, cy); }, 450);
        };
        var cancelPress = function() { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } };
        el.addEventListener("touchstart", startPress, { passive: true });
        el.addEventListener("touchend", cancelPress);
        el.addEventListener("touchmove", cancelPress);
        el.addEventListener("mousedown", startPress);
        el.addEventListener("mouseup", cancelPress);
        el.addEventListener("mouseleave", cancelPress);
      }

      var rKey = el.dataset.rKey;
      var emObj = reactMap[rKey] || {};
      var sig = JSON.stringify(emObj);
      var bar = el.querySelector(".msgr-react-bar");
      if (bar && bar.dataset.sig === sig) return;
      if (!bar) { bar = document.createElement("div"); bar.className = "msgr-react-bar"; el.appendChild(bar); }
      bar.dataset.sig = sig;
      bar.innerHTML = "";
      Object.keys(emObj).forEach(function(em){
        var count = Array.isArray(emObj[em]) ? emObj[em].length : 0;
        if (!count) return;
        var pill = document.createElement("button");
        pill.type = "button";
        pill.className = "msgr-react-pill";
        pill.textContent = em + " " + count;
        pill.onclick = function(e){ e.stopPropagation(); sendToggle(rKey, em); };
        bar.appendChild(pill);
      });
});
}, 350);
})();
