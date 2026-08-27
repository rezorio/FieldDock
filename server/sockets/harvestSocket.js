const HarvestDay = require('../models/HarvestDay');
const { ROLES } = require('../models/User');
const { verifySocketToken } = require('../middleware/auth');
const store = require('./harvestRoomStore');

const GATE_ROLES = new Set(['farm_lead', 'loader']);
const BIN_READY_ROLES = new Set(['farm_lead', 'picker', 'loader']);
const LOAD_HINTS = new Set(['light', 'half', 'full']);

const broadcastState = (io, code) => {
  const room = store.getRoom(code);
  if (!room) return;
  io.to(code).emit('harvest-state', store.serializeRoom(room));
};

const handleSocketConnection = (socket, io) => {
  let joinedCode = null;

  socket.on('join-harvest', async (payload = {}, ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};
    try {
      const token = socket.handshake.auth?.token || payload.token;
      const user = await verifySocketToken(token);
      const code = String(payload.code || '').toUpperCase().trim();
      if (!code) {
        respond({ ok: false, message: 'Harvest code is required' });
        return;
      }

      const harvestDay = await HarvestDay.findOne({ code, active: true });
      if (!harvestDay) {
        respond({ ok: false, message: 'Harvest day not found' });
        return;
      }

      let role = payload.role || user.defaultRole;
      if (!ROLES.includes(role)) {
        respond({ ok: false, message: 'Invalid role' });
        return;
      }

      if (joinedCode) {
        socket.leave(joinedCode);
        const { emptied } = store.removeMember(joinedCode, socket.id);
        if (!emptied) broadcastState(io, joinedCode);
      }

      store.getOrCreateRoom({
        code: harvestDay.code,
        name: harvestDay.name,
        cropLabel: harvestDay.cropLabel,
      });

      store.addMember(harvestDay.code, socket.id, {
        userId: user._id.toString(),
        displayName: user.displayName,
        role,
        phone: user.phone || '',
        truckLabel: user.truckLabel || '',
        lat: null,
        lng: null,
        lastSeenAt: null,
      });

      socket.join(harvestDay.code);
      joinedCode = harvestDay.code;
      socket.data.userId = user._id.toString();
      socket.data.role = role;
      socket.data.displayName = user.displayName;

      broadcastState(io, harvestDay.code);
      respond({
        ok: true,
        state: store.serializeRoom(store.getRoom(harvestDay.code)),
      });
    } catch (error) {
      respond({ ok: false, message: error.message || 'Join failed' });
    }
  });

  socket.on('location-update', (data = {}) => {
    if (!joinedCode) return;
    const { lat, lng } = data;
    if (typeof lat !== 'number' || typeof lng !== 'number') return;
    const room = store.updateMemberLocation(joinedCode, socket.id, { lat, lng });
    if (!room) return;
    io.to(joinedCode).emit('members-updated', store.serializeRoom(room).members);
    io.to(joinedCode).emit('harvest-state', store.serializeRoom(room));
  });

  socket.on('set-loading-gate', (data = {}, ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};
    if (!joinedCode) {
      respond({ ok: false, message: 'Not in a harvest day' });
      return;
    }
    if (!GATE_ROLES.has(socket.data.role)) {
      respond({ ok: false, message: 'Only farm lead or loader can set the gate' });
      return;
    }
    const { lat, lng, label = '' } = data;
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      respond({ ok: false, message: 'lat and lng are required' });
      return;
    }
    const room = store.setGate(joinedCode, {
      lat,
      lng,
      label: String(label || '').trim().slice(0, 80),
    });
    broadcastState(io, joinedCode);
    respond({ ok: true, state: store.serializeRoom(room) });
  });

  socket.on('bin-ready', (data = {}, ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};
    if (!joinedCode) {
      respond({ ok: false, message: 'Not in a harvest day' });
      return;
    }
    if (!BIN_READY_ROLES.has(socket.data.role)) {
      respond({ ok: false, message: 'Your role cannot mark bins ready' });
      return;
    }
    const roomCheck = store.getRoom(joinedCode);
    if (!roomCheck?.gate) {
      respond({ ok: false, message: 'Set a loading gate first' });
      return;
    }
    let loadHint = data.loadHint || null;
    if (loadHint && !LOAD_HINTS.has(loadHint)) {
      respond({ ok: false, message: 'loadHint must be light, half, or full' });
      return;
    }
    const room = store.setBinReady(joinedCode, {
      by: { userId: socket.data.userId, displayName: socket.data.displayName },
      loadHint,
    });
    broadcastState(io, joinedCode);
    io.to(joinedCode).emit('bin-ready-alert', {
      loadHint: room.loadHint,
      by: room.binReadyBy,
      at: room.binReadyAt,
    });
    respond({ ok: true, state: store.serializeRoom(room) });
  });

  socket.on('clear-bin-ready', (ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};
    if (!joinedCode) {
      respond({ ok: false, message: 'Not in a harvest day' });
      return;
    }
    if (!GATE_ROLES.has(socket.data.role)) {
      respond({ ok: false, message: 'Only farm lead or loader can clear bin ready' });
      return;
    }
    const room = store.clearBinReady(joinedCode);
    broadcastState(io, joinedCode);
    respond({ ok: true, state: store.serializeRoom(room) });
  });

  socket.on('truck-arrived', (ack) => {
    const respond = typeof ack === 'function' ? ack : () => {};
    if (!joinedCode) {
      respond({ ok: false, message: 'Not in a harvest day' });
      return;
    }
    if (socket.data.role !== 'truck') {
      respond({ ok: false, message: 'Only truck role can mark arrival' });
      return;
    }
    const room = store.setTruckArrived(joinedCode, {
      userId: socket.data.userId,
      displayName: socket.data.displayName,
    });
    broadcastState(io, joinedCode);
    respond({ ok: true, state: store.serializeRoom(room) });
  });

  socket.on('disconnect', () => {
    if (!joinedCode) return;
    const code = joinedCode;
    const { emptied } = store.removeMember(code, socket.id);
    if (!emptied) broadcastState(io, code);
    joinedCode = null;
  });
};

module.exports = { handleSocketConnection };
