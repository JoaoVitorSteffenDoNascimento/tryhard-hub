/// <reference types="vite/client" />
import type {
  AvailabilityNotification,
  FeedbackSummary,
  FixedGroup,
  GameCode,
  GameProfileData,
  GroupInviteItem,
  MatchRecord,
  PartnerReviewItem,
  ReportRecord,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'tryhardhub_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function getApiBase(): string {
  return API_BASE;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { suppressGlobalError?: boolean } = {}
): Promise<T> {
  const token = getToken();
  const { suppressGlobalError, ...fetchOptions } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 25000);
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      ...fetchOptions,
      headers,
      signal: fetchOptions.signal || controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    const status = err instanceof DOMException && err.name === 'AbortError' ? 504 : 502;
    if (!suppressGlobalError) {
      window.dispatchEvent(new CustomEvent('tryhard:http-error', { detail: { status } }));
    }
    throw new ApiError(
      status === 504 ? 'A resposta demorou mais que o esperado.' : 'Perdemos a conexão no caminho.',
      status
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (!suppressGlobalError && [500, 502, 503, 504].includes(res.status)) {
      window.dispatchEvent(new CustomEvent('tryhard:http-error', { detail: { status: res.status } }));
    }
    throw new ApiError(data.error || `Erro na requisição (${res.status})`, res.status);
  }
  return data as T;
}

export const api = {
  getOnlineStats: () =>
    request<{ onlineCount: number; queueCount: number; totalUsers: number }>('/stats/online'),

  getIntegrationStatus: () =>
    request<{
      discordConfigured: boolean;
      discordBotConfigured?: boolean;
      parseBotConfigured: boolean;
      henrikDevConfigured: boolean;
      publicUrl: string;
      discordCallbackUri: string;
    }>('/integrations/status'),

  getDiscordAuthUrl: (link = false) =>
    request<{ configured: boolean; url?: string; error?: string }>(
      `/auth/discord/url${link ? '?link=true' : ''}`
    ),

  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      suppressGlobalError: true,
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    displayName: string;
    email: string;
    password: string;
    riotId?: string;
    steamId?: string;
    discordHandle?: string;
    game?: GameCode;
    games?: GameCode[];
    rankTier?: string;
    roleName?: string;
    objective?: string;
    schedule?: string;
    playFrequency?: string;
    partyMode?: 'solo' | 'duo' | 'grupo';
    commDiscord?: boolean;
    commMic?: boolean;
    styleCalm?: boolean;
    styleNoToxic?: boolean;
  }) =>
    request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      suppressGlobalError: true,
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST', suppressGlobalError: true }),

  me: () => request<{ user: UserProfile }>('/auth/me'),

  updateProfile: (
    payload: Partial<UserProfile> & {
      manualStats?: boolean;
      gameProfile?: Partial<GameProfileData> & { game: GameCode; manualStats?: boolean };
    }
  ) =>
    request<{ user: UserProfile }>('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  toggleAvailability: (available: boolean) =>
    request<{ user: UserProfile; notifiedPartners?: number }>('/profile/availability', {
      method: 'PATCH',
      body: JSON.stringify({ available }),
    }),

  exportProfile: () => request<Record<string, unknown>>('/profile/export'),

  deleteAccount: () => request<{ deleted: boolean }>('/profile', { method: 'DELETE' }),

  syncTracker: (payload?: { game?: GameCode; steamId?: string; riotId?: string }) =>
    request<{
      synced: boolean;
      source: string;
      message: string;
      syncedAt: string;
      user: UserProfile;
    }>('/tracker/sync', {
      method: 'POST',
      body: payload ? JSON.stringify(payload) : undefined,
    }),

  startRiotVerification: (riotId: string) =>
    request<{
      challengeMode: 'EXACT_CARD' | 'CHANGE_FROM_CURRENT';
      riotId: string;
      targetCardId: string;
      targetCardName: string;
      targetCardArt: string;
      currentCardArt: string;
      instruction: string;
      expiresAt: string;
    }>('/riot/verify/start', {
      method: 'POST',
      body: JSON.stringify({ riotId }),
    }),

  confirmRiotVerification: () =>
    request<{
      verified: boolean;
      method: string;
      syncMessage: string;
      user: UserProfile;
    }>('/riot/verify/confirm', { method: 'POST' }),

  searchPlayers: (params: {
    game: GameCode;
    objective?: string;
    eloRange?: string;
    schedule?: string;
    partyMode?: string;
    playFrequency?: string;
    role?: string;
    discord?: boolean;
    mic?: boolean;
    calm?: boolean;
    noToxic?: boolean;
    focused?: boolean;
  }) => {
    const qs = new URLSearchParams();
    qs.set('game', params.game);
    if (params.objective) qs.set('objective', params.objective);
    if (params.eloRange) qs.set('eloRange', params.eloRange);
    if (params.schedule) qs.set('schedule', params.schedule);
    if (params.partyMode && params.partyMode !== 'todos') qs.set('partyMode', params.partyMode);
    if (params.playFrequency && params.playFrequency !== 'Todos') qs.set('playFrequency', params.playFrequency);
    if (params.role && params.role !== 'Todas') qs.set('role', params.role);
    if (params.discord) qs.set('discord', 'true');
    if (params.mic) qs.set('mic', 'true');
    if (params.calm) qs.set('calm', 'true');
    if (params.noToxic) qs.set('noToxic', 'true');
    if (params.focused) qs.set('focused', 'true');
    return request<{ totalOnline: number; algorithm: string; players: UserProfile[] }>(
      `/players?${qs.toString()}`
    );
  },

  getGroups: () => request<{ groups: FixedGroup[] }>('/groups'),

  createGroup: (payload: { name: string; game: GameCode; maxSize: number; scheduleLabel: string }) =>
    request<{ groups: FixedGroup[] }>('/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  activateGroup: (groupId: number) =>
    request<{ groups: FixedGroup[] }>(`/groups/${groupId}/activate`, {
      method: 'POST',
    }),

  updateGroupFilters: (
    groupId: number,
    filters: {
      objective?: string;
      eloLabel?: string;
      convivencia?: string;
      schedule?: string;
      minCompat?: number;
    }
  ) =>
    request<{ groups: FixedGroup[] }>(`/groups/${groupId}/filters`, {
      method: 'PUT',
      body: JSON.stringify(filters),
    }),

  inviteToGroup: (groupId: number, userId: number, roleLabel?: string) =>
    request<{ alreadyMember?: boolean; inviteSent?: boolean; groups: FixedGroup[] }>(
      `/groups/${groupId}/invite`,
      {
        method: 'POST',
        body: JSON.stringify({ userId, roleLabel }),
      }
    ),

  removeGroupMember: (groupId: number, userId: number) =>
    request<{ groups: FixedGroup[] }>(`/groups/${groupId}/members/${userId}`, {
      method: 'DELETE',
    }),

  leaveGroup: (groupId: number) =>
    request<{ groups: FixedGroup[] }>(`/groups/${groupId}/leave`, {
      method: 'POST',
    }),

  getInvites: () => request<{ invites: GroupInviteItem[] }>('/invites'),

  acceptInvite: (inviteId: number) =>
    request<{ accepted: boolean; groups: FixedGroup[]; voiceRoom?: Record<string, unknown> | null }>(
      `/invites/${inviteId}/accept`,
      { method: 'POST' }
    ),

  declineInvite: (inviteId: number) =>
    request<{ declined: boolean }>(`/invites/${inviteId}/decline`, {
      method: 'POST',
    }),

  provisionVoiceRoom: (groupId: number, customDiscordUrl?: string) =>
    request<{
      created: boolean;
      botConfigured?: boolean;
      voiceChannelName?: string;
      voiceInviteUrl?: string;
      jitsiUrl?: string;
      movedCount?: number;
      message?: string;
      groups: FixedGroup[];
    }>(`/groups/${groupId}/voice-room`, {
      method: 'POST',
      body: JSON.stringify(customDiscordUrl !== undefined ? { customDiscordUrl } : {}),
    }),

  closeVoiceRoom: (groupId: number) =>
    request<{ closed: boolean; groups: FixedGroup[] }>(`/groups/${groupId}/voice-room`, {
      method: 'DELETE',
    }),

  getMatchmakingStatus: () =>
    request<{ searching: boolean; queueCount: number; groupId: number | null }>(
      '/matchmaking/status'
    ),

  startMatchmaking: (groupId: number) =>
    request<{
      searching: boolean;
      algorithm: string;
      k: number;
      queueCount: number;
      invitesSent: number;
      voiceRoom?: Record<string, unknown> | null;
      matchesFound: Array<{
        userId: number;
        displayName: string;
        compatibility: number;
        knnDistance: number;
      }>;
    }>('/matchmaking/search', {
      method: 'POST',
      body: JSON.stringify({ groupId }),
    }),

  cancelMatchmaking: () =>
    request<{ searching: boolean; queueCount: number }>('/matchmaking/cancel', {
      method: 'DELETE',
    }),

  getMatches: () => request<{ matches: MatchRecord[] }>('/matches'),

  createMatch: (payload: {
    result: 'VITÓRIA' | 'DERROTA';
    score: string;
    agent: string;
    rrDelta: number;
    status?: 'EM_ANDAMENTO' | 'ENCERRADA';
    game?: GameCode;
    teammates: Array<{ id: number; name: string; agent: string }>;
  }) =>
    request<{ id: number; status: string }>('/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  finishMatch: (
    matchId: number,
    payload: { result?: 'VITÓRIA' | 'DERROTA'; score?: string; rrDelta?: number }
  ) =>
    request<{ ok: boolean; status: string; endedAt: string }>(`/matches/${matchId}/finish`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getUserReviews: (userId: number) =>
    request<{ reviews: PartnerReviewItem[] }>(`/users/${userId}/reviews`),

  getFeedbackSummary: () => request<FeedbackSummary>('/feedback/summary'),

  submitFeedback: (rating: number, comment?: string) =>
    request<FeedbackSummary>('/feedback', {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  submitReview: (payload: {
    matchId: number;
    targetUserId: number;
    rating: number;
    tags: string[];
    comment?: string;
  }) =>
    request<{ reputationScore: number; reviewCount: number }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getReports: () => request<{ reports: ReportRecord[]; isModerator?: boolean }>('/reports'),

  createReport: (payload: { targetUserId: number; reason: string; description: string }) =>
    request<{ id: number; deadlineAt: string }>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resolveReport: (
    reportId: number,
    status: 'PROCEDENTE' | 'ARQUIVADA',
    restrictHours?: number
  ) =>
    request<{ ok: boolean }>(`/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, restrictHours }),
    }),

  getNotifications: () =>
    request<{ notifications: AvailabilityNotification[] }>('/notifications'),

  readAllNotifications: () =>
    request<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
};
