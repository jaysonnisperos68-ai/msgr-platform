(function(){
  let activeReply = null;

  const st = document.createElement("style");
  st.textContent = `
    .msgr-reply-arrow { background: none; border: none; color: #9aa0a6; font-size: 15px; cursor: pointer; padding: 2px 6px; border-radius: 6px; line-height: 1; transition: 0.15s; }
    .msgr-reply-arrow:hover, .msgr-reply-arrow:active { color: #4da6ff; background: rgba(77,166,255,0.14); }
    #msgr-reply-bar { display: none; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 14px; background: #1c1c26; border-top: 1px solid #2e2e3e; border-left: 3px solid #0084ff; color: #ddd; font-size: 12px; }
    #msgr-reply-bar.show { display: flex !important; }
    #msgr-reply-close { background: none; border: none; color: #aaa; font-size: 16px; cursor: pointer; padding: 2px 6px; }
  `;
  document.head.appendChild(st);

  function ensureReplyBar() {
    if (document.getElementById("msgr-reply-bar")) return;
    const inp = document.getElementById("msg-input") || document.querySelector("input[placeholder*='message' i]");
    if (!inp || !inp.parentElement) return;
    const bar = document.createElement("div");
    bar.id = "msgr-reply-bar";
    bar.innerHTML = `<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong id="msgr-reply-who" style="color:#4da6ff;"></strong>: <span id="msgr-reply-snippet" style="color:#bbb;"></span></div><button type="button" id="msgr-reply-close" title="Cancel reply">✕</button>`;
    inp.parentElement.parentElement.insertBefore(bar, inp.parentElement);
    document.getElementById("msgr-reply-close").onclick = clearReply;
  }

  function setReply(who, text) {
    ensureReplyBar();
    activeReply = { who, text: text.slice(0, 70) };
    const bar = document.getElementById("msgr-reply-bar");
    if (bar) {
      document.getElementById("msgr-reply-who").textContent = "Replying to " + who;
      document.getElementById("msgr-reply-snippet").textContent = activeReply.text;
      bar.classList.add("show");
    }
    const inp = document.getElementById("msg-input") || document.querySelector("input[placeholder*='message' i]");
    if (inp) inp.focus();
  }

  function clearReply() {
    activeReply = null;
    const bar = document.getElementById("msgr-reply-bar");
    if (bar) bar.classList.remove("show");
  }

  function attachArrows() {
    document.querySelectorAll("#messages .msg").forEach(el => {
      if (el.querySelector(".msgr-reply-arrow")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "msgr-reply-arrow";
      btn.title = "Reply";
      btn.textContent = "↩";
      btn.onclick = (e) => {
        e.stopPropagation();
        const bubble = el.querySelector(".bubble, .msg-text") || el;
        const clone = bubble.cloneNode(true);
        clone.querySelectorAll(".msg-time, .msgr-side-meta, button").forEach(n => n.remove());
        const msgTxt = clone.textContent.trim() || "Attachment";
        const isMe = el.classList.contains("me") || el.classList.contains("sent");
        const who = isMe ? "You" : (document.getElementById("chat-title")?.textContent || "User");
        setReply(who, msgTxt);
      };
      const meta = el.querySelector(".msgr-side-meta") || el.querySelector(".msg-time") || el;
      meta.appendChild(btn);
    });
  }

  function hookSend() {
    const inp = document.getElementById("msg-input") || document.querySelector("input[placeholder*='message' i]");
    if (!inp || inp._replyHooked) return;
    inp._replyHooked = true;

    const prependQuote = () => {
      if (!activeReply || !inp.value.trim()) return;
      inp.value = `↩ ${activeReply.who}: "${activeReply.text}"\n${inp.value.trim()}`;
      clearReply();
    };

    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) prependQuote();
    }, true);

    const sendBtn = document.getElementById("send-btn") || inp.parentElement?.querySelector("button[type='submit'], button:last-of-type");
    if (sendBtn) {
      sendBtn.addEventListener("click", prependQuote, true);
      sendBtn.addEventListener("touchstart", prependQuote, { capture: true, passive: true });
    }
  }

  ensureReplyBar();
  attachArrows();
  hookSend();
  setInterval(() => { ensureReplyBar(); attachArrows(); hookSend(); }, 1000);
})();
