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

  let pinnedAtBottom = true;
  let savedPos = 0;
  let lastChat = '';
  let lastCount = 0;

  function applyPos(box) {
    if (!box) return;
    if (pinnedAtBottom) {
      box.scrollTop = box.scrollHeight;
      savedPos = box.scrollTop;
    } else {
      box.scrollTop = savedPos;
    }
  }

  function init() {
    const box = document.getElementById('messages');
    if (!box || box._rockSolid) return;
    box._rockSolid = true;

    // Track ONLY real user scroll gestures (finger swipe or mouse wheel)
    let userInteracting = false;
    let interactTimer = null;
    const markUser = () => {
      userInteracting = true;
      clearTimeout(interactTimer);
      interactTimer = setTimeout(() => { userInteracting = false; }, 300);
    };

    box.addEventListener('touchstart', markUser, { passive: true });
    box.addEventListener('touchmove', markUser, { passive: true });
    box.addEventListener('wheel', markUser, { passive: true });

    box.addEventListener('scroll', () => {
      // Ignore synthetic scroll=0 resets caused by innerHTML rebuilds when user isn't touching
      if (!userInteracting && box.scrollTop === 0 && savedPos > 50) {
        applyPos(box);
        return;
      }
      if (userInteracting) {
        savedPos = box.scrollTop;
        const distFromBottom = box.scrollHeight - box.scrollTop - box.clientHeight;
        pinnedAtBottom = distFromBottom <= 45;
      }
    }, { passive: true });

    // Kapag pumindot ng ibang convo sa sidebar -> diretso agad sa current (pinakababang) message
    const userList = document.getElementById('user-list');
    if (userList) {
      userList.addEventListener('click', () => {
        pinnedAtBottom = true;
        lastCount = 0;
        requestAnimationFrame(() => applyPos(box));
      }, true);
    }

    // Kapag nag-send ng message -> diretso agad sa current message
    const form = document.getElementById('chat-form') || document.getElementById('input-bar');
    if (form) form.addEventListener('submit', () => { pinnedAtBottom = true; requestAnimationFrame(() => applyPos(box)); }, true);
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.addEventListener('click', () => { pinnedAtBottom = true; requestAnimationFrame(() => applyPos(box)); }, true);

    // Synchronous instant restore kapag nag-rebuild o nadagdagan ang bubbles (zero flicker/jump)
    const obs = new MutationObserver(() => {
      const titleEl = document.getElementById('chat-title');
      const curChat = titleEl ? titleEl.textContent.trim() : '';
      const curCount = box.children.length;

      if (curChat !== lastChat) {
        lastChat = curChat;
        pinnedAtBottom = true;
      }
      if (curCount > lastCount && lastCount > 0) {
        // May bagong message na dumating
        if (pinnedAtBottom) applyPos(box);
      } else {
        // Re-render lang ng existing messages -> ibalik agad sa eksaktong posisyon nang walang galaw
        applyPos(box);
      }
      lastCount = curCount;
    });
    obs.observe(box, { childList: true });

    // Initial snap sa current message pagka-open
    pinnedAtBottom = true;
    applyPos(box);
    setTimeout(() => applyPos(box), 150);
    setTimeout(() => applyPos(box), 500);
  }

  setInterval(init, 200);
  window.addEventListener('DOMContentLoaded', init);
})();