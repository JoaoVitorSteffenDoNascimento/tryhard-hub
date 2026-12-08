import React, { useEffect, useState, useCallback } from 'react';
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
  const [booting, setBooting] = useState(true);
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

  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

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
      return;
    }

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
        await loadWorkspaceData(game, DEFAULT_FILTERS);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          setUser(null);
          navigate('login');
        } else {
          showToast('Falha temporária ao carregar sessão. Tente atualizar a página.');
        }
      })
      .finally(() => setBooting(false));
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
        showToast(`Novo convite de ${d.inviterName} para ${d.groupName} (${d.compatibility}% compatível)!`);
      } catch {
        showToast('Você recebeu um novo convite de grupo!');
      }
      refresh();
    });

    es.addEventListener('group_updated', () => {
      showToast('Seu lobby foi atualizado em tempo real!');
      refresh();
    });

    es.addEventListener('invite_updated', refresh);

    es.addEventListener('partner_online', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data);
        showToast(`${d.displayName} (${d.compatibility}% compatível) ficou online para jogar!`);
      } catch {
        showToast('Um parceiro compatível ficou ONLINE!');
      }
      refresh();
    });

    es.addEventListener('voice_room_ready', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data);
        showToast(`Bot Discord criou o canal temporário "${d.channelName}"!`);
      } catch {
        showToast('Canal de voz temporário criado no Discord!');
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
    await loadWorkspaceData(game, DEFAULT_FILTERS);
    navigate('lobby');
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setToken(null);
    setUser(null);
    navigate('login');
  }

  async function handleGameChange(nextGame: GameCode) {
    setSelectedGame(nextGame);
    const resetFilters: PartnerFilters = {
      ...filters,
      eloRange: 'todos',
      role: 'Todas',
    };
    setFilters(resetFilters);
    const res = await api.searchPlayers({ game: nextGame, ...resetFilters });
    setPlayers(res.players);
    setTotalOnline(res.totalOnline);
  }

  async function handleApplyFilters(nextFilters: PartnerFilters) {
    setFilters(nextFilters);
    const res = await api.searchPlayers({ game: selectedGame, ...nextFilters });
    setPlayers(res.players);
    setTotalOnline(res.totalOnline);
    showToast(`${res.players.length} jogadores compatíveis encontrados.`);
  }

  async function handleClearFilters() {
    setFilters(DEFAULT_FILTERS);
    const res = await api.searchPlayers({ game: selectedGame, ...DEFAULT_FILTERS });
    setPlayers(res.players);
    setTotalOnline(res.totalOnline);
  }

  async function handleInvitePlayer(groupId: number, userId: number) {
    try {
      const res = await api.inviteToGroup(groupId, userId);
      setGroups(res.groups);
      if (res.inviteSent) {
        setInvitedUserIds((prev) => new Set(prev).add(userId));
        showToast('Convite enviado! O jogador será notificado em tempo real.');
      } else if (res.alreadyMember) {
        showToast('Este jogador já faz parte do grupo.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Não foi possível enviar convite.');
    }
  }

  async function handleAcceptInvite(inviteId: number) {
    try {
      const res = await api.acceptInvite(inviteId);
      setGroups(res.groups);
      await loadWorkspaceData(selectedGame, filters);
      if (res.voiceRoom && res.voiceRoom.created) {
        showToast('Convite aceito e canal de voz criado pelo Bot Discord!');
      } else {
        showToast('Convite aceito! Você entrou no grupo.');
      }
      navigate('lobby');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao aceitar convite.');
    }
  }

  async function handleDeclineInvite(inviteId: number) {
    await api.declineInvite(inviteId);
    await loadWorkspaceData(selectedGame, filters);
    showToast('Convite recusado.');
  }

  async function handleRemoveMember(groupId: number, userId: number) {
    const res = await api.removeGroupMember(groupId, userId);
    setGroups(res.groups);
    showToast('Vaga liberada no lobby.');
  }

  async function handleStartMatchmaking(groupId: number) {
    try {
      const res = await api.startMatchmaking(groupId);
      setSearchingMatchmaking(res.searching);
      setQueueCount(res.queueCount);
      if (res.invitesSent > 0) {
        if (res.voiceRoom && res.voiceRoom.created) {
          showToast(
            `Encontramos ${res.invitesSent} parceiro(s) e o Bot já criou o canal de voz no Discord!`
          );
        } else {
          showToast(
            `Encontramos ${res.invitesSent} ${res.invitesSent === 1 ? 'parceiro compatível' : 'parceiros compatíveis'} e enviamos os convites!`
          );
        }
      } else {
        showToast('Você entrou na fila. Aguardando parceiros compatíveis...');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao iniciar matchmaking.');
    }
  }

  async function handleCancelMatchmaking() {
    const res = await api.cancelMatchmaking();
    setSearchingMatchmaking(res.searching);
    setQueueCount(res.queueCount);
    showToast('Busca de jogadores cancelada.');
  }

  async function handleLeaveGroup(groupId: number) {
    const res = await api.leaveGroup(groupId);
    setGroups(res.groups);
    showToast('Você saiu / redefiniu os membros convidados do grupo.');
  }

  async function handleActivateGroup(groupId: number) {
    const res = await api.activateGroup(groupId);
    setGroups(res.groups);
    navigate('lobby');
  }

  async function handleSaveGroupFilters(groupId: number, nextFilters: FixedGroup['filters']) {
    const res = await api.updateGroupFilters(groupId, nextFilters);
    setGroups(res.groups);
    showToast('Filtros do grupo atualizados.');
  }

  async function handleCreateGroup(payload: {
    name: string;
    game: GameCode;
    maxSize: number;
    scheduleLabel: string;
  }) {
    const res = await api.createGroup(payload);
    setGroups(res.groups);
    showToast(`Grupo "${payload.name}" salvo!`);
  }

  async function handleToggleAvailability() {
    if (!user) return;
    const res = await api.toggleAvailability(!user.availabilityStatus);
    setUser(res.user);
    await loadWorkspaceData(selectedGame, filters);
    showToast(
      res.user.availabilityStatus
        ? `Status ONLINE ativado${res.notifiedPartners ? ` (${res.notifiedPartners} parceiros notificados)` : '!'}`
        : 'Status alterado para AUSENTE.'
    );
  }

  async function handleSyncTracker(targetGame?: GameCode) {
    const g = targetGame || selectedGame;
    const res = await api.syncTracker({ game: g });
    setUser(res.user);
    await loadWorkspaceData(g, filters);
    showToast(res.message);
    return { synced: res.synced, message: res.message, source: res.source };
  }

  if (booting) {
    return (
      <div className="min-h-screen tactical-bg flex items-center justify-center text-[#9EB2C5] font-display text-lg tracking-widest uppercase">
        Carregando Tryhard Hub...
      </div>
    );
  }

  const activeError = httpErrorCode || (route === 'error' ? routeErrorCode || 404 : null);
  if (activeError) {
    return (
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

  return (
    <div className="min-h-screen flex flex-col tactical-bg">
      <TopNavbar
        mode="app"
        currentRoute={route === 'login' || route === 'register' ? 'lobby' : route}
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

      {(route === 'lobby' || route === 'login' || route === 'register') && (
        <LobbyPage
          selectedGame={selectedGame}
          activeGroup={activeGroup}
          allGroups={groups}
          availablePlayers={players}
          searchingMatchmaking={searchingMatchmaking}
          queueCount={queueCount}
          onInspectPlayer={(u) => setInspectedPlayer(u)}
          onRemoveMember={handleRemoveMember}
          onInvitePlayer={handleInvitePlayer}
          onStartMatchmaking={handleStartMatchmaking}
          onCancelMatchmaking={handleCancelMatchmaking}
          onLeaveGroup={handleLeaveGroup}
          onSaveGroupFilters={handleSaveGroupFilters}
          onOpenCreateGroup={() => setCreateGroupOpen(true)}
          onActivateGroup={handleActivateGroup}
          onOpenVoiceRoom={() => setVoiceRoomOpen(true)}
          onGoToFindPartners={() => navigate('buscar')}
        />
      )}

      {route === 'buscar' && (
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
          onSubmitFeedback={async (rating, comment) => {
            const summary = await api.submitFeedback(rating, comment);
            setFeedbackSummary(summary);
            showToast('Obrigado pelo seu feedback!');
          }}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          onInvitePlayer={handleInvitePlayer}
          onInspectPlayer={(u) => setInspectedPlayer(u)}
          onOpenLobby={handleActivateGroup}
          onCreateGroup={() => setCreateGroupOpen(true)}
        />
      )}

      {route === 'perfil' && (
        <ProfilePage
          user={user}
          selectedGame={selectedGame}
          matches={matches}
          groups={groups}
          notifications={notifications}
          onEditProfile={() => setEditProfileOpen(true)}
          onOpenVerifyRiot={() => setRiotVerifyOpen(true)}
          onSaveManualStats={async (payload) => {
            const res = await api.updateProfile({ ...payload, manualStats: true });
            setUser(res.user);
            await loadWorkspaceData(selectedGame, filters);
            showToast('Estatísticas atualizadas (exibidas como Não verificado para outros jogadores).');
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
            showToast('Perfil e preferências atualizados!');
          }}
          onAccountDeleted={() => {
            setEditProfileOpen(false);
            setToken(null);
            setUser(null);
            navigate('login');
            showToast('Sua conta e todos os seus dados foram excluídos permanentemente.');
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
            showToast(msg);
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-12 right-5 z-50 px-4 py-2.5 rounded-[4px] bg-[#101C28] border border-[#2DD4A0]/60 text-[12px] text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
