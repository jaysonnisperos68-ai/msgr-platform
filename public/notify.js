(function(){
  var unread = 0;
  function playPop() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(function(){ osc.stop(); ctx.close(); }, 160);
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
      var me = localStorage.getItem("msgr_me") || "";
      if (msg && msg.fromUser && msg.fromUser !== me) {
        playPop();
        if (document.hidden) {
          unread++;
          document.title = "(" + unread + ") MSGR";
        }
      }
    });
  }, 500);
})();
