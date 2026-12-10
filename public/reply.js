(function(){
  let activeReply = null;
  let lastTap = 0;

  const style = document.createElement('style');
  style.textContent = `
    #msgr-reply-preview {
      display: none !important;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      background: #1e1e26;
      border-top: 1px solid #333;
      border-left: 4px solid #0084ff;
      font-size: 13px; display: inline-flex; align-items: center; justify-content: center; opacity: 0.65;
      color: #ddd;
      gap: 10px;
      flex-shrink: 0;
    }
    #msgr-reply-preview.show-rep { display: flex !important; }
    #msgr-reply-preview .rep-info { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    #msgr-reply-preview .rep-name { color: #0084ff; font-weight: bold; font-size: 12px; display: block; }
    #msgr-reply-cancel { background: none; border: none; color: #aaa; font-size: 18px; cursor: pointer; padding: 0 4px; }
    #msgr-reply-cancel:hover { color: #fff; }
    .msgr-quote-box {
      background: rgba(0, 0, 0, 0.25);
      border-left: 3px solid rgba(255, 255, 255, 0.7);
      padding: 5px 9px;
      border-radius: 8px;
      margin-bottom: 6px;
      font-size: 12px;
      opacity: 0.9;
    }
    .msg.theirs .msgr-quote-box { border-left-color: #0084ff; background: rgba(255, 255, 255, 0.06); }
    .msgr-quote-sender { font-weight: 700; font-size: 11px; margin-bottom: 2px; opacity: 0.85; }
    .msgr-quote-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 240px; }
    .msgr-reply-trigger {
      background: transparent;
      border: none;
      color: #9ca3af;
      cursor: pointer;
      font-size: 13px;
      padding: 2px 5px;
      border-radius: 50%;
    }
    .msgr-reply-trigger:hover { background: rgba(255,255,255,0.12); color: #fff; }
  `;
  document.head.appendChild(style);

  const previewBar = document.createElement('div');
  previewBar.id = 'msgr-reply-preview';
  previewBar.innerHTML = '<div class="rep-info"><span class="rep-name" id="msgr-rep-name"></span><span id="msgr-rep-text"></span></div><button type="button" id="msgr-reply-cancel" title="Cancel reply">✕</button>';

  function mountPreview() {
    const inputBar = document.getElementById('input-bar');
    if (inputBar && !document.getElementById('msgr-reply-preview')) {
      inputBar.parentNode.insertBefore(previewBar, inputBar);
      document.getElementById('msgr-reply-cancel').onclick = clearReply;
    }
  }

  function setReply(sender, text) {
    mountPreview();
    activeReply = { sender: sender || 'Someone', text: text || '📷 Photo' };
    document.getElementById('msgr-rep-name').textContent = 'Replying to ' + activeReply.sender;
    document.getElementById('msgr-rep-text').textContent = activeReply.text;
    previewBar.classList.add('show-rep');
    const inp = document.getElementById('msg-input');
    if (inp) inp.focus();
  }

  function clearReply() {
    activeReply = null;
    previewBar.classList.remove('show-rep');
  }

  function hookSocket() {
    if (typeof socket === 'undefined' || socket._replyHooked) return;
    socket._replyHooked = true;
    const origEmit = socket.emit.bind(socket);
    socket.emit = function(ev, payload) {
      if (ev === 'chat message' && payload && typeof payload === 'object' && activeReply) {
        const txt = String(payload.text || '');
        if (!txt.startsWith('__')) {
          payload.replyTo = { sender: activeReply.sender, text: activeReply.text };
          clearReply();
        }
      }
      return origEmit.apply(socket, arguments);
    };
  }

  function getBubbleInfo(msgEl) {
    const msgsContainer = document.getElementById('messages');
    const domMsgs = msgsContainer ? Array.from(msgsContainer.querySelectorAll('.msg')) : [];
    const idx = domMsgs.indexOf(msgEl);
    const filtered = (typeof allMessages !== 'undefined' && Array.isArray(allMessages))
      ? allMessages.filter(m => typeof currentChat === 'undefined' ? true : (currentChat === 'global' ? m.to === 'global' : (String(currentChat).startsWith('group:') ? m.to === currentChat : ((m.fromUser === currentUser && m.to === currentChat) || (m.fromUser === currentChat && m.to === currentUser)))))
      : [];
    if (idx !== -1 && filtered[idx]) {
      const m = filtered[idx];
      return { sender: m.fromUser || 'User', text: m.text || (m.image ? '📷 Photo' : 'Message') };
    }
    const isMine = msgEl.classList.contains('mine');
    const senderEl = msgEl.querySelector('.msg-sender');
    let sender = isMine ? (typeof currentUser !== 'undefined' ? currentUser : 'You') : (senderEl ? senderEl.textContent.trim() : (typeof currentChat !== 'undefined' && currentChat !== 'global' ? currentChat : 'User')); if (sender === 'global') sender = 'User';
    const clone = msgEl.cloneNode(true);
    clone.querySelectorAll('.msg-sender, .msg-time, .msgr-side-meta, .msgr-react-bar, .msgr-quote-box').forEach(el => el.remove());
    let text = clone.textContent.trim();
    if (!text && msgEl.querySelector('img')) text = '📷 Photo';
    return { sender, text: text || 'Message' };
  }

  function enhanceBubbles() {
    mountPreview();
    hookSocket();
    const msgsContainer = document.getElementById('messages');
    if (!msgsContainer) return;

    const filtered = (typeof allMessages !== 'undefined' && Array.isArray(allMessages))
      ? allMessages.filter(m => {
          if (typeof currentChat === 'undefined') return true;
          if (currentChat === 'global') return m.to === 'global';
          return (m.fromUser === currentUser && m.to === currentChat) || (m.fromUser === currentChat && m.to === currentUser);
        })
      : [];

    const domMsgs = Array.from(msgsContainer.querySelectorAll('.msg'));
    domMsgs.forEach((el, idx) => {
      const dataObj = filtered[idx];
      if (dataObj && dataObj.replyTo && dataObj.replyTo.text && el.dataset.rKey && !el.querySelector('.msgr-quote-box')) {
        const qBox = document.createElement('div');
        qBox.className = 'msgr-quote-box';
        const qSender = document.createElement('div');
        qSender.className = 'msgr-quote-sender';
        qSender.textContent = '↩ ' + (dataObj.replyTo.sender || 'Message');
        const qText = document.createElement('div');
        qText.className = 'msgr-quote-text';
        qText.textContent = dataObj.replyTo.text;
        qBox.appendChild(qSender);
        qBox.appendChild(qText);

        const senderHeader = el.querySelector('.msg-sender');
        if (senderHeader && senderHeader.nextSibling) {
          el.insertBefore(qBox, senderHeader.nextSibling);
        } else {
          el.insertBefore(qBox, el.firstChild);
        }
      }

      if (!el.dataset.replyReady) {
        el.dataset.replyReady = '1';
        el.style.position = 'relative';

        el.addEventListener('dblclick', () => {
          const info = dataObj ? { sender: dataObj.fromUser || 'User', text: dataObj.text || (dataObj.image ? '📷 Photo' : 'Message') } : getBubbleInfo(el);
          setReply(info.sender, info.text);
        });
        el.addEventListener('touchend', () => {
          const now = Date.now();
          if (now - lastTap < 300) {
            const info = getBubbleInfo(el);
            setReply(info.sender, info.text);
          }
          lastTap = now;
        });

        const tryAttachBtn = () => {
          const meta = el.querySelector('.msgr-side-meta');
          if (meta && !meta.querySelector('.msgr-reply-trigger')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'msgr-reply-trigger';
            btn.title = 'Reply';
            btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"></polyline><path d="M20 20v-7a4 4 0 0 0-4-4H4"></path></svg>';
            btn.onclick = (e) => {
              e.stopPropagation();
              const info = getBubbleInfo(el);
              setReply(info.sender, info.text);
            };
            meta.insertBefore(btn, meta.firstChild);
          }
        };
        tryAttachBtn();
        setTimeout(tryAttachBtn, 250);
      }
    });
  }

  setInterval(enhanceBubbles, 350);
  window.addEventListener('DOMContentLoaded', enhanceBubbles);
})();