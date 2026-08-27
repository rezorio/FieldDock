const { deriveHarvestStatus } = require('../utils/harvestStatus');

const rooms = {};

const emptyRoom = (meta) => ({
  meta: {
    code: meta.code,
    name: meta.name,
    cropLabel: meta.cropLabel || '',
  },
  members: {},
  gate: null,
  binReadyAt: null,
  binReadyBy: null,
  loadHint: null,
  truckArrivedAt: null,
  truckArrivedBy: null,
});

const getOrCreateRoom = (meta) => {
  const code = meta.code.toUpperCase();
  if (!rooms[code]) {
    rooms[code] = emptyRoom({ ...meta, code });
  } else {
    rooms[code].meta = {
      code,
      name: meta.name || rooms[code].meta.name,
      cropLabel: meta.cropLabel != null ? meta.cropLabel : rooms[code].meta.cropLabel,
    };
  }
  return rooms[code];
};

const getRoom = (code) => rooms[String(code || '').toUpperCase()] || null;

const serializeRoom = (room, { truckEtaMinutes = null } = {}) => {
  if (!room) return null;
  const members = Object.entries(room.members).map(([socketId, m]) => ({
    socketId,
    userId: m.userId,
    displayName: m.displayName,
    role: m.role,
    phone: m.phone || '',
    truckLabel: m.truckLabel || '',
    lat: m.lat,
    lng: m.lng,
    lastSeenAt: m.lastSeenAt || null,
  }));

  return {
    meta: room.meta,
    members,
    gate: room.gate,
    binReadyAt: room.binReadyAt,
    binReadyBy: room.binReadyBy,
    loadHint: room.loadHint,
    truckArrivedAt: room.truckArrivedAt,
    truckArrivedBy: room.truckArrivedBy,
    statusText: deriveHarvestStatus(room, { truckEtaMinutes }),
  };
};

const addMember = (code, socketId, member) => {
  const room = getRoom(code);
  if (!room) return null;
  room.members[socketId] = {
    userId: member.userId,
    displayName: member.displayName,
    role: member.role,
    phone: member.phone || '',
    truckLabel: member.truckLabel || '',
    lat: member.lat ?? null,
    lng: member.lng ?? null,
    lastSeenAt: member.lastSeenAt || null,
  };
  return room;
};

const updateMemberLocation = (code, socketId, { lat, lng }) => {
  const room = getRoom(code);
  if (!room || !room.members[socketId]) return null;
  room.members[socketId].lat = lat;
  room.members[socketId].lng = lng;
  room.members[socketId].lastSeenAt = Date.now();
  return room;
};

const removeMember = (code, socketId) => {
  const key = String(code || '').toUpperCase();
  const room = rooms[key];
  if (!room) return { room: null, emptied: false };
  delete room.members[socketId];
  const emptied = Object.keys(room.members).length === 0;
  if (emptied) {
    delete rooms[key];
    return { room: null, emptied: true };
  }
  return { room, emptied: false };
};

const setGate = (code, gate) => {
  const room = getRoom(code);
  if (!room) return null;
  room.gate = gate;
  return room;
};

const setBinReady = (code, { by, loadHint }) => {
  const room = getRoom(code);
  if (!room) return null;
  room.binReadyAt = Date.now();
  room.binReadyBy = by;
  room.loadHint = loadHint || null;
  room.truckArrivedAt = null;
  room.truckArrivedBy = null;
  return room;
};

const clearBinReady = (code) => {
  const room = getRoom(code);
  if (!room) return null;
  room.binReadyAt = null;
  room.binReadyBy = null;
  room.loadHint = null;
  room.truckArrivedAt = null;
  room.truckArrivedBy = null;
  return room;
};

const setTruckArrived = (code, by) => {
  const room = getRoom(code);
  if (!room) return null;
  room.truckArrivedAt = Date.now();
  room.truckArrivedBy = by;
  return room;
};

module.exports = {
  getOrCreateRoom,
  getRoom,
  serializeRoom,
  addMember,
  updateMemberLocation,
  removeMember,
  setGate,
  setBinReady,
  clearBinReady,
  setTruckArrived,
};
