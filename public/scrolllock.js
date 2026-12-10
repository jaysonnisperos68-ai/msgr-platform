(function(){
  const style = document.createElement('style');
  style.textContent = `
    html, body { overscroll-behavior: none !important; }
    #messages {
      overflow-anchor: none !important;
      overscroll-behavior-y: contain !important;
      scroll-behavior: auto !important;
    }
  `;
  document.head.appendChild(style);

  let lastMsgCount = 0;
  let lastChatTitle = '';
  let userScrolledUp = false;
  let forceSnap = true;

  function snapBottom() {
    const box = document.getElementById('messages');
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function init() {
    const box = document.getElementById('messages');
    if (!box || box._steadyLock) return;
    box._steadyLock = true;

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
        setTimeout(snapBottom, 60);
        setTimeout(snapBottom, 250);
      }, true);
    }

    const form = document.getElementById('chat-form') || document.getElementById('input-bar');
    if (form) form.addEventListener('submit', () => { userScrolledUp = false; forceSnap = true; }, true);
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.addEventListener('click', () => { userScrolledUp = false; forceSnap = true; }, true);

    // Gagalaw LANG kapag nagpalit ng convo o nadagdagan ng aktwal na bagong message bubble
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
          setTimeout(() => { forceSnap = false; }, 400);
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