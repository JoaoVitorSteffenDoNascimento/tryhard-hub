export type GameCode = 'VALORANT' | 'CS2' | 'LOL';

export type AppRoute = 'login' | 'register' | 'lobby' | 'buscar' | 'perfil' | 'error';

export interface TopAgentStat {
  name: string;
  slug: string;
  matches: number;
  winRate: number;
  kd: number;
  rating?: number;
  kda?: number;
}

export interface GameProfileData {
  rankTier: string;
  rankScore?: number;
  roleName: string;
  avatarItem?: string;
  kdRatio?: number;
  winRate?: number;
  wins?: number;
  losses?: number;
  adr?: number;
  hsPct?: number;
  rating?: number;
  csRating?: string;
  kda?: number;
  csPerMin?: number;
  kpPct?: number;
  visionPerMin?: number;
  topItems?: TopAgentStat[];
  topIcons?: string[];
  statsVerified?: boolean;
  trackerSource?: string;
  trackerSyncedAt?: string;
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
  steamId?: string | null;
  riotVerified?: boolean;
  riotVerificationMethod?: string | null;
  riotVerifiedAt?: string | null;
  discordConnected?: boolean;
  discordHandle: string | null;
  discordAvatarUrl?: string | null;
  game: GameCode;
  games?: GameCode[];
  gameProfiles?: Partial<Record<GameCode, GameProfileData>>;
  rankTier: string;
  rankScore: number;
  roleName: string;
  avatarAgent: string;
  topAgentsIcons: string[];
  objective: string;
  targetRankMin: number;
  targetRankMax: number;
  schedule: string;
  playFrequency?: string;
  partyMode: 'solo' | 'duo' | 'grupo';
  isModerator?: boolean;
  restrictedUntil?: string | null;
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

export interface PendingGroupInvite {
  inviteId: number;
  userId: number;
  displayName: string;
  rankTier: string;
  compatibilityScore: number;
  createdAt: string;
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
  pendingInvites?: PendingGroupInvite[];
  voiceChannelId?: string | null;
  voiceChannelName?: string | null;
  voiceInviteUrl?: string | null;
  voiceExpiresAt?: string | null;
  customDiscordUrl?: string | null;
  jitsiUrl?: string | null;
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
  status?: 'EM_ANDAMENTO' | 'ENCERRADA';
  endedAt?: string | null;
  teammates: Array<{ id: number; name: string; agent: string }>;
  reviewedUserIds: number[];
}

export interface PartnerReviewItem {
  id: number;
  rating: number;
  tags: string[];
  comment: string;
  reviewerName: string;
  game: GameCode;
  createdAt: string;
}

export interface FeedbackSummary {
  averageRating: number;
  totalCount: number;
  goal: number;
  baseline: number;
  goalMet: boolean;
  userRating: number | null;
  userComment: string;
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
