(function(){
  const st = document.createElement("style");
  st.textContent = `
    .msgr-incoming-wrap { display: flex !important; align-items: flex-end !important; gap: 8px !important; }
    .msgr-letter-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #0084ff, #00c6ff); color: #ffffff !important; font-family: system-ui, -apple-system, sans-serif; font-weight: 700; font-size: 14px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; text-transform: uppercase; user-select: none; box-shadow: 0 2px 6px rgba(0,0,0,0.4); }
  `;
  document.head.appendChild(st);

  function cleanName(raw) {
    const m = String(raw || "").match(/[A-Za-z0-9]/);
    return m ? String(raw).slice(String(raw).indexOf(m[0])).trim() : "";
  }

  function formatIncomingAvatars() {
    const rawTitle = document.getElementById("chat-title")?.textContent || "";
    const partner = cleanName(rawTitle);

    document.querySelectorAll("#messages .msg").forEach(el => {
      if (el.classList.contains("me") || el.classList.contains("sent")) return;

      const bubble = el.querySelector(".bubble, .msg-text") || el;
      let sender = "";

      bubble.querySelectorAll("div, span, strong, b, small").forEach(sub => {
        if (sub.classList.contains("msg-time") || sub.classList.contains("msgr-side-meta") || sub.classList.contains("msgr-letter-avatar")) return;
        const txt = cleanName(sub.textContent);
        if (txt && sub.children.length === 0 && (txt.toLowerCase() === partner.toLowerCase() || /^[a-z0-9_]{2,20}$/i.test(txt))) {
          if (bubble.textContent.trim().length > txt.length) {
            sender = txt;
            sub.remove();
          }
        }
      });

      const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, null);
      let tNode;
      while ((tNode = walker.nextNode())) {
        const val = tNode.nodeValue || "";
        if (!val.trim()) continue;
        const checkName = sender || partner;
        if (checkName && checkName.toLowerCase() !== "global room") {
          const esc = checkName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const rx = new RegExp("^[^A-Za-z0-9]*" + esc + "\\s*:?\\s*", "i");
          if (rx.test(val)) {
            sender = checkName;
            tNode.nodeValue = val.replace(rx, "");
          }
        }
        break;
      }

      if (!sender && partner && partner.toLowerCase() !== "global room") sender = partner;
      const letterMatch = (sender || partner).match(/[A-Za-z0-9]/);
      const initial = letterMatch ? letterMatch[0].toUpperCase() : "U";

      let av = el.querySelector(".msgr-letter-avatar");
      if (!av) {
        el.classList.add("msgr-incoming-wrap");
        av = document.createElement("div");
        av.className = "msgr-letter-avatar";
        el.insertBefore(av, el.firstChild);
      }
      if (av.textContent !== initial) av.textContent = initial;
    });
  }

  formatIncomingAvatars();
  setInterval(formatIncomingAvatars, 700);
})();
