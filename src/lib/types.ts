export interface ParticipantRecord {
  id: string;
  name: string;
  twitchUsername: string;
  avatarUrl: string | null;
  color: string;
  picks: Record<string, number>;
  sortOrder: number;
  createdAt: string;
}

export interface OverlaySettings {
  bgOpacity: number; // 0..0.95
  showBanner: boolean;
  showAvatars: boolean;
  visible: boolean;
}

export interface LastAwardEvent {
  seq: number;
  catId: string;
  catName: string;
  winnerIndex: number;
  winnerLabel: string;
  winnerSub: string;
  pts: number;
  scorers: string[];
  newLeaderName: string | null;
  timestamp: string;
}

export interface BolaoStateResponse {
  participants: ParticipantRecord[];
  winners: Record<string, number>;
  lastEvent: LastAwardEvent | null;
  settings: OverlaySettings;
  updatedAt: string;
  storageMode: 'neon' | 'local-dev';
}

export interface RunnerSnapshot {
  participant: ParticipantRecord;
  pts: number;
  hits: number;
  rank: number; // 1-based; ties share the same rank
  justScoredPts: number; // 0, 1, or 3 for latest decided event
  progressPct: number; // 0..93 during race, 106 when crossing finish line
  isChampion: boolean;
}

export interface RaceSnapshot {
  runners: RunnerSnapshot[];
  champions: RunnerSnapshot[];
  isFinished: boolean;
  decidedCount: number;
  maxScalePts: number;
  remainingPossiblePts: number;
}

export const DEFAULT_OVERLAY_SETTINGS: OverlaySettings = {
  bgOpacity: 0.82,
  showBanner: true,
  showAvatars: true,
  visible: true,
};

export const RUNNER_COLORS = [
  '#ffb52e', // Dourado
  '#d64bff', // Magenta
  '#5ee6a8', // Verde neon
  '#38bdf8', // Ciano
  '#ff5c8a', // Rosa vibrante
  '#fb923c', // Laranja
  '#a78bfa', // Lilás
  '#4ade80', // Lima
  '#f472b6', // Pink
  '#2dd4bf', // Turquesa
  '#facc15', // Amarelo
  '#818cf8', // Índigo
] as const;
