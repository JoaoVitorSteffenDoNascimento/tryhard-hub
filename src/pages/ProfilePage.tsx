import React, { useEffect, useRef, useState } from 'react';
import { Star, CheckCircle2, RefreshCw, Pencil, Crosshair, Trophy } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { RankBadge } from '../components/RankBadge';
import { SavedGroupsCard } from '../components/SavedGroupsCard';
import { ProfileSkeleton } from '../components/PageSkeletons';
import { PanelRefreshBar } from '../components/Skeleton';
import { TacticalImage } from '../components/TacticalImage';
import { useGameSwitchChoreo } from '../hooks/useGameSwitchChoreo';
import { api } from '../services/api';
import {
  GAME_META,
  getHighlightOptionsForGame,
  getVisualAssetForGame,
  RANKS_BY_GAME,
  resolveGameProfile,
  ROLES_BY_GAME,
} from '../constants/gameOptions';
import type {
  AvailabilityNotification,
  FixedGroup,
  GameCode,
  GameProfileData,
  MatchRecord,
  PartnerReviewItem,
  UserProfile,
} from '../types';

interface ProfilePageProps {
  user: UserProfile;
  selectedGame: GameCode;
  matches: MatchRecord[];
  groups: FixedGroup[];
  notifications: AvailabilityNotification[];
  loading?: boolean;
  refreshing?: boolean;
  onEditProfile: () => void;
  onOpenVerifyRiot: () => void;
  onSaveManualStats: (
    payload: Partial<UserProfile> & {
      gameProfile?: Partial<GameProfileData> & { game: GameCode; manualStats?: boolean };
    }
  ) => Promise<void>;
  onSyncTracker: (game: GameCode) => Promise<{ synced: boolean; message: string; source: string }>;
  onSelectMatch: (match: MatchRecord) => void;
  onOpenLobby: (groupId: number) => void;
  onInviteToGroup: (groupId: number) => void;
  onCreateGroup: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  selectedGame,
  matches,
  groups,
  notifications,
  loading = false,
  refreshing = false,
  onEditProfile,
  onOpenVerifyRiot,
  onSaveManualStats,
  onSyncTracker,
  onSelectMatch,
  onOpenLobby,
  onInviteToGroup,
  onCreateGroup,
}) => {
  const gp = resolveGameProfile(user, selectedGame);
  const meta = GAME_META[selectedGame];
  const highlightOptions = getHighlightOptionsForGame(selectedGame);
  const roleOptions = ROLES_BY_GAME[selectedGame] || ROLES_BY_GAME.VALORANT;

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncError, setSyncError] = useState('');

  const [editingStats, setEditingStats] = useState(false);
  const [savingStats, setSavingStats] = useState(false);
  const [reviews, setReviews] = useState<PartnerReviewItem[]>([]);
  const [draftRank, setDraftRank] = useState(gp.rankTier);
  const [draftRole, setDraftRole] = useState(gp.roleName || 'Flex');
  const [draftItem, setDraftItem] = useState(gp.avatarItem || highlightOptions[0].slug);
  const [draftIdentity, setDraftIdentity] = useState(
    selectedGame === 'CS2' ? user.steamId || '' : user.riotId || ''
  );
  const [draftKd, setDraftKd] = useState(String((selectedGame === 'LOL' ? gp.kda ?? gp.kdRatio : gp.kdRatio) || 0));
  const [draftWr, setDraftWr] = useState(String(gp.winRate || 0));
  const [draftWins, setDraftWins] = useState(String(gp.wins || 0));
  const [draftLosses, setDraftLosses] = useState(String(gp.losses || 0));
  const [draftAdr, setDraftAdr] = useState(String(gp.adr || 0));
  const [draftHs, setDraftHs] = useState(String(gp.hsPct || 0));
  const [draftRating, setDraftRating] = useState(String(gp.rating || 0));
  const [draftCsMin, setDraftCsMin] = useState(String(gp.csPerMin || 0));
  const [draftKp, setDraftKp] = useState(String(gp.kpPct || 0));
  const [draftVision, setDraftVision] = useState(String(gp.visionPerMin || 0));
  const prevGameForResetRef = useRef<GameCode>(selectedGame);
  const { choreoKey, getItemProps } = useGameSwitchChoreo(selectedGame);

  useEffect(() => {
    if (prevGameForResetRef.current !== selectedGame) {
      prevGameForResetRef.current = selectedGame;
      setEditingStats(false);
      setSyncMessage('');
      setSyncError('');
    }
  }, [selectedGame]);

  useEffect(() => {
    const nextGp = resolveGameProfile(user, selectedGame);
    const nextOpts = getHighlightOptionsForGame(selectedGame);
    setDraftRank(nextGp.rankTier);
    setDraftRole(nextGp.roleName || 'Flex');
    setDraftItem(nextGp.avatarItem || nextOpts[0].slug);
    setDraftIdentity(selectedGame === 'CS2' ? user.steamId || '' : user.riotId || '');
    setDraftKd(String((selectedGame === 'LOL' ? nextGp.kda ?? nextGp.kdRatio : nextGp.kdRatio) || 0));
    setDraftWr(String(nextGp.winRate || 0));
    setDraftWins(String(nextGp.wins || 0));
    setDraftLosses(String(nextGp.losses || 0));
    setDraftAdr(String(nextGp.adr || 0));
    setDraftHs(String(nextGp.hsPct || 0));
    setDraftRating(String(nextGp.rating || 0));
    setDraftCsMin(String(nextGp.csPerMin || 0));
    setDraftKp(String(nextGp.kpPct || 0));
    setDraftVision(String(nextGp.visionPerMin || 0));
  }, [user, selectedGame]);

  useEffect(() => {
    api
      .getUserReviews(user.id)
      .then((res) => setReviews(res.reviews))
      .catch(() => setReviews([]));
  }, [user.id, user.reviewCount]);

  async function handleSaveManualStatsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingStats(true);
    setSyncError('');
    setSyncMessage('');
    try {
      const selectedItemObj = highlightOptions.find((h) => h.slug === draftItem);
      const kdOrKda = Number(draftKd) || 0;
      const wrVal = Number(draftWr) || 0;
      const winsVal = Number(draftWins) || 0;
      const lossesVal = Number(draftLosses) || 0;
      const adrVal = Number(draftAdr) || 0;
      const hsVal = Number(draftHs) || 0;
      const ratingVal = Number(draftRating) || 0;
      const csMinVal = Number(draftCsMin) || 0;
      const kpVal = Number(draftKp) || 0;
      const visionVal = Number(draftVision) || 0;

      const gameProfilePayload: Partial<GameProfileData> & { game: GameCode; manualStats?: boolean } = {
        game: selectedGame,
        rankTier: draftRank,
        roleName: draftRole,
        avatarItem: draftItem,
        kdRatio: kdOrKda,
        winRate: wrVal,
        wins: winsVal,
        losses: lossesVal,
        adr: adrVal,
        hsPct: hsVal,
        rating: ratingVal,
        kda: kdOrKda,
        csPerMin: csMinVal,
        kpPct: kpVal,
        visionPerMin: visionVal,
        topIcons: [draftItem],
        topItems: selectedItemObj
          ? [
              {
                slug: selectedItemObj.slug,
                name: selectedItemObj.label,
                matches: Math.max(1, winsVal + lossesVal),
                winRate: wrVal,
                kd: kdOrKda,
                rating: ratingVal,
                kda: kdOrKda,
              },
            ]
          : undefined,
        manualStats: true,
      };

      const rootUpdates: Partial<UserProfile> & {
        gameProfile?: Partial<GameProfileData> & { game: GameCode; manualStats?: boolean };
      } = {
        gameProfile: gameProfilePayload,
      };

      if (selectedGame === 'CS2') {
        rootUpdates.steamId = draftIdentity.trim();
      } else {
        rootUpdates.riotId = draftIdentity.trim();
      }

      if (user.game === selectedGame) {
        rootUpdates.rankTier = draftRank;
        rootUpdates.roleName = draftRole;
        rootUpdates.avatarAgent = draftItem;
        rootUpdates.kdRatio = kdOrKda;
        rootUpdates.winRate = wrVal;
        rootUpdates.wins = winsVal;
        rootUpdates.losses = lossesVal;
        rootUpdates.adr = adrVal;
        rootUpdates.hsPct = hsVal;
      }

      await onSaveManualStats(rootUpdates);
      setEditingStats(false);
      setSyncMessage('Dados salvos! Exibidos como Não verificado até sincronizar sua conta.');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Erro ao salvar estatísticas.');
    } finally {
      setSavingStats(false);
    }
  }

  async function handleForceSync() {
    setSyncing(true);
    setSyncMessage('');
    setSyncError('');
    try {
      const outcome = await onSyncTracker(selectedGame);
      if (outcome.synced) {
        setSyncMessage(outcome.message || 'Estatísticas sincronizadas com sucesso.');
      } else {
        setSyncError(outcome.message || 'Sincronização indisponível no momento.');
      }
    } finally {
      setSyncing(false);
    }
  }

  async function handleLinkDiscord() {
    setSyncError('');
    try {
      const res = await api.getDiscordAuthUrl(true);
      if (res.configured && res.url) {
        window.location.href = res.url;
      } else {
        setSyncError(res.error || 'Conexão com o Discord indisponível no momento.');
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Erro ao conectar Discord');
    }
  }

  const commText =
    [user.commDiscord ? 'Discord' : null, user.commMic ? 'Microfone Ativo' : null]
      .filter(Boolean)
      .join(' • ') || 'Chat de Texto';

  const styleText =
    [
      user.styleCalm ? 'Calmo' : null,
      user.styleNoToxic ? 'Sem Toxicidade' : null,
      user.styleFocused ? 'Focado' : null,
    ]
      .filter(Boolean)
      .join(', ') || 'Equilibrado';

  if (loading) {
    return <ProfileSkeleton selectedGame={selectedGame} />;
  }

  const isUpdatingStats = syncing || savingStats || refreshing;
  const statPulseClass = isUpdatingStats ? ' th-stat-updating' : '';

  return (
    <div className="th-data-fade-in flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-5 py-4 sm:py-5">
      <h1 className="font-display font-bold text-[20px] sm:text-[24px] tracking-[0.03em] uppercase text-white mb-4">
        MEU PERFIL &nbsp;•&nbsp; {user.displayName.toUpperCase()}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-[295px_1fr_305px] gap-4 items-start">
        <aside className="hud-panel rounded-[6px] p-4">
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#1C2D3F]">
            <div className="w-[68px] h-[68px] aspect-square rounded-[4px] border-2 border-[#3E5872] bg-[#0B121A] overflow-hidden shrink-0">
              <TacticalImage
                src={
                  user.discordAvatarUrl ||
                  getVisualAssetForGame(selectedGame, gp.avatarItem || user.avatarAgent, gp.roleName, 'icon')
                }
                fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
                alt={user.displayName}
                width={68}
                height={68}
                className="w-full h-full aspect-square object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[18px] font-bold text-white leading-tight truncate">
                {user.displayName}
              </div>
              <div className="text-[12px] text-[#B8C7D6] mt-0.5">
                <RankBadge rankTier={gp.rankTier} game={selectedGame} size="xs" />
              </div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-[3px] bg-[#E5B55C]/15 border border-[#E5B55C]/50 font-display font-bold text-[10px] tracking-[0.04em] uppercase text-[#F0C878]">
                  DONO DE GRUPO
                </span>
                <span className="text-[10px] font-semibold tracking-[0.05em] uppercase text-[#2DD4A0]">
                  • {user.availabilityStatus ? 'ONLINE' : 'AUSENTE'}
                </span>
              </div>
            </div>
          </div>

          <div className="py-4 border-b border-[#1C2D3F]">
            <div className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              REPUTAÇÃO DA COMUNIDADE
            </div>
            <div className="flex items-center gap-1.5">
              <Star className="w-4 h-4 fill-[#FBBF24] text-[#FBBF24]" />
              <span className="text-[17px] font-bold text-white tabular-nums">
                {user.reputationScore.toFixed(1)}
              </span>
              <span className="text-[12px] text-[#8DA2B6]">({user.reviewCount} avaliações)</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(user.reputationTags.length > 0
                ? user.reputationTags
                : ['Sem avaliações recebidas']
              ).map((tag, i) => (
                <span
                  key={tag}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                    i === 0
                      ? 'bg-[#2DD4A0]/12 border-[#2DD4A0]/40 text-[#5DE2BA]'
                      : i === 1
                        ? 'bg-[#38BDF8]/12 border-[#38BDF8]/35 text-[#86D5FA]'
                        : 'bg-[#818CF8]/12 border-[#818CF8]/35 text-[#B4BCFA]'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="py-4 border-b border-[#1C2D3F]">
            <div className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2.5">
              PREFERÊNCIAS DE COMPATIBILIDADE
            </div>
            <dl className="space-y-1.5 text-[12px]">
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">{selectedGame === 'LOL' ? 'Rota:' : 'Função:'}</dt>
                <dd className="text-[#E6EEF6]">{gp.roleName || user.roleName}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Jogos:</dt>
                <dd className="text-[#E6EEF6]">
                  {(user.games && user.games.length > 0 ? user.games : [user.game]).join(', ')}
                </dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Objetivo:</dt>
                <dd className="text-[#E6EEF6]">{user.objective}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Formato:</dt>
                <dd className="text-[#E6EEF6] capitalize">{user.partyMode}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Horário:</dt>
                <dd className="text-[#E6EEF6]">{user.schedule}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Frequência:</dt>
                <dd className="text-[#E6EEF6]">{user.playFrequency || '3 a 5x por semana'}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Comunicação:</dt>
                <dd className="text-[#E6EEF6]">{commText}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Estilo:</dt>
                <dd className="text-[#E6EEF6]">{styleText}</dd>
              </div>
            </dl>
          </div>

          <div className="py-4">
            <div className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2.5">
              CONTATOS VINCULADOS
            </div>
            <dl className="space-y-2 text-[12px]">
              {selectedGame === 'CS2' ? (
                <div className="grid grid-cols-[88px_1fr] gap-2 items-center">
                  <dt className="text-[#8196AA]">Steam ID:</dt>
                  <dd className="text-white flex items-center justify-between gap-2 min-w-0">
                    <span className="truncate">{user.steamId || 'Não informado'}</span>
                    <button
                      type="button"
                      onClick={() => setEditingStats(true)}
                      className="min-h-[36px] lg:min-h-0 text-[10px] px-2.5 lg:px-2 py-0.5 rounded bg-[#182738] hover:bg-[#23384F] border border-[#2E465E] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      {user.steamId ? 'Editar' : 'Informar'}
                    </button>
                  </dd>
                </div>
              ) : (
                <div className="grid grid-cols-[88px_1fr] gap-2 items-center">
                  <dt className="text-[#8196AA]">Riot ID:</dt>
                  <dd className="text-white flex items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span className="truncate">{user.riotId || 'Não informado'}</span>
                      {user.riotVerified && <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4A0] shrink-0" />}
                    </span>
                    {user.riotVerified ? (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[#2DD4A0] font-semibold shrink-0">
                        Verificado
                      </span>
                    ) : selectedGame === 'VALORANT' ? (
                      <button
                        type="button"
                        onClick={onOpenVerifyRiot}
                        className="min-h-[36px] lg:min-h-0 text-[10px] px-2.5 lg:px-2 py-0.5 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-semibold shrink-0 cursor-pointer"
                      >
                        Verificar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingStats(true)}
                        className="min-h-[36px] lg:min-h-0 text-[10px] px-2.5 lg:px-2 py-0.5 rounded bg-[#182738] hover:bg-[#23384F] border border-[#2E465E] text-white font-semibold shrink-0 cursor-pointer"
                      >
                        {user.riotId ? 'Editar' : 'Informar'}
                      </button>
                    )}
                  </dd>
                </div>
              )}
              <div className="grid grid-cols-[88px_1fr] gap-2 items-center">
                <dt className="text-[#8196AA]">Discord:</dt>
                <dd className="text-white flex items-center justify-between gap-2">
                  <span className="truncate">{user.discordHandle || 'Não vinculado'}</span>
                  {!user.discordConnected && (
                    <button
                      type="button"
                      onClick={handleLinkDiscord}
                      className="min-h-[36px] lg:min-h-0 text-[10px] px-2.5 lg:px-2 py-0.5 rounded bg-[#5865F2] hover:bg-[#6673F5] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      Conectar
                    </button>
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Atualizado:</dt>
                <dd className="text-[#9EB2C5]">
                  {new Date(gp.trackerSyncedAt || user.trackerSyncedAt).toLocaleString('pt-BR')}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={onEditProfile}
            className="th-press w-full min-h-[44px] lg:min-h-0 lg:h-9 rounded-none bg-[#131F2C] hover:bg-[#1B2C3E] border-2 border-[#2D4257] hover:border-[#415F7C] font-display font-bold text-[12px] tracking-[0.05em] uppercase text-[#E4ECF4] cursor-pointer"
          >
            EDITAR PERFIL & PREFERÊNCIAS
          </button>
        </aside>

        <section className="hud-panel rounded-[6px] p-4 relative overflow-hidden">
          <PanelRefreshBar active={isUpdatingStats} label="Atualizando estatísticas" />
          <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-[16px] tracking-[0.04em] uppercase text-white leading-tight flex items-center gap-2">
                  <span>ESTATÍSTICAS</span>
                  <span
                    style={{
                      color: 'var(--th-game-accent)',
                      borderColor: 'var(--th-game-accent-border)',
                      backgroundColor: 'var(--th-game-accent-soft)',
                    }}
                    className="px-1.5 py-0.5 rounded-[2px] border text-[10px] font-display font-bold tracking-[0.06em] th-game-accent-transition"
                  >
                    {meta.shortName}
                  </span>
                </h2>
                {gp.statsVerified ? (
                  <span className="px-2 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[10px] font-semibold text-[#2DD4A0]">
                    Verificado ✓
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/40 text-[10px] font-semibold text-[#FCD34D]">
                    Não verificado
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#8499AE] mt-0.5">
                Perfil atualizado em{' '}
                {new Date(gp.trackerSyncedAt || user.trackerSyncedAt).toLocaleString('pt-BR')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEditingStats((v) => !v)}
              className="th-press min-h-[44px] lg:min-h-0 lg:h-8 px-3 rounded-none bg-[#131F2C] hover:bg-[#1B2C3E] border-2 border-[#2D4257] hover:border-[#415F7C] text-[11px] font-display font-bold uppercase tracking-[0.04em] text-[#E4ECF4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#FF4655]" />
              <span>{editingStats ? 'Fechar Edição' : 'Preencher / Editar Stats'}</span>
            </button>
          </div>

          {editingStats && (
            <form
              onSubmit={handleSaveManualStatsSubmit}
              className="mb-4 rounded-[4px] bg-[#101A24] border border-[#2B4157] p-3.5 space-y-3 text-[12px]"
            >
              <div className="text-[11px] text-[#FDE68A] bg-[#FBBF24]/10 border border-[#FBBF24]/30 rounded px-3 py-2">
                Dados preenchidos manualmente aparecem para outros jogadores com o selo{' '}
                <strong>Não verificado</strong> até você sincronizar sua conta.
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    {meta.identityLabel}
                  </label>
                  <input
                    value={draftIdentity}
                    onChange={(e) => setDraftIdentity(e.target.value)}
                    placeholder={meta.identityPlaceholder}
                    className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    {selectedGame === 'CS2' ? 'CS Rating / Patente' : 'Ranking / Elo'}
                  </label>
                  <select
                    value={draftRank}
                    onChange={(e) => setDraftRank(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {(RANKS_BY_GAME[selectedGame] || RANKS_BY_GAME.VALORANT).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    {selectedGame === 'LOL' ? 'Rota' : 'Função'}
                  </label>
                  <select
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {roleOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    {meta.itemLabel} Principal
                  </label>
                  <select
                    value={draftItem}
                    onChange={(e) => setDraftItem(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {highlightOptions.map((ag) => (
                      <option key={ag.slug} value={ag.slug}>
                        {ag.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    {selectedGame === 'LOL' ? 'KDA' : 'K/D Ratio'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="30"
                    value={draftKd}
                    onChange={(e) => setDraftKd(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Win Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={draftWr}
                    onChange={(e) => setDraftWr(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Vitórias / Derrotas
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max="99999"
                      value={draftWins}
                      onChange={(e) => setDraftWins(e.target.value)}
                      placeholder="V"
                      className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                    />
                    <input
                      type="number"
                      min="0"
                      max="99999"
                      value={draftLosses}
                      onChange={(e) => setDraftLosses(e.target.value)}
                      placeholder="D"
                      className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                    />
                  </div>
                </div>
                {selectedGame === 'LOL' ? (
                  <>
                    <div>
                      <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">CS / min</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="20"
                        value={draftCsMin}
                        onChange={(e) => setDraftCsMin(e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">KP % (Abates)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={draftKp}
                        onChange={(e) => setDraftKp(e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Visão / min</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        value={draftVision}
                        onChange={(e) => setDraftVision(e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">ADR (Dano médio)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="500"
                        value={draftAdr}
                        onChange={(e) => setDraftAdr(e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">HS %</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={draftHs}
                        onChange={(e) => setDraftHs(e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                      />
                    </div>
                    {selectedGame === 'CS2' && (
                      <div>
                        <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="10"
                          value={draftRating}
                          onChange={(e) => setDraftRating(e.target.value)}
                          className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingStats(false)}
                  className="th-press min-h-[44px] lg:min-h-0 px-3.5 lg:h-8 rounded-none bg-[#131F2C] hover:bg-[#192838] border-2 border-[#2B4055] text-[#C8D5E3] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingStats}
                  className="th-press min-h-[44px] lg:min-h-0 px-4 lg:h-8 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer disabled:opacity-60"
                >
                  {savingStats ? 'SALVANDO...' : 'SALVAR ESTATÍSTICAS'}
                </button>
              </div>
            </form>
          )}

          {selectedGame === 'LOL' ? (
            <div key={`${choreoKey}-lol-stats`} className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              {(() => {
                const c0 = getItemProps(0);
                return (
              <div
                style={c0.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c0.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  KDA
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.kda ?? gp.kdRatio ?? 0).toFixed(2)}
                </div>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold ${
                    gp.statsVerified
                      ? 'bg-[#2DD4A0]/15 border-[#2DD4A0]/40 text-[#2DD4A0]'
                      : (gp.kda || gp.kdRatio || gp.winRate || gp.csPerMin)
                        ? 'bg-[#FBBF24]/15 border-[#FBBF24]/35 text-[#FCD34D]'
                        : 'bg-[#182635] border-[#2B3E52] text-[#9EB2C5]'
                  }`}
                >
                  {gp.statsVerified
                    ? 'Verificado'
                    : (gp.kda || gp.kdRatio || gp.winRate || gp.csPerMin)
                      ? 'Não verificado (manual)'
                      : 'Aguardando dados'}
                </span>
              </div>
                );
              })()}

              {(() => {
                const c1 = getItemProps(1);
                return (
              <div
                style={c1.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c1.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  WIN RATE
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.winRate ?? 0).toFixed(1)}%
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">
                  {gp.wins ?? 0}V / {gp.losses ?? 0}D
                </div>
              </div>
                );
              })()}

              {(() => {
                const c2 = getItemProps(2);
                return (
              <div
                style={c2.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c2.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  CS / MIN
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.csPerMin ?? 0).toFixed(1)}
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">Farm por minuto</div>
              </div>
                );
              })()}

              {(() => {
                const c3 = getItemProps(3);
                return (
              <div
                style={c3.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c3.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  {gp.roleName.toLowerCase().includes('sup') && (gp.visionPerMin ?? 0) > 0 ? 'VISÃO / MIN' : 'KP %'}
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {gp.roleName.toLowerCase().includes('sup') && (gp.visionPerMin ?? 0) > 0
                    ? (gp.visionPerMin ?? 0).toFixed(2)
                    : `${(gp.kpPct ?? 0).toFixed(1)}%`}
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">
                  {gp.roleName.toLowerCase().includes('sup') && (gp.visionPerMin ?? 0) > 0
                    ? `KP ${(gp.kpPct ?? 0).toFixed(0)}%`
                    : 'Participação em abates'}
                </div>
              </div>
                );
              })()}
            </div>
          ) : (
            <div key={`${choreoKey}-fps-stats`} className={`grid grid-cols-2 ${selectedGame === 'CS2' ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-2.5 mb-4`}>
              {(() => {
                const c0 = getItemProps(0);
                return (
              <div
                style={c0.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c0.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  K/D RATIO
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.kdRatio ?? 0).toFixed(2)}
                </div>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold ${
                    gp.statsVerified
                      ? 'bg-[#2DD4A0]/15 border-[#2DD4A0]/40 text-[#2DD4A0]'
                      : (gp.kdRatio || gp.winRate || gp.adr || gp.hsPct)
                        ? 'bg-[#FBBF24]/15 border-[#FBBF24]/35 text-[#FCD34D]'
                        : 'bg-[#182635] border-[#2B3E52] text-[#9EB2C5]'
                  }`}
                >
                  {gp.statsVerified
                    ? 'Verificado'
                    : (gp.kdRatio || gp.winRate || gp.adr || gp.hsPct)
                      ? 'Não verificado (manual)'
                      : 'Aguardando dados'}
                </span>
              </div>
                );
              })()}

              {(() => {
                const c1 = getItemProps(1);
                return (
              <div
                style={c1.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c1.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  WIN RATE
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.winRate ?? 0).toFixed(1)}%
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">
                  {gp.wins ?? 0}V / {gp.losses ?? 0}D
                </div>
              </div>
                );
              })()}

              {(() => {
                const c2 = getItemProps(2);
                return (
              <div
                style={c2.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c2.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  ADR
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.adr ?? 0).toFixed(1)}
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">Dano médio</div>
              </div>
                );
              })()}

              {(() => {
                const c3 = getItemProps(3);
                return (
              <div
                style={c3.style}
                className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c3.className}`.trim()}
              >
                <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                  HS %
                </div>
                <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                  {(gp.hsPct ?? 0).toFixed(1)}%
                </div>
                <div className="mt-1 text-[11px] text-[#8DA2B6]">Headshots</div>
              </div>
                );
              })()}

              {selectedGame === 'CS2' && (() => {
                const c4 = getItemProps(4);
                return (
                <div
                  style={c4.style}
                  className={`col-span-2 sm:col-span-1 rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center ${c4.className}`.trim()}
                >
                  <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                    RATING
                  </div>
                  <div className={`font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums${statPulseClass}`}>
                    {(gp.rating ?? 0).toFixed(2)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#8DA2B6]">Desempenho</div>
                </div>
                );
              })()}
            </div>
          )}

          <div className="mb-4">
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              {meta.highlightsTitle}
            </h3>
            {(!gp.topItems || gp.topItems.length === 0) ? (
              <EmptyState
                testId="empty-profile-highlights"
                compact
                icon={<Crosshair className="w-3.5 h-3.5" />}
                title="Sem destaques carregados ainda"
                description="Você pode manter seu elo, função e preferências atualizados manualmente sem travar seu perfil."
                actionLabel="Editar perfil"
                onAction={onEditProfile}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {gp.topItems.slice(0, 3).map((item, idx) => {
                  const choreo = getItemProps(idx + 1);
                  return (
                  <div
                    key={`${choreoKey}-hl-${item.slug}`}
                    style={choreo.style}
                    className={`rounded-[4px] bg-[#121D29] border border-[#223548] p-3 ${choreo.className}`.trim()}
                  >
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#1E2F41]">
                      <TacticalImage
                        src={getVisualAssetForGame(selectedGame, item.slug, gp.roleName, 'icon')}
                        fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
                        alt={item.name}
                        width={36}
                        height={36}
                        className="w-9 h-9 aspect-square rounded-[4px] object-cover border border-[#344B61] bg-[#0B121A] shrink-0"
                      />
                      <div className="leading-tight">
                        <div className="text-[13px] font-semibold text-white capitalize">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#8EA3B7]">{item.matches} partidas</div>
                      </div>
                    </div>
                    <div className="pt-2 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#8A9FB4]">Win Rate</span>
                        <span className="font-semibold text-white">{item.winRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A9FB4]">{selectedGame === 'LOL' ? 'KDA' : 'K/D'}</span>
                        <span className="font-semibold text-white">{Number(item.kda ?? item.kd ?? 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              HISTÓRICO DE PARTIDAS RECENTES ({meta.shortName})
            </h3>
            {matches.filter((m) => (m.game || 'VALORANT') === selectedGame).length === 0 ? (
              <EmptyState
                testId="empty-profile-matches"
                compact
                icon={<Trophy className="w-3.5 h-3.5" />}
                title="Nenhuma partida registrada ainda"
                description="Enquanto joga com seu squad, você pode manter seu elo e preferências atualizados no perfil."
                actionLabel="Editar perfil"
                onAction={onEditProfile}
              />
            ) : (
              <div className="space-y-2">
                {matches
                  .filter((m) => (m.game || 'VALORANT') === selectedGame)
                  .slice(0, 5)
                  .map((m, idx) => {
                  const isWin = m.result === 'VITÓRIA';
                  const mGame = m.game || selectedGame;
                  const unit = GAME_META[mGame].pointsUnit;
                  const choreo = getItemProps(idx);
                  return (
                    <button
                      key={`${choreoKey}-m-${m.id}`}
                      type="button"
                      style={choreo.style}
                      onClick={() => onSelectMatch(m)}
                      title="Clique para avaliar os parceiros desta partida"
                      className={`w-full min-h-[44px] rounded-[3px] px-3 py-2 border-l-[3px] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition cursor-pointer text-left ${
                        isWin
                          ? 'bg-[#12312C]/80 hover:bg-[#163D36] border-l-[#2DD4A0] border border-[#214D44]'
                          : 'bg-[#361A20]/80 hover:bg-[#432028] border-l-[#FF4655] border border-[#592A33]'
                      } ${choreo.className}`.trim()}
                    >
                      <div className="flex items-center gap-3">
                        <TacticalImage
                          src={getVisualAssetForGame(mGame, m.agent, gp.roleName, 'icon')}
                          fallbackSrc={getVisualAssetForGame(mGame, undefined, gp.roleName, 'icon')}
                          alt={m.agent}
                          width={28}
                          height={28}
                          className="w-7 h-7 aspect-square rounded-[3px] object-cover border border-white/15 bg-[#0B121A] shrink-0"
                        />
                        <div className="text-[12px] font-medium">
                          <span
                            className={`font-display font-bold tracking-[0.04em] uppercase ${
                              isWin ? 'text-[#2DD4A0]' : 'text-[#FF5B69]'
                            }`}
                          >
                            {m.result}
                          </span>
                          <span className="text-[#8FA4B8] mx-1.5">•</span>
                          <span className="text-white font-semibold tabular-nums">{m.score}</span>
                          <span className="text-[#8FA4B8] mx-1.5">•</span>
                          <span className="text-[#D4DFEA]">{m.agent}</span>
                        </div>
                      </div>

                      <span
                        className={`text-[12px] font-bold tabular-nums ${
                          m.rrDelta >= 0 ? 'text-[#2DD4A0]' : 'text-[#FF6875]'
                        }`}
                      >
                        {m.rrDelta >= 0 ? `+${m.rrDelta} ${unit}` : `${m.rrDelta} ${unit}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleForceSync}
            className="th-press mt-3.5 w-full min-h-[44px] lg:min-h-0 lg:h-9 rounded-none bg-[#131F2C] hover:bg-[#1B2C3E] border-2 border-[#2D4257] hover:border-[#415F7C] font-display font-bold text-[12px] tracking-[0.06em] uppercase text-[#E4ECF4] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'SINCRONIZANDO...' : 'ATUALIZAR ESTATÍSTICAS'}</span>
          </button>

          {syncMessage && (
            <p className="mt-2 text-center text-[11px] text-[#2DD4A0]">{syncMessage}</p>
          )}
          {syncError && (
            <p className="mt-2 text-center text-[11px] text-[#FBBF24]">{syncError}</p>
          )}

          <div className="mt-4 pt-4 border-t border-[#1C2D3F]">
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              AVALIAÇÕES RECEBIDAS
            </h3>
            {reviews.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3.5 text-[12px] text-[#8DA2B6]">
                Você ainda não recebeu avaliações individuais. Ao jogar em grupo e registrar partidas, seus colegas poderão avaliar sua comunicação e respeito.
              </div>
            ) : (
              <div className="space-y-2">
                {reviews.slice(0, 5).map((rev) => (
                  <div key={rev.id} className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-[12px] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">
                        {rev.reviewerName} <span className="text-[#7E94A8] font-normal">• {rev.game}</span>
                      </span>
                      <span className="text-[#FBBF24] font-bold">★ {rev.rating}.0</span>
                    </div>
                    {rev.comment && <p className="text-[#B8C7D6]">{rev.comment}</p>}
                    <div className="flex flex-wrap gap-1">
                      {rev.tags.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded-full bg-[#182534] text-[10px] text-[#9EB2C5]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside>
          <SavedGroupsCard
            groups={groups}
            notifications={notifications}
            selectedGame={selectedGame}
            subtitle="Gerencie seus grupos e duos sem sair do perfil"
            onOpenLobby={onOpenLobby}
            onInviteToGroup={onInviteToGroup}
            onCreateGroup={onCreateGroup}
          />
        </aside>
      </div>
    </div>
  );
};
