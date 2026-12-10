(function(){
  var stickers = [
    { label: "Love", emoji: "🥰" },
    { label: "Haha", emoji: "😂" },
    { label: "Heart", emoji: "💖" },
    { label: "Fire", emoji: "🔥" },
    { label: "Wow", emoji: "🤩" },
    { label: "Sad", emoji: "🥺" },
    { label: "Angry", emoji: "😤" },
    { label: "Cool", emoji: "😎" },
    { label: "Party", emoji: "🥳" },
    { label: "Ok", emoji: "👌" },
    { label: "Clap", emoji: "👏" },
    { label: "Pray", emoji: "🙏" }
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
    #msgr-stk-tray {
      display: none; position: fixed; bottom: 68px; left: 12px; width: min(340px, calc(100vw - 24px));
      background: #1b1b24; border: 1px solid #383848; border-radius: 16px; padding: 10px;
      z-index: 2147483580; box-shadow: 0 10px 30px rgba(0,0,0,0.8); font-family: sans-serif; color: #fff;
    }
    .msgr-stk-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
    .msgr-stk-tabs button { flex: 1; padding: 6px; border-radius: 8px; border: none; background: #2a2a38; color: #ccc; font-weight: bold; cursor: pointer; font-size: 12px; }
    .msgr-stk-tabs button.active { background: #0084ff; color: #fff; }
    .msgr-stk-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; max-height: 210px; overflow-y: auto; }
    .msgr-stk-item { background: #262633; border: none; border-radius: 12px; padding: 8px 4px; font-size: 30px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; color: #aaa; }
    .msgr-stk-item:hover { background: #333344; transform: scale(1.06); }
    .msgr-stk-item small { font-size: 10px; }
    .msgr-gif-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; max-height: 210px; overflow-y: auto; }
    .msgr-gif-card { border-radius: 10px; overflow: hidden; cursor: pointer; border: 1px solid #333; background: #111; position: relative; }
    .msgr-gif-card img { width: 100%; height: 86px; object-fit: cover; display: block; }
    .msgr-gif-card span { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.65); font-size: 10px; padding: 2px 6px; color: #fff; }
    .msgr-big-sticker { font-size: 46px !important; line-height: 1.15 !important; display: inline-block; padding: 2px 4px; }
  `;
  document.head.appendChild(style);

  var tray = document.createElement("div");
  tray.id = "msgr-stk-tray";
  tray.innerHTML = '<div class="msgr-stk-tabs"><button id="tab-stk" class="active" type="button">Big Stickers</button><button id="tab-gif" type="button">Trending GIFs</button></div><div id="msgr-stk-body"></div>';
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

  function sendStickerOrGif(payload) {
    var me = getMe();
    if (!me || typeof socket === "undefined" || !socket) return;
    var to = getActivePeer();
    socket.emit("chat message", Object.assign({ fromUser: me, to: to }, payload));
    tray.style.display = "none";
  }

  function renderStickers() {
    var body = document.getElementById("msgr-stk-body");
    body.className = "msgr-stk-grid";
    body.innerHTML = stickers.map(function(s){
      return '<button type="button" class="msgr-stk-item" data-em="' + s.emoji + '"><span>' + s.emoji + '</span><small>' + s.label + '</small></button>';
    }).join("");
    body.querySelectorAll(".msgr-stk-item").forEach(function(b){
      b.onclick = function(){ sendStickerOrGif({ text: "[STICKER]" + b.dataset.em }); };
    });
  }

  function renderGifs() {
    var body = document.getElementById("msgr-stk-body");
    body.className = "msgr-gif-grid";
    body.innerHTML = gifs.map(function(g){
      return '<div class="msgr-gif-card" data-url="' + g.url + '"><img src="' + g.url + '" alt="' + g.title + '" /><span>' + g.title + '</span></div>';
    }).join("");
    body.querySelectorAll(".msgr-gif-card").forEach(function(c){
      c.onclick = function(){ sendStickerOrGif({ text: "", image: c.dataset.url }); };
    });
  }

  renderStickers();
  document.getElementById("tab-stk").onclick = function(){ this.classList.add("active"); document.getElementById("tab-gif").classList.remove("active"); renderStickers(); };
  document.getElementById("tab-gif").onclick = function(){ this.classList.add("active"); document.getElementById("tab-stk").classList.remove("active"); renderGifs(); };

  document.addEventListener("click", function(e){
    if (tray.style.display === "block" && !tray.contains(e.target) && e.target.id !== "msgr-stk-open-btn") {
      tray.style.display = "none";
    }
  });

  setInterval(function(){
    var inp = document.querySelector("input[placeholder*='Type'], input[placeholder*='typing'], #input-bar input[type='text']");
    if (inp && inp.parentNode && !document.getElementById("msgr-stk-open-btn")) {
      var btn = document.createElement("button");
      btn.id = "msgr-stk-open-btn";
      btn.type = "button";
      btn.title = "Stickers & GIFs";
      btn.textContent = "😊";
      btn.style.cssText = "background:transparent;border:none;font-size:20px;cursor:pointer;padding:0 6px;flex-shrink:0;";
      btn.onclick = function(e){
        e.stopPropagation();
        tray.style.display = (tray.style.display === "block") ? "none" : "block";
      };
      inp.parentNode.insertBefore(btn, inp);
    }

    var box = document.getElementById("messages");
    if (box) {
      box.querySelectorAll(".msgr-msg-text").forEach(function(sp){
        if (sp.textContent && sp.textContent.indexOf("[STICKER]") === 0) {
          var em = sp.textContent.replace("[STICKER]", "").trim();
          sp.innerHTML = '<span class="msgr-big-sticker">' + em + '</span>';
        }
      });
    }
  }, 350);
})();
