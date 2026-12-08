import React from 'react';
import { Plus, X } from 'lucide-react';
import { RankBadge } from './RankBadge';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type { GameCode, GroupMember } from '../types';

interface LobbyBannerCardProps {
  slotNumber: number;
  game?: GameCode;
  roleLabel: string;
  member?: GroupMember;
  elevated?: boolean;
  onInspect?: (member: GroupMember) => void;
  onRemove?: (userId: number) => void;
  onEmptyClick?: () => void;
}

export const LobbyBannerCard: React.FC<LobbyBannerCardProps> = ({
  slotNumber,
  game = 'VALORANT',
  roleLabel,
  member,
  elevated = false,
  onInspect,
  onRemove,
  onEmptyClick,
}) => {
  const isOccupied = Boolean(member);
  const gp = member ? resolveGameProfile(member.user, game) : null;
  const displayRole = isOccupied ? (gp?.roleName || member!.roleLabel || roleLabel).toUpperCase() : roleLabel;
  const artSrc = member
    ? getVisualAssetForGame(game, gp?.avatarItem || member.user.avatarAgent, displayRole, 'full')
    : '';

  return (
    <div className={`flex flex-col items-center ${elevated ? 'lg:-mt-2.5' : ''}`}>
      {/* Cabeçalho do slot */}
      <div className="font-display font-semibold text-[11px] tracking-[0.07em] uppercase text-[#9EB1C3] mb-2 text-center">
        SLOT {slotNumber} &nbsp;•&nbsp; {displayRole}
      </div>

      {/* Container Pentágono */}
      <div
        className={`relative w-full ${
          elevated ? 'h-[454px]' : 'h-[438px]'
        } select-none group`}
      >
        {isOccupied && member ? (
          <>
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

              {/* Retrato Full do Agente / Mapa / Campeão */}
              <img
                src={artSrc}
                alt={gp?.avatarItem || member.user.displayName}
                className={
                  game === 'VALORANT'
                    ? 'absolute top-2 left-1/2 -translate-x-1/2 w-[145%] max-w-none h-[64%] object-cover object-top opacity-95 pointer-events-none'
                    : 'absolute top-4 left-1/2 -translate-x-1/2 w-[82%] max-w-[148px] h-[54%] object-contain opacity-95 pointer-events-none'
                }
              />

              {/* Gradiente inferior para contraste do texto */}
              <div
                className="absolute inset-x-0 bottom-0 h-[62%]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,18,27,0) 0%, rgba(11,18,27,0.88) 38%, rgba(9,15,22,0.98) 100%)',
                }}
              />
            </div>

            {/* Borda SVG dupla + filetes brancos brilhantes na ponta em V */}
            <svg
              viewBox="0 0 200 440"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
            >
              <polygon
                points="1,1 199,1 199,391 100,439 1,391"
                fill="none"
                stroke="#46627C"
                strokeWidth="1.5"
              />
              <polygon
                points="5,5 195,5 195,388 100,434 5,388"
                fill="none"
                stroke="#253A4E"
                strokeWidth="1"
              />
              {/* Brilho branco diagonal esquerdo e direito no V (idêntico à Imagem 3) */}
              <line x1="20" y1="399" x2="72" y2="424" stroke="#E8F1FA" strokeWidth="3.5" strokeLinecap="round" opacity="0.92" />
              <line x1="180" y1="399" x2="128" y2="424" stroke="#E8F1FA" strokeWidth="3.5" strokeLinecap="round" opacity="0.92" />
            </svg>

            {/* Botão remover membro (X) no canto superior direito */}
            {!member.isOwner && onRemove && (
              <button
                type="button"
                title={`Remover ${member.user.displayName}`}
                onClick={() => onRemove(member.user.id)}
                className="absolute top-2 right-2 z-20 w-5 h-5 rounded-sm bg-[#0D1620]/70 hover:bg-[#FF4655] text-[#9FB2C5] hover:text-white flex items-center justify-center transition cursor-pointer"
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
                className="mt-2.5 w-[112px] h-7 rounded-[2px] bg-[#131F2D]/95 hover:bg-[#1C2D40] border border-[#344B62] text-[11px] font-medium text-[#E4EDF5] transition cursor-pointer"
              >
                {member.isOwner ? 'Ver Contato' : 'Ver Perfil'}
              </button>
            </div>
          </>
        ) : (
          /* Slot Vazio com borda tracejada em pentágono (Imagem 3) */
          <button
            type="button"
            onClick={onEmptyClick}
            className="w-full h-full relative flex flex-col items-center justify-center text-center px-4 cursor-pointer group"
          >
            <div
              className="absolute inset-0 bg-[#0B121B]/65 group-hover:bg-[#101B27]/80 transition"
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
                stroke="#32485E"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
            </svg>

            <div className="relative z-20 flex flex-col items-center -mt-6">
              <span className="w-11 h-11 rounded-full border border-[#3B536A] bg-[#111D29]/90 group-hover:border-[#5D80A2] flex items-center justify-center text-[#93A8BD] group-hover:text-white transition mb-4">
                <Plus className="w-5 h-5" />
              </span>
              <div className="font-display font-bold text-[15px] tracking-[0.05em] uppercase text-[#C4D1DE]">
                VAGA ABERTA
              </div>
              <div className="text-[11px] text-[#7D91A5] mt-1 max-w-[130px] leading-snug">
                Aguardando parceiro compatível
              </div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};
