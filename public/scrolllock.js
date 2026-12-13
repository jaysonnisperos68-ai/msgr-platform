(function(){
  let lastChat = "";
  function snapBottom() {
    const box = document.getElementById("messages");
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function watchMessages() {
    const box = document.getElementById("messages");
    if (!box || box._snapBound) return;
    box._snapBound = true;

    const obs = new MutationObserver(() => {
      const chatNow = (typeof currentChat !== "undefined" ? String(currentChat) : "") || (document.getElementById("chat-title")?.textContent || "");
      const nearBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 220;
      if (chatNow !== lastChat || nearBottom) {
        lastChat = chatNow;
        requestAnimationFrame(snapBottom);
        setTimeout(snapBottom, 120);
      }
    });
    obs.observe(box, { childList: true, subtree: true });

    document.addEventListener("click", (e) => {
      if (e.target.closest("#user-list, .chat-item, .user-item, .msgr-grp-item")) {
        lastChat = "__switching__";
        setTimeout(snapBottom, 80);
        setTimeout(snapBottom, 280);
      }
    }, true);

    snapBottom();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchMessages);
  else watchMessages();
  setTimeout(watchMessages, 1000);
})();
