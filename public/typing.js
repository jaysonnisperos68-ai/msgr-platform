(function(){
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

  var hideTimer = null, stopEmitTimer = null, isSelfTyping = false, dotStep = 0, animTimer = null;

  function resetInputPlaceholder() {
    clearInterval(animTimer);
    animTimer = null;
    var inp = document.getElementById("msg-input") || document.querySelector("#input-bar input[type='text'], #chat-form input[type='text']");
    if (inp) inp.placeholder = inp.dataset.origPlaceholder || "Type a message...";
  }

  setInterval(function(){
    var oldBar = document.getElementById("msgr-typing-bar");
    if (oldBar) oldBar.remove();

    var inp = document.getElementById("msg-input") || document.querySelector("#input-bar input[type='text'], #chat-form input[type='text']");
    if (inp && !inp._typingBound) {
      inp._typingBound = true;
      inp.dataset.origPlaceholder = inp.placeholder || "Type a message...";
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

        var boxInp = document.getElementById("msg-input") || document.querySelector("#input-bar input[type='text'], #chat-form input[type='text']");
        if (!boxInp) return;

        if (d.isTyping) {
          if (!animTimer) {
            dotStep = 1;
            boxInp.placeholder = d.fromUser + " is typing.";
            animTimer = setInterval(function(){
              dotStep = (dotStep % 3) + 1;
              boxInp.placeholder = d.fromUser + " is typing" + ".".repeat(dotStep);
            }, 350);
          }
          clearTimeout(hideTimer);
          hideTimer = setTimeout(resetInputPlaceholder, 2400);
        } else {
          resetInputPlaceholder();
        }
      });
    }
  }, 400);
})();
