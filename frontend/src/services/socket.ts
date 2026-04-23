import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

const SOCKET_URL = import.meta.env.VITE_API_URL || '/';

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) {
    return socket;
  }

  // Disconnect any stale socket before creating new one
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected');
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('[Socket] Connection error:', error.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = (): Socket | null => socket;

export const onProgress = (callback: (data: any) => void) => {
  socket?.on('progress', callback);
};

export const onVulnerability = (callback: (data: any) => void) => {
  socket?.on('vulnerability', callback);
};

export const onComplete = (callback: (data: any) => void) => {
  socket?.on('complete', callback);
};

export const offProgress = (callback: (data: any) => void) => {
  socket?.off('progress', callback);
};

export const offVulnerability = (callback: (data: any) => void) => {
  socket?.off('vulnerability', callback);
};

export const offComplete = (callback: (data: any) => void) => {
  socket?.off('complete', callback);
};