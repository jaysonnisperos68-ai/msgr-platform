(function(){
  let busy = false;

  function showConflictOtpModal(username, password) {
    let modal = document.getElementById("msgr-otp-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "msgr-otp-modal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(8,10,16,0.86);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;z-index:99999;";
      modal.innerHTML = `
        <div style="background:#161924;border:1px solid rgba(255,77,79,0.45);border-radius:18px;padding:22px;width:100%;max-width:350px;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.65);">
          <div style="color:#ff7875;font-weight:800;font-size:15px;margin-bottom:6px;">⚠️ Account Conflict / Wrong Password</div>
          <div style="font-size:12.5px;color:#b8c2d1;margin-bottom:14px;line-height:1.4;">This username is already taken or password didn't match. Verify via <b>Mobile Number / Email OTP</b> to prove ownership and update password:</div>
          <input id="msgr-otp-target" type="text" placeholder="Mobile No. (09xxxxxxxxx) or Email" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.15);background:#0d0f17;color:#fff;margin-bottom:8px;">
          <button id="msgr-send-otp-btn" type="button" style="width:100%;padding:10px;border-radius:10px;border:none;background:#0084ff;color:#fff;font-weight:700;cursor:pointer;margin-bottom:10px;">📲 Send 6-Digit OTP</button>
          <div id="msgr-otp-hint" style="display:none;font-size:12px;color:#69c0ff;background:rgba(0,132,255,0.12);border:1px solid rgba(0,132,255,0.3);padding:8px;border-radius:8px;margin-bottom:8px;text-align:center;"></div>
          <input id="msgr-otp-code" type="text" maxlength="6" placeholder="Enter 6-Digit OTP" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.15);background:#0d0f17;color:#fff;margin-bottom:8px;text-align:center;letter-spacing:3px;font-weight:700;">
          <button id="msgr-verify-otp-btn" type="button" style="width:100%;padding:10px;border-radius:10px;border:none;background:#2ecc71;color:#0b141a;font-weight:800;cursor:pointer;margin-bottom:8px;">✅ Verify OTP & Enter Dashboard</button>
          <button id="msgr-close-otp-btn" type="button" style="width:100%;padding:8px;border-radius:10px;border:1px solid rgba(255,255,255,0.12);background:transparent;color:#9aa4b2;font-size:12px;cursor:pointer;">Cancel</button>
        </div>`;
      document.body.appendChild(modal);
    }
    modal.style.display = "flex";
    const hint = document.getElementById("msgr-otp-hint");
    hint.style.display = "none";

    document.getElementById("msgr-close-otp-btn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("msgr-send-otp-btn").onclick = async () => {
      const target = document.getElementById("msgr-otp-target").value.trim();
      if (!target) { hint.style.display = "block"; hint.textContent = "⚠️ Enter your mobile number or email first."; return; }
      hint.style.display = "block";
      hint.textContent = "⏳ Sending OTP...";
      const r = await fetch("/api/send-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ target }) });
      const d = await r.json();
      if (d.ok) {
        hint.textContent = "📩 OTP Sent! Verification Code: " + d.demoOtp;
        document.getElementById("msgr-otp-code").value = d.demoOtp;
      } else {
        hint.textContent = "❌ " + (d.error || "Failed to send OTP.");
      }
    };

    document.getElementById("msgr-verify-otp-btn").onclick = async () => {
      const target = document.getElementById("msgr-otp-target").value.trim();
      const code = document.getElementById("msgr-otp-code").value.trim();
      const r = await fetch("/api/verify-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ target, code, username, newPassword: password }) });
      const d = await r.json();
      if (d.ok) {
        modal.style.display = "none";
        enterDashboardNow(username, password);
      } else {
        hint.style.display = "block";
        hint.textContent = "❌ " + (d.error || "Invalid OTP.");
      }
    };
  }

  function enterDashboardNow(username, password) {
    const auth = document.getElementById("auth-screen");
    if (auth) auth.style.display = "none";
    const me = document.getElementById("me-label");
    if (me) me.textContent = username;
    if (typeof window.submitAuth === "function") window.submitAuth("login account");
    else if (typeof window.socket !== "undefined") {
      if (!window.socket.connected) window.socket.connect();
      window.socket.emit("login account", { username, password });
    }
  }

  async function runInstantAuth(e) {
    const uEl = document.getElementById("username-input");
    const pEl = document.getElementById("password-input");
    const errEl = document.getElementById("auth-error");
    const username = (uEl?.value || "").trim();
    const password = pEl?.value || "";

    if (!username || !password) return;
    if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (busy) return;
    busy = true;

    if (errEl) {
      errEl.textContent = "⚡ Opening dashboard...";
      errEl.style.color = "#5bb2ff";
      errEl.style.display = "block";
    }

    try {
      const res = await fetch("/api/fast-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      busy = false;
      if (!data.ok) {
        if (errEl) {
          errEl.textContent = "⚠️ Conflict: Account already exists with a different password.";
          errEl.style.color = "#ff7875";
          errEl.style.display = "block";
        }
        showConflictOtpModal(username, password);
        return;
      }
      if (errEl) errEl.textContent = "";
      enterDashboardNow(username, password);
    } catch (err) {
      busy = false;
      enterDashboardNow(username, password);
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("#auth-screen button");
    if (!btn || btn.id === "msgr-eye-btn" || btn.id === "msgr-apk-dl") return;
    if (/log in|create|register/i.test(btn.textContent || "")) runInstantAuth(e);
  }, true);

  document.addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
      const active = document.activeElement;
      if (active && (active.id === "username-input" || active.id === "password-input")) runInstantAuth(e);
    }
  }, true);
})();
