(function(){
  const st = document.createElement("style");
  st.textContent = `
    .msgr-incoming-wrap { display: flex !important; align-items: flex-end !important; gap: 8px !important; }
    .msgr-letter-avatar { width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #0084ff, #00c6ff); color: #fff; font-weight: 700; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; text-transform: uppercase; user-select: none; box-shadow: 0 2px 6px rgba(0,0,0,0.35); }
  `;
  document.head.appendChild(st);

  function formatIncomingAvatars() {
    const chatPartner = (document.getElementById("chat-title")?.textContent || "").trim();

    document.querySelectorAll("#messages .msg").forEach(el => {
      if (el.classList.contains("me") || el.classList.contains("sent")) return;

      const bubble = el.querySelector(".bubble, .msg-text") || el;
      let sender = "";

      const senderEl = bubble.querySelector(".sender, .msg-sender, strong, b");
      if (senderEl && senderEl.textContent.trim()) {
        sender = senderEl.textContent.trim().replace(/:$/, "");
        senderEl.remove();
      } else {
        const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT, null);
        let tNode;
        while ((tNode = walker.nextNode())) {
          const val = tNode.nodeValue;
          if (!val || !val.trim()) continue;
          if (chatPartner && val.trim().toLowerCase().startsWith(chatPartner.toLowerCase() + " ")) {
            sender = chatPartner;
            tNode.nodeValue = val.replace(new RegExp("^\\s*" + chatPartner.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*:?\\s*", "i"), "");
          }
          break;
        }
      }

      if (!sender && chatPartner && chatPartner.toLowerCase() !== "global room") {
        sender = chatPartner;
      }

      if (sender && !el.querySelector(".msgr-letter-avatar")) {
        el.classList.add("msgr-incoming-wrap");
        const av = document.createElement("div");
        av.className = "msgr-letter-avatar";
        av.title = sender;
        av.textContent = sender.charAt(0).toUpperCase();
        el.insertBefore(av, el.firstChild);
      }
    });
  }

  formatIncomingAvatars();
  setInterval(formatIncomingAvatars, 700);
})();
