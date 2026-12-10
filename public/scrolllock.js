(function(){
  const style = document.createElement('style');
  style.textContent = `
    html, body {
      overscroll-behavior: none !important;
      touch-action: pan-x pan-y;
    }
    #messages {
      overflow-anchor: none !important;
      overscroll-behavior-y: contain !important;
      scroll-behavior: auto !important;
      -webkit-overflow-scrolling: touch;
    }
  `;
  document.head.appendChild(style);

  let savedScrollTop = null;
  let isUserScrolling = false;
  let scrollTimer = null;
  let forceBottom = false;

  function initLock() {
    const box = document.getElementById('messages');
    if (!box || box._scrollLocked) return;
    box._scrollLocked = true;

    const isNearBottom = () => (box.scrollHeight - box.scrollTop - box.clientHeight) < 90;

    box.addEventListener('scroll', () => {
      isUserScrolling = true;
      savedScrollTop = box.scrollTop;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { isUserScrolling = false; }, 180);
    }, { passive: true });

    const form = document.getElementById('chat-form') || document.querySelector('#input-bar');
    if (form) {
      form.addEventListener('submit', () => { forceBottom = true; }, true);
    }
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) {
      sendBtn.addEventListener('click', () => { forceBottom = true; }, true);
    }

    const obs = new MutationObserver(() => {
      if (forceBottom) {
        forceBottom = false;
        box.scrollTop = box.scrollHeight;
        savedScrollTop = box.scrollTop;
        return;
      }
      if (!isUserScrolling && savedScrollTop !== null && !isNearBottom()) {
        box.scrollTop = savedScrollTop;
      }
    });
    obs.observe(box, { childList: true, subtree: true });
  }

  setInterval(initLock, 400);
  window.addEventListener('DOMContentLoaded', initLock);
})();