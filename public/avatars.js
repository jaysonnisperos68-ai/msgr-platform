(function(){
  const st = document.createElement("style");
  st.textContent = `
    .msgr-out-row { display: flex !important; align-items: flex-end !important; gap: 8px !important; }
    .msgr-letter-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #0084ff, #00c6ff); color: #ffffff !important; font-family: system-ui, -apple-system, sans-serif; font-weight: 700; font-size: 14px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; text-transform: uppercase; user-select: none; box-shadow: 0 2px 6px rgba(0,0,0,0.4); }
  `;
  document.head.appendChild(st);

  function getKnownNames() {
    const names = new Set();
    document.querySelectorAll("#user-list .chat-item, #user-list .user-item, [data-user]").forEach(u => {
      const clean = (u.dataset.user || u.textContent || "").replace(/[^A-Za-z0-9_]/g, " ").trim().split(/\s+/)[0];
      if (clean && clean.toLowerCase() !== "global" && clean.toLowerCase() !== "room") names.add(clean);
    });
    return Array.from(names);
  }

  function formatGlobalAvatarsOnly() {
    const titleRaw = (document.getElementById("chat-title")?.textContent || "").trim().toLowerCase();
    const isGlobal = (typeof currentChat !== "undefined" && currentChat === "global") || titleRaw.includes("global");

    if (!isGlobal) {
      document.querySelectorAll("#messages .msgr-letter-avatar").forEach(a => a.remove());
      document.querySelectorAll("#messages .msgr-out-row").forEach(r => r.classList.remove("msgr-out-row"));
      return;
    }

    const known = getKnownNames();
    const me = ((typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "").toLowerCase();

    document.querySelectorAll("#messages .msg").forEach(el => {
      const isMe = el.classList.contains("me") || el.classList.contains("sent") || (me && el.textContent.trim().toLowerCase().startsWith(me + " "));

      if (isMe) {
        el.querySelectorAll(".msgr-letter-avatar").forEach(a => a.remove());
        el.classList.remove("msgr-out-row");
        return;
      }

      const bubble = el.querySelector(".bubble, .msg-text") || el;
      let sender = el.dataset.detectedSender || "";

      bubble.querySelectorAll("div, span, strong, b, small").forEach(sub => {
        if (sub.classList.contains("msg-time") || sub.classList.contains("msgr-side-meta") || sub.classList.contains("msgr-letter-avatar")) return;
        const raw = (sub.textContent || "").trim().replace(/:$/, "");
        if (raw && sub.children.length === 0 && known.some(k => k.toLowerCase() === raw.toLowerCase())) {
          if (bubble.textContent.trim().length > raw.length) {
            sender = raw;
            sub.remove();
          }
        }
      });

      const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, null);
      let tNode;
      while ((tNode = walker.nextNode())) {
        const val = tNode.nodeValue || "";
        if (!val.trim()) continue;
        const m = val.match(/^\s*([A-Za-z0-9_]{2,20})\s*:?\s+([\s\S]+)$/);
        if (m && (known.some(k => k.toLowerCase() === m[1].toLowerCase()) || (!sender && /^[a-z0-9_]+$/.test(m[1])))) {
          sender = m[1];
          tNode.nodeValue = m[2];
        }
        break;
      }

      if (sender) el.dataset.detectedSender = sender;
      const finalSender = sender || (known[0] || "U");
      const initial = finalSender.charAt(0).toUpperCase();

      bubble.querySelectorAll(".msgr-letter-avatar").forEach(a => a.remove());

      let av = el.querySelector(":scope > .msgr-letter-avatar");
      if (!av) {
        el.classList.add("msgr-out-row");
        av = document.createElement("div");
        av.className = "msgr-letter-avatar";
        el.insertBefore(av, el.firstChild);
      }
      if (av.textContent !== initial) av.textContent = initial;
    });
  }

  formatGlobalAvatarsOnly();
  setInterval(formatGlobalAvatarsOnly, 700);
})();
