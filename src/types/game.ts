export type ToolId =
  | 'hammer'
  | 'screwdriver'
  | 'pliers'
  | 'handsaw'
  | 'tapemeasure'
  | 'wrench'
  | 'cutter'
  | 'steelruler';

export type HairStyle = 'short' | 'bob' | 'parted' | 'ponytail';

export interface AvatarConfig {
  hairStyle: HairStyle;
  hairColor: string;
  skinTone: string;
  shirtColor: string;
  hasHelmet: boolean;
  hasGoggles: boolean;
}

export interface ToolData {
  id: ToolId;
  nameTh: string;
  nameEn: string;
  categoryTh: string;
  appearance: string;
  functionDesc: string;
  shortFunction: string;
  usageExamples: string[];
  safetyPrecautions: string[];
  isSharpOrSupervised: boolean;
  position: { x: number; z: number };
  stationLabel: string;
  accentColor: string;
}

export interface ScenarioTask {
  id: string;
  title: string;
  situation: string;
  workpieceName: string;
  correctToolId: ToolId;
  safetyCheckQuestion: string;
  safetyCheckTip: string;
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: 'classification' | 'function' | 'application' | 'safety';
}

export interface RemotePlayer {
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

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  completedMissions: number;
  currentMission: number;
  hasSafetyGear: boolean;
  isSelf?: boolean;
}

export interface NearbyInteractable {
  type: 'tool' | 'teacher' | 'workbench' | 'safetyboard';
  id: string;
  label: string;
  sublabel: string;
  distance: number;
}

export interface Medal {
  id: string;
  title: string;
  description: string;
  color: string;
  earned: boolean;
}

export interface AlertModalData {
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
}

export interface PlayerPositionState {
  x: number;
  z: number;
  rotY: number;
}

export type ActiveModalType =
  | null
  | { kind: 'tool'; toolId: ToolId }
  | { kind: 'teacher' }
  | { kind: 'safetyboard' }
  | { kind: 'mission2' }
  | { kind: 'mission3' }
  | { kind: 'mission4' }
  | { kind: 'catalog' };
