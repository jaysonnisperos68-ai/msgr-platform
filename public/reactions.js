(function(){
  var reactMap = {};
  var palette = ["❤️", "😆", "😮", "😢", "👍", "🔥"];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-react-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
    .msgr-react-pill {
      background: rgba(30,30,40,0.88); border: 1px solid rgba(255,255,255,0.2);
      color: #fff; border-radius: 12px; padding: 1px 7px; font-size: 12px; cursor: pointer;
    }
    .msgr-side-meta {
      position: absolute; top: 50%; transform: translateY(-50%);
      left: calc(100% + 8px); display: inline-flex; align-items: center; gap: 4px;
      font-size: 11px; color: #9ca3af; background: transparent !important;
      white-space: nowrap; pointer-events: auto;
    }
    #messages > *.me .msgr-side-meta, #messages > *.self .msgr-side-meta, #messages > *[style*="flex-end"] .msgr-side-meta {
      left: auto; right: calc(100% + 8px); flex-direction: row-reverse;
    }
    .msgr-dots-btn {
      background: transparent; border: none; color: #9ca3af; cursor: pointer;
      font-size: 14px; padding: 2px 5px; border-radius: 50%; line-height: 1;
    }
    .msgr-dots-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
    #msgr-dots-menu {
      display: none; position: fixed; background: #1e1e26; border: 1px solid #444;
      border-radius: 12px; padding: 6px; z-index: 2147483550; min-width: 120px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.75); font-family: sans-serif;
    }
    #msgr-dots-menu button {
      display: block; width: 100%; background: transparent; border: none; color: #fff;
      text-align: left; padding: 8px 12px; font-size: 13px; border-radius: 8px; cursor: pointer;
    }
    #msgr-dots-menu button:hover { background: rgba(255,255,255,0.12); }
    #msgr-react-picker {
      display: none; position: fixed; background: #1e1e26; border: 1px solid #444;
      border-radius: 24px; padding: 8px 12px; gap: 10px; z-index: 2147483500;
      box-shadow: 0 8px 24px rgba(0,0,0,0.75); font-size: 22px; user-select: none;
    }
    #msgr-react-picker span { cursor: pointer; transition: transform 0.12s; }
    #msgr-react-picker span:hover { transform: scale(1.3); }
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

  var activeTargetKey = "", activeEl = null, pickerOpenedAt = 0;

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "guest";
  }

  function sendToggle(msgKey, emoji) {
    if (!msgKey || !emoji) return;
    if (typeof socket !== "undefined" && socket) {
      socket.emit("toggle reaction", { msgKey: msgKey, emoji: emoji, user: getMe() });
    }
  }

  function openPickerAt(el, clientX, clientY) {
    activeTargetKey = el.dataset.rKey;
    var rect = el.getBoundingClientRect();
    picker.style.left = Math.min(window.innerWidth - 250, Math.max(12, (clientX || rect.left) - 90)) + "px";
    picker.style.top = Math.max(12, (clientY || rect.top) - 56) + "px";
    picker.style.display = "flex";
    pickerOpenedAt = Date.now();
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
    var txt = bodySpan ? bodySpan.textContent : activeEl.innerText.trim();
    dotsMenu.style.display = "none";

    if (act === "edit") {
      var updated = prompt("Edit message:", txt);
      if (updated && updated.trim()) {
        if (bodySpan) bodySpan.textContent = updated.trim() + " (edited)";
        if (typeof socket !== "undefined" && socket) socket.emit("msg action", { msgKey: rKey, type: "edit", text: updated.trim() + " (edited)" });
      }
    } else if (act === "forward") {
      var inp = document.getElementById("msg-input") || document.querySelector("#input-bar input, #chat-form input");
      if (inp) { inp.value = "Fwd: " + txt; inp.focus(); }
    } else if (act === "delete") {
      activeEl.style.display = "none";
      if (typeof socket !== "undefined" && socket) socket.emit("msg action", { msgKey: rKey, type: "delete" });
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
    if (typeof socket !== "undefined" && socket && !socket._reactBound) {
      socket._reactBound = true;
      socket.on("reactions map", function(map){ if (map) reactMap = Object.assign(reactMap, map); });
      socket.on("reaction updated", function(d){ if (d && d.msgKey) reactMap[d.msgKey] = d.emojis || {}; });
      socket.on("msg action sync", function(d){
        if (!d || !d.msgKey) return;
        var target = document.querySelector('[data-r-key="' + d.msgKey + '"]');
        if (!target) return;
        if (d.type === "delete") target.style.display = "none";
        if (d.type === "edit" && d.text) {
          var bs = target.querySelector(".msgr-msg-text");
          if (bs) bs.textContent = d.text;
        }
      });
      socket.emit("get reactions");
    }

    var box = document.getElementById("messages");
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
          e.stopPropagation();
          activeEl = el;
          var r = e.target.getBoundingClientRect();
          dotsMenu.style.left = Math.min(window.innerWidth - 140, Math.max(10, r.left - 80)) + "px";
          dotsMenu.style.top = Math.min(window.innerHeight - 130, r.bottom + 4) + "px";
          dotsMenu.style.display = "block";
        };
        el.style.position = "relative"; el.style.overflow = "visible"; if (el.getBoundingClientRect().left > window.innerWidth * 0.45) { side.style.left = "auto"; side.style.right = "calc(100% + 8px)"; side.style.flexDirection = "row-reverse"; } el.appendChild(side);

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
