(function(){
  var unread = 0, audioCtx = null;
  var tones = ["Chime", "Pop", "Bell", "Mute"];
  var currentTone = localStorage.getItem("msgr_tone") || "Chime";

  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  document.addEventListener("click", unlockAudio);
  document.addEventListener("touchstart", unlockAudio);

  function note(freq, offset, dur, type) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + offset);
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime + offset);
    gain.gain.linearRampToValueAtTime(0.22, audioCtx.currentTime + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + offset + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + offset);
    osc.stop(audioCtx.currentTime + offset + dur + 0.02);
  }

  function playSelectedTone() {
    if (currentTone === "Mute") return;
    try {
      unlockAudio();
      if (!audioCtx) return;
      if (currentTone === "Chime") {
        note(987.77, 0, 0.14, "sine");
        note(1318.51, 0.11, 0.22, "sine");
      } else if (currentTone === "Pop") {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(980, audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        setTimeout(function(){ osc.stop(); }, 180);
      } else if (currentTone === "Bell") {
        note(1567.98, 0, 0.35, "triangle");
      }
    } catch (e) {}
  }

  setInterval(function(){
    var h = document.getElementById("chat-header");
    if (!h || document.getElementById("tone-btn")) return;
    var btn = document.createElement("button");
    btn.id = "tone-btn";
    btn.title = "Change notification sound";
    btn.style.cssText = "background:#2a2a2a;border:1px solid #444;color:#fff;padding:6px 10px;border-radius:16px;cursor:pointer;font-size:12px;margin-left:8px;";
    btn.textContent = "Tone: " + currentTone;
    btn.onclick = function() {
      var idx = (tones.indexOf(currentTone) + 1) % tones.length;
      currentTone = tones[idx];
      localStorage.setItem("msgr_tone", currentTone);
      btn.textContent = "Tone: " + currentTone;
      playSelectedTone();
    };
    var callBox = document.getElementById("call-controls");
    if (callBox) h.insertBefore(btn, callBox);
    else h.appendChild(btn);
  }, 400);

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
        playSelectedTone();
        if (document.hidden) {
          unread++;
          document.title = "(" + unread + ") MSGR";
        }
      }
    });
  }, 500);
})();
