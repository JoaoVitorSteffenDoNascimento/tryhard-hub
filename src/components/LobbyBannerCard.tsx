import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { RankBadge } from './RankBadge';
import { TacticalImage } from './TacticalImage';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type { GameCode, GroupMember } from '../types';

interface LobbyBannerCardProps {
  slotNumber: number;
  game?: GameCode;
  roleLabel: string;
  member?: GroupMember;
  elevated?: boolean;
  searching?: boolean;
  exiting?: boolean;
  choreoClassName?: string;
  choreoStyle?: React.CSSProperties;
  onInspect?: (member: GroupMember) => void;
  onRemove?: (userId: number) => void | Promise<void>;
  onEmptyClick?: () => void;
}

export const LobbyBannerCard: React.FC<LobbyBannerCardProps> = ({
  slotNumber,
  game = 'VALORANT',
  roleLabel,
  member,
  elevated = false,
  searching = false,
  exiting = false,
  choreoClassName = '',
  choreoStyle,
  onInspect,
  onRemove,
  onEmptyClick,
}) => {
  const memberId = member?.user.id ?? null;
  const prevMemberIdRef = useRef<number | null>(memberId);

  const [justSlotted, setJustSlotted] = useState(false);
  const [justEmptied, setJustEmptied] = useState(false);
  const isExiting = Boolean(exiting);

  useEffect(() => {
    const prevId = prevMemberIdRef.current;
    prevMemberIdRef.current = memberId;

    if (prevId === memberId) return;

    if (memberId !== null) {
      setJustEmptied(false);
      setJustSlotted(true);
      const t = window.setTimeout(() => setJustSlotted(false), 420);
      return () => window.clearTimeout(t);
    }

    setJustSlotted(false);
    setJustEmptied(true);
    const t = window.setTimeout(() => setJustEmptied(false), 180);
    return () => window.clearTimeout(t);
  }, [memberId]);

  function handleRemoveClick() {
    if (!member || !onRemove || isExiting) return;
    onRemove(member.user.id);
  }

  const isOccupied = Boolean(member);
  const gp = member ? resolveGameProfile(member.user, game) : null;
  const displayRole = isOccupied ? (gp?.roleName || member!.roleLabel || roleLabel).toUpperCase() : roleLabel;
  const artSrc = member
    ? getVisualAssetForGame(game, gp?.avatarItem || member.user.avatarAgent, displayRole, 'full')
    : '';
  const fallbackArtSrc = getVisualAssetForGame(game, undefined, displayRole, 'full');

  return (
    <div
      style={choreoStyle}
      className={`flex flex-col items-center ${elevated ? 'lg:-mt-2.5' : ''} ${choreoClassName}`.trim()}
    >
      {/* Cabeçalho do slot */}
      <div className="font-display font-semibold text-[11px] tracking-[0.07em] uppercase text-[#9EB1C3] mb-2 text-center">
        SLOT {slotNumber}{' '}
        <span className="th-game-accent-transition" style={{ color: 'var(--th-game-accent)' }}>
          •
        </span>{' '}
        {displayRole}
      </div>

      {/* Container Pentágono */}
      <div
        className={`relative w-full ${
          elevated ? 'h-[438px] lg:h-[454px]' : 'h-[438px]'
        } select-none group`}
      >
        {isOccupied && member ? (
          <div
            data-testid={`lobby-slot-filled-${slotNumber}`}
            data-slotted={justSlotted ? 'true' : 'false'}
            data-exiting={isExiting ? 'true' : 'false'}
            className={`relative w-full h-full ${
              isExiting ? 'th-banner-slot-out' : justSlotted ? 'th-banner-slot-in' : ''
            }`.trim()}
          >
            {/* Fundo + Arte do Agente com clip-path em V */}
            <div
              className="absolute inset-0 bg-[#101C28] overflow-hidden"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 100% 89%, 50% 100%, 0 89%)',
              }}
            >
              {/* Gradiente radial de iluminação do agente */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    slotNumber === 1
                      ? 'radial-gradient(circle at 50% 24%, rgba(92, 118, 178, 0.32), rgba(11, 19, 28, 0.96) 72%)'
                      : slotNumber === 2
                        ? 'radial-gradient(circle at 50% 24%, rgba(108, 170, 214, 0.28), rgba(11, 19, 28, 0.96) 72%)'
                        : 'radial-gradient(circle at 50% 24%, rgba(62, 196, 134, 0.26), rgba(11, 19, 28, 0.96) 72%)',
                }}
              />

              {/* Retrato Full do Agente / Mapa / Campeão com zoom discreto no hover */}
              <div className="th-banner-art-wrap absolute inset-0 pointer-events-none">
                <TacticalImage
                  src={artSrc}
                  fallbackSrc={fallbackArtSrc}
                  alt={gp?.avatarItem || member.user.displayName}
                  width={200}
                  height={280}
                  className={
                    game === 'VALORANT'
                      ? 'absolute top-2 left-1/2 -translate-x-1/2 w-[145%] max-w-none h-[64%] object-cover object-top pointer-events-none'
                      : 'absolute top-4 left-1/2 -translate-x-1/2 w-[82%] max-w-[148px] h-[54%] aspect-square object-contain pointer-events-none'
                  }
                />
              </div>

              {/* Gradiente inferior para contraste do texto */}
              <div
                className="absolute inset-x-0 bottom-0 h-[62%]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,18,27,0) 0%, rgba(11,18,27,0.88) 38%, rgba(9,15,22,0.98) 100%)',
                }}
              />
            </div>

            {/* Borda SVG dupla de 2px + flash breve ao encaixar + filetes na ponta em V */}
            <svg
              viewBox="0 0 200 440"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
            >
              <polygon
                points="1,1 199,1 199,391 100,439 1,391"
                fill="none"
                strokeWidth="2"
                className="stroke-[#46627C] group-hover:stroke-[#7DA3C8] transition-[stroke] duration-150 ease-out"
              />
              {justSlotted && (
                <polygon
                  points="1,1 199,1 199,391 100,439 1,391"
                  fill="none"
                  stroke="#FF4655"
                  strokeWidth="2.2"
                  className="th-banner-border-flash"
                />
              )}
              <polygon
                points="5,5 195,5 195,388 100,434 5,388"
                fill="none"
                stroke="#253A4E"
                strokeWidth="1"
              />
              {/* Brilho branco diagonal esquerdo e direito no V */}
              <line x1="20" y1="399" x2="72" y2="424" stroke="#E8F1FA" strokeWidth="3.5" strokeLinecap="round" opacity="0.92" />
              <line x1="180" y1="399" x2="128" y2="424" stroke="#E8F1FA" strokeWidth="3.5" strokeLinecap="round" opacity="0.92" />
            </svg>

            {/* Botão remover membro (×) no canto superior direito */}
            {!member.isOwner && onRemove && (
              <button
                type="button"
                disabled={isExiting}
                aria-label={`Remover ${member.user.displayName}`}
                title={`Remover ${member.user.displayName}`}
                onClick={handleRemoveClick}
                className="absolute top-2 right-2 z-30 w-9 h-9 lg:w-5 lg:h-5 rounded-[2px] bg-[#0D1620]/75 hover:bg-[#FF4655] text-[#9FB2C5] hover:text-white flex items-center justify-center transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Conteúdo do card sobreposto */}
            <div className="relative z-20 h-full flex flex-col justify-end items-center px-3.5 pb-11 text-center">
              <div className="font-semibold text-[15px] text-white tracking-[-0.01em] truncate max-w-full">
                {member.user.displayName}
              </div>

              <div className="mt-0.5 text-[11px] text-[#C8D5E3]">
                <RankBadge rankTier={gp?.rankTier || member.user.rankTier} game={game} size="xs" />
              </div>

              <div className="mt-1">
                {(gp?.statsVerified ?? member.user.statsVerified) ? (
                  <span className="px-2 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[9px] font-bold uppercase text-[#2DD4A0]">
                    Verificado ✓
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/35 text-[9px] font-semibold uppercase text-[#FCD34D]">
                    Não verificado
                  </span>
                )}
              </div>

              {/* Pill Dono do Grupo ou % Compatível */}
              {member.isOwner ? (
                <div className="mt-2 px-3 py-0.5 rounded-full border border-[#E5B55C]/65 bg-[#E5B55C]/14 font-display font-bold text-[10px] tracking-[0.06em] uppercase text-[#F0C97B]">
                  DONO DO GRUPO
                </div>
              ) : (
                <div className="mt-2 px-3 py-0.5 rounded-full border border-[#2DD4A0]/55 bg-[#2DD4A0]/14 font-display font-bold text-[10px] tracking-[0.06em] uppercase text-[#43E1B1]">
                  {member.compatibility}% COMPATÍVEL
                </div>
              )}

              {/* Linha de estatísticas por jogo */}
              {game === 'LOL' ? (
                <div className="w-full mt-2.5 pt-2 border-t border-[#263B50] grid grid-cols-3 gap-1 text-center">
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">KDA</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {(gp?.kda ?? gp?.kdRatio ?? member.user.kdRatio ?? 0).toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">WR</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {Math.round(gp?.winRate ?? member.user.winRate ?? 0)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">CS/M</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {(gp?.csPerMin ?? 0).toFixed(1)}
                    </div>
                  </div>
                </div>
              ) : game === 'CS2' ? (
                <div className="w-full mt-2.5 pt-2 border-t border-[#263B50] grid grid-cols-3 gap-1 text-center">
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">K/D</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {(gp?.kdRatio ?? member.user.kdRatio ?? 0).toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">ADR</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {Math.round(gp?.adr ?? member.user.adr ?? 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">RTG</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {(gp?.rating ?? 0).toFixed(2)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full mt-2.5 pt-2 border-t border-[#263B50] grid grid-cols-3 gap-1 text-center">
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">K/D</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {(gp?.kdRatio ?? member.user.kdRatio ?? 0).toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">WR</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {Math.round(gp?.winRate ?? member.user.winRate ?? 0)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8398AD] uppercase">ADR</div>
                    <div className="text-[12px] font-bold text-white tabular-nums">
                      {Math.round(gp?.adr ?? member.user.adr ?? 0)}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-1.5 text-[10px] text-[#A2B4C6] truncate max-w-full">
                {member.user.shortNote || 'Tranquilo • Mic'}
              </div>

              <button
                type="button"
                onClick={() => onInspect?.(member)}
                className="mt-2.5 w-[132px] lg:w-[112px] h-11 lg:h-7 rounded-[2px] bg-[#131F2D]/95 hover:bg-[#1C2D40] border-2 border-[#344B62] hover:border-[#4F7091] text-[11px] font-medium text-[#E4EDF5] transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
              >
                {member.isOwner ? 'Ver Contato' : 'Ver Perfil'}
              </button>
            </div>
          </div>
        ) : (
          /* Slot Vazio com borda tracejada em pentágono */
          <button
            type="button"
            data-testid={`lobby-slot-empty-${slotNumber}`}
            data-searching={searching ? 'true' : 'false'}
            onClick={onEmptyClick}
            className={`w-full h-full relative flex flex-col items-center justify-center text-center px-4 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] ${
              justEmptied ? 'th-empty-slot-enter' : ''
            }`.trim()}
          >
            <div
              className={`absolute inset-0 transition-[background-color] duration-150 ease-out ${
                searching
                  ? 'bg-[#121722]/75 group-hover:bg-[#171E2C]/85'
                  : 'bg-[#0B121B]/65 group-hover:bg-[#101B27]/80'
              }`}
              style={{
                clipPath: 'polygon(0 0, 100% 0, 100% 89%, 50% 100%, 0 89%)',
              }}
            />
            <svg
              viewBox="0 0 200 440"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
            >
              <polygon
                points="2,2 198,2 198,390 100,438 2,390"
                fill="none"
                strokeWidth="2"
                strokeDasharray="5 5"
                stroke={searching ? '#FF4655' : undefined}
                className={
                  searching
                    ? 'th-slot-search-border'
                    : 'stroke-[#32485E] group-hover:stroke-[#688CB0] transition-[stroke] duration-150 ease-out'
                }
              />
            </svg>

            <div className="relative z-20 flex flex-col items-center -mt-6">
              <span
                className={`w-11 h-11 rounded-[2px] border-2 flex items-center justify-center mb-4 transition-[transform,border-color,color,background-color] duration-150 ease-out ${
                  searching
                    ? 'border-[#FF4655]/75 bg-[#FF4655]/10 text-[#FF7B87] th-slot-search-plus'
                    : 'border-[#3B536A] bg-[#111D29]/90 text-[#93A8BD] group-hover:border-[#6E94B8] group-hover:scale-[1.06] group-hover:text-white'
                }`}
              >
                <Plus className="w-5 h-5" />
              </span>
              <div className="font-display font-bold text-[15px] tracking-[0.05em] uppercase text-[#C4D1DE]">
                VAGA ABERTA
              </div>
              <div
                className={`text-[11px] mt-1 max-w-[130px] leading-snug transition-colors duration-150 ease-out ${
                  searching ? 'text-[#E3A0A8]' : 'text-[#7D91A5]'
                }`}
              >
                {searching ? 'Procurando parceiro...' : 'Aguardando parceiro compatível'}
              </div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};
