import jwt from 'jsonwebtoken';
import Interview from '../models/Interview.js';

export const setupInterviewSocket = (io) => {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token missing'));
      }
      const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_in_production';
      const decoded = jwt.verify(token, secret);
      socket.user = decoded;
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('interview:join', async ({ interviewId }) => {
      if (!interviewId) return;
      const room = `interview:${interviewId}`;
      socket.join(room);
      socket.emit('interview:joined', { interviewId });
    });

    socket.on('interview:heartbeat', async ({ interviewId, remainingSeconds }) => {
      if (!interviewId || typeof remainingSeconds !== 'number') return;
      try {
        await Interview.updateOne(
          { _id: interviewId, studentId: socket.user.id, status: 'in_progress' },
          { $set: { remainingSeconds: Math.max(0, remainingSeconds) } }
        );
      } catch (err) {
        console.warn('Heartbeat update failed:', err.message);
      }
    });

    socket.on('interview:monitoring', ({ interviewId, eventType }) => {
      if (!interviewId) return;
      io.to(`interview:${interviewId}`).emit('interview:monitoring_ack', {
        eventType,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('disconnect', () => {
      // Cleanup handled automatically by Socket.io
    });
  });
};
