(function(){
  var unread = 0, audioCtx = null;
  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  document.addEventListener("click", unlockAudio);
  document.addEventListener("touchstart", unlockAudio);

  function playPop() {
    try {
      unlockAudio();
      if (!audioCtx) return;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      setTimeout(function(){ osc.stop(); }, 180);
    } catch (e) {}
  }

  document.addEventListener("visibilitychange", function(){
    if (!document.hidden && unread > 0) {
      unread = 0;
      document.title = "MSGR";
    }
  });

  setInterval(function(){
    if (typeof socket === "undefined" || !socket || socket._notifyBound) return;
    socket._notifyBound = true;
    socket.on("chat message", function(msg){
      var sender = (msg && (msg.fromUser || msg.user || "")).trim();
      var me = (typeof currentUser !== "undefined" && currentUser) ? currentUser.trim() : (localStorage.getItem("msgr_me") || "").trim();
      if (sender && sender !== me) {
        playPop();
        if (document.hidden) {
          unread++;
          document.title = "(" + unread + ") MSGR";
        }
      }
    });
  }, 500);
})();
