import React, { useEffect, useState, useCallback, useRef } from 'react';
import { api, ApiError, getApiBase, getToken, setToken } from './services/api';
import type {
  AppRoute,
  AvailabilityNotification,
  FeedbackSummary,
  FixedGroup,
  GameCode,
  GroupInviteItem,
  MatchRecord,
  UserProfile,
} from './types';
import { TopNavbar } from './components/TopNavbar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { LobbyPage } from './pages/LobbyPage';
import { FindPartnersPage, type PartnerFilters } from './pages/FindPartnersPage';
import { ProfilePage } from './pages/ProfilePage';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EditProfileModal } from './components/EditProfileModal';
import { CreateGroupModal } from './components/CreateGroupModal';
import { VoiceRoomModal } from './components/VoiceRoomModal';
import { RegisterMatchModal } from './components/RegisterMatchModal';
import { ModerationModal } from './components/ModerationModal';
import { RiotVerifyModal } from './components/RiotVerifyModal';
import { ErrorPage, normalizeErrorCode, type ErrorCode } from './components/ErrorPage';
import { PageTransition } from './components/PageTransition';
import { LobbySkeleton, FindPartnersSkeleton, ProfileSkeleton } from './components/PageSkeletons';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useToast } from './components/ToastProvider';
import { prefersReducedMotion } from './styles/motion';
import { GAME_META, resolveGameProfile, SLOT_ROLES_BY_GAME } from './constants/gameOptions';

function errorCodeFromPath(pathname: string): ErrorCode | null {
  const m = pathname.match(/^\/erro\/(\d{3})\/?$/);
  if (m) {
    return normalizeErrorCode(Number(m[1]));
  }
  const known = ['/', '/login', '/register', '/cadastro', '/lobby', '/buscar', '/perfil'];
  if (!known.includes(pathname)) {
    return 404;
  }
  return null;
}

function routeFromPath(pathname: string): AppRoute {
  if (pathname === '/register' || pathname === '/cadastro') return 'register';
  if (pathname === '/' || pathname === '/login') return 'login';
  if (pathname === '/lobby') return 'lobby';
  if (pathname === '/perfil') return 'perfil';
  if (pathname === '/buscar') return 'buscar';
  return 'error';
}

function pathFromRoute(route: AppRoute): string {
  if (route === 'register') return '/register';
  if (route === 'login') return '/login';
  if (route === 'lobby') return '/lobby';
  if (route === 'perfil') return '/perfil';
  if (route === 'buscar') return '/buscar';
  return '/erro/404';
}

const DEFAULT_FILTERS: PartnerFilters = {
  objective: 'Todos',
  eloRange: 'todos',
  schedule: 'Todos',
  partyMode: 'todos',
  playFrequency: 'Todos',
  role: 'Todas',
  discord: false,
  mic: false,
  calm: false,
  noToxic: false,
  focused: false,
};

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath(window.location.pathname));
  const [routeErrorCode, setRouteErrorCode] = useState<ErrorCode | null>(() =>
    errorCodeFromPath(window.location.pathname)
  );
  const [httpErrorCode, setHttpErrorCode] = useState<ErrorCode | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState<boolean>(() => Boolean(getToken()));
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(() => Boolean(getToken()));
  const [refreshingData, setRefreshingData] = useState(false);
  const [dataRefreshEpoch, setDataRefreshEpoch] = useState(0);
  const [selectedGame, setSelectedGame] = useState<GameCode>('VALORANT');

  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [totalOnline, setTotalOnline] = useState(0);
  const [globalOnlineCount, setGlobalOnlineCount] = useState(0);
  const [filters, setFilters] = useState<PartnerFilters>(DEFAULT_FILTERS);
  const [groups, setGroups] = useState<FixedGroup[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [notifications, setNotifications] = useState<AvailabilityNotification[]>([]);
  const [invites, setInvites] = useState<GroupInviteItem[]>([]);
  const [invitedUserIds, setInvitedUserIds] = useState<Set<number>>(new Set());
  const [feedbackSummary, setFeedbackSummary] = useState<FeedbackSummary | null>(null);

  const [searchingMatchmaking, setSearchingMatchmaking] = useState(false);
  const [queueCount, setQueueCount] = useState(0);

  const [inspectedPlayer, setInspectedPlayer] = useState<UserProfile | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [voiceRoomOpen, setVoiceRoomOpen] = useState(false);
  const [matchModalTarget, setMatchModalTarget] = useState<MatchRecord | null | 'new'>(null);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [riotVerifyOpen, setRiotVerifyOpen] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | null
    | { kind: 'leave-group'; groupId: number; groupName: string }
    | { kind: 'remove-member'; groupId: number; userId: number; displayName: string }
  >(null);

  const { showToast } = useToast();
  const gameRequestSeqRef = useRef(0);

  const navigate = useCallback((next: AppRoute) => {
    setHttpErrorCode(null);
    setRouteErrorCode(null);
    setRoute(next);
    const targetPath = pathFromRoute(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      setHttpErrorCode(null);
      setRoute(routeFromPath(window.location.pathname));
      setRouteErrorCode(errorCodeFromPath(window.location.pathname));
    };
    const onHttpError = (ev: Event) => {
      const status = (ev as CustomEvent<{ status?: number }>).detail?.status;
      if (status) {
        setHttpErrorCode(normalizeErrorCode(status));
      }
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('tryhard:http-error', onHttpError);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('tryhard:http-error', onHttpError);
    };
  }, []);

  const loadWorkspaceData = useCallback(
    async (game: GameCode, activeFilters: PartnerFilters) => {
      const [
        playersRes,
        groupsRes,
        matchesRes,
        notifRes,
        invitesRes,
        mmStatus,
        statsRes,
        fbRes,
      ] = await Promise.allSettled([
        api.searchPlayers({ game, ...activeFilters }),
        api.getGroups(),
        api.getMatches(),
        api.getNotifications(),
        api.getInvites(),
        api.getMatchmakingStatus(),
        api.getOnlineStats(),
        api.getFeedbackSummary(),
      ]);
      if (playersRes.status === 'fulfilled') {
        setPlayers(playersRes.value.players);
        setTotalOnline(playersRes.value.totalOnline);
      }
      if (groupsRes.status === 'fulfilled') {
        setGroups(groupsRes.value.groups);
      }
      if (matchesRes.status === 'fulfilled') {
        setMatches(matchesRes.value.matches);
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value.notifications);
      }
      if (invitesRes.status === 'fulfilled') {
        setInvites(invitesRes.value.invites);
      }
      if (mmStatus.status === 'fulfilled') {
        setSearchingMatchmaking(mmStatus.value.searching);
        setQueueCount(mmStatus.value.queueCount);
      }
      if (statsRes.status === 'fulfilled') {
        setGlobalOnlineCount(statsRes.value.onlineCount);
      }
      if (fbRes.status === 'fulfilled') {
        setFeedbackSummary(fbRes.value);
      }
    },
    []
  );

  // Boot da sessão + captura de ?oauth_token= após retorno do Discord OAuth2
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthToken = params.get('oauth_token');
    if (oauthToken) {
      setToken(oauthToken);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const token = oauthToken || getToken();
    if (!token) {
      setBooting(false);
      setWorkspaceLoading(false);
      return;
    }

    setWorkspaceLoading(true);
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        const game = res.user.game || 'VALORANT';
        setSelectedGame(game);
        const current = routeFromPath(window.location.pathname);
        if (current === 'login' || current === 'register') {
          navigate('lobby');
        }
        setBooting(false);
        await loadWorkspaceData(game, DEFAULT_FILTERS);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          setUser(null);
          navigate('login');
        } else {
          showToast('Falha temporária ao carregar sessão. Tente atualizar a página.', 'error');
        }
      })
      .finally(() => {
        setBooting(false);
        setWorkspaceLoading(false);
      });
  }, [loadWorkspaceData, navigate, showToast]);

  // SSE em tempo real para convites, atualizações de lobby e notificações
  useEffect(() => {
    const token = getToken();
    if (!user || !token) return;

    const es = new EventSource(`${getApiBase()}/api/events/stream?token=${encodeURIComponent(token)}`);
    const refresh = () => {
      loadWorkspaceData(selectedGame, filters).catch(() => {});
    };

    es.addEventListener('invite_received', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data);
        showToast(`Novo convite de ${d.inviterName} para ${d.groupName} (${d.compatibility}% compatível)`, 'info');
      } catch {
        showToast('Você recebeu um novo convite de grupo', 'info');
      }
      refresh();
    });

    es.addEventListener('group_updated', () => {
      showToast('Seu lobby foi atualizado em tempo real', 'info');
      refresh();
    });

    es.addEventListener('invite_updated', refresh);

    es.addEventListener('partner_online', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data);
        showToast(`${d.displayName} (${d.compatibility}% compatível) ficou disponível para jogar`, 'info');
      } catch {
        showToast('Um parceiro compatível ficou online', 'info');
      }
      refresh();
    });

    es.addEventListener('voice_room_ready', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data);
        showToast(`Canal temporário "${d.channelName}" criado no Discord`, 'success');
      } catch {
        showToast('Canal de voz temporário criado no Discord', 'success');
      }
      refresh();
    });

    return () => {
      es.close();
    };
  }, [user, selectedGame, filters, loadWorkspaceData, showToast]);

  async function handleAuthenticated(token: string, loggedUser: UserProfile) {
    setToken(token);
    setUser(loggedUser);
    const game = loggedUser.game || 'VALORANT';
    setSelectedGame(game);
    setWorkspaceLoading(true);
    navigate('lobby');
    try {
      await loadWorkspaceData(game, DEFAULT_FILTERS);
    } finally {
      setWorkspaceLoading(false);
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setToken(null);
    setUser(null);
    setWorkspaceLoading(false);
    setRefreshingData(false);
    navigate('login');
  }

  async function handleGameChange(nextGame: GameCode) {
    if (nextGame === selectedGame) return;
    const reqId = ++gameRequestSeqRef.current;
    setSelectedGame(nextGame);
    const resetFilters: PartnerFilters = {
      ...filters,
      eloRange: 'todos',
      role: 'Todas',
    };
    setFilters(resetFilters);
    setRefreshingData(true);
    try {
      const res = await api.searchPlayers({ game: nextGame, ...resetFilters });
      if (reqId === gameRequestSeqRef.current) {
        setPlayers(res.players);
        setTotalOnline(res.totalOnline);
        setDataRefreshEpoch((e) => e + 1);
      }
    } catch {
      // Erros de rede/API já disparam tratamento global ou mantêm fallback local sem travar troca
    } finally {
      if (reqId === gameRequestSeqRef.current) {
        setRefreshingData(false);
      }
    }
  }

  async function handleApplyFilters(nextFilters: PartnerFilters) {
    const reqId = ++gameRequestSeqRef.current;
    setFilters(nextFilters);
    setRefreshingData(true);
    try {
      const res = await api.searchPlayers({ game: selectedGame, ...nextFilters });
      if (reqId === gameRequestSeqRef.current) {
        setPlayers(res.players);
        setTotalOnline(res.totalOnline);
        setDataRefreshEpoch((e) => e + 1);
        showToast(
          `Filtros aplicados (${res.players.length} ${res.players.length === 1 ? 'parceiro encontrado' : 'parceiros encontrados'})`,
          'success'
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Não foi possível aplicar os filtros.', 'error');
    } finally {
      if (reqId === gameRequestSeqRef.current) {
        setRefreshingData(false);
      }
    }
  }

  async function handleClearFilters() {
    const reqId = ++gameRequestSeqRef.current;
    setFilters(DEFAULT_FILTERS);
    setRefreshingData(true);
    try {
      const res = await api.searchPlayers({ game: selectedGame, ...DEFAULT_FILTERS });
      if (reqId === gameRequestSeqRef.current) {
        setPlayers(res.players);
        setTotalOnline(res.totalOnline);
        setDataRefreshEpoch((e) => e + 1);
        showToast('Filtros limpos', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Não foi possível limpar os filtros.', 'error');
    } finally {
      if (reqId === gameRequestSeqRef.current) {
        setRefreshingData(false);
      }
    }
  }

  async function handleInvitePlayer(groupId: number, userId: number) {
    try {
      const res = await api.inviteToGroup(groupId, userId);
      setGroups(res.groups);
      const target = players.find((p) => p.id === userId);
      if (res.inviteSent) {
        setInvitedUserIds((prev) => new Set(prev).add(userId));
        showToast(
          target ? `Convite enviado para ${target.displayName}` : 'Convite enviado com sucesso',
          'success'
        );
      } else if (res.alreadyMember) {
        showToast('Este jogador já faz parte do grupo.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Não foi possível enviar convite.', 'error');
    }
  }

  async function handleAcceptInvite(inviteId: number) {
    try {
      const res = await api.acceptInvite(inviteId);
      setGroups(res.groups);
      await loadWorkspaceData(selectedGame, filters);
      if (res.voiceRoom && res.voiceRoom.created) {
        showToast('Convite aceito e canal de voz criado no Discord', 'success');
      } else {
        showToast('Convite aceito! Você entrou no grupo', 'success');
      }
      navigate('lobby');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao aceitar convite.', 'error');
    }
  }

  async function handleDeclineInvite(inviteId: number) {
    await api.declineInvite(inviteId);
    await loadWorkspaceData(selectedGame, filters);
    showToast('Convite recusado', 'info');
  }

  async function handleRemoveMember(groupId: number, userId: number) {
    const res = await api.removeGroupMember(groupId, userId);
    setGroups(res.groups);
    showToast('Integrante removido e vaga liberada', 'info');
  }

  function requestRemoveMember(groupId: number, userId: number) {
    const targetGroup = groups.find((g) => g.id === groupId);
    const targetMember = targetGroup?.members.find((m) => m.user.id === userId);
    setConfirmAction({
      kind: 'remove-member',
      groupId,
      userId,
      displayName: targetMember?.user.displayName || 'este jogador',
    });
  }

  function requestLeaveGroup(groupId: number) {
    const targetGroup = groups.find((g) => g.id === groupId);
    setConfirmAction({
      kind: 'leave-group',
      groupId,
      groupName: targetGroup?.name || 'grupo atual',
    });
  }

  async function handleConfirmCriticalAction() {
    if (!confirmAction) return;
    if (confirmAction.kind === 'leave-group') {
      await handleLeaveGroup(confirmAction.groupId);
      return;
    }

    const { groupId, userId } = confirmAction;
    if (!prefersReducedMotion()) {
      setRemovingMemberId(userId);
      await new Promise((resolve) => window.setTimeout(resolve, 150));
    }
    try {
      await handleRemoveMember(groupId, userId);
    } finally {
      setRemovingMemberId(null);
    }
  }

  async function handleStartMatchmaking(groupId: number) {
    try {
      const res = await api.startMatchmaking(groupId);
      setSearchingMatchmaking(res.searching);
      setQueueCount(res.queueCount);
      if (res.invitesSent > 0) {
        if (res.voiceRoom && res.voiceRoom.created) {
          showToast(
            `Encontramos ${res.invitesSent} parceiro(s) e o canal de voz foi criado no Discord`,
            'success'
          );
        } else {
          showToast(
            `Encontramos ${res.invitesSent} ${res.invitesSent === 1 ? 'parceiro compatível' : 'parceiros compatíveis'} e enviamos os convites`,
            'success'
          );
        }
      } else {
        showToast('Buscando parceiros compatíveis para o lobby...', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao iniciar busca de parceiros.', 'error');
    }
  }

  async function handleCancelMatchmaking() {
    const res = await api.cancelMatchmaking();
    setSearchingMatchmaking(res.searching);
    setQueueCount(res.queueCount);
    showToast('Busca de parceiros cancelada', 'info');
  }

  async function handleLeaveGroup(groupId: number) {
    const res = await api.leaveGroup(groupId);
    setGroups(res.groups);
    showToast('Você saiu do grupo', 'info');
  }

  async function handleActivateGroup(groupId: number) {
    const res = await api.activateGroup(groupId);
    setGroups(res.groups);
    navigate('lobby');
  }

  async function handleSaveGroupFilters(groupId: number, nextFilters: FixedGroup['filters']) {
    const res = await api.updateGroupFilters(groupId, nextFilters);
    setGroups(res.groups);
    showToast('Filtros do grupo atualizados', 'success');
  }

  async function handleCreateGroup(payload: {
    name: string;
    game: GameCode;
    maxSize: number;
    scheduleLabel: string;
  }) {
    const res = await api.createGroup(payload);
    setGroups(res.groups);
    showToast(`Grupo fixo "${payload.name}" salvo`, 'success');
  }

  async function handleToggleAvailability() {
    if (!user) return;
    const res = await api.toggleAvailability(!user.availabilityStatus);
    setUser(res.user);
    await loadWorkspaceData(selectedGame, filters);
    showToast(
      res.user.availabilityStatus
        ? `Disponibilidade ativada${res.notifiedPartners ? ` (${res.notifiedPartners} parceiros notificados)` : ''}`
        : 'Status alterado para Ausente',
      res.user.availabilityStatus ? 'success' : 'info'
    );
  }

  async function handleSyncTracker(targetGame?: GameCode) {
    const g = targetGame || selectedGame;
    setRefreshingData(true);
    try {
      const res = await api.syncTracker({ game: g });
      setUser(res.user);
      await loadWorkspaceData(g, filters);
      setDataRefreshEpoch((e) => e + 1);
      showToast(res.message, res.synced ? 'success' : 'info');
      return { synced: res.synced, message: res.message, source: res.source };
    } finally {
      setRefreshingData(false);
    }
  }

  if (booting) {
    const bootRoute: 'lobby' | 'buscar' | 'perfil' =
      route === 'buscar' || route === 'perfil' ? route : 'lobby';
    return (
      <div className="min-h-screen flex flex-col tactical-bg" data-game={selectedGame}>
        <TopNavbar
          mode="app"
          currentRoute={bootRoute}
          onNavigate={navigate}
          selectedGame={selectedGame}
          onlineCount={globalOnlineCount}
        />
        {bootRoute === 'buscar' ? (
          <FindPartnersSkeleton />
        ) : bootRoute === 'perfil' ? (
          <ProfileSkeleton selectedGame={selectedGame} />
        ) : (
          <LobbySkeleton />
        )}
      </div>
    );
  }

  const activeError = httpErrorCode || (route === 'error' ? routeErrorCode || 404 : null);
  if (activeError) {
    return (
      <PageTransition routeKey={`error-${activeError}`} className="min-h-screen flex flex-col">
        <ErrorPage
          code={activeError}
          onRetry={() => {
            setHttpErrorCode(null);
            if (user) {
              loadWorkspaceData(selectedGame, filters).catch(() => {});
            } else {
              window.location.reload();
            }
          }}
          onGoHome={() => {
            setHttpErrorCode(null);
            navigate(user ? 'lobby' : 'login');
          }}
          onGoLogin={() => {
            setHttpErrorCode(null);
            setToken(null);
            setUser(null);
            navigate('login');
          }}
        />
      </PageTransition>
    );
  }

  if (!user) {
    if (route === 'register') {
      return <RegisterPage onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    return <LoginPage onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
  }

  const userGp = resolveGameProfile(user, selectedGame);
  const gameSlotRoles = SLOT_ROLES_BY_GAME[selectedGame] || SLOT_ROLES_BY_GAME.VALORANT;
  const activeGroup: FixedGroup = groups.find((g) => g.isActive && g.game === selectedGame) ||
    groups.find((g) => g.game === selectedGame) ||
    groups.find((g) => g.isActive) ||
    groups[0] || {
      id: 0,
      name: `Meu Squad ${GAME_META[selectedGame].shortName}`,
      ownerId: user.id,
      game: selectedGame,
      maxSize: 5,
      scheduleLabel: user.schedule,
      synergy: 100,
      isActive: true,
      filters: {
        objective: user.objective,
        eloLabel: GAME_META[selectedGame].defaultFilterElo,
        convivencia: 'Tranquilo • Boa Com.',
        schedule: user.schedule,
        minCompat: 75,
      },
      members: [
        {
          slotIndex: 1,
          roleLabel: (userGp.roleName || gameSlotRoles[0] || 'FLEX').toUpperCase(),
          status: 'accepted',
          isOwner: true,
          compatibility: 100,
          user,
        },
      ],
    };

  const activeMemberIds = new Set(activeGroup.members.map((m) => m.user.id));
  const mergedInvitedIds = new Set<number>([
    ...invitedUserIds,
    ...(activeGroup.pendingInvites?.map((i) => i.userId) || []),
  ]);
  const activeAppRoute: 'lobby' | 'buscar' | 'perfil' =
    route === 'buscar' || route === 'perfil' ? route : 'lobby';

  return (
    <div className="min-h-screen flex flex-col tactical-bg" data-game={selectedGame}>
      <TopNavbar
        mode="app"
        currentRoute={activeAppRoute}
        onNavigate={navigate}
        user={user}
        selectedGame={selectedGame}
        onSelectGame={handleGameChange}
        onlineCount={globalOnlineCount}
        notifications={notifications}
        invites={invites}
        onAcceptInvite={handleAcceptInvite}
        onDeclineInvite={handleDeclineInvite}
        onReadNotifications={() => api.readAllNotifications().then(() => {})}
        onToggleAvailability={handleToggleAvailability}
        onOpenEditProfile={() => setEditProfileOpen(true)}
        onOpenModeration={() => setModerationOpen(true)}
        onOpenRegisterMatch={() => setMatchModalTarget('new')}
        onLogout={handleLogout}
      />

      {/* Banner de convite pendente em tempo real */}
      {invites.length > 0 && (
        <div className="w-full bg-[#122638] border-b border-[#2DD4A0]/40 px-5 py-2 flex flex-wrap items-center justify-between gap-3 text-[12px]">
          <span className="text-[#E6F2EE]">
            <strong>{invites[0].inviterName}</strong> convidou você para o grupo{' '}
            <strong>{invites[0].groupName}</strong> (Compatibilidade: {invites[0].compatibilityScore}%)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleAcceptInvite(invites[0].id)}
              className="px-3 py-1 rounded bg-[#2DD4A0] text-[#0A1017] font-bold cursor-pointer"
            >
              Aceitar Convite
            </button>
            <button
              type="button"
              onClick={() => handleDeclineInvite(invites[0].id)}
              className="px-3 py-1 rounded bg-[#182B3D] border border-[#2F475E] text-[#C8D5E3] cursor-pointer"
            >
              Recusar
            </button>
          </div>
        </div>
      )}

      <PageTransition routeKey={activeAppRoute} className="flex-1 flex flex-col pb-[72px] lg:pb-0">
        {activeAppRoute === 'lobby' && (
          <LobbyPage
            selectedGame={selectedGame}
            activeGroup={activeGroup}
            allGroups={groups}
            availablePlayers={players}
            searchingMatchmaking={searchingMatchmaking}
            queueCount={queueCount}
            invitedUserIds={mergedInvitedIds}
            removingMemberId={removingMemberId}
            loading={workspaceLoading}
            refreshing={refreshingData}
            onInspectPlayer={(u) => setInspectedPlayer(u)}
            onRemoveMember={requestRemoveMember}
            onInvitePlayer={handleInvitePlayer}
            onStartMatchmaking={handleStartMatchmaking}
            onCancelMatchmaking={handleCancelMatchmaking}
            onLeaveGroup={requestLeaveGroup}
            onSaveGroupFilters={handleSaveGroupFilters}
            onOpenCreateGroup={() => setCreateGroupOpen(true)}
            onActivateGroup={handleActivateGroup}
            onOpenVoiceRoom={() => setVoiceRoomOpen(true)}
            onGoToFindPartners={() => navigate('buscar')}
          />
        )}

        {activeAppRoute === 'buscar' && (
          <FindPartnersPage
            selectedGame={selectedGame}
            players={players}
            totalOnline={totalOnline}
            activeGroup={activeGroup}
            groups={groups}
            notifications={notifications}
            invitedUserIds={mergedInvitedIds}
            filters={filters}
            feedbackSummary={feedbackSummary}
            loading={workspaceLoading}
            refreshing={refreshingData}
            refreshKey={dataRefreshEpoch}
            onSubmitFeedback={async (rating, comment) => {
              const summary = await api.submitFeedback(rating, comment);
              setFeedbackSummary(summary);
              showToast('Obrigado pelo seu feedback!', 'success');
            }}
            onApplyFilters={handleApplyFilters}
            onClearFilters={handleClearFilters}
            onInvitePlayer={handleInvitePlayer}
            onInspectPlayer={(u) => setInspectedPlayer(u)}
            onOpenLobby={handleActivateGroup}
            onCreateGroup={() => setCreateGroupOpen(true)}
          />
        )}

        {activeAppRoute === 'perfil' && (
          <ProfilePage
            user={user}
            selectedGame={selectedGame}
            matches={matches}
            groups={groups}
            notifications={notifications}
            loading={workspaceLoading}
            refreshing={refreshingData}
            onEditProfile={() => setEditProfileOpen(true)}
            onOpenVerifyRiot={() => setRiotVerifyOpen(true)}
            onSaveManualStats={async (payload) => {
              const res = await api.updateProfile({ ...payload, manualStats: true });
              setUser(res.user);
              await loadWorkspaceData(selectedGame, filters);
              showToast('Perfil atualizado (estatísticas exibidas como Não verificado)', 'success');
            }}
            onSyncTracker={handleSyncTracker}
            onSelectMatch={(m) => setMatchModalTarget(m)}
            onOpenLobby={handleActivateGroup}
            onInviteToGroup={(groupId) => {
              const candidate = players.find((p) => !activeMemberIds.has(p.id));
              if (candidate) handleInvitePlayer(groupId, candidate.id);
              else navigate('buscar');
            }}
            onCreateGroup={() => setCreateGroupOpen(true)}
          />
        )}
      </PageTransition>

      {inspectedPlayer && (
        <PlayerProfileModal
          player={inspectedPlayer}
          selectedGame={selectedGame}
          currentUserId={user.id}
          matches={matches}
          alreadyInGroup={activeMemberIds.has(inspectedPlayer.id)}
          inviteSent={mergedInvitedIds.has(inspectedPlayer.id)}
          onClose={() => setInspectedPlayer(null)}
          onInvite={() => {
            handleInvitePlayer(activeGroup.id, inspectedPlayer.id);
            setInspectedPlayer(null);
          }}
          onUpdated={() => loadWorkspaceData(selectedGame, filters)}
        />
      )}

      {editProfileOpen && (
        <EditProfileModal
          user={user}
          selectedGame={selectedGame}
          onClose={() => setEditProfileOpen(false)}
          onSave={async (payload) => {
            const res = await api.updateProfile(payload);
            setUser(res.user);
            await loadWorkspaceData(selectedGame, filters);
            showToast('Perfil atualizado', 'success');
          }}
          onAccountDeleted={() => {
            setEditProfileOpen(false);
            setToken(null);
            setUser(null);
            navigate('login');
            showToast('Sua conta e todos os seus dados foram excluídos permanentemente.', 'info');
          }}
        />
      )}

      {createGroupOpen && (
        <CreateGroupModal
          selectedGame={selectedGame}
          onClose={() => setCreateGroupOpen(false)}
          onCreate={handleCreateGroup}
        />
      )}

      {voiceRoomOpen && (
        <VoiceRoomModal
          group={activeGroup}
          onClose={() => setVoiceRoomOpen(false)}
          onGroupsUpdated={(nextGroups) => setGroups(nextGroups)}
        />
      )}

      {matchModalTarget && (
        <RegisterMatchModal
          initialMatch={matchModalTarget === 'new' ? null : matchModalTarget}
          availableTeammates={players.filter((p) => p.id !== user.id)}
          selectedGame={selectedGame}
          onClose={() => setMatchModalTarget(null)}
          onSaved={() => loadWorkspaceData(selectedGame, filters)}
        />
      )}

      {moderationOpen && (
        <ModerationModal
          onClose={() => setModerationOpen(false)}
          onUpdated={() => loadWorkspaceData(selectedGame, filters)}
        />
      )}

      {riotVerifyOpen && (
        <RiotVerifyModal
          initialRiotId={user.riotId || ''}
          onClose={() => setRiotVerifyOpen(false)}
          onVerified={(updatedUser, msg) => {
            setUser(updatedUser);
            loadWorkspaceData(selectedGame, filters);
            showToast(msg, 'success');
          }}
        />
      )}

      {confirmAction && (
        <ConfirmDialog
          testId={
            confirmAction.kind === 'leave-group'
              ? 'confirm-leave-group'
              : 'confirm-remove-member'
          }
          title={
            confirmAction.kind === 'leave-group'
              ? 'Sair do grupo atual?'
              : `Remover ${confirmAction.displayName}?`
          }
          description={
            confirmAction.kind === 'leave-group'
              ? `Você sairá de "${confirmAction.groupName}" ou liberará os integrantes convidados do lobby.`
              : `${confirmAction.displayName} deixará a vaga no lobby e o slot voltará a ficar aberto para outros jogadores.`
          }
          confirmLabel={
            confirmAction.kind === 'leave-group' ? 'Sair do grupo' : 'Remover'
          }
          cancelLabel="Cancelar"
          onConfirm={handleConfirmCriticalAction}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
};

export default App;
