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
    password: String,
    avatar: { type: String, default: '' }
}));

const Message = mongoose.model('Message', new mongoose.Schema({
    fromUser: String,
    to: String,
    text: String,
    image: String,
    audio: String,
    reactions: { type: Map, of: String, default: {} },
    time: String,
    createdAt: { type: Date, default: Date.now }
}));

const onlineUsers = {};

async function broadcastUserDirectory() {
    const allUsers = await User.find({}, 'username avatar').sort({ username: 1 });
    const onlineSet = new Set(Object.values(onlineUsers));
    const directory = allUsers.map(u => ({
        username: u.username,
        avatar: u.avatar || '',
        online: onlineSet.has(u.username)
    }));
    io.emit('user directory', directory);
}

function getSocketsByUsername(targetUsername) {
    return Object.entries(onlineUsers)
        .filter(([_, name]) => name === targetUsername)
        .map(([id]) => id);
}

io.on('connection', (socket) => {
    socket.on('register account', async ({ username, password }) => {
        const cleanUser = (username || '').trim();
        if (!cleanUser || !password) return socket.emit('auth error', 'Ilagay ang username at password.');
        const exists = await User.findOne({ lowerUser: cleanUser.toLowerCase() });
        if (exists) return socket.emit('auth error', 'May gumagamit na ng username na iyan.');
        await User.create({ lowerUser: cleanUser.toLowerCase(), username: cleanUser, password });
        await loginSuccess(socket, cleanUser, '');
    });

    socket.on('login account', async ({ username, password }) => {
        const cleanUser = (username || '').trim();
        const record = await User.findOne({ lowerUser: cleanUser.toLowerCase() });
        if (!record || record.password !== password) return socket.emit('auth error', 'Maling username o password.');
        await loginSuccess(socket, record.username, record.avatar || '');
    });

    async function loginSuccess(socket, username, avatar) {
        onlineUsers[socket.id] = username;
        const userHistory = await Message.find({
            $or: [{ to: 'global' }, { to: username }, { fromUser: username }]
        }).sort({ createdAt: 1 }).limit(300);
        socket.emit('login success', { username, avatar, history: userHistory });
        await broadcastUserDirectory();
    }

    socket.on('update avatar', async ({ avatar }) => {
        const username = onlineUsers[socket.id];
        if (!username) return;
        await User.updateOne({ username }, { avatar });
        await broadcastUserDirectory();
    });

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
        const senderName = onlineUsers[socket.id];
        if (!senderName) return;
        const targetName = data.to === 'global' ? 'global' : data.to;
        const saved = await Message.create({
            fromUser: senderName,
            to: targetName,
            text: data.text || '',
            image: data.image || null,
            audio: data.audio || null,
            reactions: {},
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        if (targetName === 'global') {
            io.emit('chat message', saved);
        } else {
            const targets = new Set([...getSocketsByUsername(targetName), ...getSocketsByUsername(senderName)]);
            targets.forEach(id => io.to(id).emit('chat message', saved));
        }
    });

    socket.on('react message', async ({ msgId, emoji }) => {
        const username = onlineUsers[socket.id];
        if (!username || !msgId) return;
        const msg = await Message.findById(msgId);
        if (!msg) return;
        if (msg.reactions.get(username) === emoji) msg.reactions.delete(username);
        else msg.reactions.set(username, emoji);
        await msg.save();
        io.emit('message reacted', { msgId, reactions: Object.fromEntries(msg.reactions) });
    });

    socket.on('disconnect', async () => {
        delete onlineUsers[socket.id];
        await broadcastUserDirectory();
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('MSGR v7 Cloud Server running on port ' + PORT));