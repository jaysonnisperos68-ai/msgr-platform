(function(){
  var themes = ["Dark", "Ocean Blue", "Midnight Purple"];
  var themeCache = {};
  var lastPairKey = "";
  var activePrompt = "";
  var particles = [];

  var styleTag = document.createElement("style");
  styleTag.id = "msgr-custom-theme";
  document.head.appendChild(styleTag);

  var canvas = document.createElement("canvas");
  canvas.id = "ai-theme-canvas";
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none;";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function translateTagalog(text) {
    var dict = {
      "paputok": "colorful fireworks", "kuwitis": "fireworks", "puso": "floating glowing hearts",
      "pag-ibig": "romantic love hearts", "pagmamahal": "love hearts", "lumulutang": "floating",
      "ulan": "rain", "umuulan": "raining", "niyebe": "falling snow", "pasko": "christmas snow lights",
      "bituin": "twinkling stars", "mga bituin": "starry night sky", "buwan": "glowing full moon",
      "kalawakan": "galaxy outer space", "gabi": "dark night sky", "dapithapon": "golden sunset",
      "paglubog ng araw": "sunset", "dagat": "ocean beach waves", "dalampasigan": "tropical beach",
      "bundok": "majestic mountains", "gubat": "enchanted forest", "bulaklak": "blooming flowers",
      "rosas": "red and pink roses", "apoy": "glowing fire embers", "ulap": "dreamy clouds",
      "bahaghari": "rainbow sky", "lungsod": "neon city night", "kape": "cozy aesthetic coffee shop",
      "pusa": "cute cat", "aso": "cute puppy", "na may": "with", "at": "and", "sa": "in"
    };
    var out = " " + text.toLowerCase() + " ";
    Object.keys(dict).sort(function(a, b){ return b.length - a.length; }).forEach(function(k){
      out = out.split(" " + k + " ").join(" " + dict[k] + " ");
    });
    return out.trim();
  }

  function getMe() {
    var u = (typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || localStorage.getItem("msgr_me") || "";
    return String(u).replace(/[^a-z0-9_]/gi, "").trim().toLowerCase();
  }

  function getPairKey() {
    var chatVar = (typeof currentChat !== "undefined" && currentChat) ? String(currentChat).trim().toLowerCase() : "";
    if (chatVar === "global") return "global";
    var peer = chatVar;
    if (!peer) {
      var el = document.getElementById("chat-title");
      if (!el) return "global";
      peer = el.innerText.split("\n")[0].replace(/[^a-z0-9_ ]/gi, "").trim().toLowerCase();
    }
    if (!peer || peer.indexOf("global") !== -1) return "global";
    var me = getMe();
    if (!me) return "chat_" + peer.replace(/[^a-z0-9_]/g, "_");
    return [me, peer].sort().join("__");
  }

  function hashPrompt(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  function spawnFirework() {
    var cx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
    var cy = Math.random() * canvas.height * 0.45 + canvas.height * 0.1;
    var hue = Math.floor(Math.random() * 360);
    for (var i = 0; i < 28; i++) {
      var ang = (Math.PI * 2 * i) / 28, spd = 1.5 + Math.random() * 2.8;
      particles.push({ kind: "spark", x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, decay: 0.016, color: "hsl(" + hue + ",95%,65%)" });
    }
  }

  function drawHeart(x, y, size, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.globalAlpha = alpha; ctx.fillStyle = "#ff4d8d";
    ctx.beginPath(); ctx.moveTo(0, 0.3);
    ctx.bezierCurveTo(0, -0.3, -1, -0.3, -1, 0.3); ctx.bezierCurveTo(-1, 0.9, 0, 1.3, 0, 1.7);
    ctx.bezierCurveTo(0, 1.3, 1, 0.9, 1, 0.3); ctx.bezierCurveTo(1, -0.3, 0, -0.3, 0, 0.3);
    ctx.fill(); ctx.restore();
  }
  var tick = 0;
  function animate() {
    requestAnimationFrame(animate);
    if (canvas.style.display === "none") return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    tick++;
    var p = translateTagalog(activePrompt);
    if ((p.includes("firework") || p.includes("spark")) && tick % 45 === 0) spawnFirework();
    if ((p.includes("heart") || p.includes("love")) && tick % 18 === 0) {
      particles.push({ kind: "heart", x: Math.random() * canvas.width, y: canvas.height + 20, vy: -(0.9 + Math.random() * 1.1), vx: (Math.random() - 0.5) * 0.6, size: 7 + Math.random() * 6, life: 1, decay: 0.004 });
    }
    if ((p.includes("snow") || p.includes("winter")) && tick % 6 === 0) {
      particles.push({ kind: "snow", x: Math.random() * canvas.width, y: -10, vy: 0.9 + Math.random() * 1.2, vx: (Math.random() - 0.5) * 0.5, size: 2 + Math.random() * 3, life: 1, decay: 0.002 });
    }
    if ((p.includes("sakura") || p.includes("petal") || p.includes("flower") || p.includes("rose")) && tick % 10 === 0) {
      particles.push({ kind: "sakura", x: Math.random() * canvas.width, y: -10, vy: 1 + Math.random() * 1.1, vx: 0.6 + Math.random() * 0.7, size: 5 + Math.random() * 4, life: 1, decay: 0.0025 });
    }
    if (p.includes("rain") && tick % 2 === 0) {
      particles.push({ kind: "rain", x: Math.random() * canvas.width, y: -15, vy: 7 + Math.random() * 4, vx: -1, life: 1, decay: 0.015 });
    }
    if ((p.includes("star") || p.includes("galaxy") || p.includes("space") || p.includes("moon")) && tick % 14 === 0) {
      particles.push({ kind: "star", x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: 1.5 + Math.random() * 2, life: 1, decay: 0.01 });
    }

    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i]; pt.life -= pt.decay;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      if (pt.kind === "spark") { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.04; ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
      else if (pt.kind === "heart") { pt.x += pt.vx; pt.y += pt.vy; drawHeart(pt.x, pt.y, pt.size, pt.life * 0.85); }
      else if (pt.kind === "snow") { pt.x += pt.vx; pt.y += pt.vy; ctx.globalAlpha = pt.life * 0.75; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); }
      else if (pt.kind === "sakura") { pt.x += pt.vx; pt.y += pt.vy; ctx.globalAlpha = pt.life * 0.8; ctx.fillStyle = "#ff9ec7"; ctx.beginPath(); ctx.ellipse(pt.x, pt.y, pt.size, pt.size * 0.5, 0.5, 0, Math.PI * 2); ctx.fill(); }
      else if (pt.kind === "rain") { pt.x += pt.vx; pt.y += pt.vy; ctx.globalAlpha = pt.life * 0.45; ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x - 2, pt.y + 12); ctx.stroke(); }
      else if (pt.kind === "star") { ctx.globalAlpha = Math.sin(pt.life * Math.PI) * 0.85; ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  animate();

  function buildAiCss(prompt) {
    var englishPrompt = translateTagalog(prompt);
    var seed = hashPrompt(englishPrompt) % 99999;
    var encoded = encodeURIComponent(englishPrompt + ", aesthetic dark atmospheric chat wallpaper, digital art, high quality, no text");
    var imgUrl = "https://pollinations.ai" + encoded + "?width=1080&height=1920&seed=" + seed + "&nologo=true";
    var h1 = seed % 360;
    return `
      #main-chat, #messages { background: linear-gradient(rgba(10,10,16,0.52), rgba(10,10,16,0.62)), url("${imgUrl}") center/cover no-repeat fixed !important; color: #ffffff !important; }
      #messages > * { position: relative; z-index: 2; }
      #chat-header, #input-bar, #chat-form { background: hsla(${h1}, 45%, 12%, 0.86) !important; border-color: hsla(${h1}, 60%, 40%, 0.4) !important; backdrop-filter: blur(8px); position: relative; z-index: 3; }
      #msg-input, #input-bar input { background: rgba(20, 20, 30, 0.85) !important; color: #ffffff !important; border-color: hsla(${h1}, 65%, 50%, 0.45) !important; }
    `;
  }

  function applyTheme(name) {
    if (!name || name === "Dark") { activePrompt = ""; particles = []; canvas.style.display = "none"; styleTag.textContent = ""; }
    else if (name === "Ocean Blue") { activePrompt = ""; particles = []; canvas.style.display = "none"; styleTag.textContent = "#main-chat,#messages{background:#071928!important;color:#e6f4ff!important;}#chat-header,#input-bar,#chat-form{background:#0b253a!important;border-color:#163d5c!important;}#msg-input,#input-bar input{background:#10324d!important;color:#fff!important;border-color:#1c4c73!important;}"; }
    else if (name === "Midnight Purple") { activePrompt = ""; particles = []; canvas.style.display = "none"; styleTag.textContent = "#main-chat,#messages{background:#130924!important;color:#f3e8ff!important;}#chat-header,#input-bar,#chat-form{background:#1e0f38!important;border-color:#361d63!important;}#msg-input,#input-bar input{background:#29154d!important;color:#fff!important;border-color:#482782!important;}"; }
    else if (name.indexOf("AI: ") === 0) { activePrompt = name.slice(4); particles = []; canvas.style.display = "block"; styleTag.textContent = buildAiCss(activePrompt); }
  }

  window.msgrSetCustomTheme = function(themeName) {
    var activePk = getPairKey();
    themeCache[activePk] = themeName;
    applyTheme(themeName);
    if (typeof socket !== "undefined" && socket) socket.emit("set chat theme", { pairKey: activePk, theme: themeName });
  };

  setInterval(function(){
    if (typeof socket !== "undefined" && socket && !socket._themeBound) {
      socket._themeBound = true;
      socket.on("chat theme updated", function(d){
        if (!d || !d.pairKey) return;
        themeCache[d.pairKey] = d.theme || "Dark";
        if (d.pairKey === getPairKey()) {
          applyTheme(themeCache[d.pairKey]);
          var b = document.getElementById("theme-btn");
          if (b) b.textContent = "Theme: " + themeCache[d.pairKey];
        }
      });
    }
    var pk = getPairKey(), curTheme = themeCache[pk] || "Dark";
    if (pk !== lastPairKey) {
      lastPairKey = pk;
      applyTheme(curTheme);
      if (typeof socket !== "undefined" && socket) socket.emit("get chat theme", { pairKey: pk });
    }
    var h = document.getElementById("chat-header");
    if (!h) return;
    var btn = document.getElementById("theme-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "theme-btn";
      btn.onclick = function() {
        var activePk = getPairKey(), cur = themeCache[activePk] || "Dark";
        var next = themes[(themes.indexOf(cur) + 1) % themes.length];
        window.msgrSetCustomTheme(next);
        btn.textContent = "Theme: " + next;
      };
      h.appendChild(btn);
    }
    btn.textContent = "Theme: " + curTheme;
  }, 300);
})();

;(function(){
  const st = document.createElement("style");
  st.textContent = `
    #msgr-convo-set-btn { margin-left: 8px; width: 34px; height: 34px; border-radius: 50%; border: 1px solid #3a3a4a; background: #22222c; color: #fff; font-size: 15px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    #msgr-convo-set-btn:hover, #msgr-convo-set-btn:active { background: #0084ff; border-color: #0084ff; }
    #msgr-convo-modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.78); z-index: 2147483645; align-items: center; justify-content: center; padding: 16px; }
    #msgr-convo-modal.open { display: flex !important; }
    .msgr-convo-card { background: #1c1c26; border: 1px solid #333; border-radius: 16px; width: 100%; max-width: 340px; padding: 18px; color: #fff; display: flex; flex-direction: column; gap: 12px; }
    .msgr-preset-row { display: flex; gap: 6px; flex-wrap: wrap; }
    .msgr-preset-btn { flex: 1; padding: 9px 10px; border-radius: 10px; border: 1px solid #3a3a4a; background: #262632; color: #eee; font-size: 12px; font-weight: 600; cursor: pointer; }
    .msgr-preset-btn:hover { border-color: #0084ff; color: #4da6ff; }
  `;
  document.head.appendChild(st);

  const modal = document.createElement("div");
  modal.id = "msgr-convo-modal";
  modal.innerHTML = `
    <div class="msgr-convo-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 id="msgr-convo-modal-title" style="margin:0;font-size:16px;color:#4da6ff;">Conversation Theme</h3>
        <button type="button" id="msgr-convo-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">✕</button>
      </div>
      <div style="font-size:12px;color:#aaa;">Preset Themes (para sa convo lang na ito):</div>
      <div class="msgr-preset-row">
        <button type="button" class="msgr-preset-btn" data-th="Dark">Dark</button>
        <button type="button" class="msgr-preset-btn" data-th="Ocean Blue">Ocean Blue</button>
        <button type="button" class="msgr-preset-btn" data-th="Midnight Purple">Midnight Purple</button>
      </div>
      <div style="font-size:12px;color:#aaa;">AI Theme Effect (hal. puso, ulan, bituin, sakura):</div>
      <div style="display:flex;gap:8px;">
        <input type="text" id="msgr-convo-ai-inp" placeholder="Type theme prompt..." style="flex:1;padding:9px 11px;border-radius:10px;border:1px solid #3a3a4a;background:#262632;color:#fff;font-size:13px;outline:none;" />
        <button type="button" id="msgr-convo-ai-apply" style="padding:0 14px;border-radius:10px;border:none;background:#0084ff;color:#fff;font-weight:bold;cursor:pointer;">Apply</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("msgr-convo-close").onclick = () => modal.classList.remove("open");
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("open"); };

  modal.querySelectorAll(".msgr-preset-btn").forEach(b => {
    b.onclick = () => {
      if (typeof window.msgrSetCustomTheme === "function") window.msgrSetCustomTheme(b.dataset.th);
      modal.classList.remove("open");
    };
  });

  document.getElementById("msgr-convo-ai-apply").onclick = () => {
    const val = document.getElementById("msgr-convo-ai-inp").value.trim();
    if (!val) return;
    if (typeof window.msgrSetCustomTheme === "function") window.msgrSetCustomTheme("AI: " + val);
    modal.classList.remove("open");
  };

  function mountConvoGear() {
    const hdr = document.getElementById("chat-header");
    if (!hdr || document.getElementById("msgr-convo-set-btn")) return;
    const oldBtn = document.getElementById("theme-btn");
    if (oldBtn) oldBtn.style.display = "none";

    const btn = document.createElement("button");
    btn.id = "msgr-convo-set-btn";
    btn.type = "button";
    btn.title = "Conversation Settings & Theme";
    btn.textContent = "🎨";
    btn.onclick = () => {
      const title = (document.getElementById("chat-title")?.textContent || "Chat").split("\n")[0].trim();
      document.getElementById("msgr-convo-modal-title").textContent = title + " — Theme";
      document.getElementById("msgr-convo-ai-inp").value = "";
      modal.classList.add("open");
    };
    hdr.appendChild(btn);
  }

  mountConvoGear();
  setInterval(mountConvoGear, 1000);
})();
