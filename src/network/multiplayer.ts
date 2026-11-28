import type { AvatarConfig, LeaderboardEntry, RemotePlayer } from '../types/game';

export interface MultiplayerCallbacks {
  onConnected: (connected: boolean) => void;
  onInit: (selfId: string, players: RemotePlayer[], leaderboard: LeaderboardEntry[]) => void;
  onPlayerJoined: (player: RemotePlayer) => void;
  onPlayerUpdated: (player: RemotePlayer) => void;
  onPlayerMoved: (id: string, x: number, z: number, rotY: number, isMoving: boolean) => void;
  onPlayerLeft: (id: string) => void;
  onLeaderboardUpdate: (leaderboard: LeaderboardEntry[]) => void;
}

export class ClassroomMultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private closedByUser = false;
  private lastMoveEmit = 0;

  private playerId: string;
  private playerName = '';
  private roomCode = 'M1-ROOM1';
  private avatar: AvatarConfig | null = null;
  private currentScore = 0;
  private completedMissions = 0;
  private currentMission = 1;
  private lastPos = { x: 0, z: 5.5, rotY: Math.PI };
  private callbacks: MultiplayerCallbacks;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
    this.playerId = `stu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  public getSelfId(): string {
    return this.playerId;
  }

  public connect(params: {
    name: string;
    roomCode: string;
    avatar: AvatarConfig;
    score: number;
    completedMissions: number;
    currentMission: number;
  }): void {
    this.closedByUser = false;
    this.playerName = params.name;
    this.roomCode = params.roomCode;
    this.avatar = params.avatar;
    this.currentScore = params.score;
    this.completedMissions = params.completedMissions;
    this.currentMission = params.currentMission;

    this.openSocket();
  }

  private openSocket(): void {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.callbacks.onConnected(true);
        if (this.avatar) {
          this.sendRaw({
            type: 'room:join',
            id: this.playerId,
            name: this.playerName,
            roomCode: this.roomCode,
            avatar: this.avatar,
            x: this.lastPos.x,
            z: this.lastPos.z,
            rotY: this.lastPos.rotY,
            score: this.currentScore,
            completedMissions: this.completedMissions,
            currentMission: this.currentMission,
          });
        }
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (!msg || typeof msg.type !== 'string') return;

          switch (msg.type) {
            case 'room:init':
              this.callbacks.onInit(msg.selfId, msg.players || [], msg.leaderboard || []);
              break;
            case 'player:joined':
              if (msg.player && msg.player.id !== this.playerId) {
                this.callbacks.onPlayerJoined(msg.player);
              }
              break;
            case 'player:updated':
              if (msg.player && msg.player.id !== this.playerId) {
                this.callbacks.onPlayerUpdated(msg.player);
              }
              break;
            case 'player:moved':
              if (msg.id && msg.id !== this.playerId) {
                this.callbacks.onPlayerMoved(
                  msg.id,
                  Number(msg.x) || 0,
                  Number(msg.z) || 0,
                  Number(msg.rotY) || 0,
                  Boolean(msg.isMoving)
                );
              }
              break;
            case 'player:left':
              if (msg.id) {
                this.callbacks.onPlayerLeft(msg.id);
              }
              break;
            case 'leaderboard:update':
              this.callbacks.onLeaderboardUpdate(msg.leaderboard || []);
              break;
          }
        } catch {
          // ignore malformed messages
        }
      };

      socket.onclose = () => {
        this.callbacks.onConnected(false);
        if (!this.closedByUser) {
          if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.closedByUser) this.openSocket();
          }, 2500);
        }
      };

      socket.onerror = () => {
        // onclose will handle reconnect
      };
    } catch {
      this.callbacks.onConnected(false);
    }
  }

  public sendMove(x: number, z: number, rotY: number, isMoving: boolean): void {
    this.lastPos = { x, z, rotY };
    const now = performance.now();
    if (now - this.lastMoveEmit < 75) return;
    this.lastMoveEmit = now;

    this.sendRaw({
      type: 'player:move',
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rotY: Number(rotY.toFixed(3)),
      isMoving,
    });
  }

  public sendProgress(score: number, completedMissions: number, currentMission: number): void {
    this.currentScore = score;
    this.completedMissions = completedMissions;
    this.currentMission = currentMission;
    this.sendRaw({
      type: 'player:progress',
      score,
      completedMissions,
      currentMission,
    });
  }

  public sendAvatar(avatar: AvatarConfig): void {
    this.avatar = avatar;
    this.sendRaw({
      type: 'player:avatar',
      avatar,
    });
  }

  private sendRaw(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
