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
  `;
  document.head.appendChild(style);

  let openingUntil = Date.now() + 2500;
  let pinnedAtBottom = true;
  let savedPos = 0;
  let lastChat = '';
  let lastCount = 0;
  let userInteracting = false;
  let interactTimer = null;

  function goBottom(box) {
    if (!box) return;
    box.scrollTop = box.scrollHeight + 9999;
    savedPos = box.scrollTop;
  }

  function startConvoOpenWindow(box) {
    pinnedAtBottom = true;
    userInteracting = false;
    openingUntil = Date.now() + 1600;
    goBottom(box);
    requestAnimationFrame(() => goBottom(box));
    setTimeout(() => goBottom(box), 100);
    setTimeout(() => goBottom(box), 300);
    setTimeout(() => goBottom(box), 600);
    setTimeout(() => goBottom(box), 1000);
  }

  function init() {
    const box = document.getElementById('messages');
    if (!box || box._exactLatest) return;
    box._exactLatest = true;

    startConvoOpenWindow(box);

    const markUser = () => {
      openingUntil = 0; // kapag nag-swipe ang user, bawiin agad ang opening lock
      userInteracting = true;
      clearTimeout(interactTimer);
      interactTimer = setTimeout(() => { userInteracting = false; }, 300);
    };

    box.addEventListener('touchstart', markUser, { passive: true });
    box.addEventListener('touchmove', markUser, { passive: true });
    box.addEventListener('wheel', markUser, { passive: true });

    box.addEventListener('scroll', () => {
      if (Date.now() < openingUntil && !userInteracting) {
        if (box.scrollHeight - box.scrollTop - box.clientHeight > 5) goBottom(box);
        return;
      }
      if (!userInteracting && box.scrollTop === 0 && savedPos > 50) {
        box.scrollTop = pinnedAtBottom ? box.scrollHeight : savedPos;
        return;
      }
      if (userInteracting) {
        savedPos = box.scrollTop;
        pinnedAtBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) <= 45;
      }
    }, { passive: true });

    // Kapag pumindot ng kahit anong convo sa sidebar -> diretso sa current message
    const userList = document.getElementById('user-list');
    if (userList) {
      userList.addEventListener('click', () => {
        lastCount = 0;
        startConvoOpenWindow(box);
      }, true);
    }

    // Kapag nag-send ng message -> diretso sa current message
    const form = document.getElementById('chat-form') || document.getElementById('input-bar');
    if (form) form.addEventListener('submit', () => startConvoOpenWindow(box), true);
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.addEventListener('click', () => startConvoOpenWindow(box), true);

    // Kapag lumaki ang height habang naglo-load ang quotes/images/reactions sa pagbukas ng convo
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if ((Date.now() < openingUntil || pinnedAtBottom) && !userInteracting) {
          goBottom(box);
        }
      });
      ro.observe(box);
    }

    const obs = new MutationObserver(() => {
      const titleEl = document.getElementById('chat-title');
      const curChat = titleEl ? titleEl.textContent.trim() : '';
      const curCount = box.children.length;

      if (curChat !== lastChat) {
        lastChat = curChat;
        startConvoOpenWindow(box);
        lastCount = curCount;
        return;
      }

      if (Date.now() < openingUntil && !userInteracting) {
        goBottom(box);
      } else if (curCount > lastCount && lastCount > 0) {
        if (pinnedAtBottom && !userInteracting) goBottom(box);
      } else if (!userInteracting) {
        box.scrollTop = pinnedAtBottom ? box.scrollHeight : savedPos;
      }
      lastCount = curCount;
    });
    obs.observe(box, { childList: true, subtree: true });
  }

  setInterval(init, 200);
  window.addEventListener('DOMContentLoaded', init);
})();