(function(){
  var style = document.createElement("style");
  style.textContent = `
    #msgr-typing-bar {
      display: none; align-items: center; gap: 6px; padding: 4px 14px;
      font-size: 12px; color: #a1a1aa; font-family: sans-serif;
      background: transparent; flex-shrink: 0;
    }
    .msgr-dots { display: inline-flex; gap: 3px; align-items: center; }
    .msgr-dots i {
      width: 5px; height: 5px; border-radius: 50%; background: #a1a1aa;
      display: inline-block; animation: msgrBounce 1.2s infinite ease-in-out;
    }
    .msgr-dots i:nth-child(2) { animation-delay: 0.2s; }
    .msgr-dots i:nth-child(3) { animation-delay: 0.4s; }
    @keyframes msgrBounce {
      0%, 80%, 100% { transform: translateY(0); opacity: 0.45; }
      40% { transform: translateY(-4px); opacity: 1; }
    }
  `;
  document.head.appendChild(style);

  var bar = document.createElement("div");
  bar.id = "msgr-typing-bar";
  bar.innerHTML = '<span id="msgr-typing-txt"></span><span class="msgr-dots"><i></i><i></i><i></i></span>';

  function getMe() {
    var saved = (localStorage.getItem("msgr_me") || "").trim().toLowerCase();
    if (saved) return saved;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser.trim().toLowerCase();
    return "";
  }

  function getActivePeer() {
    var tEl = document.getElementById("chat-title");
    if (!tEl) return "";
    var name = tEl.innerText.split(/\r?\n/)[0].replace(/\s*(online|offline).*$/i, "").trim().toLowerCase();
    return (name.indexOf("global") !== -1) ? "" : name;
  }

  var hideTimer = null, stopEmitTimer = null, isSelfTyping = false;

  setInterval(function(){
    var inpBar = document.getElementById("input-bar") || document.getElementById("chat-form");
    if (inpBar && !document.getElementById("msgr-typing-bar")) {
      inpBar.parentNode.insertBefore(bar, inpBar);
    }

    var inp = document.getElementById("msg-input") || (inpBar && inpBar.querySelector("input[type='text'], input:not([type='file'])"));
    if (inp && !inp._typingBound) {
      inp._typingBound = true;
      inp.addEventListener("input", function(){
        var me = getMe();
        if (!me || typeof socket === "undefined" || !socket) return;
        var peer = getActivePeer();
        if (!isSelfTyping) {
          isSelfTyping = true;
          socket.emit("typing", { fromUser: me, to: peer });
        }
        clearTimeout(stopEmitTimer);
        stopEmitTimer = setTimeout(function(){
          isSelfTyping = false;
          socket.emit("stop typing", { fromUser: me, to: peer });
        }, 1800);
      });
      inp.addEventListener("keydown", function(e){
        if (e.key === "Enter") {
          clearTimeout(stopEmitTimer);
          isSelfTyping = false;
          var me = getMe();
          if (me && typeof socket !== "undefined" && socket) {
            socket.emit("stop typing", { fromUser: me, to: getActivePeer() });
          }
        }
      });
    }

    if (typeof socket !== "undefined" && socket && !socket._typingListenerBound) {
      socket._typingListenerBound = true;
      socket.on("user typing", function(d){
        if (!d || !d.fromUser) return;
        var me = getMe();
        var sender = d.fromUser.trim().toLowerCase();
        if (!sender || sender === me) return;

        var activePeer = getActivePeer();
        var targetTo = (d.to || "").trim().toLowerCase();

        var matchesRoom = (!activePeer && !targetTo) || (activePeer && targetTo === me && sender === activePeer);
        if (!matchesRoom) return;

        if (d.isTyping) {
          document.getElementById("msgr-typing-txt").textContent = d.fromUser + " is typing";
          bar.style.display = "flex";
          clearTimeout(hideTimer);
          hideTimer = setTimeout(function(){ bar.style.display = "none"; }, 2500);
        } else {
          bar.style.display = "none";
        }
      });
    }
  }, 400);
})();
