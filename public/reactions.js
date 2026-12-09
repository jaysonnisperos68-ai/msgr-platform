(function(){
  var reactMap = {};
  var palette = ["❤️", "😆", "😮", "😢", "👍", "🔥"];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-react-trigger {
      display: inline-flex; align-items: center; justify-content: center;
      background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15);
      color: #ccc; border-radius: 12px; padding: 1px 6px; font-size: 11px;
      cursor: pointer; margin-left: 6px; vertical-align: middle;
    }
    .msgr-react-trigger:hover { background: rgba(255,255,255,0.2); color: #fff; }
    .msgr-react-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    .msgr-react-pill {
      background: rgba(30,30,40,0.88); border: 1px solid rgba(255,255,255,0.2);
      color: #fff; border-radius: 12px; padding: 1px 7px; font-size: 12px; cursor: pointer;
    }
    #msgr-react-picker {
      display: none; position: fixed; background: #1e1e26; border: 1px solid #444;
      border-radius: 24px; padding: 6px 10px; gap: 8px; z-index: 2147483500;
      box-shadow: 0 8px 24px rgba(0,0,0,0.65); font-size: 20px;
    }
    #msgr-react-picker span { cursor: pointer; transition: transform 0.12s; }
    #msgr-react-picker span:hover { transform: scale(1.3); }
  `;
  document.head.appendChild(style);

  var picker = document.createElement("div");
  picker.id = "msgr-react-picker";
  picker.innerHTML = palette.map(function(e){ return '<span data-em="' + e + '">' + e + '</span>'; }).join("");
  document.body.appendChild(picker);

  var activeTargetKey = "";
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

  picker.onclick = function(e) {
    var em = e.target && e.target.dataset && e.target.dataset.em;
    if (em && activeTargetKey) {
      sendToggle(activeTargetKey, em);
      picker.style.display = "none";
    }
  };

  document.addEventListener("click", function(e){
    if (picker.style.display === "flex" && !picker.contains(e.target) && !e.target.classList.contains("msgr-react-trigger")) {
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
      }
      var rKey = el.dataset.rKey;
      if (!el.querySelector(".msgr-react-trigger")) {
        var trig = document.createElement("button");
        trig.className = "msgr-react-trigger";
        trig.type = "button";
        trig.textContent = "😊+";
        trig.onclick = function(e) {
          e.stopPropagation();
          activeTargetKey = rKey;
          var rect = trig.getBoundingClientRect();
          picker.style.left = Math.min(window.innerWidth - 230, Math.max(10, rect.left - 60)) + "px";
          picker.style.top = Math.max(10, rect.top - 48) + "px";
          picker.style.display = "flex";
        };
        el.appendChild(trig);
      }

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
