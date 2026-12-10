(function(){
  let myGroups = [], knownUsers = [], groupUnread = {};
  const style = document.createElement('style');
  style.textContent = `
    #msgr-new-grp-btn { margin:6px 8px 4px; padding:8px 12px; border-radius:10px; border:1px dashed #0084ff88; background:rgba(0,132,255,0.12); color:#4da6ff; font-size:13px; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; width:calc(100% - 16px); }
    #msgr-group-section { padding:2px 8px 6px; border-bottom:1px solid #262626; margin-bottom:4px; }
    .msgr-grp-label { padding:6px 8px 4px; font-size:10px; text-transform:uppercase; color:#888; letter-spacing:0.6px; }
    #msgr-grp-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.8); z-index:2147483640; align-items:center; justify-content:center; padding:16px; }
    #msgr-grp-modal.open { display:flex; }
    .msgr-grp-card { background:#1c1c24; border:1px solid #333; border-radius:16px; width:100%; max-width:360px; padding:18px; color:#fff; display:flex; flex-direction:column; gap:12px; }
    #msgr-grp-name-inp { width:100%; padding:10px 12px; border-radius:10px; border:1px solid #3a3a4a; background:#262630; color:#fff; font-size:14px; outline:none; }
    #msgr-grp-members-list { max-height:200px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; }
    .msgr-grp-member-opt { display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:10px; background:#24242e; cursor:pointer; font-size:14px; }
    .msgr-grp-actions { display:flex; gap:8px; justify-content:flex-end; }
    .msgr-grp-actions button { padding:9px 14px; border-radius:10px; border:none; font-weight:bold; font-size:13px; cursor:pointer; }
  `;
  document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.id = 'msgr-grp-modal';
  modal.innerHTML = '<div class="msgr-grp-card"><h3 style="font-size:17px;color:#0084ff;">👥 Create Group Chat</h3><input type="text" id="msgr-grp-name-inp" placeholder="Group name (e.g. Barkada)" maxlength="40" /><div style="font-size:12px;color:#aaa;">Select members:</div><div id="msgr-grp-members-list"></div><div class="msgr-grp-actions"><button type="button" id="msgr-grp-cancel" style="background:#2c2c38;color:#ccc;">Cancel</button><button type="button" id="msgr-grp-save" style="background:#0084ff;color:#fff;">Create</button></div></div>';
  document.body.appendChild(modal);

  function openModal() {
    const list = document.getElementById('msgr-grp-members-list');
    const me = typeof currentUser !== 'undefined' ? currentUser : '';
    const others = knownUsers.filter(u => u && u !== me);
    list.innerHTML = others.length ? others.map(u => '<label class="msgr-grp-member-opt"><input type="checkbox" value="' + u + '"><span>' + u + '</span></label>').join('') : '<div style="color:#888;font-size:13px;padding:8px;">No other users yet.</div>';
    document.getElementById('msgr-grp-name-inp').value = '';
    modal.classList.add('open');
  }
  document.getElementById('msgr-grp-cancel').onclick = () => modal.classList.remove('open');
  document.getElementById('msgr-grp-save').onclick = () => {
    const name = document.getElementById('msgr-grp-name-inp').value.trim();
    if (!name) return alert('Ilagay ang Group Name.');
    const checked = Array.from(document.querySelectorAll('#msgr-grp-members-list input:checked')).map(cb => cb.value);
    if (typeof socket !== 'undefined') socket.emit('create group', { name, members: checked });
    modal.classList.remove('open');
  };

  function openGroupChat(grp) {
    const targetId = 'group:' + grp._id;
    groupUnread[targetId] = 0;
    try { currentChat = targetId; } catch (e) { window.currentChat = targetId; }
    const titleEl = document.getElementById('chat-title'), statusEl = document.getElementById('chat-status');
    if (titleEl) titleEl.textContent = '👥 ' + grp.name;
    if (statusEl) statusEl.textContent = (grp.members || []).join(', ');
    document.querySelectorAll('#user-list .chat-item, #msgr-group-section .chat-item').forEach(el => el.classList.remove('active'));
    const activeItem = document.getElementById('grp-item-' + grp._id);
    if (activeItem) activeItem.classList.add('active');
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
    if (typeof renderMessages === 'function') renderMessages();
    renderGroups();
  }

  function renderGroups() {
    const ul = document.getElementById('user-list');
    if (!ul) return;
    if (!document.getElementById('msgr-new-grp-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'msgr-new-grp-btn'; btn.innerHTML = '＋ Create Group Chat'; btn.onclick = openModal;
      ul.parentNode.insertBefore(btn, ul);
    }
    let sec = document.getElementById('msgr-group-section');
    if (!sec) { sec = document.createElement('div'); sec.id = 'msgr-group-section'; ul.parentNode.insertBefore(sec, ul); }
    if (!myGroups.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    sec.innerHTML = '<div class="msgr-grp-label">Group Chats</div>';
    myGroups.forEach(grp => {
      const targetId = 'group:' + grp._id, isAct = typeof currentChat !== 'undefined' && currentChat === targetId, unread = groupUnread[targetId] || 0;
      const item = document.createElement('div');
      item.id = 'grp-item-' + grp._id;
      item.className = 'chat-item' + (isAct ? ' active' : '');
      item.innerHTML = '<div class="chat-left"><span>👥</span><span class="chat-name">' + grp.name + '</span></div>' + (unread > 0 ? '<span class="badge">' + unread + '</span>' : '');
      item.onclick = () => openGroupChat(grp);
      sec.appendChild(item);
    });
  }

  setInterval(() => {
    if (typeof socket !== 'undefined' && !socket._groupsBound) {
      socket._groupsBound = true;
      socket.on('login success', d => { if (d && Array.isArray(d.groups)) { myGroups = d.groups; renderGroups(); } });
      socket.on('group list', list => { if (Array.isArray(list)) { myGroups = list; renderGroups(); } });
      socket.on('group created', grp => { if (grp && grp._id && !myGroups.some(g => String(g._id) === String(grp._id))) { myGroups.unshift(grp); renderGroups(); } });
      socket.on('user directory', dir => { if (Array.isArray(dir)) knownUsers = dir.map(u => u.username); });
      socket.on('chat message', msg => { if (msg && String(msg.to || '').startsWith('group:') && (typeof currentChat === 'undefined' || currentChat !== msg.to)) { groupUnread[msg.to] = (groupUnread[msg.to] || 0) + 1; renderGroups(); } });
      socket.emit('get groups');
    }
    renderGroups();
  }, 400);
})();