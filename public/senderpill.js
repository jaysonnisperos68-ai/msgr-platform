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
