(function(){
  function fixTimes() {
    if (typeof allMessages === 'undefined' || typeof currentChat === 'undefined') return;
    const filtered = allMessages.filter(m => currentChat === 'global' ? m.to === 'global' : (String(currentChat).startsWith('group:') ? m.to === currentChat : ((m.fromUser === currentUser && m.to === currentChat) || (m.fromUser === currentChat && m.to === currentUser))));
    const domMsgs = document.querySelectorAll('#messages .msg');
    domMsgs.forEach((el, idx) => {
      const m = filtered[idx];
      if (!m || !m.createdAt || !el.dataset.rKey || el.dataset.phTimeDone) return;
      const phTime = new Date(m.createdAt).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' });
      const sideSpan = el.querySelector('.msgr-side-meta > span');
      if (sideSpan) sideSpan.textContent = phTime;
      const timeEl = el.querySelector('.msg-time');
      if (timeEl && timeEl.firstChild && timeEl.firstChild.nodeType === 3) {
        timeEl.firstChild.nodeValue = phTime + ' ';
      }
      el.dataset.phTimeDone = '1';
    });
  }
  setInterval(fixTimes, 300);
})();