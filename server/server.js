const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const harvestRoutes = require('./routes/harvestRoutes');
const locationRoutes = require('./routes/locationRoutes');
const { handleSocketConnection } = require('./sockets/harvestSocket');

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:3000';

const app = express();
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'agriroute' });
});

app.use('/api/auth', authRoutes);
app.use('/api/harvest-days', harvestRoutes);
app.use('/api/locations', locationRoutes);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  handleSocketConnection(socket, io);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is required');
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }

  const PORT = process.env.PORT || 4000;
  server.listen(PORT, () => {
    console.log(`AgriRoute server running on port ${PORT}`);
  });
};

start();
