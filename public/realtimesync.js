(function(){
  let lastCount = -1;

  function rebindSocket() {
    if (typeof socket === "undefined") return;
    const me = (typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "";
    if (me) {
      socket.emit("register", me);
      socket.emit("join", me);
    }
  }

  async function pullLatestMessages() {
    if (document.hidden || typeof allMessages === "undefined") return;
    try {
      const res = await fetch("/api/messages?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const fresh = await res.json();
      if (!Array.isArray(fresh) || !fresh.length) return;
      const lastFreshId = String(fresh[fresh.length - 1]._id || fresh[fresh.length - 1].id || fresh.length);
      const lastLocalId = allMessages.length ? String(allMessages[allMessages.length - 1]._id || allMessages[allMessages.length - 1].id || allMessages.length) : "";
      if (fresh.length !== lastCount || lastFreshId !== lastLocalId) {
        lastCount = fresh.length;
        allMessages.length = 0;
        fresh.forEach(m => allMessages.push(m));
        if (typeof renderMessages === "function") renderMessages();
      }
    } catch (e) {}
  }

  function init() {
    if (typeof socket !== "undefined" && !socket._rt2Bound) {
      socket._rt2Bound = true;
      socket.on("connect", () => { rebindSocket(); pullLatestMessages(); });
      socket.io.on("reconnect", () => { rebindSocket(); pullLatestMessages(); });
      socket.on("chat message", () => setTimeout(pullLatestMessages, 150));
      socket.on("private message", () => setTimeout(pullLatestMessages, 150));
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (typeof socket !== "undefined" && !socket.connected) socket.connect();
      rebindSocket();
      pullLatestMessages();
    }
  });

  init();
  setInterval(() => { init(); pullLatestMessages(); }, 2500);
})();
