/* public/phtime.js */
(function(){
  function plus8(str) {
    const m = String(str).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)$/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = m[3].toUpperCase();
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    h = (h + 8) % 24;
    const newAp = h >= 12 ? "PM" : "AM";
    const h12 = (h % 12) === 0 ? 12 : (h % 12);
    return String(h12).padStart(2, "0") + ":" + min + " " + newAp;
  }

  function scanAndConvert() {
    const box = document.getElementById("messages");
    if (!box) return;
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.dataset.phConverted === "1") continue;
      const raw = node.nodeValue.trim();
      if (/^\d{1,2}:\d{2}\s*[AP]M$/i.test(raw)) {
        const next = plus8(raw);
        if (next) {
          node.nodeValue = node.nodeValue.replace(raw, next);
          parent.dataset.phConverted = "1";
        }
      }
    }
  }

  scanAndConvert();
  setInterval(scanAndConvert, 800);
})();


/* public/scrolllock.js */
(function(){
  let activeChatKey = "";
  let prevMsgCount = -1;

  function instantBottom() {
    const box = document.getElementById("messages");
    if (!box) return;
    box.style.scrollBehavior = "auto";
    box.scrollTop = box.scrollHeight;
  }

  function bindCleanScroll() {
    const box = document.getElementById("messages");
    if (!box || box._noJitterBound) return;
    box._noJitterBound = true;

    const obs = new MutationObserver(() => {
      const chatNow = (typeof currentChat !== "undefined" ? String(currentChat) : "") + "|" + (document.getElementById("chat-title")?.textContent || "");
      const countNow = box.querySelectorAll(".msg").length;

      if (chatNow !== activeChatKey) {
        activeChatKey = chatNow;
        prevMsgCount = countNow;
        instantBottom();
        setTimeout(instantBottom, 80);
      } else if (countNow > prevMsgCount) {
        prevMsgCount = countNow;
        const nearBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 260;
        if (nearBottom) instantBottom();
      }
    });
    obs.observe(box, { childList: true });

    document.addEventListener("click", (e) => {
      if (e.target.closest("#user-list, .chat-item, .user-item, .msgr-grp-item")) {
        activeChatKey = "__opening__";
        prevMsgCount = -1;
        setTimeout(instantBottom, 60);
      }
    }, true);

    instantBottom();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindCleanScroll);
  else bindCleanScroll();
  setInterval(bindCleanScroll, 1500);
})();


/* public/reply.js */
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


/* public/realtimesync.js */
(function(){
  let lastSig = "";
  let inFlight = false;

  function announceOnline() {
    if (typeof socket === "undefined" || !socket.connected) return;
    const me = (typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "";
    if (me) {
      socket.emit("register", me);
      socket.emit("join", me);
    }
  }

  async function syncMessagesNow() {
    if (document.hidden || inFlight || typeof allMessages === "undefined") return;
    inFlight = true;
    try {
      const res = await fetch("/api/messages?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const fresh = await res.json();
      if (!Array.isArray(fresh) || !fresh.length) return;
      const tail = fresh[fresh.length - 1];
      const sig = fresh.length + ":" + String(tail._id || tail.id || tail.text || "");
      if (!lastSig) {
        lastSig = sig;
        return;
      }
      if (sig !== lastSig) {
        lastSig = sig;
        allMessages.length = 0;
        fresh.forEach(m => allMessages.push(m));
        if (typeof renderMessages === "function") renderMessages();
      }
    } catch (e) {} finally {
      inFlight = false;
    }
  }

  function bindFastSync() {
    if (typeof socket === "undefined" || socket._fastSyncBound) return;
    socket._fastSyncBound = true;

    socket.on("connect", () => { announceOnline(); syncMessagesNow(); });
    socket.io.on("reconnect", () => { announceOnline(); syncMessagesNow(); });
    socket.on("chat message", () => syncMessagesNow());
    socket.on("private message", () => syncMessagesNow());
    socket.on("user list", () => { if (typeof renderSidebar === "function") renderSidebar(); if (typeof updateHeaderStatus === "function") updateHeaderStatus(); });
    socket.on("online users", () => { if (typeof renderSidebar === "function") renderSidebar(); if (typeof updateHeaderStatus === "function") updateHeaderStatus(); });
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (typeof socket !== "undefined" && !socket.connected) socket.connect();
      announceOnline();
      syncMessagesNow();
    }
  });

  window.addEventListener("focus", announceOnline);

  bindFastSync();
  announceOnline();
  setInterval(() => {
    bindFastSync();
    announceOnline();
    syncMessagesNow();
  }, 3500);
})();


/* public/autoupdate.js */
(function(){
  let baselineSig = null;

  async function checkForDeploy() {
    if (document.hidden) return;
    const callOverlay = document.getElementById("call-overlay");
    if (callOverlay && callOverlay.style.display && callOverlay.style.display !== "none") return;

    try {
      const res = await fetch("/index.html?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const html = await res.text();
      const sig = html.length + ":" + html.slice(-300);
      if (baselineSig === null) {
        baselineSig = sig;
      } else if (sig !== baselineSig) {
        baselineSig = sig;
        location.reload();
      }
    } catch (e) {}
  }

  setTimeout(checkForDeploy, 20000);
  setInterval(checkForDeploy, 15000);
})();


/* public/senderpill.js */
(function(){
  const st = document.createElement("style");
  st.textContent = `
    .msgr-sender-col { display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 3px !important; }
    .msgr-sender-pill { display: inline-block; background: #262936; color: #8ab4f8; border: 1px solid #353a4d; border-radius: 10px; padding: 2px 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.2px; line-height: 1.3; user-select: none; }
  `;
  document.head.appendChild(st);

  function getKnownSenders() {
    const set = new Set();
    document.querySelectorAll("#user-list .chat-item, #user-list .user-item, [data-user]").forEach(el => {
      const clean = (el.dataset.user || el.textContent || "").replace(/[^A-Za-z0-9_]/g, " ").trim().split(/\s+/)[0];
      if (clean && clean.toLowerCase() !== "global" && clean.toLowerCase() !== "room") set.add(clean);
    });
    return Array.from(set);
  }

  function separateSenderPill() {
    const titleRaw = (document.getElementById("chat-title")?.textContent || "").trim().toLowerCase();
    const isGlobal = (typeof currentChat !== "undefined" && currentChat === "global") || titleRaw.includes("global");
    if (!isGlobal) return;

    const known = getKnownSenders();
    const me = ((typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "").toLowerCase();

    document.querySelectorAll("#messages .msg").forEach(el => {
      if (el.classList.contains("me") || el.classList.contains("sent")) return;

      const bubble = el.querySelector(".bubble, .msg-text") || el;
      let sender = el.dataset.pillSender || "";

      if (!sender) {
        bubble.querySelectorAll("div, span, strong, b, small").forEach(sub => {
          if (sub.classList.contains("msg-time") || sub.classList.contains("msgr-side-meta") || sub.classList.contains("msgr-sender-pill")) return;
          const raw = (sub.textContent || "").trim().replace(/:$/, "");
          if (raw && sub.children.length === 0 && known.some(k => k.toLowerCase() === raw.toLowerCase())) {
            if (bubble.textContent.trim().length > raw.length) {
              sender = raw;
              sub.remove();
            }
          }
        });
      }

      if (!sender) {
        const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, null);
        let tNode;
        while ((tNode = walker.nextNode())) {
          const val = tNode.nodeValue || "";
          if (!val.trim()) continue;
          const m = val.match(/^\s*([A-Za-z0-9_]{2,20})\s*:?\s+([\s\S]+)$/);
          if (m && m[1].toLowerCase() !== me && (known.some(k => k.toLowerCase() === m[1].toLowerCase()) || /^[a-z0-9_]+$/.test(m[1]))) {
            sender = m[1];
            tNode.nodeValue = m[2];
          }
          break;
        }
      }

      if (sender) {
        el.dataset.pillSender = sender;
        const wrap = bubble.parentElement || el;
        if (!wrap.querySelector(":scope > .msgr-sender-pill")) {
          wrap.classList.add("msgr-sender-col");
          const pill = document.createElement("span");
          pill.className = "msgr-sender-pill";
          pill.textContent = sender;
          wrap.insertBefore(pill, bubble);
        }
      }
    });
  }

  separateSenderPill();
  setInterval(separateSenderPill, 600);
})();
