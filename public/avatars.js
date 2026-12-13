(function(){
  var avatarMap = {};

  var viewer = document.createElement("div");
  viewer.id = "msgr-avatar-viewer";
  viewer.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:2147483600;flex-direction:column;align-items:center;justify-content:center;padding:20px;";
  viewer.innerHTML = '<div style="position:absolute;top:16px;right:18px;"><button id="msgr-av-close" style="background:#2a2a2a;border:1px solid #555;color:#fff;padding:8px 16px;border-radius:20px;font-weight:bold;cursor:pointer;font-size:14px;">&#10005; Close</button></div><img id="msgr-av-full" src="" style="width:auto;height:auto;max-width:min(88vw, 76vh);max-height:min(88vw, 76vh);border-radius:20px;box-shadow:0 12px 36px rgba(0,0,0,0.85);object-fit:contain;image-rendering:auto;" /><div id="msgr-av-cap" style="color:#fff;font-size:18px;font-weight:bold;margin-top:14px;font-family:sans-serif;"></div>';
  document.body.appendChild(viewer);
  viewer.onclick = function(e){ if (e.target === viewer || e.target.id === "msgr-av-close") viewer.style.display = "none"; };
  window.msgrOpenAvatar = function(displayName, picUrl) {
    if (!picUrl) return;
    document.getElementById("msgr-av-full").src = picUrl;
    document.getElementById("msgr-av-cap").textContent = displayName;
    viewer.style.display = "flex";
  };

  var palettes = [
    "linear-gradient(135deg,#0084ff,#00c6ff)",
    "linear-gradient(135deg,#ec4899,#f43f5e)",
    "linear-gradient(135deg,#8b5cf6,#6366f1)",
    "linear-gradient(135deg,#10b981,#059669)",
    "linear-gradient(135deg,#f59e0b,#ea580c)",
    "linear-gradient(135deg,#14b8a6,#0284c7)"
  ];

  function colorFor(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
    return palettes[Math.abs(h) % palettes.length];
  }

  function detectMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) {
      localStorage.setItem("msgr_me", currentUser.trim().toLowerCase());
      return currentUser.trim().toLowerCase();
    }
    var myEl = document.getElementById("my-username") || document.getElementById("current-user");
    if (myEl && myEl.textContent.trim()) {
      var u = myEl.textContent.trim().toLowerCase();
      localStorage.setItem("msgr_me", u);
      return u;
    }
    var authInp = document.querySelector("#auth-screen input[type='text'], #login-username, input[placeholder*='Username' i]");
    if (authInp && authInp.value.trim()) {
      var v = authInp.value.trim().toLowerCase();
      localStorage.setItem("msgr_me", v);
      return v;
    }
    return "";
  }

  document.addEventListener("input", function(e){
    var t = e.target;
    if (t && t.tagName === "INPUT" && t.type === "text" && t.closest("#auth-screen, #login-screen, form")) {
      if (t.value.trim()) localStorage.setItem("msgr_me", t.value.trim().toLowerCase());
    }
  });

  window.msgrRenderOneLetterAvatar = function(name, size) {
    var clean = (name || "?").trim();
    var key = clean.toLowerCase();
    var pic = avatarMap[key];
    var s = size || 28;
    var span = document.createElement("span");
    span.className = "msgr-chat-av";
    span.title = clean;
    if (pic) {
      span.style.cssText = "display:inline-block;width:" + s + "px;height:" + s + "px;border-radius:50%;background:url('" + pic + "') center/cover no-repeat;flex-shrink:0;border:1.5px solid rgba(255,255,255,0.25);cursor:pointer;";
      span.onclick = function(e){ e.stopPropagation(); if (window.msgrOpenAvatar) window.msgrOpenAvatar(clean, pic); };
    } else {
      span.textContent = clean.charAt(0).toUpperCase();
      span.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:" + s + "px;height:" + s + "px;border-radius:50%;background:" + colorFor(key) + ";color:#fff;font-weight:bold;font-size:" + Math.floor(s * 0.46) + "px;flex-shrink:0;text-transform:uppercase;";
    }
    return span;
  };
  window.msgrUploadAvatar = function(dataUrl) {
    var me = detectMe();
    if (!me) {
      var ask = prompt("Confirm your username to save profile picture:");
      if (ask && ask.trim()) {
        me = ask.trim().toLowerCase();
        localStorage.setItem("msgr_me", me);
      }
    }
    if (!me) return;
    avatarMap[me] = dataUrl;
    if (typeof socket !== "undefined" && socket) {
      socket.emit("set avatar", { username: me, dataUrl: dataUrl });
    }
  };

  function makeBadge(name, size) {
    var clean = (name || "?").trim();
    var key = clean.toLowerCase();
    var pic = avatarMap[key];
    var span = document.createElement("span");
    span.className = "msgr-avatar-badge";
    span.dataset.forUser = key;
    span.dataset.hasPic = pic ? "1" : "0";
    if (pic) {
      span.style.cssText = "display:inline-block;width:" + size + "px;height:" + size + "px;border-radius:50%;background:url('" + pic + "') center/cover no-repeat;margin-right:9px;flex-shrink:0;border:1.5px solid rgba(255,255,255,0.3);box-shadow:0 2px 6px rgba(0,0,0,0.35);cursor:pointer;"; span.title = "View full photo"; span.onclick = function(e){ e.stopPropagation(); window.msgrOpenAvatar(clean, pic); };
    } else {
      span.textContent = clean.slice(0, 2).toUpperCase();
      span.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:" + size + "px;height:" + size + "px;border-radius:50%;background:" + colorFor(key) + ";color:#fff;font-weight:bold;font-size:" + Math.floor(size * 0.42) + "px;margin-right:9px;flex-shrink:0;text-transform:uppercase;box-shadow:0 2px 6px rgba(0,0,0,0.35);";
    }
    return span;
  }

  function extractCleanName(el) {
    if (el.dataset.cleanName) return el.dataset.cleanName;
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".msgr-avatar-badge").forEach(function(b){ b.remove(); });
    var raw = clone.innerText.split("\n")[0].replace(/\s*(online|offline)$/i, "").trim();
    if (raw) el.dataset.cleanName = raw;
    return raw;
  }

  setInterval(function(){
    detectMe();
    if (typeof socket !== "undefined" && socket && !socket._avBound) {
      socket._avBound = true;
      socket.on("avatars map", function(map){ if (map) avatarMap = Object.assign(avatarMap, map); });
      socket.on("avatar updated", function(d){ if (d && d.username && d.dataUrl) avatarMap[d.username.toLowerCase()] = d.dataUrl; });
      socket.emit("get avatars");
    }

    var items = document.querySelectorAll("#user-list li, .user-item");
    items.forEach(function(el){
      var raw = extractCleanName(el);
      if (!raw) return;
      var key = raw.toLowerCase();
      var hasPic = avatarMap[key] ? "1" : "0";
      var old = el.querySelector(".msgr-avatar-badge");
      if (old && old.dataset.forUser === key && old.dataset.hasPic === hasPic) return;
      if (old) old.remove();
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.insertBefore(makeBadge(raw, 32), el.firstChild);
    });

    var title = document.getElementById("chat-title");
    if (title) {
      var cloneT = title.cloneNode(true);
      cloneT.querySelectorAll(".msgr-avatar-badge").forEach(function(b){ b.remove(); });
      var name = cloneT.innerText.split("\n")[0].replace(/\s*(online|offline)$/i, "").trim();
      var key = name.toLowerCase();
      var hasPic = avatarMap[key] ? "1" : "0";
      var existing = title.querySelector(".msgr-avatar-badge");
      if (name && (!existing || existing.dataset.forUser !== key || existing.dataset.hasPic !== hasPic)) {
        if (existing) existing.remove();
        title.style.display = "flex";
        title.style.alignItems = "center";
        title.insertBefore(makeBadge(name, 34), title.firstChild);
      }
    }
  }, 350);
})();

;(function(){
  const st = document.createElement("style");
  st.textContent = `
    .msgr-out-row { display: flex !important; align-items: flex-end !important; gap: 8px !important; }
    .msgr-letter-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #0084ff, #00c6ff); color: #ffffff !important; font-family: system-ui, -apple-system, sans-serif; font-weight: 700; font-size: 14px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; text-transform: uppercase; user-select: none; box-shadow: 0 2px 6px rgba(0,0,0,0.4); }
  `;
  document.head.appendChild(st);

  function formatGlobalInitialsOnly() {
    const titleRaw = (document.getElementById("chat-title")?.textContent || "").trim().toLowerCase();
    const isGlobal = (typeof currentChat !== "undefined" && currentChat === "global") || titleRaw.includes("global");
    if (!isGlobal) return;

    const me = ((typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "").toLowerCase();
    document.querySelectorAll("#messages .msg").forEach(el => {
      const isMe = el.classList.contains("me") || el.classList.contains("sent") || (me && el.textContent.trim().toLowerCase().startsWith(me + " "));
      if (isMe) return;
      if (el.querySelector("img")) return;

      const bubble = el.querySelector(".bubble, .msg-text") || el;
      let sender = el.dataset.detectedSender || "";

      const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, null);
      let tNode;
      while ((tNode = walker.nextNode())) {
        const val = tNode.nodeValue || "";
        if (!val.trim()) continue;
        const m = val.match(/^\s*([A-Za-z0-9_]{2,20})\s*:?\s+([\s\S]+)$/);
        if (m) {
          sender = m[1];
          tNode.nodeValue = m[2];
        }
        break;
      }

      if (sender) el.dataset.detectedSender = sender;
      if (!sender) return;
      const initial = sender.charAt(0).toUpperCase();

      let av = el.querySelector(":scope > .msgr-letter-avatar");
      if (!av) {
        el.classList.add("msgr-out-row");
        av = document.createElement("div");
        av.className = "msgr-letter-avatar";
        el.insertBefore(av, el.firstChild);
      }
      if (av.textContent !== initial) av.textContent = initial;
    });
  }

  formatGlobalInitialsOnly();
  setInterval(formatGlobalInitialsOnly, 800);
})();
