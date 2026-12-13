(function(){
  function rebindAndSync() {
    if (typeof socket === "undefined") return;
    const me = (typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "";
    if (me) {
      socket.emit("register", me);
      socket.emit("join", me);
      socket.emit("request history");
    }
    if (typeof renderMessages === "function") renderMessages();
  }

  function attachRealtimeGuard() {
    if (typeof socket === "undefined" || socket._rtGuardBound) return;
    socket._rtGuardBound = true;

    socket.on("connect", rebindAndSync);
    socket.io.on("reconnect", rebindAndSync);

    socket.on("chat message", () => {
      if (typeof renderMessages === "function") renderMessages();
    });
    socket.on("private message", () => {
      if (typeof renderMessages === "function") renderMessages();
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (typeof socket !== "undefined" && !socket.connected) socket.connect();
      rebindAndSync();
    }
  });

  window.addEventListener("focus", rebindAndSync);
  attachRealtimeGuard();
  setInterval(attachRealtimeGuard, 2000);
})();
