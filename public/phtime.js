(function(){
  function formatManila(raw) {
    if (!raw) return "";
    let d;
    if (typeof raw === "number") {
      d = new Date(raw);
    } else {
      const s = String(raw).trim();
      if (/^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(s)) return s;
      d = new Date(/[zZ]|[+\-]\d{2}:?\d{2}$/.test(s) ? s : s + "Z");
    }
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-US", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  }

  function fixTimes() {
    if (typeof allMessages === "undefined" || typeof currentChat === "undefined") return;
    const filtered = allMessages.filter(m =>
      currentChat === "global"
        ? m.to === "global"
        : (String(currentChat).startsWith("group:")
            ? m.to === currentChat
            : ((m.fromUser === currentChat && m.to === currentUser) || (m.fromUser === currentUser && m.to === currentChat)))
    );
    const domMsgs = document.querySelectorAll("#messages .msg");
    domMsgs.forEach((el, idx) => {
      const m = filtered[idx];
      if (!m) return;
      const phTime = formatManila(m.createdAt || m.timestamp || m.time);
      if (!phTime) return;
      const sideSpan = el.querySelector(".msgr-side-meta > span");
      if (sideSpan && sideSpan.textContent !== phTime) sideSpan.textContent = phTime;
      const timeEl = el.querySelector(".msg-time");
      if (timeEl && timeEl.firstChild && timeEl.firstChild.nodeType === 3) {
        const wanted = phTime + " ";
        if (timeEl.firstChild.nodeValue !== wanted) timeEl.firstChild.nodeValue = wanted;
      }
    });
  }

  fixTimes();
  setInterval(fixTimes, 1200);
})();
