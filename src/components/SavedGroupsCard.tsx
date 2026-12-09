import React from 'react';
import { ChevronRight, CheckCircle2, Users, Bell } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { TacticalImage } from './TacticalImage';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type { AvailabilityNotification, FixedGroup, GameCode } from '../types';

interface SavedGroupsCardProps {
  groups: FixedGroup[];
  notifications: AvailabilityNotification[];
  selectedGame?: GameCode;
  subtitle?: string;
  onOpenLobby: (groupId: number) => void;
  onInviteToGroup: (groupId: number) => void;
  onCreateGroup: () => void;
}

export const SavedGroupsCard: React.FC<SavedGroupsCardProps> = ({
  groups,
  notifications,
  selectedGame = 'VALORANT',
  subtitle,
  onOpenLobby,
  onInviteToGroup,
  onCreateGroup,
}) => {
  return (
    <div className="flex flex-col gap-3.5">
      {/* Card MEUS GRUPOS SALVOS */}
      <section className="hud-panel rounded-[6px] p-4">
        <div className="mb-3">
          <h2 className="font-display font-bold text-[15px] tracking-[0.04em] uppercase text-white">
            MEUS GRUPOS SALVOS
          </h2>
          {subtitle && <p className="text-[11px] text-[#8396A8] mt-0.5">{subtitle}</p>}
        </div>

        <div className="space-y-3">
          {groups.length === 0 ? (
            <EmptyState
              testId="empty-saved-groups"
              compact
              icon={<Users className="w-3.5 h-3.5" />}
              title="Nenhum grupo salvo ainda"
              description="Crie seu primeiro grupo fixo para jogar sempre com o mesmo squad."
            />
          ) : (
            groups.map((group) => {
              const slots = Array.from({ length: group.maxSize }, (_, i) =>
                group.members.find((m) => m.slotIndex === i + 1)
              );
              const showAvatars = group.name.toUpperCase() !== 'TIME SCRIM';
              const showInviteBtn = group.name.toUpperCase() === 'SQUAD NOITE' || group.members.length < group.maxSize;
              const isMinimalScrim = group.name.toUpperCase() === 'TIME SCRIM';

              return (
                <div
                  key={group.id}
                  className="th-card-interactive bg-[#121D29]/90 p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <button
                      type="button"
                      onClick={() => onOpenLobby(group.id)}
                      className="font-display font-bold text-[14px] tracking-[0.04em] uppercase text-white hover:text-[#FF4655] transition cursor-pointer text-left"
                    >
                      {group.name.toUpperCase()} [{group.members.length}/{group.maxSize}]
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLobby(group.id)}
                      className="text-[#889CB0] hover:text-white cursor-pointer"
                      aria-label={`Abrir ${group.name}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {showAvatars && (
                    <div className="flex items-center gap-1.5 mb-2.5">
                      {slots.map((member, idx) =>
                        member ? (
                          <TacticalImage
                            key={member.user.id}
                            src={getVisualAssetForGame(
                              group.game || selectedGame,
                              resolveGameProfile(member.user, group.game || selectedGame).avatarItem || member.user.avatarAgent,
                              member.roleLabel,
                              'icon'
                            )}
                            fallbackSrc={getVisualAssetForGame(group.game || selectedGame, undefined, member.roleLabel, 'icon')}
                            alt={member.user.displayName}
                            title={`${member.user.displayName} (${member.roleLabel})`}
                            width={32}
                            height={32}
                            className="w-8 h-8 aspect-square rounded-full object-cover border border-[#38526B] bg-[#0B121A] shrink-0"
                          />
                        ) : (
                          <span
                            key={`empty-${idx}`}
                            className="w-8 h-8 rounded-full border border-dashed border-[#344A61] bg-[#0D1620]/60"
                          />
                        )
                      )}
                    </div>
                  )}

                  <div className="text-[11px] text-[#9EB1C4] mb-2.5">
                    Sinergia: <span className="text-[#2DD4A0] font-semibold">{group.synergy}%</span>
                    {group.scheduleLabel && !isMinimalScrim && group.name.toUpperCase() === 'SQUAD NOITE' && (
                      <span className="text-[#8DA2B6]"> • {group.scheduleLabel}</span>
                    )}
                  </div>

                  {!isMinimalScrim && (
                    <div className={`grid gap-2 ${showInviteBtn && group.members.length < group.maxSize ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <button
                        type="button"
                        onClick={() => onOpenLobby(group.id)}
                        className="th-press min-h-[44px] lg:min-h-0 lg:h-8 rounded-none bg-[#162433] hover:bg-[#1E3145] border-2 border-[#2B4055] hover:border-[#3E5C7A] text-[12px] font-medium text-[#E4ECF3] cursor-pointer"
                      >
                        Abrir Lobby
                      </button>
                      {showInviteBtn && group.members.length < group.maxSize && (
                        <button
                          type="button"
                          onClick={() => onInviteToGroup(group.id)}
                          className="th-press min-h-[44px] lg:min-h-0 lg:h-8 rounded-none bg-[#162433] hover:bg-[#1E3145] border-2 border-[#2B4055] hover:border-[#3E5C7A] text-[12px] font-medium text-[#E4ECF3] cursor-pointer"
                        >
                          Convidar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onCreateGroup}
          className="th-press mt-3 w-full min-h-[44px] lg:min-h-0 lg:h-9 rounded-none bg-[#14212F] hover:bg-[#1A2B3D] border-2 border-[#283C51] hover:border-[#3E5C7A] font-display font-bold text-[12px] tracking-[0.06em] uppercase text-[#DDE7F0] cursor-pointer"
        >
          + CRIAR NOVO GRUPO SALVO
        </button>
      </section>

      {/* Card NOTIFICAÇÕES */}
      <section className="hud-panel rounded-[6px] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-display font-bold text-[14px] tracking-[0.04em] uppercase text-white">
            NOTIFICAÇÕES
          </h3>
        </div>

        <div className="space-y-2 text-[12px]">
          {notifications.length === 0 ? (
            <EmptyState
              testId="empty-sidebar-notifications"
              compact
              dashed={false}
              icon={<Bell className="w-3.5 h-3.5" />}
              title="Tudo tranquilo por aqui."
              description="Nenhuma notificação nova."
            />
          ) : (
            notifications.slice(0, 3).map((n, i) => (
              <div key={n.id} className="flex items-start gap-2 text-[#C8D5E3]">
                {i === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2DD4A0] shrink-0 mt-0.5" />
                ) : (
                  <Users className="w-4 h-4 text-[#2DD4A0] shrink-0 mt-0.5" />
                )}
                <span>{n.message}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
