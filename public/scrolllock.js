(function(){
  let lastChatKey = "";
  let userScrolledUp = false;

  function snapBottom() {
    const box = document.getElementById("messages");
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function initScrollLock() {
    const box = document.getElementById("messages");
    if (!box || box._cleanScrollBound) return;
    box._cleanScrollBound = true;

    box.addEventListener("scroll", () => {
      const distFromBottom = box.scrollHeight - box.scrollTop - box.clientHeight;
      userScrolledUp = distFromBottom > 120;
    }, { passive: true });

    const obs = new MutationObserver(() => {
      const chatNow = (typeof currentChat !== "undefined" ? String(currentChat) : "") + "|" + (document.getElementById("chat-title")?.textContent || "");
      if (chatNow !== lastChatKey) {
        lastChatKey = chatNow;
        userScrolledUp = false;
        snapBottom();
        setTimeout(snapBottom, 60);
        setTimeout(snapBottom, 200);
        setTimeout(snapBottom, 450);
      } else if (!userScrolledUp) {
        snapBottom();
        requestAnimationFrame(snapBottom);
      }
    });
    obs.observe(box, { childList: true, subtree: true });

    document.addEventListener("click", (e) => {
      if (e.target.closest("#user-list, .chat-item, .user-item, .msgr-grp-item")) {
        lastChatKey = "__switching__";
        userScrolledUp = false;
        setTimeout(snapBottom, 50);
        setTimeout(snapBottom, 200);
        setTimeout(snapBottom, 450);
      }
    }, true);

    snapBottom();
    setTimeout(snapBottom, 300);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initScrollLock);
  else initScrollLock();
  setInterval(initScrollLock, 1000);
})();
