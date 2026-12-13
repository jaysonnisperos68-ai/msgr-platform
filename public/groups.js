(function(){
  let myGroups = [], activeGroupObj = null;
  const st = document.createElement("style");
  st.textContent = "#msgr-new-grp-btn{background:#0084ff;color:#fff;border:none;border-radius:8px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;margin-left:auto}.msgr-grp-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;cursor:pointer;color:#e4e6eb;margin:2px 6px}.msgr-grp-item:hover,.msgr-grp-item.active{background:#1e293b}.msgr-grp-badge{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#0084ff);color:#fff;font-weight:700;font-size:13px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}#msgr-grp-gear{margin-left:8px;padding:5px 10px;border-radius:8px;border:1px solid #3a3a4a;background:#22222c;color:#fff;font-size:12px;font-weight:600;cursor:pointer;display:none;align-items:center;gap:4px}#msgr-grp-gear.show{display:inline-flex!important}.msgr-grp-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:2147483646;align-items:center;justify-content:center;padding:16px}.msgr-grp-modal.open{display:flex!important}.msgr-grp-card{background:#181822;border:1px solid #2e2e3e;border-radius:16px;width:100%;max-width:350px;padding:18px;color:#fff;display:flex;flex-direction:column;gap:12px}.msgr-member-list{max-height:170px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:6px;background:#12121a;border-radius:10px;border:1px solid #262634}.msgr-member-row{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;padding:4px 6px;border-radius:6px}";
  document.head.appendChild(st);

  const meName = () => String((typeof currentUser !== "undefined" && currentUser) || localStorage.getItem("msgr_user") || "").trim();
  function allKnownUsers() {
    const s = new Set([meName()].filter(Boolean));
    document.querySelectorAll("#user-list .chat-item, #user-list .user-item, [data-user]").forEach(el => {
      const r = (el.dataset.user || el.textContent || "").replace(/[^A-Za-z0-9_]/g, " ").trim().split(/\s+/)[0];
      if (r && r.toLowerCase() !== "global" && r.toLowerCase() !== "room") s.add(r);
    });
    return Array.from(s);
  }

  const mCreate = document.createElement("div"); mCreate.className = "msgr-grp-modal";
  mCreate.innerHTML = `<div class="msgr-grp-card"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:16px;color:#4da6ff;">Create New Group</h3><button type="button" id="msgr-cg-x" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">✕</button></div><input type="text" id="msgr-cg-name" placeholder="Group Name..." style="padding:10px;border-radius:10px;border:1px solid #3a3a4a;background:#22222c;color:#fff;font-size:13px;" /><div id="msgr-cg-mem" class="msgr-member-list"></div><button type="button" id="msgr-cg-ok" style="padding:11px;border-radius:10px;border:none;background:#0084ff;color:#fff;font-weight:700;cursor:pointer;">Create Group</button></div>`;
  document.body.appendChild(mCreate);

  const mEdit = document.createElement("div"); mEdit.className = "msgr-grp-modal";
  mEdit.innerHTML = `<div class="msgr-grp-card"><div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:16px;color:#4da6ff;">Group Settings</h3><button type="button" id="msgr-eg-x" style="background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;">✕</button></div><input type="text" id="msgr-eg-name" style="padding:10px;border-radius:10px;border:1px solid #3a3a4a;background:#22222c;color:#fff;font-size:13px;" /><div id="msgr-eg-mem" class="msgr-member-list"></div><div style="display:flex;gap:8px;"><button type="button" id="msgr-eg-ok" style="flex:1;padding:11px;border-radius:10px;border:none;background:#0084ff;color:#fff;font-weight:700;cursor:pointer;">Save</button><button type="button" id="msgr-eg-lv" style="padding:11px 14px;border-radius:10px;border:1px solid #ff3b30;background:rgba(255,59,48,0.16);color:#ff453a;font-weight:700;cursor:pointer;">Leave</button></div></div>`;
  document.body.appendChild(mEdit);

  document.getElementById("msgr-cg-x").onclick = () => mCreate.classList.remove("open");
  document.getElementById("msgr-eg-x").onclick = () => mEdit.classList.remove("open");
  function openCreate() {
    document.getElementById("msgr-cg-name").value = "";
    const box = document.getElementById("msgr-cg-mem"); box.innerHTML = "";
    const me = meName().toLowerCase();
    allKnownUsers().forEach(u => {
      if (u.toLowerCase() === me) return;
      const l = document.createElement("label"); l.className = "msgr-member-row";
      l.innerHTML = `<input type="checkbox" value="${u}" /> <span>${u}</span>`; box.appendChild(l);
    });
    mCreate.classList.add("open");
  }

  document.getElementById("msgr-cg-ok").onclick = async () => {
    const name = document.getElementById("msgr-cg-name").value.trim(), creator = meName();
    if (!name || !creator) return;
    const checked = Array.from(document.querySelectorAll("#msgr-cg-mem input:checked")).map(i => i.value);
    const res = await fetch("/api/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, creator, members: [creator, ...checked] }) });
    if (res.ok) { const g = await res.json(); mCreate.classList.remove("open"); await loadGroups(); selectGroup(g); }
  };

  function openEdit() {
    if (!activeGroupObj) return;
    document.getElementById("msgr-eg-name").value = activeGroupObj.name;
    const box = document.getElementById("msgr-eg-mem"); box.innerHTML = "";
    const cur = new Set((activeGroupObj.members || []).map(m => m.toLowerCase()));
    Array.from(new Set([...allKnownUsers(), ...(activeGroupObj.members || [])])).forEach(u => {
      const l = document.createElement("label"); l.className = "msgr-member-row";
      l.innerHTML = `<input type="checkbox" value="${u}" ${cur.has(u.toLowerCase()) ? "checked" : ""} /> <span>${u}</span>`; box.appendChild(l);
    });
    mEdit.classList.add("open");
  }

  document.getElementById("msgr-eg-ok").onclick = async () => {
    if (!activeGroupObj) return;
    const name = document.getElementById("msgr-eg-name").value.trim() || activeGroupObj.name;
    const members = Array.from(document.querySelectorAll("#msgr-eg-mem input:checked")).map(i => i.value);
    const res = await fetch("/api/groups/" + activeGroupObj._id, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, members }) });
    if (res.ok) { const u = await res.json(); mEdit.classList.remove("open"); await loadGroups(); selectGroup(u); }
  };

  document.getElementById("msgr-eg-lv").onclick = async () => {
    if (!activeGroupObj) return;
    const rem = (activeGroupObj.members || []).filter(m => m.toLowerCase() !== meName().toLowerCase());
    await fetch("/api/groups/" + activeGroupObj._id, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ members: rem }) });
    mEdit.classList.remove("open"); activeGroupObj = null; window.currentChat = "global";
    const t = document.getElementById("chat-title"); if (t) t.textContent = "Global Room";
    document.getElementById("msgr-grp-gear")?.classList.remove("show");
    await loadGroups(); if (typeof renderMessages === "function") renderMessages();
  };

  function selectGroup(g) {
    activeGroupObj = g; window.currentChat = "group:" + g._id;
    const t = document.getElementById("chat-title"); if (t) t.textContent = g.name + " (" + (g.members?.length || 1) + ")";
    document.getElementById("msgr-grp-gear")?.classList.add("show");
    document.querySelectorAll(".msgr-grp-item").forEach(el => el.classList.toggle("active", el.dataset.gid === String(g._id)));
    document.getElementById("sidebar")?.classList.remove("open", "active", "show");
    if (typeof renderMessages === "function") renderMessages();
  }

  async function loadGroups() {
    const me = meName(); if (!me) return;
    try {
      const res = await fetch("/api/groups?user=" + encodeURIComponent(me) + "&t=" + Date.now(), { cache: "no-store" });
      if (res.ok) { myGroups = await res.json(); renderGroupList(); }
    } catch (e) {}
  }

  function renderGroupList() {
    const ul = document.getElementById("user-list"); if (!ul || !ul.parentElement) return;
    let c = document.getElementById("msgr-groups-section");
    if (!c) { c = document.createElement("div"); c.id = "msgr-groups-section"; ul.parentElement.insertBefore(c, ul); }
    c.innerHTML = "";
    myGroups.forEach(g => {
      const r = document.createElement("div");
      r.className = "msgr-grp-item" + (String(window.currentChat) === "group:" + g._id ? " active" : "");
      r.dataset.gid = String(g._id);
      r.innerHTML = '<div class="msgr-grp-badge">' + String(g.name || "G").charAt(0).toUpperCase() + '</div><div style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:14px;">' + g.name + '</div>';
      r.onclick = () => selectGroup(g); c.appendChild(r);
    });
  }

  function mount() {
    const ul = document.getElementById("user-list");
    if (ul && ul.parentElement && !document.getElementById("msgr-grp-bar")) {
      const bar = document.createElement("div");
      bar.id = "msgr-grp-bar";
      bar.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 12px;margin-top:4px;";
      bar.innerHTML = '<span style="font-size:11px;font-weight:700;letter-spacing:0.6px;color:#8e9297;">GROUP CHATS</span>';
      const b = document.createElement("button");
      b.id = "msgr-new-grp-btn"; b.type = "button"; b.textContent = "+ New Group"; b.onclick = openCreate;
      bar.appendChild(b);
      ul.parentElement.insertBefore(bar, ul);
    }
    const ch = document.getElementById("chat-header");
    if (ch && !document.getElementById("msgr-grp-gear")) {
      const g = document.createElement("button"); g.id = "msgr-grp-gear"; g.type = "button"; g.innerHTML = "⚙ Group"; g.onclick = openEdit; ch.appendChild(g);
    }
    document.getElementById("msgr-grp-gear")?.classList.toggle("show", String(window.currentChat || "").startsWith("group:"));
  }

  mount(); loadGroups();
  setInterval(() => { mount(); renderGroupList(); if (typeof socket !== "undefined" && !socket._grpB) { socket._grpB = true; socket.on("groups updated", loadGroups); } }, 1500);
})();
