const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e7 });

app.use(express.static(path.join(__dirname, 'public')));
const zlib = require('zlib');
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
const DB_FILE = path.join(__dirname, 'messages.json');
const USERS_FILE = path.join(__dirname, 'users.json');

let chatHistory = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : [];
let registeredUsers = fs.existsSync(USERS_FILE) ? JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) : {};

const onlineUsers = {};

io.on('connection', (socket) => {
    socket.on('register account', ({ username, password }) => {
        const cleanUser = (username || '').trim();
        if (!cleanUser || !password) return socket.emit('auth error', 'Ilagay ang username at password.');
        if (registeredUsers[cleanUser.toLowerCase()]) return socket.emit('auth error', 'May gumagamit na ng username na iyan.');
        registeredUsers[cleanUser.toLowerCase()] = { username: cleanUser, password };
        fs.writeFileSync(USERS_FILE, JSON.stringify(registeredUsers, null, 2));
        loginSuccess(socket, cleanUser);
    });

    socket.on('login account', ({ username, password }) => {
        const cleanUser = (username || '').trim();
        const record = registeredUsers[cleanUser.toLowerCase()];
        if (!record || record.password !== password) return socket.emit('auth error', 'Maling username o password.');
        loginSuccess(socket, record.username);
    });

    function loginSuccess(socket, username) {
        onlineUsers[socket.id] = username;
        const userHistory = chatHistory.filter(m => m.to === 'global' || m.to === username || m.fromUser === username);
        socket.emit('login success', { username, history: userHistory });
        io.emit('update users', onlineUsers);
    }

    socket.on('typing', (data) => {
        const senderName = onlineUsers[socket.id] || 'Someone';
        if (data.to === 'global') socket.broadcast.emit('typing', { fromId: socket.id, fromUser: senderName, to: 'global' });
        else io.to(data.to).emit('typing', { fromId: socket.id, fromUser: senderName, to: data.to });
    });

    socket.on('chat message', (data) => {
        const senderName = onlineUsers[socket.id] || 'Anonymous';
        const targetName = data.to === 'global' ? 'global' : (onlineUsers[data.to] || data.to);
        const msgData = { fromId: socket.id, fromUser: senderName, to: targetName, text: data.text || '', image: data.image || null, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        chatHistory.push(msgData);
        fs.writeFileSync(DB_FILE, JSON.stringify(chatHistory, null, 2));
        if (data.to === 'global') io.emit('chat message', msgData);
        else { io.to(data.to).emit('chat message', msgData); socket.emit('chat message', msgData); }
    });

    socket.on('disconnect', () => { delete onlineUsers[socket.id]; io.emit('update users', onlineUsers); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('MSGR v4 Server running on port ' + PORT));