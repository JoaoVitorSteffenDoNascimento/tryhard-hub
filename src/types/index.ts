export type GameCode = 'VALORANT' | 'CS2' | 'LOL';

export type AppRoute = 'login' | 'register' | 'lobby' | 'buscar' | 'perfil';

export interface TopAgentStat {
  name: string;
  slug: string;
  matches: number;
  winRate: number;
  kd: number;
}

export interface KnnBreakdown {
  objetivo: number;
  convivencia: number;
  comunicacao: number;
  elo: number;
  horario: number;
  modoJogo: number;
}

export interface UserProfile {
  id: number;
  displayName: string;
  email?: string;
  riotId: string | null;
  riotVerified?: boolean;
  riotVerificationMethod?: string | null;
  riotVerifiedAt?: string | null;
  discordConnected?: boolean;
  discordHandle: string | null;
  discordAvatarUrl?: string | null;
  game: GameCode;
  rankTier: string;
  rankScore: number;
  roleName: string;
  avatarAgent: string;
  topAgentsIcons: string[];
  objective: string;
  targetRankMin: number;
  targetRankMax: number;
  schedule: string;
  partyMode: 'solo' | 'duo' | 'grupo';
  commDiscord: boolean;
  commMic: boolean;
  styleCalm: boolean;
  styleNoToxic: boolean;
  styleFocused: boolean;
  tags: string[];
  shortNote: string;
  availabilityStatus: boolean;
  privacyShowDiscord: boolean;
  trackerSource: string;
  trackerSyncedAt: string;
  statsVerified?: boolean;
  kdRatio: number;
  winRate: number;
  wins: number;
  losses: number;
  adr: number;
  hsPct: number;
  topAgents: TopAgentStat[];
  reputationScore: number;
  reviewCount: number;
  reputationTags: string[];
  penaltyPoints: number;
  compatibility?: number;
  knnDistance?: number;
  knnBreakdown?: KnnBreakdown;
  matchReasons?: string[];
  matchMismatches?: string[];
}

export interface GroupMember {
  slotIndex: number;
  roleLabel: string;
  status: string;
  isOwner: boolean;
  compatibility: number;
  user: UserProfile;
}

export interface FixedGroup {
  id: number;
  name: string;
  ownerId: number;
  game: GameCode;
  maxSize: number;
  scheduleLabel: string;
  synergy: number;
  isActive: boolean;
  filters: {
    objective: string;
    eloLabel: string;
    convivencia: string;
    schedule: string;
    minCompat: number;
  };
  members: GroupMember[];
}

export interface GroupInviteItem {
  id: number;
  groupId: number;
  groupName: string;
  inviterName: string;
  inviterRank: string;
  roleLabel: string;
  compatibilityScore: number;
  status: string;
  createdAt: string;
}

export interface MatchRecord {
  id: number;
  game: GameCode;
  result: 'VITÓRIA' | 'DERROTA';
  score: string;
  agent: string;
  rrDelta: number;
  playedAt: string;
  teammates: Array<{ id: number; name: string; agent: string }>;
  reviewedUserIds: number[];
}

export interface ReportRecord {
  id: number;
  reporter_id: number;
  target_user_id: number;
  reporter_name: string;
  target_name: string;
  reason: string;
  description: string;
  status: 'PENDENTE' | 'PROCEDENTE' | 'ARQUIVADA';
  assigned_moderator: string;
  deadline_at: string;
  created_at: string;
  resolved_at: string | null;
}

export interface AvailabilityNotification {
  id: number;
  type: string;
  message: string;
  relatedUserId?: number;
  isRead: boolean;
  createdAt: string;
}
