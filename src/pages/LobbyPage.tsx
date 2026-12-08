import React, { useState } from 'react';
import { SlidersHorizontal, Bookmark, Plus, ChevronRight, Mic, ExternalLink } from 'lucide-react';
import { LobbyBannerCard } from '../components/LobbyBannerCard';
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
  onInspectPlayer: (user: UserProfile) => void;
  onRemoveMember: (groupId: number, userId: number) => void;
  onInvitePlayer: (groupId: number, userId: number) => void;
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
  queueCount,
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
  const [draftFilters, setDraftFilters] = useState(activeGroup.filters);

  const memberIds = new Set(activeGroup.members.map((m) => m.user.id));
  const openSlotsCount = Math.max(0, activeGroup.maxSize - activeGroup.members.length);

  const quickAvailable = availablePlayers
    .filter((p) => !memberIds.has(p.id) && p.availabilityStatus)
    .slice(0, 4);

  const slotRoles = SLOT_ROLES_BY_GAME[selectedGame] || SLOT_ROLES_BY_GAME.VALORANT;

  function handleSaveFilters(e: React.FormEvent) {
    e.preventDefault();
    onSaveGroupFilters(activeGroup.id, draftFilters);
    setEditingFilters(false);
  }

  return (
    <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-6 flex flex-col justify-between gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-[225px_1fr_270px] gap-5 items-start">
        <aside className="hud-panel rounded-[6px] p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2E40]">
            <h2 className="font-display font-bold text-[15px] tracking-[0.04em] uppercase text-white">
              FILTROS DO GRUPO
            </h2>
            <button
              type="button"
              title="Editar filtros do grupo"
              onClick={() => {
                setDraftFilters(activeGroup.filters);
                setEditingFilters((v) => !v);
              }}
              className="p-1 rounded hover:bg-[#1A2B3C] text-[#9BB0C4] hover:text-white transition cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          {editingFilters ? (
            <form onSubmit={handleSaveFilters} className="space-y-2.5 text-[12px]">
              <div>
                <label className="text-[10px] uppercase text-[#7E94A8]">OBJETIVO</label>
                <input
                  value={draftFilters.objective}
                  onChange={(e) => setDraftFilters({ ...draftFilters, objective: e.target.value })}
                  className="w-full mt-1 px-2 py-1.5 rounded bg-[#131F2C] border border-[#2C4257] text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-[#7E94A8]">ELO</label>
                <input
                  value={draftFilters.eloLabel}
                  onChange={(e) => setDraftFilters({ ...draftFilters, eloLabel: e.target.value })}
                  className="w-full mt-1 px-2 py-1.5 rounded bg-[#131F2C] border border-[#2C4257] text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-[#7E94A8]">CONVIVÊNCIA</label>
                <input
                  value={draftFilters.convivencia}
                  onChange={(e) => setDraftFilters({ ...draftFilters, convivencia: e.target.value })}
                  className="w-full mt-1 px-2 py-1.5 rounded bg-[#131F2C] border border-[#2C4257] text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-[#7E94A8]">HORÁRIO</label>
                <input
                  value={draftFilters.schedule}
                  onChange={(e) => setDraftFilters({ ...draftFilters, schedule: e.target.value })}
                  className="w-full mt-1 px-2 py-1.5 rounded bg-[#131F2C] border border-[#2C4257] text-white"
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
                  className="w-full mt-1 px-2 py-1.5 rounded bg-[#131F2C] border border-[#2C4257] text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full h-8 rounded bg-[#FF4655] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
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
        </aside>

        <section className="flex flex-col items-center">
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
            {Array.from({ length: activeGroup.maxSize }, (_, idx) => {
              const slotNum = idx + 1;
              const member: GroupMember | undefined = activeGroup.members.find(
                (m) => m.slotIndex === slotNum
              );
              return (
                <LobbyBannerCard
                  key={slotNum}
                  slotNumber={slotNum}
                  game={selectedGame}
                  roleLabel={slotRoles[idx] || 'FLEX'}
                  member={member}
                  elevated={slotNum === 3 && activeGroup.maxSize === 5}
                  onInspect={(m) => onInspectPlayer(m.user)}
                  onRemove={(userId) => onRemoveMember(activeGroup.id, userId)}
                  onEmptyClick={onGoToFindPartners}
                />
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="h-11 px-5 rounded-[3px] bg-[#121D29] hover:bg-[#192838] border border-[#2B3F54] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-[#DFE8F0] inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-[#9FB2C5]" />
              <span>SALVAR GRUPO FIXO</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (openSlotsCount === 0) {
                  onOpenVoiceRoom();
                } else if (searchingMatchmaking) {
                  onCancelMatchmaking();
                } else {
                  onStartMatchmaking(activeGroup.id);
                }
              }}
              className={`h-[52px] px-9 rounded-[3px] text-white flex flex-col items-center justify-center leading-tight transition cursor-pointer ${
                searchingMatchmaking
                  ? 'bg-[#1D2D3E] border border-[#FF4655] shadow-[0_0_20px_rgba(255,70,85,0.28)]'
                  : 'bg-[#FF3D4E] hover:bg-[#FF5160] shadow-[0_0_28px_rgba(255,61,78,0.45)]'
              }`}
            >
              <span className="font-display font-bold text-[18px] tracking-[0.06em] uppercase">
                {openSlotsCount === 0
                  ? 'ABRIR SALA DE VOZ'
                  : searchingMatchmaking
                    ? 'BUSCANDO JOGADORES...'
                    : 'BUSCAR JOGADORES'}
              </span>
              <span className="text-[10px] font-medium tracking-[0.06em] uppercase text-white/90">
                {openSlotsCount === 0
                  ? 'LOBBY COMPLETO • ENTRAR NA CALL'
                  : searchingMatchmaking
                    ? `${queueCount} NA FILA • CLIQUE PARA CANCELAR`
                    : `PREENCHER ${openSlotsCount} ${openSlotsCount === 1 ? 'VAGA COMPATÍVEL' : 'VAGAS COMPATÍVEIS'}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onLeaveGroup(activeGroup.id)}
              className="h-11 px-7 rounded-[3px] bg-[#121D29] hover:bg-[#192838] border border-[#2B3F54] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-[#DFE8F0] transition cursor-pointer"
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

        <aside className="flex flex-col gap-4">
          <div className="hud-panel rounded-[6px] p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-[#2DD4A0] shadow-[0_0_8px_#2DD4A0]" />
              <h2 className="font-display font-bold text-[14px] tracking-[0.05em] uppercase text-white">
                DISPONÍVEIS AGORA
              </h2>
            </div>

            {quickAvailable.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29]/70 border border-[#213346] p-3 text-[12px] text-[#8DA2B6] leading-relaxed">
                Nenhum outro jogador online no momento. Assim que novos jogadores ficarem disponíveis, os mais compatíveis aparecerão aqui.
              </div>
            ) : (
              <div className="space-y-2.5">
                {quickAvailable.map((player) => {
                  const gp = resolveGameProfile(player, selectedGame);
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
                      <img
                        src={
                          player.discordAvatarUrl ||
                          getVisualAssetForGame(selectedGame, gp.avatarItem || player.avatarAgent, gp.roleName, 'icon')
                        }
                        alt={player.displayName}
                        className="w-8 h-8 rounded-full object-cover border border-[#344C64] shrink-0"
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
                      disabled={openSlotsCount === 0}
                      title={
                        openSlotsCount > 0
                          ? `Enviar convite para ${player.displayName}`
                          : 'Lobby completo'
                      }
                      onClick={() => onInvitePlayer(activeGroup.id, player.id)}
                      className="w-7 h-7 rounded-[3px] bg-[#162433] hover:bg-[#21364C] border border-[#2D445A] flex items-center justify-center text-[#B8C7D6] hover:text-white transition shrink-0 cursor-pointer disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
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
              {allGroups.slice(0, 2).map((group) => {
                const isActive = group.id === activeGroup.id;
                const slots = Array.from({ length: group.maxSize }, (_, i) =>
                  group.members.find((m) => m.slotIndex === i + 1)
                );
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onActivateGroup(group.id)}
                    className={`w-full text-left rounded-[4px] p-2.5 border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#131F2C] border-[#2A4258]'
                        : 'bg-[#101A24]/70 border-[#1C2C3D] hover:border-[#2B4055]'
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
                          <img
                            key={m.user.id}
                            src={getVisualAssetForGame(
                              group.game || selectedGame,
                              resolveGameProfile(m.user, group.game || selectedGame).avatarItem || m.user.avatarAgent,
                              m.roleLabel,
                              'icon'
                            )}
                            alt={m.user.displayName}
                            className="w-6 h-6 rounded-full object-cover border border-[#1B2B3B] bg-[#0B121A]"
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
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
