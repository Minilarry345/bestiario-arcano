import { useCallback, useEffect, useRef, useState } from 'react';
import { MatchState } from '../types/game.ts';

export interface OpenRoomItem {
  code: string;
  hostName: string;
}

export interface MultiplayerStatus {
  connected: boolean;
  serverPlayerId: string | null;
  onlineCount: number;
  searchingCount: number;
  activeMatches: number;
  openRooms: OpenRoomItem[];
  searching: boolean;
  privateRoomCode: string | null;
  roomError: string | null;
  matchState: MatchState | null;
  opponentLeft: boolean;
}

export function useMultiplayer(playerName: string, deckIds: string[]) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const latestProfileRef = useRef({ playerName, deckIds });
  latestProfileRef.current = { playerName, deckIds };

  const [status, setStatus] = useState<MultiplayerStatus>({
    connected: false,
    serverPlayerId: null,
    onlineCount: 0,
    searchingCount: 0,
    activeMatches: 0,
    openRooms: [],
    searching: false,
    privateRoomCode: null,
    roomError: null,
    matchState: null,
    opponentLeft: false,
  });

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus((prev) => ({ ...prev, connected: true, roomError: null }));
      ws.send(
        JSON.stringify({
          type: 'lobby:profile',
          playerName: latestProfileRef.current.playerName,
          deckIds: latestProfileRef.current.deckIds,
        })
      );

      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      pingTimerRef.current = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 20000);
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === 'session:ready' || msg.type === 'lobby:stats') {
        setStatus((prev) => ({
          ...prev,
          serverPlayerId:
            typeof msg.playerId === 'string' ? msg.playerId : prev.serverPlayerId,
          onlineCount:
            typeof msg.onlineCount === 'number' ? msg.onlineCount : prev.onlineCount,
          searchingCount:
            typeof msg.searchingCount === 'number'
              ? msg.searchingCount
              : prev.searchingCount,
          activeMatches:
            typeof msg.activeMatches === 'number'
              ? msg.activeMatches
              : prev.activeMatches,
          openRooms: Array.isArray(msg.openRooms)
            ? (msg.openRooms as OpenRoomItem[])
            : prev.openRooms,
        }));
      } else if (msg.type === 'room:created') {
        setStatus((prev) => ({
          ...prev,
          privateRoomCode: typeof msg.code === 'string' ? msg.code : null,
          roomError: null,
        }));
      } else if (msg.type === 'room:error') {
        setStatus((prev) => ({
          ...prev,
          roomError: typeof msg.message === 'string' ? msg.message : 'Error de sala',
        }));
      } else if (msg.type === 'match:found') {
        setStatus((prev) => ({
          ...prev,
          searching: false,
          privateRoomCode: null,
          roomError: null,
          opponentLeft: false,
        }));
      } else if (msg.type === 'match:state') {
        setStatus((prev) => ({
          ...prev,
          searching: false,
          matchState: msg.state as MatchState,
        }));
      } else if (msg.type === 'match:opponent_left') {
        setStatus((prev) => ({
          ...prev,
          opponentLeft: true,
          matchState: msg.state as MatchState,
        }));
      }
    };

    ws.onclose = () => {
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      setStatus((prev) => ({ ...prev, connected: false, searching: false }));
      wsRef.current = null;
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 2500);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback((payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const joinQueue = useCallback(() => {
    setStatus((prev) => ({
      ...prev,
      searching: true,
      roomError: null,
      opponentLeft: false,
    }));
    send({
      type: 'queue:join',
      playerName: latestProfileRef.current.playerName,
      deckIds: latestProfileRef.current.deckIds,
    });
  }, [send]);

  const leaveQueue = useCallback(() => {
    setStatus((prev) => ({ ...prev, searching: false }));
    send({ type: 'queue:leave' });
  }, [send]);

  const createPrivateRoom = useCallback(
    (isPublic = false) => {
      setStatus((prev) => ({ ...prev, roomError: null, opponentLeft: false }));
      send({
        type: 'room:create',
        isPublic,
        playerName: latestProfileRef.current.playerName,
        deckIds: latestProfileRef.current.deckIds,
      });
    },
    [send]
  );

  const cancelRoom = useCallback(() => {
    setStatus((prev) => ({ ...prev, privateRoomCode: null }));
    send({ type: 'room:cancel' });
  }, [send]);

  const joinPrivateRoom = useCallback(
    (code: string) => {
      setStatus((prev) => ({ ...prev, roomError: null, opponentLeft: false }));
      send({
        type: 'room:join',
        code,
        playerName: latestProfileRef.current.playerName,
        deckIds: latestProfileRef.current.deckIds,
      });
    },
    [send]
  );

  const placeCenterCard = useCallback(
    (instanceId: string) => {
      send({ type: 'match:place_center', instanceId });
    },
    [send]
  );

  const attackCenterCard = useCallback(
    (instanceId: string) => {
      send({ type: 'match:attack', instanceId });
    },
    [send]
  );

  const forfeitMatch = useCallback(() => {
    send({ type: 'match:forfeit' });
    setStatus((prev) => ({ ...prev, matchState: null, opponentLeft: false }));
  }, [send]);

  const clearMatch = useCallback(() => {
    setStatus((prev) => ({ ...prev, matchState: null, opponentLeft: false }));
  }, []);

  return {
    status,
    joinQueue,
    leaveQueue,
    createPrivateRoom,
    cancelRoom,
    joinPrivateRoom,
    placeCenterCard,
    attackCenterCard,
    forfeitMatch,
    clearMatch,
  };
}
