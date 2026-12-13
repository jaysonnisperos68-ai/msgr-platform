(function(){
  let ctx = null, timer = null, activeMode = "", customAudioEl = null;

  const PRESETS = {
    cellphone: { label: "📱 Cellphone Ring-Ring", notes: [[440, 480, 0.42], [0, 0, 0.14], [440, 480, 0.42]], gap: 2500 },
    ringback:  { label: "📞 Standard Ringback", notes: [[440, 480, 1.15]], gap: 3200 },
    marimba:   { label: "🎵 Modern Marimba", notes: [[523, 659, 0.16], [659, 784, 0.16], [784, 1046, 0.24], [659, 784, 0.28]], gap: 2200 },
    chime:     { label: "✨ Crystal Chime", notes: [[587, 880, 0.22], [740, 1108, 0.22], [880, 1318, 0.35]], gap: 2400 },
    retro:     { label: "📟 Classic Nokia Tune", notes: [[659, 659, 0.14], [587, 587, 0.14], [370, 370, 0.26], [415, 415, 0.26]], gap: 2200 }
  };

  function getPrefs() {
    try { return JSON.parse(localStorage.getItem("msgr_ringtone_prefs") || "{}") || {}; }
    catch (e) { return {}; }
  }

  function savePrefs(p) { localStorage.setItem("msgr_ringtone_prefs", JSON.stringify(p)); }

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  document.addEventListener("pointerdown", getCtx, { passive: true });
  document.addEventListener("keydown", getCtx, { passive: true });

  function playTonePair(f1, f2, dur, vol) {
    if (!f1 && !f2) return;
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o1.type = "sine"; o2.type = "sine";
    o1.frequency.setValueAtTime(f1, now);
    o2.frequency.setValueAtTime(f2, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o1.connect(g); o2.connect(g); g.connect(ac.destination);
    o1.start(now); o2.start(now);
    o1.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);
  }

  function playPresetOnce(key, vol) {
    const p = PRESETS[key] || PRESETS.cellphone;
    let delay = 0;
    p.notes.forEach(([f1, f2, dur]) => {
      setTimeout(() => { if (activeMode) playTonePair(f1, f2, dur, vol); }, delay);
      delay += Math.round((dur + 0.05) * 1000);
    });
  }

  function stopTone() {
    activeMode = "";
    if (timer) { clearInterval(timer); timer = null; }
    if (customAudioEl) { customAudioEl.pause(); customAudioEl.currentTime = 0; customAudioEl = null; }
  }

  function startTone(mode) {
    if (activeMode === mode && (timer || customAudioEl)) return;
    stopTone();
    activeMode = mode;
    const prefs = getPrefs();
    const key = mode === "incoming" ? (prefs.incoming || "cellphone") : (prefs.outgoing || "ringback");
    const customData = mode === "incoming" ? prefs.incomingCustom : prefs.outgoingCustom;
    const vol = mode === "incoming" ? 0.25 : 0.15;

    if (key === "custom" && customData) {
      customAudioEl = new Audio(customData);
      customAudioEl.loop = true;
      customAudioEl.volume = mode === "incoming" ? 0.9 : 0.55;
      customAudioEl.play().catch(() => { playPresetOnce("cellphone", vol); });
      return;
    }

    const p = PRESETS[key] || PRESETS.cellphone;
    playPresetOnce(key, vol);
    timer = setInterval(() => playPresetOnce(key, vol), p.gap);
  }
  const modal = document.createElement("div");
  modal.id = "msgr-rt-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:2147483646;align-items:center;justify-content:center;padding:16px;";
  modal.innerHTML = `<div style="background:#181822;border:1px solid #2e2e3e;border-radius:16px;width:100%;max-width:340px;padding:18px;color:#fff;display:flex;flex-direction:column;gap:12px;font-family:sans-serif;"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:16px;color:#4da6ff;">🔔 Custom Call Ringtone</h3><button type="button" id="msgr-rt-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">✕</button></div><div style="font-size:12px;color:#aaa;">Incoming Ringtone (Pag Tinatawagan Ka):</div><div style="display:flex;gap:6px;"><select id="msgr-rt-in" style="flex:1;padding:9px;border-radius:10px;border:1px solid #3a3a4a;background:#22222c;color:#fff;font-size:13px;"></select><button type="button" id="msgr-rt-test-in" style="padding:0 12px;border-radius:10px;border:none;background:#2b2b3b;color:#4da6ff;font-weight:700;cursor:pointer;">▶</button></div><label style="font-size:11px;color:#8ab4f8;cursor:pointer;">📁 Upload Incoming (.mp3/.wav):<input type="file" id="msgr-rt-file-in" accept="audio/*" style="display:block;margin-top:4px;font-size:11px;color:#ccc;" /></label><div style="font-size:12px;color:#aaa;margin-top:4px;">Caller Ringback (Pag Ikaw Tumatawag):</div><div style="display:flex;gap:6px;"><select id="msgr-rt-out" style="flex:1;padding:9px;border-radius:10px;border:1px solid #3a3a4a;background:#22222c;color:#fff;font-size:13px;"></select><button type="button" id="msgr-rt-test-out" style="padding:0 12px;border-radius:10px;border:none;background:#2b2b3b;color:#4da6ff;font-weight:700;cursor:pointer;">▶</button></div><label style="font-size:11px;color:#8ab4f8;cursor:pointer;">📁 Upload Caller (.mp3/.wav):<input type="file" id="msgr-rt-file-out" accept="audio/*" style="display:block;margin-top:4px;font-size:11px;color:#ccc;" /></label><button type="button" id="msgr-rt-save" style="margin-top:4px;padding:11px;border-radius:10px;border:none;background:#0084ff;color:#fff;font-weight:700;cursor:pointer;">Save Ringtones</button></div>`;
  document.body.appendChild(modal);

  function fillSelect(sel, selectedVal, hasCustom) {
    sel.innerHTML = "";
    Object.keys(PRESETS).forEach(k => {
      const o = document.createElement("option");
      o.value = k; o.textContent = PRESETS[k].label;
      if (selectedVal === k) o.selected = true;
      sel.appendChild(o);
    });
    if (hasCustom) {
      const o = document.createElement("option");
      o.value = "custom"; o.textContent = "🎵 Custom Uploaded Audio";
      if (selectedVal === "custom") o.selected = true;
      sel.appendChild(o);
    }
  }

  window.msgrOpenRingtoneModal = openModal;
  function openModal() {
    stopTone();
    const p = getPrefs();
    fillSelect(document.getElementById("msgr-rt-in"), p.incoming || "cellphone", !!p.incomingCustom);
    fillSelect(document.getElementById("msgr-rt-out"), p.outgoing || "ringback", !!p.outgoingCustom);
    modal.style.display = "flex";
  }

  document.getElementById("msgr-rt-close").onclick = () => { stopTone(); modal.style.display = "none"; };

  function handleFile(inputEl, prefKey, selectEl) {
    inputEl.onchange = () => {
      const f = inputEl.files && inputEl.files[0];
      if (!f) return;
      if (f.size > 1500000) { alert("Max 1.5MB audio file para mabilis mag-play."); return; }
      const r = new FileReader();
      r.onload = () => { const p = getPrefs(); p[prefKey] = r.result; savePrefs(p); fillSelect(selectEl, "custom", true); };
      r.readAsDataURL(f);
    };
  }
  handleFile(document.getElementById("msgr-rt-file-in"), "incomingCustom", document.getElementById("msgr-rt-in"));
  handleFile(document.getElementById("msgr-rt-file-out"), "outgoingCustom", document.getElementById("msgr-rt-out"));

  document.getElementById("msgr-rt-test-in").onclick = () => { const p = getPrefs(); p.incoming = document.getElementById("msgr-rt-in").value; savePrefs(p); startTone("incoming"); setTimeout(stopTone, 2800); };
  document.getElementById("msgr-rt-test-out").onclick = () => { const p = getPrefs(); p.outgoing = document.getElementById("msgr-rt-out").value; savePrefs(p); startTone("outgoing"); setTimeout(stopTone, 2800); };
  document.getElementById("msgr-rt-save").onclick = () => { const p = getPrefs(); p.incoming = document.getElementById("msgr-rt-in").value; p.outgoing = document.getElementById("msgr-rt-out").value; savePrefs(p); stopTone(); modal.style.display = "none"; };

  function mountBtn() {
    const oldHdrBtn = document.getElementById("msgr-rt-btn");
    if (oldHdrBtn) oldHdrBtn.remove();

    const setBody = document.querySelector("#settings-screen .set-body");
    if (setBody && !document.getElementById("msgr-rt-settings-row")) {
      const row = document.createElement("button");
      row.id = "msgr-rt-settings-row";
      row.type = "button";
      row.className = "set-card";
      row.style.cssText = "width:100%;background:#1e1e1e;border:1px solid #333;color:#fff;padding:16px 18px;border-radius:14px;cursor:pointer;font-size:15px;text-align:left;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;";
      row.innerHTML = '<div><div style="font-weight:bold;">🔔 Call Ringtone</div><div style="font-size:12px;color:#aaa;margin-top:2px;">Choose cellphone ring or upload custom audio</div></div><strong style="color:#4da6ff;">Customize ›</strong>';
      row.onclick = openModal;

      const logoutBtn = document.getElementById("msgr-inside-logout-btn");
      if (logoutBtn && logoutBtn.parentElement === setBody) setBody.insertBefore(row, logoutBtn);
      else setBody.appendChild(row);
    }
  }

  function observeCallOverlay() {
    const ov = document.getElementById("call-overlay");
    if (!ov) { if (modal.style.display === "none") stopTone(); return; }
    const st = window.getComputedStyle(ov);
    const visible = st.display !== "none" && st.visibility !== "hidden" && ov.offsetHeight > 0;
    if (!visible) { if (modal.style.display === "none") stopTone(); return; }
    const txt = (ov.innerText || "").toLowerCase();
    const hasAccept = Array.from(ov.querySelectorAll("button")).some(b => window.getComputedStyle(b).display !== "none" && /accept|answer/i.test(b.textContent || ""));
    if (hasAccept || txt.includes("incoming")) startTone("incoming");
    else if (txt.includes("calling") || txt.includes("ringing")) startTone("outgoing");
    else stopTone();
  }

  mountBtn();
  new MutationObserver(() => mountBtn()).observe(document.body, { childList: true, subtree: true });
  setInterval(() => { mountBtn(); observeCallOverlay(); }, 350);
})();
