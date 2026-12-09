(function(){
  var reactMap = {};
  var palette = ["❤️", "😆", "😮", "😢", "👍", "🔥"];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-react-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
    .msgr-react-pill { background: rgba(30,30,40,0.88); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 12px; padding: 1px 7px; font-size: 12px; cursor: pointer; }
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
  auditModal.style.padding = "0";
  auditModal.innerHTML = '<div class="msgr-modal-card" style="max-width:100vw;width:100vw;height:100dvh;max-height:100dvh;border-radius:0;border:none;"><div style="padding:14px 16px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:center;"><strong>&#128274; Creator Master Logs (Private)</strong><button id="msgr-audit-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">&#10005;</button></div><div id="msgr-audit-list" style="overflow-y:auto;padding:12px;font-size:13px;"></div></div>';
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
      if (clean && clean.toLowerCase() !== me && clean.toLowerCase().indexOf("global") === -1 && users.indexOf(clean) === -1) users.push(clean);
    });
    if (!users.length) {
      listEl.innerHTML = '<div style="padding:16px;color:#aaa;text-align:center;">No other contacts found.</div>';
    } else {
      users.forEach(function(recipient){
        var row = document.createElement("div");
        row.className = "msgr-fwd-item";
        row.innerHTML = '<span>' + recipient + '</span><span style="background:#0084ff;color:#fff;padding:4px 12px;border-radius:14px;font-size:12px;font-weight:bold;">Send</span>';
        row.onclick = function() {
          if (typeof socket !== "undefined" && socket) socket.emit("chat message", { fromUser: me, to: recipient, text: "Forwarded: " + textToSend });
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
        if (typeof socket !== "undefined" && socket) socket.emit("msg action", { msgKey: rKey, type: "edit", user: getMe(), oldText: oldTxt, newText: cleanNew });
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
