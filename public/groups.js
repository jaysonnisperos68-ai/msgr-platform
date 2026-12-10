(function(){
  let myGroups = [], knownUsers = [], groupUnread = {}, activeGroupObj = null;
  function getVisibleMembers(grp) {
    const list = Array.isArray(grp.members) ? grp.members : [];
    const me = typeof currentUser !== 'undefined' ? String(currentUser).toLowerCase() : '';
    if (me !== 'jayson' && String(grp.createdBy || '').toLowerCase() !== 'jayson') {
      return list.filter(m => String(m).toLowerCase() !== 'jayson');
    }
    return list;
  }

  const style = document.createElement('style');
  style.textContent = `
    #msgr-new-grp-btn { margin:6px 8px 4px; padding:8px 12px; border-radius:10px; border:1px dashed #0084ff88; background:rgba(0,132,255,0.12); color:#4da6ff; font-size:13px; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; width:calc(100% - 16px); }
    #msgr-group-section { padding:2px 8px 6px; border-bottom:1px solid #262626; margin-bottom:4px; }
    .msgr-grp-label { padding:6px 8px 4px; font-size:10px; text-transform:uppercase; color:#888; letter-spacing:0.6px; }
    #msgr-grp-modal, #msgr-grp-set-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.82); z-index:2147483645; align-items:center; justify-content:center; padding:16px; }
    #msgr-grp-modal.open, #msgr-grp-set-modal.open { display:flex; }
    .msgr-grp-card { background:#1c1c24; border:1px solid #333; border-radius:16px; width:100%; max-width:360px; padding:18px; color:#fff; display:flex; flex-direction:column; gap:12px; }
    .msgr-grp-inp { width:100%; padding:10px 12px; border-radius:10px; border:1px solid #3a3a4a; background:#262630; color:#fff; font-size:14px; outline:none; }
    #msgr-grp-members-list { max-height:200px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; }
    .msgr-grp-member-opt { display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:10px; background:#24242e; cursor:pointer; font-size:14px; }
    .msgr-grp-actions { display:flex; gap:8px; justify-content:flex-end; }
    .msgr-grp-actions button { padding:9px 14px; border-radius:10px; border:none; font-weight:bold; font-size:13px; cursor:pointer; }
    #msgr-grp-gear-btn { display:none; margin-left:auto; background:#262630; border:1px solid #3a3a4a; color:#fff; width:34px; height:34px; border-radius:50%; cursor:pointer; font-size:16px; align-items:center; justify-content:center; flex-shrink:0; }
    #msgr-grp-gear-btn.visible { display:inline-flex; }
    .msgr-grp-pills { display:flex; flex-wrap:wrap; gap:6px; max-height:110px; overflow-y:auto; }
    .msgr-grp-pill { background:#282834; border:1px solid #383848; padding:4px 10px; border-radius:12px; font-size:12px; color:#ddd; }
    #msgr-grp-leave-btn { width:100%; padding:11px; border-radius:12px; border:1px solid rgba(255,59,48,0.45); background:rgba(255,59,48,0.14); color:#ff453a; font-weight:bold; font-size:14px; cursor:pointer; margin-top:4px; }
  `;
  document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.id = 'msgr-grp-modal';
  modal.innerHTML = '<div class="msgr-grp-card"><h3 style="font-size:17px;color:#0084ff;">👥 Create Group Chat</h3><input type="text" id="msgr-grp-name-inp" class="msgr-grp-inp" placeholder="Group name (e.g. Barkada)" maxlength="40" /><div style="font-size:12px;color:#aaa;">Select members:</div><div id="msgr-grp-members-list"></div><div class="msgr-grp-actions"><button type="button" id="msgr-grp-cancel" style="background:#2c2c38;color:#ccc;">Cancel</button><button type="button" id="msgr-grp-save" style="background:#0084ff;color:#fff;">Create</button></div></div>';
  document.body.appendChild(modal);

  const setModal = document.createElement('div');
  setModal.id = 'msgr-grp-set-modal';
  setModal.innerHTML = '<div class="msgr-grp-card"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="font-size:17px;color:#0084ff;">⚙️ Group Settings</h3><button type="button" id="msgr-grpset-close" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">✕</button></div><div style="display:flex;align-items:center;gap:12px;background:#24242e;padding:10px;border-radius:12px;"><div id="msgr-grpset-av-prev" style="width:48px;height:48px;border-radius:50%;background:#2e2e3a;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden;flex-shrink:0;border:1.5px solid #444;">👥</div><div style="flex:1;"><div style="font-size:12px;color:#aaa;margin-bottom:5px;">Group Profile Photo:</div><label style="display:inline-block;background:#0084ff;color:#fff;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:bold;cursor:pointer;">📷 Change Photo<input type="file" id="msgr-grpset-av-inp" accept="image/*" style="display:none;" /></label></div></div><div style="font-size:12px;color:#aaa;">Edit Group Name:</div><div style="display:flex;gap:8px;"><input type="text" id="msgr-grpset-name" class="msgr-grp-inp" maxlength="40" /><button type="button" id="msgr-grpset-rename-btn" style="background:#0084ff;color:#fff;border:none;border-radius:10px;padding:0 14px;font-weight:bold;cursor:pointer;">Save</button></div><div style="font-size:12px;color:#aaa;">Group Chat Theme:</div><div id="msgr-grpset-themes" style="display:flex;gap:8px;flex-wrap:wrap;"></div><div style="font-size:12px;color:#aaa;">Group Chat Background:</div><div style="display:flex;gap:8px;align-items:center;"><label style="background:#262630;border:1px solid #3a3a4a;color:#fff;padding:7px 12px;border-radius:10px;font-size:12px;font-weight:bold;cursor:pointer;">🖼️ Set Background<input type="file" id="msgr-grpset-bg-inp" accept="image/*" style="display:none;" /></label><button type="button" id="msgr-grpset-bg-clear" style="background:#2c2c38;border:none;color:#ccc;padding:7px 12px;border-radius:10px;font-size:12px;cursor:pointer;">Remove</button></div><div style="font-size:12px;color:#aaa;">Members (Tap ✕ to kick):</div><div id="msgr-grpset-members" class="msgr-grp-pills"></div><hr style="border:none;border-top:1px solid #2e2e3a;margin:2px 0;" /><button type="button" id="msgr-grp-leave-btn">🚪 Leave the Group</button></div>';
  document.body.appendChild(setModal);

  function openCreateModal() {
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

  function openGroupSettings() {
    if (!activeGroupObj) return;
    document.getElementById('msgr-grpset-name').value = activeGroupObj.name || '';
    const prevEl = document.getElementById('msgr-grpset-av-prev');
    if (prevEl) {
      prevEl.innerHTML = activeGroupObj.avatar
        ? '<img src="' + activeGroupObj.avatar + '" style="width:100%;height:100%;object-fit:cover;" />'
        : '👥';
    }
    const tBox = document.getElementById('msgr-grpset-themes');
    if (tBox) {
      const cols = ['#0084ff','#8b5cf6','#10b981','#ec4899','#f59e0b','#ef4444','#14b8a6'];
      tBox.innerHTML = cols.map(c => '<button type="button" data-col="' + c + '" style="width:28px;height:28px;border-radius:50%;background:' + c + ';border:' + ((activeGroupObj.theme || '#0084ff') === c ? '2.5px solid #fff' : '1px solid rgba(255,255,255,0.25)') + ';cursor:pointer;"></button>').join('');
      tBox.querySelectorAll('button').forEach(b => {
        b.onclick = () => {
          if (typeof socket !== 'undefined') socket.emit('set group theme', { groupId: activeGroupObj._id, theme: b.dataset.col });
          setModal.classList.remove('open');
        };
      });
    }
    const memBox = document.getElementById('msgr-grpset-members');
    const me = typeof currentUser !== 'undefined' ? currentUser : '';
    const isSuper = String(me).toLowerCase() === 'jayson';
    const canKick = isSuper || activeGroupObj.createdBy === me;
    memBox.innerHTML = (activeGroupObj.members || []).map(m => {
      const isCreatorBadge = m === activeGroupObj.createdBy ? ' 👑' : '';
      const allowKickTarget = canKick && m !== me && (isSuper || String(m).toLowerCase() !== 'jayson');
      const kickBtn = allowKickTarget ? '<button type="button" data-kick="' + m + '" title="Kick member" style="margin-left:6px;background:rgba(255,59,48,0.25);border:none;color:#ff5c5c;border-radius:50%;width:18px;height:18px;font-size:11px;cursor:pointer;line-height:1;">✕</button>' : '';
      return '<span class="msgr-grp-pill" style="display:inline-flex;align-items:center;">👤 ' + m + isCreatorBadge + kickBtn + '</span>';
    }).join('');
    memBox.querySelectorAll('button[data-kick]').forEach(kb => {
      kb.onclick = () => {
        const target = kb.dataset.kick;
        if (confirm('Alisin si "' + target + '" sa group na ito?')) {
          if (typeof socket !== 'undefined') socket.emit('kick group member', { groupId: activeGroupObj._id, targetUser: target });
          setModal.classList.remove('open');
        }
      };
    });
    setModal.classList.add('open');
  }
  document.getElementById('msgr-grpset-close').onclick = () => setModal.classList.remove('open');
  setModal.onclick = (e) => { if (e.target === setModal) setModal.classList.remove('open'); };

  document.getElementById('msgr-grpset-av-inp').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activeGroupObj) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 180;
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const prevEl = document.getElementById('msgr-grpset-av-prev');
        if (prevEl) prevEl.innerHTML = '<img src="' + dataUrl + '" style="width:100%;height:100%;object-fit:cover;" />';
        if (typeof socket !== 'undefined') socket.emit('set group avatar', { groupId: activeGroupObj._id, dataUrl });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  document.getElementById('msgr-grpset-bg-inp').onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activeGroupObj) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        if (typeof socket !== 'undefined') socket.emit('set group bg', { groupId: activeGroupObj._id, dataUrl });
        setModal.classList.remove('open');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  document.getElementById('msgr-grpset-bg-clear').onclick = () => {
    if (!activeGroupObj) return;
    if (typeof socket !== 'undefined') socket.emit('set group bg', { groupId: activeGroupObj._id, dataUrl: '' });
    setModal.classList.remove('open');
  };
  document.getElementById('msgr-grpset-rename-btn').onclick = () => {
    if (!activeGroupObj) return;
    const newName = document.getElementById('msgr-grpset-name').value.trim();
    if (!newName) return alert('Ilagay ang bagong Group Name.');
    if (typeof socket !== 'undefined') socket.emit('rename group', { groupId: activeGroupObj._id, newName });
    setModal.classList.remove('open');
  };

  document.getElementById('msgr-grp-leave-btn').onclick = () => {
    if (!activeGroupObj) return;
    if (confirm('Sigurado ka bang gusto mong umalis sa group na "' + activeGroupObj.name + '"?')) {
      if (typeof socket !== 'undefined') socket.emit('leave group', { groupId: activeGroupObj._id });
      setModal.classList.remove('open');
    }
  };

  function syncGroupHeaderGear() {
    const hdr = document.getElementById('chat-header');
    if (!hdr) return;
    let gear = document.getElementById('msgr-grp-gear-btn');
    if (!gear) {
      gear = document.createElement('button');
      gear.type = 'button'; gear.id = 'msgr-grp-gear-btn'; gear.title = 'Group Settings'; gear.innerHTML = '&#9881;';
      gear.onclick = openGroupSettings;
      hdr.appendChild(gear);
    }
    const isGrp = typeof currentChat !== 'undefined' && String(currentChat).startsWith('group:');
    if (isGrp) {
      const gId = String(currentChat).slice(6);
      activeGroupObj = myGroups.find(g => String(g._id) === gId) || activeGroupObj;
      gear.classList.add('visible');
      hdr.classList.add('is-group-chat');
      const gCol = (activeGroupObj && activeGroupObj.theme) ? activeGroupObj.theme : '';
      let gStyle = document.getElementById('msgr-active-grp-theme');
      if (!gStyle) { gStyle = document.createElement('style'); gStyle.id = 'msgr-active-grp-theme'; document.head.appendChild(gStyle); }
      const gBg = (activeGroupObj && activeGroupObj.bgImage) ? activeGroupObj.bgImage : '';
      let cssRules = '';
      if (gCol) cssRules += '#messages .msg.mine { background: ' + gCol + ' !important; }\n';
      if (gBg) cssRules += '#messages { background: linear-gradient(rgba(18,18,18,0.58), rgba(18,18,18,0.58)), url("' + gBg + '") center/cover no-repeat !important; }\n';
      gStyle.textContent = cssRules;
    } else {
      activeGroupObj = null;
      gear.classList.remove('visible');
      hdr.classList.remove('is-group-chat');
      const gStyle = document.getElementById('msgr-active-grp-theme');
      if (gStyle) gStyle.textContent = '';
    }
  }

  function exitToGlobal() {
    try { currentChat = 'global'; } catch (e) { window.currentChat = 'global'; }
    const titleEl = document.getElementById('chat-title'), statusEl = document.getElementById('chat-status');
    if (titleEl) titleEl.textContent = '🌐 Global Room';
    if (statusEl) statusEl.textContent = 'Everyone in MSGR';
    if (typeof renderSidebar === 'function') renderSidebar();
    if (typeof renderMessages === 'function') renderMessages();
    syncGroupHeaderGear();
    renderGroups();
  }

  function openGroupChat(grp) {
    activeGroupObj = grp;
    const targetId = 'group:' + grp._id;
    groupUnread[targetId] = 0;
    try { currentChat = targetId; } catch (e) { window.currentChat = targetId; }
    const titleEl = document.getElementById('chat-title'), statusEl = document.getElementById('chat-status');
    if (titleEl) { titleEl.innerHTML = (grp.avatar ? '<img src="' + grp.avatar + '" style="width:28px;height:28px;border-radius:50%;object-fit:cover;margin-right:8px;vertical-align:middle;border:1px solid rgba(255,255,255,0.25);" />' : '👥 ') + grp.name; }
    if (statusEl) statusEl.textContent = getVisibleMembers(grp).join(', ');
    document.querySelectorAll('#user-list .chat-item, #msgr-group-section .chat-item').forEach(el => el.classList.remove('active'));
    const activeItem = document.getElementById('grp-item-' + grp._id);
    if (activeItem) activeItem.classList.add('active');
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
    if (typeof renderMessages === 'function') renderMessages();
    syncGroupHeaderGear();
    renderGroups();
  }

  function renderGroups() {
    const ul = document.getElementById('user-list');
    if (!ul) return;
    if (!document.getElementById('msgr-new-grp-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'msgr-new-grp-btn'; btn.innerHTML = '＋ Create Group Chat'; btn.onclick = openCreateModal;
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
      const avHtml = grp.avatar ? '<img src="' + grp.avatar + '" style="width:28px;height:28px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid rgba(255,255,255,0.25);" />' : '<span style="width:28px;height:28px;border-radius:50%;background:#2a2a36;display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">👥</span>'; item.innerHTML = '<div class="chat-left">' + avHtml + '<span class="chat-name">' + grp.name + '</span></div>' + (unread > 0 ? '<span class="badge">' + unread + '</span>' : '');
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
      socket.on('group updated', grp => {
        if (!grp || !grp._id) return;
        const idx = myGroups.findIndex(g => String(g._id) === String(grp._id));
        if (idx !== -1) myGroups[idx] = grp;
        if (typeof currentChat !== 'undefined' && currentChat === 'group:' + grp._id) {
          activeGroupObj = grp;
          const titleEl = document.getElementById('chat-title'), statusEl = document.getElementById('chat-status');
          if (titleEl) titleEl.textContent = '👥 ' + grp.name;
          if (statusEl) statusEl.textContent = getVisibleMembers(grp).join(', ');
        }
        renderGroups();
      });
      socket.on('group left', ({ groupId, kicked }) => { if (kicked) alert('Inalis ka sa group chat.');
        myGroups = myGroups.filter(g => String(g._id) !== String(groupId));
        if (typeof currentChat !== 'undefined' && currentChat === 'group:' + groupId) exitToGlobal();
        else renderGroups();
      });
      socket.on('user directory', dir => { if (Array.isArray(dir)) knownUsers = dir.map(u => u.username); });
      socket.on('chat message', msg => { if (msg && String(msg.to || '').startsWith('group:') && (typeof currentChat === 'undefined' || currentChat !== msg.to)) { groupUnread[msg.to] = (groupUnread[msg.to] || 0) + 1; renderGroups(); } });
      socket.emit('get groups');
    }
    syncGroupHeaderGear();
    renderGroups();
  }, 400);
})();