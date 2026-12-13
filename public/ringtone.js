(function(){
  let ctx = null;
  let timer = null;
  let mode = "";

  function getAudioCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  document.addEventListener("pointerdown", getAudioCtx, { passive: true });
  document.addEventListener("keydown", getAudioCtx, { passive: true });

  function playDualTone(f1, f2, durationSec, gainVal) {
    const ac = getAudioCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(f1, now);
    osc2.frequency.setValueAtTime(f2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.03);
    gain.gain.setValueAtTime(gainVal, now + durationSec - 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.02);
    osc2.stop(now + durationSec + 0.02);
  }

  function triggerIncomingBurst() {
    playDualTone(440, 480, 0.42, 0.22);
    setTimeout(() => { if (mode === "incoming") playDualTone(440, 480, 0.42, 0.22); }, 520);
  }

  function triggerOutgoingBurst() {
    playDualTone(440, 480, 1.15, 0.14);
  }

  function startRinging(newMode) {
    if (mode === newMode && timer) return;
    stopRinging();
    mode = newMode;
    if (mode === "incoming") {
      triggerIncomingBurst();
      timer = setInterval(triggerIncomingBurst, 2600);
    } else if (mode === "outgoing") {
      triggerOutgoingBurst();
      timer = setInterval(triggerOutgoingBurst, 3400);
    }
  }

  function stopRinging() {
    mode = "";
    if (timer) { clearInterval(timer); timer = null; }
  }

  function checkCallState() {
    const ov = document.getElementById("call-overlay");
    if (!ov) { stopRinging(); return; }
    const st = window.getComputedStyle(ov);
    const isVisible = st.display !== "none" && st.visibility !== "hidden" && ov.offsetHeight > 0;
    if (!isVisible) { stopRinging(); return; }

    const txt = (ov.innerText || "").toLowerCase();
    const hasAccept = Array.from(ov.querySelectorAll("button")).some(b => {
      const bs = window.getComputedStyle(b);
      return bs.display !== "none" && /accept|answer|sagot/i.test(b.textContent || "");
    });

    if (hasAccept || txt.includes("incoming")) {
      startRinging("incoming");
    } else if (txt.includes("calling") || txt.includes("ringing") || txt.includes("connecting")) {
      startRinging("outgoing");
    } else {
      stopRinging();
    }
  }

  setInterval(checkCallState, 350);
})();
