(function(){
  var emojis = ["😆","❤️","😂","😭","😅","🥰","🥺","🔥","👍","👏","🙏","😎","🥳","😮","😢","😤","👌","💯","✨","🎉"];
  var stickers = [
    { label: "Love", emoji: "🥰" }, { label: "Haha", emoji: "😂" }, { label: "Heart", emoji: "💖" }, { label: "Fire", emoji: "🔥" },
    { label: "Wow", emoji: "🤩" }, { label: "Sad", emoji: "🥺" }, { label: "Party", emoji: "🥳" }, { label: "Cool", emoji: "😎" },
    { label: "Ok", emoji: "👌" }, { label: "Clap", emoji: "👏" }, { label: "Pray", emoji: "🙏" }, { label: "100", emoji: "💯" }
  ];
  var gifs = [
    { title: "Kilig / Love", url: "https://giphy.com" },
    { title: "Tawa / Haha", url: "https://giphy.com" },
    { title: "Apir / Yes!", url: "https://giphy.com" },
    { title: "Gulat / OMG", url: "https://giphy.com" },
    { title: "Miss You / Hug", url: "https://giphy.com" },
    { title: "Good Night", url: "https://giphy.com" }
  ];

  var style = document.createElement("style");
  style.textContent = `
    .msgr-inp-wrap { position: relative !important; flex: 1 !important; display: flex !important; align-items: center !important; min-width: 0 !important; }
    .msgr-inp-wrap input { width: 100% !important; padding-left: 38px !important; padding-right: 68px !important; box-sizing: border-box !important; }
    .msgr-in-btn { position: absolute !important; top: 50% !important; transform: translateY(-50%) !important; background: transparent !important; border: none !important; cursor: pointer !important; padding: 4px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; z-index: 6 !important; }
    #msgr-plus-in-btn { left: 8px !important; color: #9ca3af !important; }
    #msgr-plus-in-btn:hover { color: #ffffff !important; }
    #msgr-mic-btn { right: 36px !important; color: #9ca3af !important; }
    #msgr-mic-btn.recording { color: #ef4444 !important; transform: translateY(-50%) scale(1.2) !important; }
    #msgr-stk-open-btn { right: 8px !important; color: #3b82f6 !important; }
    #msgr-stk-tray { display: none; position: fixed; bottom: 64px; left: 10px; right: 10px; max-width: 420px; margin: 0 auto; background: #181820; border: 1px solid #323242; border-radius: 18px; padding: 12px; z-index: 2147483580; box-shadow: 0 -6px 28px rgba(0,0,0,0.85); font-family: sans-serif; color: #fff; }
    .msgr-stk-tabs { display: flex; gap: 6px; margin-bottom: 10px; background: #23232e; padding: 4px; border-radius: 12px; }
    .msgr-stk-tabs button { flex: 1; padding: 6px; border-radius: 9px; border: none; background: transparent; color: #aaa; font-weight: bold; cursor: pointer; font-size: 12px; }
    .msgr-stk-tabs button.active { background: #0084ff; color: #fff; }
    .msgr-em-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; max-height: 190px; overflow-y: auto; text-align: center; }
    .msgr-em-btn { background: transparent; border: none; font-size: 26px; padding: 6px; border-radius: 10px; cursor: pointer; }
    .msgr-em-btn:hover { background: #292936; }
    .msgr-stk-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; max-height: 190px; overflow-y: auto; }
    .msgr-stk-item { background: #242430; border: none; border-radius: 12px; padding: 8px 4px; font-size: 30px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; color: #aaa; }
    .msgr-stk-item small { font-size: 10px; }
    .msgr-gif-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; max-height: 190px; overflow-y: auto; }
    .msgr-gif-card { border-radius: 10px; overflow: hidden; cursor: pointer; border: 1px solid #333; background: #111; position: relative; }
    .msgr-gif-card img { width: 100%; height: 84px; object-fit: cover; display: block; }
    .msgr-gif-card span { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.65); font-size: 10px; padding: 2px 6px; color: #fff; }
    .msgr-big-sticker { font-size: 46px !important; line-height: 1.15 !important; display: inline-block; padding: 2px 4px; }
  `;
  document.head.appendChild(style);
  var tray = document.createElement("div");
  tray.id = "msgr-stk-tray";
  tray.innerHTML = '<div class="msgr-stk-tabs"><button id="tab-em" class="active" type="button">Emojis</button><button id="tab-stk" type="button">Stickers</button><button id="tab-gif" type="button">GIF</button></div><div id="msgr-stk-body"></div>';
  document.body.appendChild(tray);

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
  function getInput() {
    return document.querySelector("input[placeholder*='Type'], input[placeholder*='typing'], input[placeholder*='Message'], #input-bar input[type='text']");
  }
  function sendPayload(payload) {
    var me = getMe();
    if (!me || typeof socket === "undefined" || !socket) return;
    socket.emit("chat message", Object.assign({ fromUser: me, to: getActivePeer() }, payload));
    tray.style.display = "none";
  }

  var mediaRec = null, audioChunks = [], isRec = false;
  function toggleVoiceRec(micBtn) {
    if (!isRec) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { alert("Voice recording is not supported on this browser."); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
        audioChunks = [];
        mediaRec = new MediaRecorder(stream);
        mediaRec.ondataavailable = function(e){ if (e.data && e.data.size > 0) audioChunks.push(e.data); };
        mediaRec.onstop = function(){
          stream.getTracks().forEach(function(t){ t.stop(); });
          var blob = new Blob(audioChunks, { type: "audio/webm" });
          var reader = new FileReader();
          reader.onloadend = function(){ if (reader.result) sendPayload({ text: "Voice Message", image: reader.result }); };
          reader.readAsDataURL(blob);
        };
        mediaRec.start();
        isRec = true;
        micBtn.classList.add("recording");
      }).catch(function(){ alert("Please allow microphone access."); });
    } else if (mediaRec) {
      mediaRec.stop();
      isRec = false;
      micBtn.classList.remove("recording");
    }
  }

  function setTab(id) {
    ["tab-em", "tab-stk", "tab-gif"].forEach(function(t){
      var el = document.getElementById(t);
      if (el) el.classList.toggle("active", t === id);
    });
  }
  function renderEmojis() {
    setTab("tab-em");
    var body = document.getElementById("msgr-stk-body");
    body.className = "msgr-em-grid";
    body.innerHTML = emojis.map(function(e){ return '<button type="button" class="msgr-em-btn">' + e + '</button>'; }).join("");
    body.querySelectorAll(".msgr-em-btn").forEach(function(b){
      b.onclick = function(){ var inp = getInput(); if (inp) { inp.value += b.textContent; inp.focus(); } };
    });
  }
  function renderStickers() {
    setTab("tab-stk");
    var body = document.getElementById("msgr-stk-body");
    body.className = "msgr-stk-grid";
    body.innerHTML = stickers.map(function(s){
      return '<button type="button" class="msgr-stk-item" data-em="' + s.emoji + '"><span>' + s.emoji + '</span><small>' + s.label + '</small></button>';
    }).join("");
    body.querySelectorAll(".msgr-stk-item").forEach(function(b){
      b.onclick = function(){ sendPayload({ text: "[STICKER]" + b.dataset.em }); };
    });
  }
  function renderGifs() {
    setTab("tab-gif");
    var body = document.getElementById("msgr-stk-body");
    body.className = "msgr-gif-grid";
    body.innerHTML = gifs.map(function(g){
      return '<div class="msgr-gif-card" data-url="' + g.url + '"><img src="' + g.url + '" alt="' + g.title + '" /><span>' + g.title + '</span></div>';
    }).join("");
    body.querySelectorAll(".msgr-gif-card").forEach(function(c){
      c.onclick = function(){ sendPayload({ text: "", image: c.dataset.url }); };
    });
  }
  renderEmojis();
  document.getElementById("tab-em").onclick = renderEmojis;
  document.getElementById("tab-stk").onclick = renderStickers;
  document.getElementById("tab-gif").onclick = renderGifs;

  document.addEventListener("click", function(e){
    if (tray.style.display === "block" && !tray.contains(e.target) && !e.target.closest("#msgr-stk-open-btn")) {
      tray.style.display = "none";
    }
  });

  var plusSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
  var micSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  var smileSvg = '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-3.5 7.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM12 18c-2.67 0-4.96-1.64-5.92-4h11.84c-.96 2.36-3.25 4-5.92 4z"/></svg>';

  setInterval(function(){
    var bar = document.getElementById("input-bar") || document.getElementById("chat-form");
    if (bar) {
      Array.from(bar.children).forEach(function(ch){
        if (!ch.classList.contains("msgr-inp-wrap") && ch.tagName !== "INPUT" && (ch.textContent || "").trim() !== "➤" && (ch.textContent || "").toLowerCase().indexOf("send") === -1 && !ch.querySelector("svg")) {
          ch.style.display = "none";
        }
      });
    }

    var inp = getInput();
    if (inp && !inp.parentNode.classList.contains("msgr-inp-wrap")) {
      var wrap = document.createElement("div");
      wrap.className = "msgr-inp-wrap";
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);

      var plusBtn = document.createElement("button");
      plusBtn.id = "msgr-plus-in-btn";
      plusBtn.className = "msgr-in-btn";
      plusBtn.type = "button";
      plusBtn.title = "Attach Photo";
      plusBtn.innerHTML = plusSvg;
      plusBtn.onclick = function(e){
        e.stopPropagation();
        var fileInp = document.querySelector("#input-bar input[type='file'], #chat-form input[type='file'], input[type='file'][accept*='image']");
        if (fileInp) fileInp.click();
      };
      wrap.appendChild(plusBtn);

      var micBtn = document.createElement("button");
      micBtn.id = "msgr-mic-btn";
      micBtn.className = "msgr-in-btn";
      micBtn.type = "button";
      micBtn.title = "Voice Message";
      micBtn.innerHTML = micSvg;
      micBtn.onclick = function(e){ e.stopPropagation(); toggleVoiceRec(micBtn); };
      wrap.appendChild(micBtn);

      var smBtn = document.createElement("button");
      smBtn.id = "msgr-stk-open-btn";
      smBtn.className = "msgr-in-btn";
      smBtn.type = "button";
      smBtn.title = "Emojis, Stickers & GIFs";
      smBtn.innerHTML = smileSvg;
      smBtn.onclick = function(e){
        e.stopPropagation();
        tray.style.display = (tray.style.display === "block") ? "none" : "block";
      };
      wrap.appendChild(smBtn);
    }

    var box = document.getElementById("messages");
    if (box) {
      box.querySelectorAll(".msgr-msg-text").forEach(function(sp){
        if (sp.textContent && sp.textContent.indexOf("[STICKER]") === 0) {
          var em = sp.textContent.replace("[STICKER]", "").trim();
          sp.innerHTML = '<span class="msgr-big-sticker">' + em + '</span>';
        }
      });
      box.querySelectorAll("img").forEach(function(im){
        if (im.src && im.src.indexOf("data:audio/") === 0) {
          var aud = document.createElement("audio");
          aud.controls = true;
          aud.src = im.src;
          aud.style.cssText = "max-width:210px;height:36px;display:block;margin-top:4px;";
          im.replaceWith(aud);
        }
      });
    }
  }, 350);
})();
