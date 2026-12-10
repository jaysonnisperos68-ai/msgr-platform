(function(){
  const style = document.createElement('style');
  style.textContent = `
    #messages .msg.theirs {
      margin-left: 34px !important;
      position: relative !important;
    }
    .msgr-bubble-av {
      position: absolute !important;
      left: -34px !important;
      bottom: 2px !important;
      width: 26px !important;
      height: 26px !important;
      border-radius: 50% !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      font-size: 11px !important;
      font-weight: bold !important;
      color: #fff !important;
      background: #0084ff;
      background-size: cover !important;
      background-position: center !important;
      border: 1px solid rgba(255,255,255,0.22);
      flex-shrink: 0;
      user-select: none;
    }
  `;
  document.head.appendChild(style);

  function attachBubbleAvatars() {
    const box = document.getElementById('messages');
    if (!box || typeof allMessages === 'undefined' || typeof currentChat === 'undefined') return;

    const filtered = allMessages.filter(m => {
      if (currentChat === 'global') return m.to === 'global';
      if (String(currentChat).startsWith('group:')) return m.to === currentChat;
      return (m.fromUser === currentUser && m.to === currentChat) || (m.fromUser === currentChat && m.to === currentUser);
    });

    const bubbles = Array.from(box.querySelectorAll('.msg'));
    bubbles.forEach((el, idx) => {
      if (!el.classList.contains('theirs')) return;
      const m = filtered[idx];
      const sender = (m && m.fromUser) ? m.fromUser : (typeof currentChat === 'string' && !currentChat.startsWith('group:') && currentChat !== 'global' ? currentChat : '?');
      if (el.querySelector('.msgr-bubble-av')) return;

      let avEl;
      if (typeof window.msgrRenderOneLetterAvatar === 'function') {
        avEl = window.msgrRenderOneLetterAvatar(sender, 26);
        avEl.classList.add('msgr-bubble-av');
      } else {
        avEl = document.createElement('span');
        avEl.className = 'msgr-bubble-av';
        avEl.textContent = String(sender).charAt(0).toUpperCase();
      }
      el.appendChild(avEl);
    });
  }

  setInterval(attachBubbleAvatars, 300);
  window.addEventListener('DOMContentLoaded', attachBubbleAvatars);
})();