(function(){
  var reactMap = {};
  var palette = ["❤️", "😆", "😮", "😢", "👍", "🔥"];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-react-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    .msgr-react-pill {
      background: rgba(30,30,40,0.88); border: 1px solid rgba(255,255,255,0.2);
      color: #fff; border-radius: 12px; padding: 1px 7px; font-size: 12px; cursor: pointer;
    }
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

  var activeTargetKey = "", pickerOpenedAt = 0;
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
    var x = clientX || rect.left;
    var y = clientY || rect.top;
    picker.style.left = Math.min(window.innerWidth - 250, Math.max(12, x - 90)) + "px";
    picker.style.top = Math.max(12, y - 56) + "px";
    picker.style.display = "flex"; pickerOpenedAt = Date.now();
  }

  picker.onclick = function(e) {
    var em = e.target && e.target.dataset && e.target.dataset.em;
    if (em && activeTargetKey) {
      sendToggle(activeTargetKey, em);
      picker.style.display = "none";
    }
  };

  document.addEventListener("click", function(e){
    if (picker.style.display === "flex" && (Date.now() - pickerOpenedAt > 350) && !picker.contains(e.target)) {
      picker.style.display = "none";
    }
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
      socket.emit("get reactions");
    }

    var box = document.getElementById("messages");
    if (!box) return;
    Array.from(box.children).forEach(function(el, idx){
      if (!el.dataset.rKey) {
        var cleanTxt = (el.innerText || "").trim().slice(0, 80);
        if (!cleanTxt && !el.querySelector("img")) return;
        el.dataset.rKey = hashMsg(idx + "_" + cleanTxt);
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
        el.oncontextmenu = function(e) { e.preventDefault(); openPickerAt(el, e.clientX, e.clientY); };
      }

      var rKey = el.dataset.rKey;
      var emObj = reactMap[rKey] || {};
      var sig = JSON.stringify(emObj);
      var bar = el.querySelector(".msgr-react-bar");
      if (bar && bar.dataset.sig === sig) return;
      if (!bar) {
        bar = document.createElement("div");
        bar.className = "msgr-react-bar";
        el.appendChild(bar);
      }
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
