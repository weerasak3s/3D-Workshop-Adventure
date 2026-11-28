import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  GraduationCap,
  Home,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Star,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { DEFAULT_AVATAR, TOOL_MAP, WORKSHOP_TOOLS } from './data/workshopData';
import type {
  ActiveModalType,
  AlertModalData,
  AvatarConfig,
  LeaderboardEntry,
  Medal,
  NearbyInteractable,
  PlayerPositionState,
  RemotePlayer,
  ToolId,
} from './types/game';
import { ClassroomMultiplayerClient } from './network/multiplayer';
import { soundEngine } from './utils/audio';
import LobbyScreen from './components/LobbyScreen';
import WorkshopViewport3D, { type CameraMode } from './components/WorkshopViewport3D';
import ToolInspectorModal from './components/ToolInspector3D';
import MiniMap from './components/MiniMap';
import MobileControls from './components/MobileControls';
import AlertModal from './components/AlertModal';
import SummaryScreen from './components/SummaryScreen';
import {
  Mission2MatchingModal,
  Mission3ScenarioModal,
  Mission4QuizModal,
  SafetyBoardModal,
  TeacherDialogModal,
  ToolCatalogModal,
} from './components/MissionModals';

const MAX_TOTAL_SCORE = 360; // 80 (M1) + 80 (M2) + 100 (M3) + 100 (M4)

export default function App() {
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [playerName, setPlayerName] = useState('นักเรียน ม.1');
  const [roomCode, setRoomCode] = useState('M1-ROOM1');
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);

  // Loading & HUD controls
  const [sceneLoading, setSceneLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('normal');
  const [showLeaderboardDrawer, setShowLeaderboardDrawer] = useState(false);

  // Sequential 4-Mission Progress State
  const [discoveredTools, setDiscoveredTools] = useState<ToolId[]>([]);
  const [mission1Done, setMission1Done] = useState(false);
  const [mission2Done, setMission2Done] = useState(false);
  const [mission3Done, setMission3Done] = useState(false);
  const [mission4Done, setMission4Done] = useState(false);

  const [mission1Score, setMission1Score] = useState(0);
  const [mission2Score, setMission2Score] = useState(0);
  const [mission3Score, setMission3Score] = useState(0);
  const [mission4Score, setMission4Score] = useState(0);

  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  // Active modals & alerts
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [alertData, setAlertData] = useState<AlertModalData | null>(null);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [playerPos, setPlayerPos] = useState<PlayerPositionState>({ x: 0, z: 5.8, rotY: Math.PI });

  // Multiplayer State
  const [wsConnected, setWsConnected] = useState(false);
  const [selfId, setSelfId] = useState('');
  const [remotePlayersList, setRemotePlayersList] = useState<RemotePlayer[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const remotePlayersRef = useRef<Map<string, RemotePlayer>>(new Map());
  const mpClientRef = useRef<ClassroomMultiplayerClient | null>(null);

  const totalScore = mission1Score + mission2Score + mission3Score + mission4Score;
  const completedMissions =
    (mission1Done ? 1 : 0) +
    (mission2Done ? 1 : 0) +
    (mission3Done ? 1 : 0) +
    (mission4Done ? 1 : 0);

  const unlockedMission = useMemo(() => {
    if (!mission1Done) return 1;
    if (!mission2Done) return 2;
    if (!mission3Done) return 3;
    return 4;
  }, [mission1Done, mission2Done, mission3Done]);

  const progressPercent = useMemo(() => {
    const m1Part = (discoveredTools.length / WORKSHOP_TOOLS.length) * 25;
    const m2Part = mission2Done ? 25 : 0;
    const m3Part = mission3Done ? 25 : 0;
    const m4Part = mission4Done ? 25 : 0;
    return Math.round(m1Part + m2Part + m3Part + m4Part);
  }, [discoveredTools.length, mission2Done, mission3Done, mission4Done]);

  const starsEarned = useMemo(() => {
    const pct = (totalScore / MAX_TOTAL_SCORE) * 100;
    if (pct >= 90) return 5;
    if (pct >= 75) return 4;
    if (pct >= 55) return 3;
    if (pct >= 30) return 2;
    if (totalScore > 0) return 1;
    return 0;
  }, [totalScore]);

  const medals: Medal[] = useMemo(
    () => [
      {
        id: 'explorer',
        title: 'เหรียญนักสำรวจเครื่องมือ',
        description: 'ค้นพบและตรวจสอบเครื่องมือช่างครบทั้ง 8 ชนิดในห้องปฏิบัติการ',
        color: '#0284c7',
        earned: mission1Done,
      },
      {
        id: 'matcher',
        title: 'เหรียญผู้เชี่ยวชาญหน้าที่',
        description: 'ผ่านภารกิจจับคู่เครื่องมือช่างกับหน้าที่การใช้งาน',
        color: '#d97706',
        earned: mission2Done,
      },
      {
        id: 'craftsman',
        title: 'เหรียญช่างเลือกเครื่องมือแม่นยำ',
        description: 'เลือกเครื่องมือให้เหมาะกับงานและยืนยันขั้นตอนความปลอดภัยครบ 5 สถานการณ์',
        color: '#059669',
        earned: mission3Done,
      },
      {
        id: 'safety-master',
        title: 'เหรียญนักช่างปลอดภัย ม.1',
        description: 'สวมอุปกรณ์ป้องกัน (หมวกและแว่นนิรภัย) และพิชิตแบบทดสอบท้ายเกม',
        color: '#4f46e5',
        earned: mission4Done && avatar.hasHelmet && avatar.hasGoggles,
      },
    ],
    [mission1Done, mission2Done, mission3Done, mission4Done, avatar.hasHelmet, avatar.hasGoggles]
  );

  // Sync live progress to multiplayer server whenever score or mission changes
  useEffect(() => {
    if (phase !== 'lobby' && mpClientRef.current) {
      mpClientRef.current.sendProgress(totalScore, completedMissions, unlockedMission);
    }
  }, [phase, totalScore, completedMissions, unlockedMission]);

  // Global keyboard shortcuts (Escape / P for Pause, H for Collapse Bottom Dock)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Escape') {
        if (alertData) {
          setAlertData(null);
        } else if (activeModal) {
          setActiveModal(null);
        } else {
          setPaused((p) => !p);
        }
      } else if (e.code === 'KeyP' && !activeModal && !alertData) {
        setPaused((p) => !p);
      } else if (e.code === 'KeyH' && !activeModal && !alertData) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, activeModal, alertData]);

  // Connect & disconnect multiplayer WebSocket lifecycle
  const connectMultiplayer = useCallback(
    (name: string, room: string, cfg: AvatarConfig, score: number, doneMissions: number, curMission: number) => {
      mpClientRef.current?.disconnect();
      remotePlayersRef.current.clear();
      setRemotePlayersList([]);

      const client = new ClassroomMultiplayerClient({
        onConnected: (connected) => setWsConnected(connected),
        onInit: (id, players, board) => {
          setSelfId(id);
          remotePlayersRef.current.clear();
          players.forEach((p) => remotePlayersRef.current.set(p.id, p));
          setRemotePlayersList(Array.from(remotePlayersRef.current.values()));
          setLeaderboard(board.map((b) => ({ ...b, isSelf: b.id === id })));
        },
        onPlayerJoined: (player) => {
          remotePlayersRef.current.set(player.id, player);
          setRemotePlayersList(Array.from(remotePlayersRef.current.values()));
        },
        onPlayerUpdated: (player) => {
          remotePlayersRef.current.set(player.id, player);
          setRemotePlayersList(Array.from(remotePlayersRef.current.values()));
        },
        onPlayerMoved: (id, x, z, rotY, isMoving) => {
          const existing = remotePlayersRef.current.get(id);
          if (existing) {
            existing.x = x;
            existing.z = z;
            existing.rotY = rotY;
            existing.isMoving = isMoving;
            setRemotePlayersList(Array.from(remotePlayersRef.current.values()));
          }
        },
        onPlayerLeft: (id) => {
          remotePlayersRef.current.delete(id);
          setRemotePlayersList(Array.from(remotePlayersRef.current.values()));
        },
        onLeaderboardUpdate: (board) => {
          setLeaderboard(board.map((b) => ({ ...b, isSelf: b.id === client.getSelfId() })));
        },
      });

      mpClientRef.current = client;
      setSelfId(client.getSelfId());
      client.connect({
        name,
        roomCode: room,
        avatar: cfg,
        score,
        completedMissions: doneMissions,
        currentMission: curMission,
      });
    },
    []
  );

  useEffect(() => {
    return () => {
      mpClientRef.current?.disconnect();
    };
  }, []);

  // Fallback leaderboard entry if WS is offline or initializing
  const displayLeaderboard: LeaderboardEntry[] = useMemo(() => {
    if (leaderboard.length > 0) return leaderboard;
    return [
      {
        id: selfId || 'self',
        name: playerName,
        score: totalScore,
        completedMissions,
        currentMission: unlockedMission,
        hasSafetyGear: avatar.hasHelmet && avatar.hasGoggles,
        isSelf: true,
      },
    ];
  }, [leaderboard, selfId, playerName, totalScore, completedMissions, unlockedMission, avatar]);

  // Reset all mission progress for a fresh run
  const resetMissionProgress = useCallback(() => {
    setDiscoveredTools([]);
    setMission1Done(false);
    setMission2Done(false);
    setMission3Done(false);
    setMission4Done(false);
    setMission1Score(0);
    setMission2Score(0);
    setMission3Score(0);
    setMission4Score(0);
    setCorrectCount(0);
    setWrongCount(0);
    setActiveModal(null);
    setAlertData(null);
    setPaused(false);
  }, []);

  const handleStartFromLobby = (name: string, room: string) => {
    setPlayerName(name);
    setRoomCode(room);
    setSceneLoading(true);
    setPaused(false);
    setPhase('playing');
    connectMultiplayer(name, room, avatar, totalScore, completedMissions, unlockedMission);
  };

  const handleReturnToLobby = () => {
    soundEngine.playClick();
    mpClientRef.current?.disconnect();
    setActiveModal(null);
    setPaused(false);
    setPhase('lobby');
  };

  const handlePlayAgain = () => {
    resetMissionProgress();
    setPhase('playing');
    mpClientRef.current?.sendProgress(0, 0, 1);
    setTimeout(() => {
      setActiveModal({ kind: 'teacher' });
    }, 350);
  };

  const handleSceneReady = useCallback(() => {
    setTimeout(() => {
      setSceneLoading(false);
      setActiveModal((prev) => prev ?? { kind: 'teacher' });
    }, 450);
  }, []);

  const handlePlayerMove = useCallback((pos: PlayerPositionState, isMoving: boolean) => {
    setPlayerPos(pos);
    mpClientRef.current?.sendMove(pos.x, pos.z, pos.rotY, isMoving);
  }, []);

  const handleInteract = useCallback(
    (target: NearbyInteractable) => {
      if (target.type === 'tool') {
        setActiveModal({ kind: 'tool', toolId: target.id as ToolId });
      } else if (target.type === 'teacher') {
        setActiveModal({ kind: 'teacher' });
      } else if (target.type === 'safetyboard') {
        setActiveModal({ kind: 'safetyboard' });
      } else if (target.type === 'workbench') {
        if (unlockedMission >= 3) {
          setActiveModal({ kind: 'mission3' });
        } else {
          soundEngine.playWrong();
          setAlertData({
            type: 'warning',
            title: 'โต๊ะฝึกปฏิบัติยังไม่ปลดล็อก',
            message: 'กรุณาทำภารกิจที่ 1 (สำรวจเครื่องมือครบ 8 ชนิด) และภารกิจที่ 2 (จับคู่หน้าที่) ให้สำเร็จก่อนจึงจะเริ่มภารกิจที่ 3 ได้ครับ',
          });
        }
      }
    },
    [unlockedMission]
  );

  // Mission 1: Tool Discovery Handler
  const handleConfirmDiscoverTool = (toolId: ToolId) => {
    if (discoveredTools.includes(toolId)) {
      setActiveModal(null);
      return;
    }

    const nextList = [...discoveredTools, toolId];
    setDiscoveredTools(nextList);
    setMission1Score(nextList.length * 10);
    setActiveModal(null);

    const toolInfo = TOOL_MAP[toolId];

    if (nextList.length === WORKSHOP_TOOLS.length) {
      setMission1Done(true);
      soundEngine.playMissionUnlock();
      setAlertData({
        type: 'success',
        title: 'ผ่านภารกิจที่ 1 แล้ว! ปลดล็อกภารกิจที่ 2',
        message: `ยอดเยี่ยมมาก! คุณสำรวจเครื่องมือช่างครบทั้ง 8 ชนิด (ล่าสุด: ${toolInfo.nameTh}) รับคะแนนสะสมครบ 80 คะแนน`,
        detail: 'ขั้นตอนถัดไป: กดปุ่ม "ด่าน 2: จับคู่หน้าที่" บนแถบภารกิจ หรือเดินไปคุยกับครูช่าง (NPC) เพื่อเริ่มภารกิจที่ 2',
        confirmLabel: 'เยี่ยมเลย!',
      });
    } else {
      soundEngine.playDiscover();
      setAlertData({
        type: 'success',
        title: `ค้นพบ "${toolInfo.nameTh}" (+10 คะแนน)`,
        message: `บันทึกข้อมูลลงสมุดช่างเรียบร้อยแล้ว (${nextList.length}/8 ชนิด)`,
        detail: `หน้าที่หลัก: ${toolInfo.shortFunction}`,
        confirmLabel: 'สำรวจต่อ',
      });
    }
  };

  // Mission 2 Completion Handler
  const handleMission2Complete = (earned: number, right: number, wrong: number) => {
    setMission2Score(earned);
    setCorrectCount((c) => c + right);
    setWrongCount((w) => w + wrong);
    setMission2Done(true);
    setActiveModal(null);
    soundEngine.playMissionUnlock();
    setAlertData({
      type: 'success',
      title: 'ผ่านภารกิจที่ 2 แล้ว! ปลดล็อกภารกิจที่ 3',
      message: `คุณจับคู่หน้าที่เครื่องมือถูก ${right} จาก 8 ข้อ ได้รับ ${earned} คะแนน`,
      detail: 'ขั้นตอนถัดไป: เดินไปที่ "โต๊ะฝึกปฏิบัติงานช่าง" กลางห้อง หรือกดปุ่ม "ด่าน 3: เลือกให้เหมาะงาน" ด้านบน',
      confirmLabel: 'ไปต่อภารกิจที่ 3',
    });
  };

  // Mission 3 Completion Handler
  const handleMission3Complete = (earned: number, right: number, wrong: number) => {
    setMission3Score(earned);
    setCorrectCount((c) => c + right);
    setWrongCount((w) => w + wrong);
    setMission3Done(true);
    setActiveModal(null);
    soundEngine.playMissionUnlock();
    setAlertData({
      type: 'success',
      title: 'ผ่านภารกิจที่ 3 แล้ว! ปลดล็อกภารกิจที่ 4',
      message: `คุณเลือกเครื่องมือให้เหมาะกับงานถูก ${right} จาก 5 สถานการณ์ ได้รับ ${earned} คะแนน`,
      detail: 'ด่านสุดท้ายรออยู่! กดปุ่ม "ด่าน 4: แบบทดสอบ" เพื่อพิชิตตำแหน่งนักช่างมืออาชีพ ม.1',
      confirmLabel: 'พร้อมลุยด่านสุดท้าย',
    });
  };

  // Mission 4 Completion Handler -> Open Summary Screen
  const handleMission4Complete = (earned: number, right: number, wrong: number) => {
    setMission4Score(earned);
    setCorrectCount((c) => c + right);
    setWrongCount((w) => w + wrong);
    setMission4Done(true);
    setActiveModal(null);
    soundEngine.playVictory();
    setPhase('summary');
  };

  const handleOpenMissionTab = (missionNum: number) => {
    soundEngine.playClick();
    if (missionNum === 1) {
      setActiveModal({ kind: 'catalog' });
      return;
    }
    if (missionNum > unlockedMission) {
      soundEngine.playWrong();
      setAlertData({
        type: 'warning',
        title: `ภารกิจที่ ${missionNum} ยังไม่ปลดล็อก`,
        message: `ระบบจะปลดล็อกด่านทีละภารกิจตามลำดับ กรุณาทำภารกิจที่ ${unlockedMission} ให้สำเร็จก่อนนะครับ`,
      });
      return;
    }
    if (missionNum === 2) setActiveModal({ kind: 'mission2' });
    if (missionNum === 3) setActiveModal({ kind: 'mission3' });
    if (missionNum === 4) setActiveModal({ kind: 'mission4' });
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.playClick();
  };

  const cycleCamera = () => {
    soundEngine.playClick();
    setCameraMode((m) => (m === 'normal' ? 'high' : m === 'high' ? 'close' : 'normal'));
  };

  if (phase === 'lobby') {
    return (
      <LobbyScreen
        initialName={playerName}
        initialRoom={roomCode}
        avatar={avatar}
        onAvatarChange={setAvatar}
        onStartGame={handleStartFromLobby}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Full-Viewport 3D Workshop Canvas (never unmounts during HUD updates) */}
      <WorkshopViewport3D
        playerName={playerName}
        avatar={avatar}
        discoveredTools={discoveredTools}
        unlockedMission={unlockedMission}
        paused={paused || phase === 'summary'}
        modalOpen={activeModal !== null || alertData !== null || showLeaderboardDrawer}
        cameraMode={cameraMode}
        joystickRef={joystickRef}
        remotePlayersRef={remotePlayersRef}
        onSceneReady={handleSceneReady}
        onNearbyChange={setNearby}
        onInteract={handleInteract}
        onPlayerMove={handlePlayerMove}
      />

      {/* Loading Screen */}
      {sceneLoading && (
        <div className="fixed inset-0 z-[80] bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="w-16 h-16 rounded-2xl bg-sky-600 flex items-center justify-center mb-4">
            <Wrench className="w-9 h-9 text-white" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">3D WORKSHOP ADVENTURE</h1>
          <p className="text-sm text-slate-300 mt-1">
            กำลังจัดเตรียมห้องปฏิบัติการงานช่าง 3 มิติ และเชื่อมต่อห้องเรียน {roomCode}...
          </p>
          <div className="w-64 h-2 rounded-full bg-slate-800 overflow-hidden mt-5">
            <div className="h-full w-3/4 bg-amber-400 rounded-full transition-all duration-500" />
          </div>
        </div>
      )}

      {/* Top Compact HUD Bar (Zero backdrop-filter for fast WebGL) */}
      {phase === 'playing' && !sceneLoading && (
        <>
          <header className="pointer-events-none fixed top-0 inset-x-0 z-20 p-3 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              {/* Top-Left: Game Title + Score + Progress Bar */}
              <div className="pointer-events-auto rounded-xl bg-slate-900/92 border border-slate-700 px-3.5 py-2.5 text-white shadow-lg max-w-md">
                <div className="flex items-center gap-2.5">
                  <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
                    3D WORKSHOP
                  </span>
                  <span className="text-xs text-slate-400 hidden sm:inline">·</span>
                  <span className="font-num text-xs text-sky-300 hidden sm:inline whitespace-nowrap">
                    ห้อง {roomCode} ({displayLeaderboard.length} คน)
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-num font-bold text-amber-300">{totalScore}</span>
                    <span className="text-slate-400">/ {MAX_TOTAL_SCORE} คะแนน</span>
                  </div>
                  <span className="text-slate-600">·</span>
                  <div className="flex items-center gap-0.5" title={`ดาวสะสม ${starsEarned}/5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= starsEarned ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-slate-600">·</span>
                  <span className="font-num text-emerald-300 font-semibold">
                    สำเร็จ {completedMissions}/4 ภารกิจ
                  </span>
                </div>

                {/* Mission Progress Bar */}
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="font-num text-[11px] text-slate-300 w-9 text-right">
                    {progressPercent}%
                  </span>
                </div>
              </div>

              {/* Top-Center: 4 Sequential Mission Buttons */}
              <nav
                aria-label="แถบภารกิจทั้ง 4 ด่าน"
                className="pointer-events-auto hidden xl:flex items-center gap-1.5 rounded-xl bg-slate-900/92 border border-slate-700 p-1.5 shadow-lg"
              >
                {[
                  { num: 1, title: '1. สำรวจ 8 ชิ้น', done: mission1Done },
                  { num: 2, title: '2. จับคู่หน้าที่', done: mission2Done },
                  { num: 3, title: '3. เลือกให้เหมาะงาน', done: mission3Done },
                  { num: 4, title: '4. แบบทดสอบ 10 ข้อ', done: mission4Done },
                ].map((m) => {
                  const locked = m.num > unlockedMission;
                  const active = m.num === unlockedMission && !m.done;
                  return (
                    <button
                      key={m.num}
                      type="button"
                      onClick={() => handleOpenMissionTab(m.num)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        m.done
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : active
                            ? 'bg-sky-600 text-white hover:bg-sky-700'
                            : locked
                              ? 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
                              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {locked && <Lock className="w-3.5 h-3.5" />}
                      <span>{m.title}</span>
                    </button>
                  );
                })}
                {mission4Done && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPhase('summary');
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 whitespace-nowrap cursor-pointer flex items-center gap-1"
                  >
                    <Award className="w-3.5 h-3.5" />
                    สรุปผล
                  </button>
                )}
              </nav>

              {/* Top-Right: Leaderboard, Pause, Main Menu + MiniMap underneath */}
              <div className="flex flex-col items-end gap-2">
                <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-slate-900/92 border border-slate-700 p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowLeaderboardDrawer((s) => !s);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    title="ตารางคะแนนสดห้องเรียน"
                  >
                    <Users className="w-4 h-4 text-sky-400" />
                    <span className="hidden sm:inline">อันดับสด</span>
                    <span className="font-num text-amber-300">({displayLeaderboard.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPaused((p) => !p);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    title="หยุดเกมชั่วคราว (P)"
                  >
                    <Pause className="w-4 h-4 text-amber-400" />
                    <span className="hidden sm:inline">หยุดเกม</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReturnToLobby}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    title="กลับเมนูหลัก / แต่งตัวละคร"
                  >
                    <Home className="w-4 h-4 text-slate-300" />
                    <span className="hidden md:inline">เมนูหลัก</span>
                  </button>
                </div>

                {/* 2D Mini Map */}
                <div className="pointer-events-auto">
                  <MiniMap
                    playerPos={playerPos}
                    discoveredTools={discoveredTools}
                    remotePlayers={remotePlayersList}
                    unlockedMission={unlockedMission}
                  />
                </div>
              </div>
            </div>

            {/* Compact Mission Strip on screens < xl */}
            <div className="pointer-events-auto flex xl:hidden items-center gap-1.5 overflow-x-auto pb-1">
              {[
                { num: 1, title: 'ด่าน 1: สำรวจ', done: mission1Done },
                { num: 2, title: 'ด่าน 2: จับคู่', done: mission2Done },
                { num: 3, title: 'ด่าน 3: เลือกงาน', done: mission3Done },
                { num: 4, title: 'ด่าน 4: ทดสอบ', done: mission4Done },
              ].map((m) => {
                const locked = m.num > unlockedMission;
                const active = m.num === unlockedMission && !m.done;
                return (
                  <button
                    key={m.num}
                    type="button"
                    onClick={() => handleOpenMissionTab(m.num)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border ${
                      m.done
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : active
                          ? 'bg-sky-600 text-white border-sky-400'
                          : locked
                            ? 'bg-slate-900/90 text-slate-400 border-slate-700'
                            : 'bg-slate-900/90 text-slate-200 border-slate-700'
                    }`}
                  >
                    {locked && <Lock className="w-3 h-3" />}
                    <span>{m.title}</span>
                  </button>
                );
              })}
            </div>
          </header>

          {/* Center-Bottom Contextual Interaction Prompt when near a 3D object */}
          {nearby && !activeModal && !paused && (
            <div className="fixed bottom-24 lg:bottom-24 left-1/2 -translate-x-1/2 z-20 px-4">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  handleInteract(nearby);
                }}
                className="flex items-center gap-3 rounded-xl bg-slate-900/95 border-2 border-amber-400 px-4 py-2.5 text-left text-white shadow-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 font-num font-bold text-sm flex items-center justify-center shrink-0">
                  E
                </span>
                <div>
                  <div className="text-sm font-bold leading-tight">{nearby.label}</div>
                  <div className="text-xs text-amber-200">{nearby.sublabel}</div>
                </div>
              </button>
            </div>
          )}

          {/* Mobile Virtual Joystick & Interact Button */}
          {!activeModal && !paused && (
            <MobileControls joystickRef={joystickRef} nearby={nearby} onInteract={handleInteract} />
          )}

          {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setDockCollapsed((c) => !c);
              }}
              className="mb-1 px-3 py-1 rounded-t-lg rounded-b-md bg-slate-900/90 border border-slate-700 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>แสดงแถบควบคุม (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>ซ่อนแถบควบคุม (H)</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="rounded-xl bg-slate-900/94 border border-slate-700 px-3 py-2 shadow-xl flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveModal({ kind: 'teacher' });
                  }}
                  className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>คุยกับครู NPC</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveModal({ kind: 'catalog' });
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  <span>สมุดเครื่องมือ ({discoveredTools.length}/8)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveModal({ kind: 'safetyboard' });
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>ความปลอดภัย</span>
                </button>

                <button
                  type="button"
                  onClick={cycleCamera}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  title="สลับมุมกล้องบุคคลที่สาม"
                >
                  <Camera className="w-4 h-4 text-sky-300" />
                  <span>
                    มุมกล้อง: {cameraMode === 'normal' ? 'ปกติ' : cameraMode === 'high' ? 'มุมสูง' : 'ใกล้'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  title="เปิดหรือปิดเสียงเอฟเฟกต์"
                >
                  {muted ? (
                    <>
                      <VolumeX className="w-4 h-4 text-red-400" />
                      <span>ปิดเสียง</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-emerald-400" />
                      <span>เสียงเปิด</span>
                    </>
                  )}
                </button>

                <div className="hidden lg:flex items-center gap-2 pl-2 ml-1 border-l border-slate-700 text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                  <span>WASD / ลูกศร เดิน</span>
                  <span>·</span>
                  <span>E สำรวจ</span>
                  <span>·</span>
                  <span>P หยุดเกม</span>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Live Classroom Leaderboard Modal Drawer */}
      {showLeaderboardDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-lg bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-xs text-sky-300">
                  ห้องเรียนออนไลน์ {roomCode} · {wsConnected ? 'เชื่อมต่อสดแล้ว' : 'โหมดออฟไลน์ชั่วคราว'}
                </div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  ตารางอันดับคะแนนห้องเรียน
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboardDrawer(false)}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="ปิด"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-[65vh] overflow-y-auto workshop-scroll space-y-2.5">
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
                ชวนเพื่อนร่วมชั้นเข้าเล่นพร้อมกันได้โดยกรอกรหัสห้อง{' '}
                <span className="font-num font-bold text-slate-900">{roomCode}</span> ที่หน้าเมนูหลัก
              </div>

              {displayLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
                    entry.isSelf ? 'bg-sky-50 border-sky-400' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-num font-bold text-sm w-7 text-center ${
                        idx === 0 ? 'text-amber-600' : 'text-slate-500'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {entry.name} {entry.isSelf ? '(คุณ)' : ''}
                      </div>
                      <div className="text-xs text-slate-500">
                        กำลังทำด่านที่ {entry.currentMission} · สำเร็จ {entry.completedMissions}/4 ภารกิจ
                      </div>
                    </div>
                  </div>
                  <div className="font-num font-bold text-sky-700 text-base shrink-0">
                    {entry.score} <span className="text-xs font-normal text-slate-500">คะแนน</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && phase === 'playing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-5">
            <h2 className="text-2xl font-bold text-slate-900">พักเกมชั่วคราว</h2>
            <p className="text-sm text-slate-600">
              คะแนนปัจจุบัน <span className="font-num font-bold text-sky-700">{totalScore}</span> คะแนน ·
              สำรวจเครื่องมือแล้ว <span className="font-num font-bold">{discoveredTools.length}/8</span> ชนิด
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(false);
                }}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                เล่นเกมต่อ (Resume)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(false);
                  setActiveModal({ kind: 'safetyboard' });
                }}
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                อ่านกฎความปลอดภัย 6 ข้อ
              </button>
              <button
                type="button"
                onClick={handleReturnToLobby}
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                กลับเมนูหลัก / ปรับแต่งตัวละคร
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Modals */}
      {activeModal?.kind === 'tool' && (
        <ToolInspectorModal
          tool={TOOL_MAP[activeModal.toolId]}
          isDiscovered={discoveredTools.includes(activeModal.toolId)}
          discoveredCount={discoveredTools.length}
          totalTools={WORKSHOP_TOOLS.length}
          onConfirmDiscover={handleConfirmDiscoverTool}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'teacher' && (
        <TeacherDialogModal
          currentMission={unlockedMission}
          discoveredCount={discoveredTools.length}
          hasFullPPE={avatar.hasHelmet && avatar.hasGoggles}
          onAction={() => {
            if (unlockedMission === 1) {
              setActiveModal(null);
            } else if (unlockedMission === 2) {
              setActiveModal({ kind: 'mission2' });
            } else if (unlockedMission === 3) {
              setActiveModal({ kind: 'mission3' });
            } else {
              setActiveModal({ kind: 'mission4' });
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'safetyboard' && (
        <SafetyBoardModal onClose={() => setActiveModal(null)} />
      )}

      {activeModal?.kind === 'catalog' && (
        <ToolCatalogModal
          discoveredTools={discoveredTools}
          onSelectTool={(toolId) => setActiveModal({ kind: 'tool', toolId })}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'mission2' && (
        <Mission2MatchingModal
          onComplete={handleMission2Complete}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'mission3' && (
        <Mission3ScenarioModal
          onComplete={handleMission3Complete}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'mission4' && (
        <Mission4QuizModal
          onComplete={handleMission4Complete}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Summary Screen */}
      {phase === 'summary' && (
        <SummaryScreen
          playerName={playerName}
          roomCode={roomCode}
          totalScore={totalScore}
          maxScore={MAX_TOTAL_SCORE}
          completedMissions={completedMissions}
          correctAnswers={correctCount}
          wrongAnswers={wrongCount}
          medals={medals}
          leaderboard={displayLeaderboard}
          onPlayAgain={handlePlayAgain}
          onReturnToWorkshop={() => setPhase('playing')}
        />
      )}

      {/* SweetAlert-style Notification Modal */}
      <AlertModal alert={alertData} onClose={() => setAlertData(null)} />
    </div>
  );
}
