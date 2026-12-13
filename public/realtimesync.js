(function(){
  let lastSig = "";
  let inFlight = false;

  function rebindPresence() {
    if (typeof socket === "undefined") return;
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

    socket.on("connect", () => { rebindPresence(); syncMessagesNow(); });
    socket.io.on("reconnect", () => { rebindPresence(); syncMessagesNow(); });
    socket.on("chat message", () => syncMessagesNow());
    socket.on("private message", () => syncMessagesNow());
    socket.on("user list", () => { if (typeof renderUsers === "function") renderUsers(); });
    socket.on("online users", () => { if (typeof renderUsers === "function") renderUsers(); });
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (typeof socket !== "undefined" && !socket.connected) socket.connect();
      rebindPresence();
      syncMessagesNow();
    }
  });

  bindFastSync();
  setInterval(() => { bindFastSync(); syncMessagesNow(); }, 1200);
})();
