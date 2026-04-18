import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) {
    return socket;
  }

  socket = io('/', {
    auth: { token },
    transports: ['websocket'],
  });

  socket.on('connect', () => {
    console.log('Socket connected');
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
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