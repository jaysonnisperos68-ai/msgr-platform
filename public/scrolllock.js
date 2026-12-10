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

  let snapToBottomUntil = Date.now() + 2500;
  let userScrolledUp = false;

  function jumpToLatest() {
    const box = document.getElementById('messages');
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function triggerOpenSnap() {
    userScrolledUp = false;
    snapToBottomUntil = Date.now() + 1800;
    jumpToLatest();
    requestAnimationFrame(jumpToLatest);
    setTimeout(jumpToLatest, 120);
    setTimeout(jumpToLatest, 350);
    setTimeout(jumpToLatest, 700);
  }

  function init() {
    const box = document.getElementById('messages');
    if (!box || box._latestReady) return;
    box._latestReady = true;

    triggerOpenSnap();

    // Detect kung kusa kang nag-scroll paitaas para magbasa ng lumang chat
    box.addEventListener('scroll', () => {
      if (Date.now() < snapToBottomUntil) return;
      const distFromBottom = box.scrollHeight - box.scrollTop - box.clientHeight;
      userScrolledUp = distFromBottom > 80;
    }, { passive: true });

    // Kapag pumindot ka ng ibang ka-chat sa sidebar -> diretso agad sa current/latest message
    const userList = document.getElementById('user-list');
    if (userList) {
      userList.addEventListener('click', () => {
        triggerOpenSnap();
      }, true);
    }

    // Kapag nag-send ng message -> diretso sa current/latest message
    const form = document.getElementById('chat-form') || document.getElementById('input-bar');
    if (form) form.addEventListener('submit', triggerOpenSnap, true);
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.addEventListener('click', triggerOpenSnap, true);

    // Kapag nag-load ang images sa chat, manatili sa pinakababa kung kaka-open lang ng convo
    box.addEventListener('load', () => {
      if (!userScrolledUp || Date.now() < snapToBottomUntil) jumpToLatest();
    }, true);

    const obs = new MutationObserver(() => {
      if (Date.now() < snapToBottomUntil || !userScrolledUp) {
        jumpToLatest();
      }
    });
    obs.observe(box, { childList: true, subtree: true });
  }

  
  function cleanStrayX() {
    document.querySelectorAll('#chat-area > div').forEach(el => {
      if (['chat-header','messages','typing-indicator','emoji-bar','input-bar','msgr-reply-preview'].includes(el.id)) return;
      const txt = el.textContent.trim();
      if ((!txt && !el.querySelector('input, img')) || txt === '✕' || txt === '×' || txt === 'X' || txt === 'x') {
        el.remove();
      }
    });
  }
  cleanStrayX();
  setInterval(cleanStrayX, 200);

  
  function killStrayXBar() {
    const inp = document.getElementById('input-bar');
    if (!inp) return;
    const inpRect = inp.getBoundingClientRect();
    document.querySelectorAll('div, section, header, footer').forEach(el => {
      if (['chat-header','messages','input-bar','msgr-reply-preview','msgr-plus-drawer','msgr-stk-tray','sidebar','auth-screen'].includes(el.id)) return;
      if (el.contains(inp) || inp.contains(el)) return;
      const r = el.getBoundingClientRect();
      // Kung nasa ibabaw mismo ng input-bar (within 70px above) at halos kasing-lapad ng chat area
      if (r.height > 10 && r.height < 80 && r.width > 150 && r.bottom <= inpRect.top + 5 && r.top >= inpRect.top - 90) {
        const hasInput = el.querySelector('input, textarea');
        const txt = el.textContent.trim();
        if (!hasInput && (txt === '' || txt === '✕' || txt === '×' || txt === 'X' || txt === 'x')) {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    });
  }
  setInterval(killStrayXBar, 150);

  setInterval(init, 300);
  window.addEventListener('DOMContentLoaded', init);
})();