'use strict';

/**
 * Socket.IO realtime layer.
 * Room membership is checked against the authoritative consultations table.
 * If the database is unavailable, consultation rooms fail closed.
 */
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const config = require('../config');
const ctx = require('../context');

function getDatabase() {
  return (ctx.dbState && ctx.dbState.connected && ctx.dbState.pool) || ctx.db || null;
}

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function canAccessConsultation(user, consultationId) {
  if (!user || !validId(consultationId)) return false;
  if (String(user.role || '').toLowerCase() === 'admin') return true;

  const db = getDatabase();
  if (!db || typeof db.query !== 'function') return false;

  try {
    const [rows] = await db.query(
      'SELECT id FROM consultations WHERE id=? AND (user_id=? OR expert_id=?) LIMIT 1',
      [consultationId, user.id, user.id]
    );
    return Array.isArray(rows) && rows.length > 0;
  } catch (err) {
    console.error('[socket] consultation authorization failed:', err.message);
    return false;
  }
}

function attachSocket(server) {
  const io = new Server(server, {
    cors: { origin: config.corsOrigin, credentials: true },
    pingTimeout: 25000,
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const claims = jwt.verify(token, config.jwt.secret);
      if (!claims || !claims.id) return next(new Error('Invalid identity'));
      socket.user = claims;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = String(socket.user.id);
    socket.data.consultationRooms = new Set();
    socket.join(`user_${userId}`);

    const count = (ctx.onlineUsers.get(userId) || 0) + 1;
    ctx.onlineUsers.set(userId, count);
    io.emit('presence', { user_id: socket.user.id, online: true });

    socket.on('join_consultation', async (rawId, acknowledge) => {
      const id = validId(rawId);
      if (!id) {
        if (typeof acknowledge === 'function') acknowledge({ ok: false, error: 'Invalid consultation id' });
        return;
      }
      const allowed = await canAccessConsultation(socket.user, id);
      if (!allowed) {
        if (typeof acknowledge === 'function') acknowledge({ ok: false, error: 'Forbidden' });
        return;
      }
      const room = `consultation_${id}`;
      socket.join(room);
      socket.data.consultationRooms.add(String(id));
      if (typeof acknowledge === 'function') acknowledge({ ok: true });
    });

    socket.on('leave_consultation', (rawId) => {
      const id = validId(rawId);
      if (!id) return;
      socket.leave(`consultation_${id}`);
      socket.data.consultationRooms.delete(String(id));
    });

    socket.on('typing', ({ consultation_id, is_typing } = {}) => {
      const id = validId(consultation_id);
      if (!id || !socket.data.consultationRooms.has(String(id))) return;
      socket.to(`consultation_${id}`).emit('typing', {
        consultation_id: id,
        user_id: socket.user.id,
        is_typing: Boolean(is_typing),
      });
    });

    socket.on('disconnect', () => {
      const current = (ctx.onlineUsers.get(userId) || 1) - 1;
      if (current <= 0) {
        ctx.onlineUsers.delete(userId);
        io.emit('presence', { user_id: socket.user.id, online: false });
      } else {
        ctx.onlineUsers.set(userId, current);
      }
    });
  });

  return io;
}

module.exports = { attachSocket, canAccessConsultation };
