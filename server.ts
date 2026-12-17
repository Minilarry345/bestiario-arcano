import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { CARD_BY_ID, STARTER_DECK_IDS } from './src/data/cards.ts';
import {
  advanceAfterClashInState,
  attackCenterCardInState,
  createMatchState,
  placeCenterCardInState,
} from './src/utils/combat.ts';
import { MatchState } from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientSession {
  ws: WebSocket;
  playerId: string;
  playerName: string;
  deckIds: string[];
  roomId: string | null;
  searching: boolean;
}

interface ActiveRoom {
  roomId: string;
  code?: string;
  playerIds: [string, string];
  state: MatchState;
  advanceTimer?: NodeJS.Timeout;
}

const sessions = new Map<string, ClientSession>();
const waitingQueue: string[] = [];
const lobbyRooms = new Map<string, { code: string; hostId: string; hostName: string; isPublic: boolean; createdAt: number }>();
const activeRooms = new Map<string, ActiveRoom>();

function sanitizeDeck(input: unknown): string[] {
  if (!Array.isArray(input)) return [...STARTER_DECK_IDS];
  const valid = input
    .filter((id): id is string => typeof id === 'string' && Boolean(CARD_BY_ID[id]))
    .slice(0, 8);
  while (valid.length < 8) {
    valid.push(STARTER_DECK_IDS[valid.length % STARTER_DECK_IDS.length]);
  }
  return valid;
}

function sanitizeName(input: unknown): string {
  if (typeof input !== 'string') return 'Duelista';
  const cleaned = input.trim().slice(0, 22);
  return cleaned.length > 0 ? cleaned : 'Duelista';
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getPublicOpenRooms() {
  const list: { code: string; hostName: string }[] = [];
  for (const r of lobbyRooms.values()) {
    if (r.isPublic) {
      list.push({ code: r.code, hostName: r.hostName });
    }
  }
  return list;
}

function broadcastLobbyStats() {
  const stats = {
    type: 'lobby:stats',
    onlineCount: sessions.size,
    searchingCount: waitingQueue.length,
    activeMatches: activeRooms.size,
    openRooms: getPublicOpenRooms(),
  };
  for (const session of sessions.values()) {
    sendJson(session.ws, stats);
  }
}

function redactMatchForPlayer(state: MatchState, viewerId: string): MatchState {
  const sanitizedPlayers: MatchState['players'] = {};
  for (const [pid, pState] of Object.entries(state.players)) {
    if (pid === viewerId) {
      sanitizedPlayers[pid] = pState;
    } else {
      // Hide opponent's exact unplayed card IDs to prevent client inspection cheating
      sanitizedPlayers[pid] = {
        ...pState,
        hand: pState.hand.map((c, idx) => ({
          instanceId: c.instanceId,
          cardId: `hidden_${idx}`,
        })),
        deck: pState.deck.map((c, idx) => ({
          instanceId: c.instanceId,
          cardId: `hidden_deck_${idx}`,
        })),
      };
    }
  }
  return {
    ...state,
    players: sanitizedPlayers,
  };
}

function broadcastRoomState(room: ActiveRoom) {
  for (const pid of room.playerIds) {
    const sess = sessions.get(pid);
    if (sess) {
      sendJson(sess.ws, {
        type: 'match:state',
        state: redactMatchForPlayer(room.state, pid),
      });
    }
  }
}

function startMatchBetween(p1: ClientSession, p2: ClientSession, roomId: string) {
  p1.searching = false;
  p2.searching = false;
  p1.roomId = roomId;
  p2.roomId = roomId;

  const state = createMatchState({
    roomId,
    mode: 'online',
    player1: { id: p1.playerId, name: p1.playerName, deckIds: p1.deckIds },
    player2: { id: p2.playerId, name: p2.playerName, deckIds: p2.deckIds },
  });

  const room: ActiveRoom = {
    roomId,
    playerIds: [p1.playerId, p2.playerId],
    state,
  };
  activeRooms.set(roomId, room);

  sendJson(p1.ws, { type: 'match:found', roomId, opponentName: p2.playerName });
  sendJson(p2.ws, { type: 'match:found', roomId, opponentName: p1.playerName });
  broadcastRoomState(room);
  broadcastLobbyStats();
}

function removeFromQueue(playerId: string) {
  const idx = waitingQueue.indexOf(playerId);
  if (idx !== -1) waitingQueue.splice(idx, 1);
  const sess = sessions.get(playerId);
  if (sess) sess.searching = false;
}

function cleanupPlayerRooms(playerId: string) {
  for (const [code, r] of lobbyRooms.entries()) {
    if (r.hostId === playerId) {
      lobbyRooms.delete(code);
    }
  }

  const sess = sessions.get(playerId);
  if (sess?.roomId) {
    const room = activeRooms.get(sess.roomId);
    if (room) {
      if (room.advanceTimer) clearTimeout(room.advanceTimer);
      const otherId = room.playerIds.find((id) => id !== playerId);
      if (otherId && room.state.phase !== 'GAME_OVER') {
        const otherSess = sessions.get(otherId);
        if (otherSess) {
          room.state = {
            ...room.state,
            phase: 'GAME_OVER',
            winnerId: otherId,
          };
          sendJson(otherSess.ws, {
            type: 'match:opponent_left',
            state: redactMatchForPlayer(room.state, otherId),
          });
          otherSess.roomId = null;
        }
      }
      activeRooms.delete(room.roomId);
    }
    sess.roomId = null;
  }
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: sessions.size,
      searchingPlayers: waitingQueue.length,
      activeMatches: activeRooms.size,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    const playerId = `p_${Math.random().toString(36).slice(2, 10)}`;
    const session: ClientSession = {
      ws,
      playerId,
      playerName: 'Duelista',
      deckIds: [...STARTER_DECK_IDS],
      roomId: null,
      searching: false,
    };
    sessions.set(playerId, session);

    sendJson(ws, {
      type: 'session:ready',
      playerId,
      onlineCount: sessions.size,
      searchingCount: waitingQueue.length,
      activeMatches: activeRooms.size,
      openRooms: getPublicOpenRooms(),
    });
    broadcastLobbyStats();

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'ping') {
        sendJson(ws, { type: 'pong' });
        return;
      }

      if (type === 'lobby:profile') {
        session.playerName = sanitizeName(msg.playerName);
        session.deckIds = sanitizeDeck(msg.deckIds);
        return;
      }

      if (type === 'queue:join') {
        session.playerName = sanitizeName(msg.playerName);
        session.deckIds = sanitizeDeck(msg.deckIds);

        if (session.roomId) cleanupPlayerRooms(playerId);
        if (!waitingQueue.includes(playerId)) {
          waitingQueue.push(playerId);
        }
        session.searching = true;

        // Pair first two waiting players if available
        while (waitingQueue.length >= 2) {
          const id1 = waitingQueue.shift()!;
          const id2 = waitingQueue.shift()!;
          const s1 = sessions.get(id1);
          const s2 = sessions.get(id2);
          if (s1 && s2 && id1 !== id2) {
            const roomId = `match_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            startMatchBetween(s1, s2, roomId);
          } else {
            if (s1 && s1.ws.readyState === WebSocket.OPEN) waitingQueue.unshift(id1);
            if (s2 && s2.ws.readyState === WebSocket.OPEN) waitingQueue.unshift(id2);
            break;
          }
        }
        broadcastLobbyStats();
        return;
      }

      if (type === 'queue:leave') {
        removeFromQueue(playerId);
        broadcastLobbyStats();
        return;
      }

      if (type === 'room:create') {
        removeFromQueue(playerId);
        cleanupPlayerRooms(playerId);
        session.playerName = sanitizeName(msg.playerName);
        session.deckIds = sanitizeDeck(msg.deckIds);

        let code = generateRoomCode();
        while (lobbyRooms.has(code)) {
          code = generateRoomCode();
        }
        const isPublic = Boolean(msg.isPublic);
        lobbyRooms.set(code, {
          code,
          hostId: playerId,
          hostName: session.playerName,
          isPublic,
          createdAt: Date.now(),
        });
        sendJson(ws, { type: 'room:created', code, isPublic });
        broadcastLobbyStats();
        return;
      }

      if (type === 'room:cancel') {
        for (const [code, r] of lobbyRooms.entries()) {
          if (r.hostId === playerId) lobbyRooms.delete(code);
        }
        broadcastLobbyStats();
        return;
      }

      if (type === 'room:join') {
        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const pending = lobbyRooms.get(code);
        if (!pending) {
          sendJson(ws, { type: 'room:error', message: 'Código de sala no encontrado.' });
          return;
        }
        if (pending.hostId === playerId) {
          sendJson(ws, { type: 'room:error', message: 'Ya eres el anfitrión de esta sala.' });
          return;
        }
        const hostSess = sessions.get(pending.hostId);
        if (!hostSess || hostSess.ws.readyState !== WebSocket.OPEN) {
          lobbyRooms.delete(code);
          broadcastLobbyStats();
          sendJson(ws, { type: 'room:error', message: 'El anfitrión se desconectó.' });
          return;
        }

        lobbyRooms.delete(code);
        removeFromQueue(playerId);
        session.playerName = sanitizeName(msg.playerName);
        session.deckIds = sanitizeDeck(msg.deckIds);

        const roomId = `priv_${code}_${Date.now()}`;
        startMatchBetween(hostSess, session, roomId);
        return;
      }

      if (type === 'match:place_center') {
        if (!session.roomId) return;
        const room = activeRooms.get(session.roomId);
        if (!room) return;
        const instanceId = typeof msg.instanceId === 'string' ? msg.instanceId : '';
        const nextState = placeCenterCardInState(room.state, playerId, instanceId);
        if (!nextState) return;
        room.state = nextState;
        broadcastRoomState(room);
        return;
      }

      if (type === 'match:attack') {
        if (!session.roomId) return;
        const room = activeRooms.get(session.roomId);
        if (!room) return;
        const instanceId = typeof msg.instanceId === 'string' ? msg.instanceId : '';
        const nextState = attackCenterCardInState(room.state, playerId, instanceId);
        if (!nextState) return;
        room.state = nextState;
        broadcastRoomState(room);

        if (room.advanceTimer) clearTimeout(room.advanceTimer);
        room.advanceTimer = setTimeout(() => {
          const currentRoom = activeRooms.get(room.roomId);
          if (!currentRoom) return;
          currentRoom.state = advanceAfterClashInState(currentRoom.state);
          broadcastRoomState(currentRoom);
          if (currentRoom.state.phase === 'GAME_OVER') {
            for (const pid of currentRoom.playerIds) {
              const s = sessions.get(pid);
              if (s) s.roomId = null;
            }
            activeRooms.delete(currentRoom.roomId);
          }
        }, 1900);
        return;
      }

      if (type === 'match:forfeit') {
        cleanupPlayerRooms(playerId);
        return;
      }
    });

    ws.on('close', () => {
      removeFromQueue(playerId);
      cleanupPlayerRooms(playerId);
      sessions.delete(playerId);
      broadcastLobbyStats();
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(3000, '0.0.0.0', () => {
    console.log('Bestiario Arcano server running on http://0.0.0.0:3000');
  });
}

bootstrap();
