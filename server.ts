import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AvatarConfig {
  hairStyle: string;
  hairColor: string;
  skinTone: string;
  shirtColor: string;
  hasHelmet: boolean;
  hasGoggles: boolean;
}

interface RoomPlayer {
  id: string;
  name: string;
  roomCode: string;
  avatar: AvatarConfig;
  x: number;
  z: number;
  rotY: number;
  isMoving: boolean;
  score: number;
  completedMissions: number;
  currentMission: number;
  ws: WebSocket;
}

interface SerializedPlayer {
  id: string;
  name: string;
  avatar: AvatarConfig;
  x: number;
  z: number;
  rotY: number;
  isMoving: boolean;
  score: number;
  completedMissions: number;
  currentMission: number;
}

const rooms = new Map<string, Map<string, RoomPlayer>>();

function sanitizeRoomCode(raw: unknown): string {
  const cleaned = String(raw || 'M1-ROOM1')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned || 'M1-ROOM1';
}

function sanitizeName(raw: unknown): string {
  const cleaned = String(raw || 'นักเรียน ม.1').trim().slice(0, 24);
  return cleaned || 'นักเรียน ม.1';
}

function serializePlayer(p: RoomPlayer): SerializedPlayer {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    x: p.x,
    z: p.z,
    rotY: p.rotY,
    isMoving: p.isMoving,
    score: p.score,
    completedMissions: p.completedMissions,
    currentMission: p.currentMission,
  };
}

function buildLeaderboard(room: Map<string, RoomPlayer>) {
  return Array.from(room.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      completedMissions: p.completedMissions,
      currentMission: p.currentMission,
      hasSafetyGear: Boolean(p.avatar?.hasHelmet && p.avatar?.hasGoggles),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.completedMissions - a.completedMissions;
    });
}

function broadcastToRoom(roomCode: string, payload: unknown, excludeId?: string) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const raw = JSON.stringify(payload);
  for (const player of room.values()) {
    if (excludeId && player.id === excludeId) continue;
    if (player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const summary = Array.from(rooms.entries()).map(([code, members]) => ({
      roomCode: code,
      playerCount: members.size,
    }));
    res.json({ rooms: summary });
  });

  wss.on('connection', (ws) => {
    let currentPlayer: RoomPlayer | null = null;

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(String(data));
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'room:join') {
          const roomCode = sanitizeRoomCode(msg.roomCode);
          const id = String(msg.id || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`).slice(0, 32);
          const name = sanitizeName(msg.name);

          // Leave old room if switching
          if (currentPlayer) {
            const prevRoom = rooms.get(currentPlayer.roomCode);
            if (prevRoom) {
              prevRoom.delete(currentPlayer.id);
              broadcastToRoom(currentPlayer.roomCode, {
                type: 'player:left',
                id: currentPlayer.id,
              });
              broadcastToRoom(currentPlayer.roomCode, {
                type: 'leaderboard:update',
                leaderboard: buildLeaderboard(prevRoom),
              });
              if (prevRoom.size === 0) rooms.delete(currentPlayer.roomCode);
            }
          }

          let room = rooms.get(roomCode);
          if (!room) {
            room = new Map();
            rooms.set(roomCode, room);
          }

          const avatar: AvatarConfig = {
            hairStyle: String(msg.avatar?.hairStyle || 'short'),
            hairColor: String(msg.avatar?.hairColor || '#1e293b'),
            skinTone: String(msg.avatar?.skinTone || '#f5cfa0'),
            shirtColor: String(msg.avatar?.shirtColor || '#0284c7'),
            hasHelmet: Boolean(msg.avatar?.hasHelmet),
            hasGoggles: Boolean(msg.avatar?.hasGoggles),
          };

          const player: RoomPlayer = {
            id,
            name,
            roomCode,
            avatar,
            x: Number.isFinite(msg.x) ? Number(msg.x) : 0,
            z: Number.isFinite(msg.z) ? Number(msg.z) : 5.5,
            rotY: Number.isFinite(msg.rotY) ? Number(msg.rotY) : Math.PI,
            isMoving: false,
            score: Math.max(0, Math.min(500, Number(msg.score) || 0)),
            completedMissions: Math.max(0, Math.min(4, Number(msg.completedMissions) || 0)),
            currentMission: Math.max(1, Math.min(4, Number(msg.currentMission) || 1)),
            ws,
          };

          room.set(id, player);
          currentPlayer = player;

          // Send full initial state to joining client
          const peers = Array.from(room.values())
            .filter((p) => p.id !== id)
            .map(serializePlayer);

          ws.send(
            JSON.stringify({
              type: 'room:init',
              selfId: id,
              roomCode,
              players: peers,
              leaderboard: buildLeaderboard(room),
            })
          );

          // Notify existing room members
          broadcastToRoom(
            roomCode,
            {
              type: 'player:joined',
              player: serializePlayer(player),
            },
            id
          );
          broadcastToRoom(roomCode, {
            type: 'leaderboard:update',
            leaderboard: buildLeaderboard(room),
          });
          return;
        }

        if (!currentPlayer) return;

        if (msg.type === 'player:move') {
          currentPlayer.x = Math.max(-13, Math.min(13, Number(msg.x) || 0));
          currentPlayer.z = Math.max(-11, Math.min(11, Number(msg.z) || 0));
          currentPlayer.rotY = Number(msg.rotY) || 0;
          currentPlayer.isMoving = Boolean(msg.isMoving);

          broadcastToRoom(
            currentPlayer.roomCode,
            {
              type: 'player:moved',
              id: currentPlayer.id,
              x: currentPlayer.x,
              z: currentPlayer.z,
              rotY: currentPlayer.rotY,
              isMoving: currentPlayer.isMoving,
            },
            currentPlayer.id
          );
          return;
        }

        if (msg.type === 'player:progress') {
          const score = Math.max(0, Math.min(500, Math.round(Number(msg.score) || 0)));
          const completedMissions = Math.max(0, Math.min(4, Math.round(Number(msg.completedMissions) || 0)));
          const currentMission = Math.max(1, Math.min(4, Math.round(Number(msg.currentMission) || 1)));

          currentPlayer.score = score;
          currentPlayer.completedMissions = completedMissions;
          currentPlayer.currentMission = currentMission;

          const room = rooms.get(currentPlayer.roomCode);
          if (room) {
            broadcastToRoom(currentPlayer.roomCode, {
              type: 'leaderboard:update',
              leaderboard: buildLeaderboard(room),
            });
          }
          return;
        }

        if (msg.type === 'player:avatar') {
          if (msg.avatar) {
            currentPlayer.avatar = {
              hairStyle: String(msg.avatar.hairStyle || currentPlayer.avatar.hairStyle),
              hairColor: String(msg.avatar.hairColor || currentPlayer.avatar.hairColor),
              skinTone: String(msg.avatar.skinTone || currentPlayer.avatar.skinTone),
              shirtColor: String(msg.avatar.shirtColor || currentPlayer.avatar.shirtColor),
              hasHelmet: Boolean(msg.avatar.hasHelmet),
              hasGoggles: Boolean(msg.avatar.hasGoggles),
            };
            broadcastToRoom(
              currentPlayer.roomCode,
              {
                type: 'player:updated',
                player: serializePlayer(currentPlayer),
              },
              currentPlayer.id
            );
            const room = rooms.get(currentPlayer.roomCode);
            if (room) {
              broadcastToRoom(currentPlayer.roomCode, {
                type: 'leaderboard:update',
                leaderboard: buildLeaderboard(room),
              });
            }
          }
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (!currentPlayer) return;
      const room = rooms.get(currentPlayer.roomCode);
      if (room) {
        room.delete(currentPlayer.id);
        broadcastToRoom(currentPlayer.roomCode, {
          type: 'player:left',
          id: currentPlayer.id,
        });
        broadcastToRoom(currentPlayer.roomCode, {
          type: 'leaderboard:update',
          leaderboard: buildLeaderboard(room),
        });
        if (room.size === 0) {
          rooms.delete(currentPlayer.roomCode);
        }
      }
      currentPlayer = null;
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`3D Workshop Adventure server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
