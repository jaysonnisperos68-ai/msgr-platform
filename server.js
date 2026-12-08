const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e7 });

app.use(express.static(path.join(__dirname, 'public')));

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