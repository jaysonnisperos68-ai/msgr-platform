(function(){
  const style = document.createElement('style');
  style.textContent = `
    html, body {
      position: fixed !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      overflow: hidden !important;
      overscroll-behavior: none !important;
      touch-action: manipulation;
    }
    #chat-area {
      height: 100% !important;
      max-height: 100% !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
    }
    #messages {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      overflow-anchor: none !important;
      overscroll-behavior: contain !important;
      scroll-behavior: auto !important;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y !important;
    }
    #input-bar {
      flex-shrink: 0 !important;
      position: relative !important;
      bottom: auto !important;
    }
  `;
  document.head.appendChild(style);

  let lastMsgCount = 0;
  let lastChatTitle = '';
  let userScrolledUp = false;
  let forceSnap = true;
  let isTouching = false;

  function snapBottom() {
    const box = document.getElementById('messages');
    if (!box || isTouching) return;
    box.scrollTop = box.scrollHeight;
  }

  function init() {
    const box = document.getElementById('messages');
    if (!box || box._mobileSteadyLock) return;
    box._mobileSteadyLock = true;

    box.addEventListener('touchstart', () => { isTouching = true; }, { passive: true });
    box.addEventListener('touchend', () => { setTimeout(() => { isTouching = false; }, 250); }, { passive: true });

    box.addEventListener('scroll', () => {
      const dist = box.scrollHeight - box.scrollTop - box.clientHeight;
      userScrolledUp = dist > 60;
    }, { passive: true });

    const userList = document.getElementById('user-list');
    if (userList) {
      userList.addEventListener('click', () => {
        userScrolledUp = false;
        forceSnap = true;
        lastMsgCount = 0;
        setTimeout(snapBottom, 80);
        setTimeout(snapBottom, 300);
      }, true);
    }

    const form = document.getElementById('chat-form') || document.getElementById('input-bar');
    if (form) form.addEventListener('submit', () => { userScrolledUp = false; forceSnap = true; }, true);
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.addEventListener('click', () => { userScrolledUp = false; forceSnap = true; }, true);

    const obs = new MutationObserver(() => {
      const titleEl = document.getElementById('chat-title');
      const curTitle = titleEl ? titleEl.textContent.trim() : '';
      const curCount = box.children.length;

      if (curTitle !== lastChatTitle) {
        lastChatTitle = curTitle;
        userScrolledUp = false;
        forceSnap = true;
      }

      if (forceSnap) {
        snapBottom();
        if (curCount > 0) {
          lastMsgCount = curCount;
          setTimeout(() => { forceSnap = false; }, 450);
        }
        return;
      }

      if (curCount > lastMsgCount) {
        lastMsgCount = curCount;
        if (!userScrolledUp) snapBottom();
      } else {
        lastMsgCount = curCount;
      }
    });
    obs.observe(box, { childList: true });
  }

  setInterval(init, 300);
  window.addEventListener('DOMContentLoaded', init);
})();