import { io } from 'socket.io-client';

let socketInstance = null;

export const getSocket = () => {
  const token = localStorage.getItem('mockai_token');
  const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;

  if (!socketInstance) {
    socketInstance = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  } else {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
  }

  return socketInstance;
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};
