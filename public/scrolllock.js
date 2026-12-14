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
