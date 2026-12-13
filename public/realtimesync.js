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
