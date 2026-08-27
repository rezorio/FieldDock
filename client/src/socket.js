import { io } from 'socket.io-client';
import { API_BASE } from './api/http';

let socket = null;

export const getSocket = () => socket;

export const connectSocket = (token) => {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(API_BASE, {
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling'],
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinHarvest = (code, role) =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: 'Socket not connected' });
      return;
    }
    socket.emit('join-harvest', { code, role }, (res) => resolve(res || { ok: false }));
  });

export const emitLocationUpdate = (location) => {
  if (socket) socket.emit('location-update', location);
};

export const emitSetLoadingGate = (payload) =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: 'Socket not connected' });
      return;
    }
    socket.emit('set-loading-gate', payload, (res) => resolve(res || { ok: false }));
  });

export const emitBinReady = (payload = {}) =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: 'Socket not connected' });
      return;
    }
    socket.emit('bin-ready', payload, (res) => resolve(res || { ok: false }));
  });

export const emitClearBinReady = () =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: 'Socket not connected' });
      return;
    }
    socket.emit('clear-bin-ready', (res) => resolve(res || { ok: false }));
  });

export const emitTruckArrived = () =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: 'Socket not connected' });
      return;
    }
    socket.emit('truck-arrived', (res) => resolve(res || { ok: false }));
  });
