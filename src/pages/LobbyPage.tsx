import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Bookmark, Plus, Check, ChevronRight, Mic, ExternalLink, Users, Shield, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { LobbyBannerCard } from '../components/LobbyBannerCard';
import { LobbySkeleton } from '../components/PageSkeletons';
import { PanelRefreshBar } from '../components/Skeleton';
import { TacticalImage } from '../components/TacticalImage';
import { useGameSwitchChoreo } from '../hooks/useGameSwitchChoreo';
import {
  GAME_META,
  getVisualAssetForGame,
  resolveGameProfile,
  SLOT_ROLES_BY_GAME,
} from '../constants/gameOptions';
import type { FixedGroup, GameCode, GroupMember, UserProfile } from '../types';

interface LobbyPageProps {
  selectedGame: GameCode;
  activeGroup: FixedGroup;
  allGroups: FixedGroup[];
  availablePlayers: UserProfile[];
  searchingMatchmaking: boolean;
  queueCount: number;
  invitedUserIds?: Set<number>;
  removingMemberId?: number | null;
  loading?: boolean;
  refreshing?: boolean;
  onInspectPlayer: (user: UserProfile) => void;
  onRemoveMember: (groupId: number, userId: number) => void | Promise<void>;
  onInvitePlayer: (groupId: number, userId: number) => void | Promise<void>;
  onStartMatchmaking: (groupId: number) => void;
  onCancelMatchmaking: () => void;
  onLeaveGroup: (groupId: number) => void;
  onSaveGroupFilters: (groupId: number, filters: FixedGroup['filters']) => void;
  onOpenCreateGroup: () => void;
  onActivateGroup: (groupId: number) => void;
  onOpenVoiceRoom: () => void;
  onGoToFindPartners: () => void;
}

const DEFAULT_SLOT_ROLES = ['CONTROLADOR', 'DUELISTA', 'INICIADOR', 'LIVRE', 'LIVRE'];

export const LobbyPage: React.FC<LobbyPageProps> = ({
  selectedGame,
  activeGroup,
  allGroups,
  availablePlayers,
  searchingMatchmaking,
  queueCount: _queueCount,
  invitedUserIds = new Set<number>(),
  removingMemberId = null,
  loading = false,
  refreshing = false,
  onInspectPlayer,
  onRemoveMember,
  onInvitePlayer,
  onStartMatchmaking,
  onCancelMatchmaking,
  onLeaveGroup,
  onSaveGroupFilters,
  onOpenCreateGroup,
  onActivateGroup,
  onOpenVoiceRoom,
  onGoToFindPartners,
}) => {
  const [editingFilters, setEditingFilters] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(activeGroup.filters);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);
  const [sendingInviteIds, setSendingInviteIds] = useState<Set<number>>(new Set());
  const [localInvitedIds, setLocalInvitedIds] = useState<Set<number>>(new Set());
  const { choreoKey, getItemProps } = useGameSwitchChoreo(selectedGame);

  useEffect(() => {
    setEditingFilters(false);
    setDraftFilters(activeGroup.filters);
    setSendingInviteIds(new Set());
    setLocalInvitedIds(new Set());
  }, [selectedGame, activeGroup.id]);

  const memberIds = new Set(activeGroup.members.map((m) => m.user.id));
  const openSlotsCount = Math.max(0, activeGroup.maxSize - activeGroup.members.length);

  type LobbySearchState = 'idle' | 'searching' | 'full';
  const searchState: LobbySearchState =
    openSlotsCount === 0 ? 'full' : searchingMatchmaking ? 'searching' : 'idle';

  const quickAvailable = availablePlayers
    .filter((p) => !memberIds.has(p.id) && p.availabilityStatus)
    .slice(0, 4);

  const slotRoles = SLOT_ROLES_BY_GAME[selectedGame] || SLOT_ROLES_BY_GAME.VALORANT;

  async function handleQuickInvite(userId: number) {
    if (openSlotsCount === 0 || sendingInviteIds.has(userId)) return;
    setSendingInviteIds((prev) => new Set(prev).add(userId));
    try {
      await Promise.resolve(onInvitePlayer(activeGroup.id, userId));
      setLocalInvitedIds((prev) => new Set(prev).add(userId));
    } finally {
      setSendingInviteIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  }

  function handleSaveFilters(e: React.FormEvent) {
    e.preventDefault();
    onSaveGroupFilters(activeGroup.id, draftFilters);
    setEditingFilters(false);
  }

  if (loading) {
    return <LobbySkeleton />;
  }

  const renderGroupFiltersPanel = (isDrawer: boolean) => (
    <>
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2E40]">
        <div className="flex items-center gap-2">
          <h2 className="font-display font-bold text-[15px] tracking-[0.04em] uppercase text-white">
            FILTROS DO GRUPO
          </h2>
          <span
            style={{
              color: 'var(--th-game-accent)',
              borderColor: 'var(--th-game-accent-border)',
              backgroundColor: 'var(--th-game-accent-soft)',
            }}
            className="px-1.5 py-0.5 rounded-[2px] border text-[9px] font-display font-bold tracking-[0.06em] uppercase th-game-accent-transition"
          >
            {GAME_META[selectedGame].shortName}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Editar filtros do grupo"
            title="Editar filtros do grupo"
            onClick={() => {
              setDraftFilters(activeGroup.filters);
              setEditingFilters((v) => !v);
            }}
            className="th-press min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 flex items-center justify-center p-1 rounded-none hover:bg-[#1A2B3C] text-[#9BB0C4] hover:text-white cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          {isDrawer && (
            <button
              type="button"
              aria-label="Fechar filtros do grupo"
              onClick={() => setMobileFiltersOpen(false)}
              className="th-press min-w-[44px] min-h-[44px] flex items-center justify-center rounded-none hover:bg-[#1A2B3C] text-[#9BB0C4] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {editingFilters ? (
        <form
          onSubmit={(e) => {
            handleSaveFilters(e);
            if (isDrawer) setMobileFiltersOpen(false);
          }}
          className="space-y-2.5 text-[12px]"
        >
          <div>
            <label className="text-[10px] uppercase text-[#7E94A8]">OBJETIVO</label>
            <input
              value={draftFilters.objective}
              onChange={(e) => setDraftFilters({ ...draftFilters, objective: e.target.value })}
              className="th-input w-full mt-1 min-h-[44px] lg:min-h-0 px-2.5 py-1.5 bg-[#131F2C] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase text-[#7E94A8]">ELO</label>
            <input
              value={draftFilters.eloLabel}
              onChange={(e) => setDraftFilters({ ...draftFilters, eloLabel: e.target.value })}
              className="th-input w-full mt-1 min-h-[44px] lg:min-h-0 px-2.5 py-1.5 bg-[#131F2C] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase text-[#7E94A8]">CONVIVÊNCIA</label>
            <input
              value={draftFilters.convivencia}
              onChange={(e) => setDraftFilters({ ...draftFilters, convivencia: e.target.value })}
              className="th-input w-full mt-1 min-h-[44px] lg:min-h-0 px-2.5 py-1.5 bg-[#131F2C] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase text-[#7E94A8]">HORÁRIO</label>
            <input
              value={draftFilters.schedule}
              onChange={(e) => setDraftFilters({ ...draftFilters, schedule: e.target.value })}
              className="th-input w-full mt-1 min-h-[44px] lg:min-h-0 px-2.5 py-1.5 bg-[#131F2C] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase text-[#7E94A8]">COMPATIBILIDADE MÍNIMA (%)</label>
            <input
              type="number"
              min={1}
              max={99}
              value={draftFilters.minCompat}
              onChange={(e) => setDraftFilters({ ...draftFilters, minCompat: Number(e.target.value) })}
              className="th-input w-full mt-1 min-h-[44px] lg:min-h-0 px-2.5 py-1.5 bg-[#131F2C] text-white"
            />
          </div>
          <button
            type="submit"
            className="th-press w-full min-h-[44px] lg:min-h-0 lg:h-8 rounded-none border-2 border-[#FF4655] bg-[#FF4655] hover:bg-[#FF5B69] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
          >
            Salvar Filtros
          </button>
        </form>
      ) : (
        <div className="divide-y divide-[#1A2B3B]">
          <div className="pb-3">
            <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#7D92A7]">
              OBJETIVO
            </div>
            <div className="text-[13px] text-[#EEF4F9] mt-0.5">{activeGroup.filters.objective}</div>
          </div>

          <div className="py-3">
            <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#7D92A7]">
              ELO
            </div>
            <div className="text-[13px] text-[#EEF4F9] mt-0.5">{activeGroup.filters.eloLabel}</div>
          </div>

          <div className="py-3">
            <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#7D92A7]">
              CONVIVÊNCIA
            </div>
            <div className="text-[13px] text-[#EEF4F9] mt-0.5">{activeGroup.filters.convivencia}</div>
          </div>

          <div className="py-3">
            <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#7D92A7]">
              HORÁRIO
            </div>
            <div className="text-[13px] text-[#EEF4F9] mt-0.5">{activeGroup.filters.schedule}</div>
          </div>

          <div className="py-3">
            <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#7D92A7]">
              COMPATIBILIDADE
            </div>
            <div className="text-[13px] font-semibold text-[#EEF4F9] mt-0.5">
              {activeGroup.filters.minCompat}%+
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="th-data-fade-in flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-5 py-4 sm:py-6 flex flex-col justify-between gap-5">
      {mobileFiltersOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#050A10]/75 th-drawer-backdrop flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filtros do grupo"
            data-testid="lobby-filters-drawer"
            className="th-drawer-panel-left w-[min(320px,88vw)] h-full bg-[#0E1722] p-4 overflow-y-auto custom-scroll shadow-2xl"
          >
            {renderGroupFiltersPanel(true)}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[225px_1fr_270px] gap-5 items-start">
        <aside className="hidden lg:block hud-panel rounded-[6px] p-4">
          {renderGroupFiltersPanel(false)}
        </aside>

        <section className="flex flex-col items-center min-w-0 w-full">
          <div className="lg:hidden w-full mb-3.5 flex items-center justify-between gap-2.5 hud-panel rounded-none border-2 border-[#22364A] px-3 py-2">
            <div className="min-w-0">
              <div className="text-[10px] font-display font-bold uppercase tracking-[0.06em] text-[#8FA3B7] truncate">
                {activeGroup.name} • {GAME_META[selectedGame].shortName}
              </div>
              <div className="text-[12px] text-white truncate">
                {activeGroup.filters.eloLabel} • {activeGroup.filters.minCompat}%+
              </div>
            </div>
            <button
              type="button"
              data-testid="lobby-filters-trigger"
              onClick={() => setMobileFiltersOpen(true)}
              className="th-press shrink-0 min-h-[44px] px-3.5 rounded-none border-2 border-[#2B4055] bg-[#14212F] hover:bg-[#1B2D40] text-[11px] font-display font-bold uppercase tracking-[0.06em] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF4655]" />
              <span>Filtros</span>
            </button>
          </div>

          <div
            data-testid="lobby-banners-track"
            className="w-full th-lobby-carousel md:grid md:grid-cols-3 lg:grid-cols-5 md:gap-3.5 items-start"
          >
            {Array.from({ length: activeGroup.maxSize }, (_, idx) => {
              const slotNum = idx + 1;
              const member: GroupMember | undefined = activeGroup.members.find(
                (m) => m.slotIndex === slotNum
              );
              const choreo = getItemProps(idx);
              return (
                <LobbyBannerCard
                  key={`${choreoKey}-slot-${slotNum}`}
                  slotNumber={slotNum}
                  game={selectedGame}
                  roleLabel={slotRoles[idx] || 'FLEX'}
                  member={member}
                  elevated={slotNum === 3 && activeGroup.maxSize === 5}
                  searching={searchState === 'searching'}
                  exiting={Boolean(member && removingMemberId === member.user.id)}
                  choreoClassName={choreo.className}
                  choreoStyle={choreo.style}
                  onInspect={(m) => onInspectPlayer(m.user)}
                  onRemove={(userId) => onRemoveMember(activeGroup.id, userId)}
                  onEmptyClick={onGoToFindPartners}
                />
              );
            })}
          </div>

          <div className="mt-5 lg:mt-7 w-full flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="th-press min-h-[44px] h-11 px-5 rounded-none bg-[#121D29] hover:bg-[#192838] border-2 border-[#2B3F54] hover:border-[#3E5C7A] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-[#DFE8F0] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-[#9FB2C5]" />
              <span>SALVAR GRUPO FIXO</span>
            </button>

            <button
              type="button"
              data-testid="lobby-search-cta"
              data-state={searchState}
              onClick={() => {
                if (searchState === 'full') {
                  onOpenVoiceRoom();
                } else if (searchState === 'searching') {
                  onCancelMatchmaking();
                } else {
                  onStartMatchmaking(activeGroup.id);
                }
              }}
              className={`order-first sm:order-none w-full sm:w-auto sm:min-w-[268px] min-h-[52px] h-[52px] px-7 rounded-[2px] border-2 relative overflow-hidden flex flex-col items-center justify-center leading-tight transition-[color,background-color,border-color,box-shadow,transform] duration-[180ms] ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090F15] cursor-pointer group/cta ${
                searchState === 'full'
                  ? 'bg-[#142330] hover:bg-[#1B2F40] border-[#2DD4A0]/55 text-[#EAF6F1]'
                  : searchState === 'searching'
                    ? 'bg-[#162332] hover:bg-[#271820] border-[#FF4655] text-white shadow-[0_0_18px_rgba(255,70,85,0.24)]'
                    : 'bg-[#FF3D4E] hover:bg-[#FF5160] border-[#FF4655] text-white shadow-[0_0_24px_rgba(255,61,78,0.42)]'
              }`}
            >
              <span className="font-display font-bold text-[18px] tracking-[0.06em] uppercase">
                {searchState === 'full' ? (
                  `GRUPO COMPLETO (${activeGroup.members.length}/${activeGroup.maxSize})`
                ) : searchState === 'searching' ? (
                  <>
                    <span className="group-hover/cta:hidden">BUSCANDO PARCEIROS...</span>
                    <span className="hidden group-hover/cta:inline text-[#FF8A95]">CANCELAR BUSCA</span>
                  </>
                ) : (
                  'BUSCAR JOGADORES'
                )}
              </span>
              <span
                className={`text-[10px] font-medium tracking-[0.06em] uppercase ${
                  searchState === 'full' ? 'text-[#8CE9C8]' : 'text-white/90'
                }`}
              >
                {searchState === 'full'
                  ? 'CONVERSAR COM OS INTEGRANTES • VOZ'
                  : searchState === 'searching'
                    ? 'CLIQUE PARA CANCELAR'
                    : `PREENCHER ${openSlotsCount} ${openSlotsCount === 1 ? 'VAGA COMPATÍVEL' : 'VAGAS COMPATÍVEIS'}`}
              </span>

              {searchState === 'searching' && (
                <span
                  aria-hidden="true"
                  data-testid="lobby-search-scan"
                  className="th-lobby-scan-track"
                >
                  <span className="th-lobby-scan-bar block" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onLeaveGroup(activeGroup.id)}
              className="th-press min-h-[44px] h-11 px-7 rounded-none bg-[#121D29] hover:bg-[#192838] border-2 border-[#2B3F54] hover:border-[#3E5C7A] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-[#DFE8F0] inline-flex items-center justify-center cursor-pointer"
            >
              SAIR DO GRUPO
            </button>
          </div>

          {(activeGroup.voiceInviteUrl || activeGroup.customDiscordUrl || (activeGroup.pendingInvites && activeGroup.pendingInvites.length > 0)) && (
            <div className="mt-4 w-full flex flex-wrap items-center justify-center gap-3 text-[11px]">
              {(activeGroup.voiceInviteUrl || activeGroup.customDiscordUrl) && (
                <a
                  href={activeGroup.voiceInviteUrl || activeGroup.customDiscordUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded bg-[#5865F2]/20 border border-[#5865F2]/60 text-[#B8C1FF] hover:text-white inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>
                    Call Discord: {activeGroup.voiceChannelName || 'Canal do Grupo'}
                  </span>
                </a>
              )}
              {activeGroup.pendingInvites && activeGroup.pendingInvites.length > 0 && (
                <span className="px-3 py-1.5 rounded bg-[#121D29] border border-[#294057] text-[#B8C7D6]">
                  Convites pendentes ({activeGroup.pendingInvites.length}):{' '}
                  {activeGroup.pendingInvites.map((i) => i.displayName).join(', ')}
                </span>
              )}
            </div>
          )}
        </section>

        <aside className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="hud-panel rounded-[6px] p-4 relative overflow-hidden">
            <PanelRefreshBar active={refreshing} label="Atualizando jogadores disponíveis" />
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-[#2DD4A0] shadow-[0_0_8px_#2DD4A0]" />
              <h2 className="font-display font-bold text-[14px] tracking-[0.05em] uppercase text-white">
                DISPONÍVEIS AGORA
              </h2>
            </div>

            {quickAvailable.length === 0 ? (
              <EmptyState
                testId="empty-lobby-available"
                compact
                icon={<Users className="w-3.5 h-3.5" />}
                title="Nenhum jogador livre agora"
                description="Explore a busca completa para convidar novos parceiros."
                actionLabel="Buscar parceiros"
                onAction={onGoToFindPartners}
              />
            ) : (
              <div className="space-y-2.5">
                {quickAvailable.map((player) => {
                  const gp = resolveGameProfile(player, selectedGame);
                  const isInvited = invitedUserIds.has(player.id) || localInvitedIds.has(player.id);
                  const isSending = sendingInviteIds.has(player.id);
                  const isDisabled = openSlotsCount === 0 || isInvited || isSending;
                  return (
                  <div
                    key={player.id}
                    className="rounded-[4px] bg-[#121D29]/90 border border-[#213346] px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectPlayer(player)}
                      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      <TacticalImage
                        src={
                          player.discordAvatarUrl ||
                          getVisualAssetForGame(selectedGame, gp.avatarItem || player.avatarAgent, gp.roleName, 'icon')
                        }
                        fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
                        alt={player.displayName}
                        width={32}
                        height={32}
                        className="w-8 h-8 aspect-square rounded-full object-cover border border-[#344C64] bg-[#0B121A] shrink-0"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="text-[11.5px] font-semibold text-white whitespace-nowrap truncate">
                          {player.displayName}{' '}
                          <span className="font-normal text-[#8EA3B7]">• {gp.rankTier || player.rankTier}</span>
                        </div>
                        <div className="text-[11px] font-medium text-[#2DD4A0] mt-0.5">
                          {player.compatibility ?? 85}% compatível
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      data-testid={`quick-invite-${player.id}`}
                      data-invited={isInvited ? 'true' : 'false'}
                      disabled={isDisabled}
                      aria-label={
                        isInvited
                          ? `Convite enviado para ${player.displayName}`
                          : openSlotsCount > 0
                            ? `Enviar convite para ${player.displayName}`
                            : 'Lobby completo'
                      }
                      title={
                        isInvited
                          ? 'Convite enviado'
                          : openSlotsCount > 0
                            ? `Enviar convite para ${player.displayName}`
                            : 'Lobby completo'
                      }
                      onClick={() => handleQuickInvite(player.id)}
                      className={`w-11 h-11 lg:w-7 lg:h-7 rounded-[2px] border flex items-center justify-center transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] shrink-0 ${
                        isInvited
                          ? 'bg-[#2DD4A0]/15 border-[#2DD4A0]/50 text-[#2DD4A0] cursor-default'
                          : 'bg-[#162433] hover:bg-[#21364C] border-[#2D445A] hover:border-[#496A8A] text-[#B8C7D6] hover:text-white active:scale-[0.94] cursor-pointer disabled:opacity-40'
                      }`}
                    >
                      {isInvited ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hud-panel rounded-[6px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-bold text-[14px] tracking-[0.05em] uppercase text-white">
                MEUS GRUPOS FIXOS
              </h2>
              <button
                type="button"
                onClick={onOpenVoiceRoom}
                title="Abrir sala de voz do grupo"
                className="text-[11px] text-[#2DD4A0] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Mic className="w-3 h-3" /> Voz
              </button>
            </div>

            <div className="space-y-2">
              {allGroups.length === 0 ? (
                <EmptyState
                  testId="empty-lobby-groups"
                  compact
                  icon={<Shield className="w-3.5 h-3.5" />}
                  title="Nenhum grupo fixo ainda"
                  description="Crie seu time recorrente para fechar squad mais rápido."
                  actionLabel="+ Criar grupo fixo"
                  onAction={onOpenCreateGroup}
                />
              ) : (
                allGroups.slice(0, 2).map((group) => {
                  const isActive = group.id === activeGroup.id;
                  const slots = Array.from({ length: group.maxSize }, (_, i) =>
                    group.members.find((m) => m.slotIndex === i + 1)
                  );
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => onActivateGroup(group.id)}
                      className={`th-card-interactive th-press w-full text-left p-2.5 cursor-pointer ${
                        isActive
                          ? 'bg-[#131F2C] border-[#3B5B7A]'
                          : 'bg-[#101A24]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-white">
                          {group.name} [{group.members.length}/{group.maxSize}]
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-[3px] bg-[#2DD4A0]/15 border border-[#2DD4A0]/45 text-[10px] font-semibold text-[#2DD4A0]">
                              Ativo
                            </span>
                          )}
                          <ChevronRight className="w-3.5 h-3.5 text-[#8599AD]" />
                        </div>
                      </div>
                      <div className="flex items-center -space-x-1.5 mt-2">
                        {slots.map((m, i) =>
                          m ? (
                            <TacticalImage
                              key={m.user.id}
                              src={getVisualAssetForGame(
                                group.game || selectedGame,
                                resolveGameProfile(m.user, group.game || selectedGame).avatarItem || m.user.avatarAgent,
                                m.roleLabel,
                                'icon'
                              )}
                              fallbackSrc={getVisualAssetForGame(group.game || selectedGame, undefined, m.roleLabel, 'icon')}
                              alt={m.user.displayName}
                              width={24}
                              height={24}
                              className="w-6 h-6 aspect-square rounded-full object-cover border border-[#1B2B3B] bg-[#0B121A] shrink-0"
                            />
                          ) : (
                            <span
                              key={`e-${i}`}
                              className="w-6 h-6 rounded-full border border-dashed border-[#344A60] bg-[#0D1620] flex items-center justify-center text-[10px] text-[#647B91]"
                            >
                              +
                            </span>
                          )
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
