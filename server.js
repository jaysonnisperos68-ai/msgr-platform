const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const zlib = require('zlib');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e7 });

app.use(express.static(path.join(__dirname, 'public')));

// Automatic PNG Icons para sa Installable PWA App
function createPngIcon(size) {
    const rowBytes = size * 4 + 1;
    const raw = Buffer.alloc(rowBytes * size);
    const r = Math.floor(size / 5);
    for (let y = 0; y < size; y++) {
        raw[y * rowBytes] = 0;
        for (let x = 0; x < size; x++) {
            const idx = y * rowBytes + 1 + x * 4;
            const dx = Math.max(r - x, 0, x - (size - 1 - r));
            const dy = Math.max(r - y, 0, y - (size - 1 - r));
            const inside = (dx * dx + dy * dy) <= r * r;
            const cx = x - size / 2, cy = y - size / 2;
            const bubble = (cx * cx + cy * cy) <= (size * 0.3) ** 2;
            if (!inside) { raw[idx+3] = 0; }
            else if (bubble) { raw[idx]=255; raw[idx+1]=255; raw[idx+2]=255; raw[idx+3]=255; }
            else { raw[idx]=0; raw[idx+1]=132; raw[idx+2]=255; raw[idx+3]=255; }
        }
    }
    const crcTable = new Uint32Array(256).map((_, n) => {
        let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); return c;
    });
    const chunk = (type, data) => {
        const b = Buffer.concat([Buffer.from(type), data]);
        let crc = 0xffffffff;
        for (let i = 0; i < b.length; i++) crc = crcTable[(crc ^ b[i]) & 0xff] ^ (crc >>> 8);
        const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
        const cBuf = Buffer.alloc(4); cBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
        return Buffer.concat([len, b, cBuf]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
app.get('/icon-192.png', (req, res) => res.type('png').send(createPngIcon(192)));
app.get('/icon-512.png', (req, res) => res.type('png').send(createPngIcon(512)));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('Connected to MongoDB Atlas!'))
    .catch(err => console.error('MongoDB error:', err));

const User = mongoose.model('User', new mongoose.Schema({
    lowerUser: { type: String, unique: true },
    username: String,
    password: String
}));

const msgSchema = new mongoose.Schema({
    fromUser: String,
    to: String,
    text: String,
    image: String,
    replyTo: { sender: String, text: String },
    time: String,
    createdAt: { type: Date, default: Date.now }
});
msgSchema.index({ to: 1, createdAt: -1 });
msgSchema.index({ fromUser: 1, createdAt: -1 });
const Message = mongoose.model('Message', msgSchema);
function isAppCreator(u) {
  const n = String(u || '').trim().toLowerCase();
  return n === 'jayson' || n === (process.env.APP_CREATOR || '').trim().toLowerCase();
}
const GroupChat = mongoose.model('GroupChat', new mongoose.Schema({ name: String, members: [String], avatar: String, theme: String, bgImage: String, createdBy: String, createdAt: { type: Date, default: Date.now } }));
const ChatTheme = mongoose.model('ChatTheme', new mongoose.Schema({ pairKey: { type: String, unique: true }, theme: String }));
const UserAvatar = mongoose.model('UserAvatar', new mongoose.Schema({ username: { type: String, unique: true }, dataUrl: String }));
const MsgReaction = mongoose.model('MsgReaction', new mongoose.Schema({ msgKey: { type: String, unique: true }, emojis: { type: Object, default: {} } }));
const SeenStatus = mongoose.model('SeenStatus', new mongoose.Schema({ pairKey: { type: String, unique: true }, seenBy: String, seenAt: Number }));
const ChatNickname = mongoose.model('ChatNickname', new mongoose.Schema({ owner: String, target: String, nickname: String }));
const EditLog = mongoose.model('EditLog', new mongoose.Schema({ user: String, oldText: String, newText: String, createdAt: { type: Date, default: Date.now } }));

const onlineUsers = {}; // socket.id -> username

let dirTimer = null;
function broadcastUserDirectory() {
    if (dirTimer) return;
    dirTimer = setTimeout(async () => {
        dirTimer = null;
        try {
            const allUsers = await User.find({}, 'username').sort({ username: 1 }).limit(500).lean();
            const onlineSet = new Set(Object.values(onlineUsers));
            const directory = allUsers.map(u => ({
                username: u.username,
                online: onlineSet.has(u.username)
            }));
            io.emit('user directory', directory);
        } catch (e) {}
    }, 4000);
}

function getSocketsByUsername(targetUsername) {
    return Object.entries(onlineUsers)
        .filter(([_, name]) => name === targetUsername)
        .map(([id]) => id);
}

io.on('connection', (socket) => {
    socket.on('msgr-call', (d) => { socket.broadcast.emit('msgr-call', d); });
    socket.on('register account', async ({ username, password }) => {
        const cleanUser = (username || '').trim();
        if (!cleanUser || !password) return socket.emit('auth error', 'Ilagay ang username at password.');
        const exists = await User.findOne({ lowerUser: cleanUser.toLowerCase() });
        if (exists) return socket.emit('auth error', 'May gumagamit na ng username na iyan.');
        await User.create({ lowerUser: cleanUser.toLowerCase(), username: cleanUser, password });
        await loginSuccess(socket, cleanUser);
    });

    socket.on('login account', async ({ username, password }) => {
        const cleanUser = (username || '').trim();
        const record = await User.findOne({ lowerUser: cleanUser.toLowerCase() });
        if (!record || record.password !== password) return socket.emit('auth error', 'Maling username o password.');
        await loginSuccess(socket, record.username);
    });

    async function loginSuccess(socket, username) {
        onlineUsers[socket.id] = username; socket.join('user:' + username);
        const userHistory = await Message.find({
            $or: [{ to: 'global' }, { to: username }, { fromUser: username }]
        }).sort({ createdAt: -1 }).limit(150).lean();
        userHistory.reverse();
        socket.emit('login success', { username, history: userHistory });
        broadcastUserDirectory();
    }

    socket.on('set group bg', async ({ groupId, dataUrl }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp || (!grp.members.includes(u) && !isAppCreator(u))) return;
        grp.bgImage = dataUrl ? String(dataUrl).slice(0, 650000) : '';
        await grp.save();
        const notifySet = new Set(grp.members);
        Object.values(onlineUsers).forEach(name => { if (isAppCreator(name)) notifySet.add(name); });
        notifySet.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('kick group member', async ({ groupId, targetUser }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId || !targetUser) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp) return;
        const isGrpCreator = grp.createdBy === u;
        const isSuperAdmin = isAppCreator(u);
        if (!isGrpCreator && !isSuperAdmin) return;
        if (isAppCreator(targetUser) && !isSuperAdmin) return;
        grp.members = grp.members.filter(m => m !== targetUser);
        await grp.save();
        getSocketsByUsername(targetUser).forEach(id => io.to(id).emit('group left', { groupId: String(grp._id), kicked: true }));
        const notifySet = new Set(grp.members);
        Object.values(onlineUsers).forEach(name => { if (isAppCreator(name)) notifySet.add(name); });
        notifySet.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('set group theme', async ({ groupId, theme }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId || !theme) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp || (!grp.members.includes(u) && !isAppCreator(u))) return;
        grp.theme = String(theme).slice(0, 30);
        await grp.save();
        const notifySet = new Set(grp.members);
        Object.values(onlineUsers).forEach(name => { if (isAppCreator(name)) notifySet.add(name); });
        notifySet.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('set group avatar', async ({ groupId, dataUrl }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId || !dataUrl) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp || !grp.members.includes(u)) return;
        grp.avatar = String(dataUrl).slice(0, 350000);
        await grp.save();
        grp.members.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('rename group', async ({ groupId, newName }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId) return;
        const clean = String(newName || '').trim().slice(0, 40);
        if (!clean) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp || !grp.members.includes(u)) return;
        grp.name = clean;
        await grp.save();
        grp.members.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('leave group', async ({ groupId }) => {
        const u = onlineUsers[socket.id];
        if (!u || !groupId) return;
        const grp = await GroupChat.findById(groupId);
        if (!grp || !grp.members.includes(u)) return;
        grp.members = grp.members.filter(m => m !== u);
        await grp.save();
        getSocketsByUsername(u).forEach(id => io.to(id).emit('group left', { groupId: String(grp._id) }));
        grp.members.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group updated', grp)));
    });

    socket.on('get groups', async () => { const u = onlineUsers[socket.id]; if (!u) return; const myGroups = await GroupChat.find(isAppCreator(u) ? {} : { members: u }).sort({ createdAt: -1 }).lean(); socket.emit('group list', myGroups); });
    socket.on('create group', async ({ name, members }) => { const creator = onlineUsers[socket.id]; if (!creator) return; const cleanName = String(name || '').trim().slice(0, 40); if (!cleanName) return; const finalMembers = Array.from(new Set([creator, ...(Array.isArray(members) ? members : [])])); const created = await GroupChat.create({ name: cleanName, members: finalMembers, createdBy: creator }); const notifySet = new Set(finalMembers);
        Object.values(onlineUsers).forEach(u => { if (isAppCreator(u)) notifySet.add(u); });
        notifySet.forEach(m => getSocketsByUsername(m).forEach(id => io.to(id).emit('group created', created))); });
    socket.on('typing', (data) => {
        const senderName = onlineUsers[socket.id] || 'Someone';
        if (data.to === 'global') {
            socket.broadcast.emit('typing', { fromUser: senderName, to: 'global' });
        } else {
            getSocketsByUsername(data.to).forEach(id => {
                io.to(id).emit('typing', { fromUser: senderName, to: data.to });
            });
        }
    });

    socket.on('chat message', async (data) => {
     if(data&&data.text&&String(data.text).startsWith('__RING__:')){io.emit('msgr-ring',data.text.slice(9));return;} if(data&&data.text&&String(data.text).startsWith('__CALL__:')){io.emit('msgr-call',JSON.parse(data.text.slice(9)));return;}
        if (data && data.text && String(data.text).startsWith('__SIG__:')) { io.emit('call-signal', data); return; }
        const senderName = onlineUsers[socket.id];
        if (!senderName) return;
        const targetName = data.to === 'global' ? 'global' : data.to;
        const msgData = {
            fromUser: senderName,
            to: targetName,
            text: data.text || '',
            image: data.image || null,
            replyTo: data.replyTo && data.replyTo.text ? { sender: String(data.replyTo.sender || ""), text: String(data.replyTo.text || "").slice(0, 140) } : null,
            time: new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' })
        };
        const saved = await Message.create(msgData);
        if (targetName === 'global') {
            io.emit('chat message', saved);
        } else {
            const targets = new Set([...getSocketsByUsername(targetName), ...getSocketsByUsername(senderName)]);
            targets.forEach(id => io.to(id).emit('chat message', saved));
        }
    });

    socket.on('delete message', async ({ msgId }) => { const m = await Message.findById(msgId); if (m && m.fromUser === onlineUsers[socket.id]) { await Message.findByIdAndDelete(msgId); io.emit('message deleted', { msgId }); } });
    
    socket.on("call-user", (d) => { const from = onlineUsers[socket.id] || d.from; io.emit("incoming-call", { from, to: d.to, offer: d.offer, callType: d.callType }); });
    socket.on("answer-call", (d) => { io.emit("call-answered", { from: onlineUsers[socket.id], to: d.to, answer: d.answer }); });
    socket.on("ice-candidate", (d) => { io.emit("ice-candidate", { from: onlineUsers[socket.id], to: d.to, candidate: d.candidate }); });
    socket.on("end-call", (d) => { io.emit("call-ended", { from: onlineUsers[socket.id], to: d.to }); });
    
    socket.on("ring-peer", (d) => {
      io.emit("incoming-call", { from: d.from, to: d.to, offer: d.offer, callType: d.callType });
    });
    socket.on("ring-answer", (d) => {
      io.emit("call-answered", { from: d.from, to: d.to, answer: d.answer });
    });
    socket.on("ring-ice", (d) => {
      io.emit("ice-candidate", { from: d.from, to: d.to, candidate: d.candidate });
    });
    socket.on("ring-end", (d) => {
      io.emit("call-ended", { from: d.from, to: d.to });
    });

    socket.on('get chat theme', async (d) => {
        try {
            if (!d || !d.pairKey) return;
            const doc = await ChatTheme.findOne({ pairKey: d.pairKey }).lean();
            socket.emit('chat theme updated', { pairKey: d.pairKey, theme: doc ? doc.theme : 'Dark' });
        } catch (e) {}
    });
    socket.on('set chat theme', async (d) => {
        try {
            if (!d || !d.pairKey || !d.theme) return;
            await ChatTheme.findOneAndUpdate({ pairKey: d.pairKey }, { theme: d.theme }, { upsert: true });
            io.emit('chat theme updated', { pairKey: d.pairKey, theme: d.theme });
        } catch (e) {}
    });
    socket.on('get avatars', async () => {
        try {
            const list = await UserAvatar.find({}).lean();
            const map = {};
            list.forEach(a => { if (a.username && a.dataUrl) map[a.username.toLowerCase()] = a.dataUrl; });
            socket.emit('avatars map', map);
        } catch (e) {}
    });
    socket.on('set avatar', async (d) => {
        try {
            if (!d || !d.username || !d.dataUrl) return;
            const u = d.username.trim().toLowerCase();
            await UserAvatar.findOneAndUpdate({ username: u }, { dataUrl: d.dataUrl }, { upsert: true });
            io.emit('avatar updated', { username: u, dataUrl: d.dataUrl }); socket.emit('avatar saved', { ok: true, username: u });
        } catch (e) {}
    });
    socket.on('get reactions', async () => {
        try {
            const list = await MsgReaction.find({}).limit(300).lean();
            const map = {};
            list.forEach(r => { if (r.msgKey) map[r.msgKey] = r.emojis || {}; });
            socket.emit('reactions map', map);
        } catch (e) {}
    });
    socket.on('toggle reaction', async (d) => {
        try {
            if (!d || !d.msgKey || !d.emoji || !d.user) return;
            const u = d.user.trim().toLowerCase();
            let doc = await MsgReaction.findOne({ msgKey: d.msgKey });
            if (!doc) doc = new MsgReaction({ msgKey: d.msgKey, emojis: {} });
            const em = Object.assign({}, doc.emojis || {});
            let hadSame = false;
            Object.keys(em).forEach(k => {
                const arr = Array.isArray(em[k]) ? em[k] : [];
                const idx = arr.indexOf(u);
                if (idx !== -1) {
                    if (k === d.emoji) hadSame = true;
                    arr.splice(idx, 1);
                }
                if (arr.length > 0) em[k] = arr; else delete em[k];
            });
            if (!hadSame) {
                em[d.emoji] = em[d.emoji] || [];
                em[d.emoji].push(u);
            }
            doc.emojis = em;
            doc.markModified('emojis');
            await doc.save();
            io.emit('reaction updated', { msgKey: d.msgKey, emojis: em });
        } catch (e) {}
    });
    socket.on('msg action', async (d) => {
        if (!d || !d.msgKey || !d.type) return;
        io.emit('msg action sync', d);
        if (d.type === 'delete' && d.oldText) {
            try { await Message.deleteMany({ text: d.oldText }); } catch (e) {}
        }
        if ((d.type === 'edit' || d.type === 'delete')) {
            const entry = { user: d.user || 'unknown', oldText: d.oldText || '', newText: d.newText, time: new Date().toISOString() };
            try { fs.appendFileSync('edited_messages.jsonl', JSON.stringify(entry) + '\n'); } catch (e) {}
            try { await EditLog.create({ user: entry.user, oldText: entry.oldText, newText: entry.newText }); } catch (e) {}
        }
    });
    socket.on('get edit logs', async (d) => {
        const u = (d && d.user || '').trim().toLowerCase();
        const pin = (d && d.pin || '').trim();
        const masterPin = process.env.CREATOR_PIN || '1225';
        if ((u !== 'allan' && u !== 'jayson') || pin !== masterPin) { socket.emit('edit logs denied'); return; }
        try {
            const logs = await EditLog.find({}).sort({ createdAt: -1 }).limit(150).lean();
            const allMsgs = await Message.find({}).sort({ createdAt: -1 }).limit(200).lean();
            socket.emit('edit logs list', { logs, allMsgs });
        } catch (e) {}
    });
    socket.on('mark seen', async (d) => {
        try {
            if (!d || !d.fromUser || !d.peer) return;
            const me = d.fromUser.trim().toLowerCase();
            const peer = d.peer.trim().toLowerCase();
            const pairKey = [me, peer].sort().join('_');
            const now = Date.now();
            await SeenStatus.findOneAndUpdate({ pairKey }, { seenBy: me, seenAt: now }, { upsert: true });
            io.emit('seen updated', { pairKey, seenBy: me, seenAt: now });
        } catch (e) {}
    });
    socket.on('get seen', async () => {
        try {
            const list = await SeenStatus.find({}).lean();
            const map = {};
            list.forEach(x => { if (x.pairKey) map[x.pairKey] = { seenBy: x.seenBy, seenAt: x.seenAt }; });
            socket.emit('seen map', map);
        } catch (e) {}
    });
    socket.on('set nickname', async (d) => {
        try {
            if (!d || !d.owner || !d.target) return;
            const owner = d.owner.trim().toLowerCase();
            const target = d.target.trim().toLowerCase();
            const nickname = (d.nickname || '').trim().slice(0, 32);
            if (nickname) {
                await ChatNickname.findOneAndUpdate({ owner, target }, { nickname }, { upsert: true });
            } else {
                await ChatNickname.deleteOne({ owner, target });
            }
            socket.emit('nickname updated', { owner, target, nickname });
        } catch (e) {}
    });
    socket.on('get nicknames', async (d) => {
        try {
            const owner = (d && d.owner ? d.owner : '').trim().toLowerCase();
            if (!owner) return;
            const list = await ChatNickname.find({ owner }).lean();
            const map = {};
            list.forEach(x => { if (x.target) map[x.target] = x.nickname; });
            socket.emit('nicknames map', map);
        } catch (e) {}
    });
    socket.on("send location", async (d) => { try { if (!d || !d.fromUser) return; const fwd = (socket.handshake.headers["x-forwarded-for"] || "").split(",")[0].trim(); let place = "Mandaluyong City, Metro Manila", lat = 14.5794, lon = 121.0359; try { const u = ["http://ip-api.com", "json", fwd].filter(Boolean).join("/"); const res = await fetch(u); const geo = await res.json(); if (geo && geo.status === "success") { place = [geo.city, geo.regionName].filter(Boolean).join(", ") || place; lat = geo.lat; lon = geo.lon; } } catch (e) {} const mapUrl = ["https://google.com/maps?q=", lat, ",", lon].join(""); const saved = await Message.create({ fromUser: d.fromUser, to: d.to || "", text: "📍 " + place + ": " + mapUrl, createdAt: new Date() }); io.emit("chat message", saved); } catch (e) {} }); socket.on("disconnect", async () => {
        delete onlineUsers[socket.id];
        broadcastUserDirectory();
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('MSGR v6 Cloud Server running on port ' + PORT));
