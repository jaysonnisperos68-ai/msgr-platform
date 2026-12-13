(function(){
  let lastSig = "";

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
      const lastItem = fresh[fresh.length - 1];
      const sig = fresh.length + ":" + String(lastItem._id || lastItem.id || lastItem.text || "");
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
    } catch (e) {}
  }

  function init() {
    if (typeof socket !== "undefined" && !socket._rtCleanBound) {
      socket._rtCleanBound = true;
      socket.on("connect", () => { rebindSocket(); pullLatestMessages(); });
      socket.io.on("reconnect", () => { rebindSocket(); pullLatestMessages(); });
      socket.on("chat message", () => setTimeout(pullLatestMessages, 200));
      socket.on("private message", () => setTimeout(pullLatestMessages, 200));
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
  setInterval(() => { init(); pullLatestMessages(); }, 3000);
})();
