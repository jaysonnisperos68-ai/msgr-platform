(function(){
  function fixTimes() {
    if (typeof allMessages === 'undefined' || typeof currentChat === 'undefined') return;
    const filtered = allMessages.filter(m => currentChat === 'global' ? m.to === 'global' : ((m.fromUser === currentUser && m.to === currentChat) || (m.fromUser === currentChat && m.to === currentUser)));
    const domMsgs = document.querySelectorAll('#messages .msg');
    domMsgs.forEach((el, idx) => {
      const m = filtered[idx];
      if (!m || !m.createdAt || el.dataset.phTime) return;
      const phTime = new Date(m.createdAt).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' });
      const timeEl = el.querySelector('.msg-time');
      if (timeEl && timeEl.firstChild && timeEl.firstChild.nodeType === 3) {
        timeEl.firstChild.nodeValue = phTime + ' ';
      }
      const sideMeta = el.querySelector('.msgr-side-meta');
      if (sideMeta) {
        sideMeta.childNodes.forEach(n => {
          if (n.nodeType === 3 && /\d{1,2}:\d{2}/.test(n.nodeValue)) {
            n.nodeValue = n.nodeValue.replace(/\d{1,2}:\d{2}\s*(AM|PM)?/i, phTime);
          }
        });
      }
      el.dataset.phTime = '1';
    });
  }
  setInterval(fixTimes, 400);
})();