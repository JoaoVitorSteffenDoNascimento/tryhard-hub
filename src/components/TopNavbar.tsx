import React, { useState, useRef, useEffect } from 'react';
import { Bell, ChevronDown, Settings, ShieldAlert, LogOut, UserCog, PlusCircle, Check, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { RankBadge } from './RankBadge';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type {
  AppRoute,
  AvailabilityNotification,
  GameCode,
  GroupInviteItem,
  UserProfile,
} from '../types';

interface TopNavbarProps {
  mode: 'auth-login' | 'auth-register' | 'app';
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user?: UserProfile | null;
  selectedGame?: GameCode;
  onSelectGame?: (game: GameCode) => void;
  onlineCount?: number;
  notifications?: AvailabilityNotification[];
  invites?: GroupInviteItem[];
  onAcceptInvite?: (inviteId: number) => void;
  onDeclineInvite?: (inviteId: number) => void;
  onReadNotifications?: () => void;
  onToggleAvailability?: () => void;
  onOpenEditProfile?: () => void;
  onOpenModeration?: () => void;
  onOpenRegisterMatch?: () => void;
  onLogout?: () => void;
}

const GAME_OPTIONS: { code: GameCode; label: string }[] = [
  { code: 'VALORANT', label: 'VALORANT' },
  { code: 'CS2', label: 'CS2' },
  { code: 'LOL', label: 'League of Legends' },
];

const GameMark: React.FC<{ code: GameCode }> = ({ code }) => {
  if (code === 'VALORANT') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#FF4655] shrink-0">
        <path d="M3 5.5L9.5 18.5H13.5L6.2 5.5H3ZM14.5 14.5L21 5.5H17.5L12.7 12.1L14.5 14.5Z" />
      </svg>
    );
  }
  if (code === 'CS2') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
        <rect x="2" y="4" width="20" height="16" rx="2" fill="#E59838" fillOpacity="0.18" stroke="#E59838" strokeWidth="1.8" />
        <text x="12" y="15.5" textAnchor="middle" fill="#FBBF24" fontFamily="sans-serif" fontWeight="900" fontSize="9">CS2</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#38BDF8" fillOpacity="0.16" stroke="#C8AA6E" strokeWidth="1.8" />
      <text x="12" y="15" textAnchor="middle" fill="#C8AA6E" fontFamily="sans-serif" fontWeight="900" fontSize="9">L</text>
    </svg>
  );
};

export const TopNavbar: React.FC<TopNavbarProps> = ({
  mode,
  currentRoute,
  onNavigate,
  user,
  selectedGame = 'VALORANT',
  onSelectGame,
  onlineCount = 0,
  notifications = [],
  invites = [],
  onAcceptInvite,
  onDeclineInvite,
  onReadNotifications,
  onToggleAvailability,
  onOpenEditProfile,
  onOpenModeration,
  onOpenRegisterMatch,
  onLogout,
}) => {
  const [gameOpen, setGameOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setGameOpen(false);
        setNotifOpen(false);
        setSettingsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (mode !== 'app') {
    return (
      <header className="h-[60px] w-full border-b border-[#1A2938] bg-[#0B121A]/95 backdrop-blur-sm px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="cursor-pointer focus:outline-none"
        >
          <BrandLogo size="md" />
        </button>

        {mode === 'auth-register' ? (
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#9EB0C2]">Já tem conta?</span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-1.5 border border-[#2A3E52] bg-[#121D29] hover:bg-[#192838] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-white transition cursor-pointer"
            >
              ENTRAR
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#9EB0C2]">Não tem conta?</span>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="btn-corner-accent px-4 py-1.5 border border-[#2A3E52] bg-[#121D29] hover:bg-[#192838] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-white transition cursor-pointer"
            >
              CRIAR CONTA
            </button>
          </div>
        )}
      </header>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length + invites.length;

  return (
    <header
      ref={navRef}
      className="h-[60px] w-full border-b border-[#1D2D3D] bg-[#0B131C]/95 backdrop-blur-md px-5 flex items-center justify-between relative z-40"
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('lobby')}
          className="cursor-pointer focus:outline-none"
        >
          <BrandLogo size="md" />
        </button>

        <div className="h-6 w-px bg-[#1E3144]" />

        <div className="relative">
          <button
            type="button"
            onClick={() => setGameOpen((v) => !v)}
            className="h-9 px-3 rounded-[4px] bg-[#131F2C] border border-[#223549] hover:border-[#324D68] flex items-center gap-2.5 text-[12px] font-display font-semibold tracking-[0.06em] text-[#E6EEF6] transition cursor-pointer"
          >
            <GameMark code={selectedGame} />
            <span>{selectedGame === 'LOL' ? 'League of Legends' : selectedGame}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#889CB0]" />
          </button>

          {gameOpen && (
            <div className="absolute left-0 top-11 w-48 rounded bg-[#101A24] border border-[#24384C] shadow-2xl py-1 z-50">
              {GAME_OPTIONS.map((g) => (
                <button
                  key={g.code}
                  type="button"
                  onClick={() => {
                    onSelectGame?.(g.code);
                    setGameOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-[12px] flex items-center gap-2 hover:bg-[#192837] cursor-pointer ${
                    selectedGame === g.code ? 'text-white font-semibold' : 'text-[#9AB0C4]'
                  }`}
                >
                  <GameMark code={g.code} />
                  <span>{g.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <nav className="h-full flex items-center gap-1">
        {(
          [
            { id: 'lobby', label: 'LOBBY & BUSCA' },
            { id: 'buscar', label: 'BUSCAR PARCEIROS' },
            { id: 'perfil', label: 'MEU PERFIL' },
          ] as { id: AppRoute; label: string }[]
        ).map((tab) => {
          const active = currentRoute === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`h-full px-5 font-display font-bold text-[14px] tracking-[0.06em] uppercase transition flex flex-col items-center justify-center relative cursor-pointer ${
                active ? 'nav-tab-active' : 'text-[#8FA3B7] hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              {active && tab.id === 'lobby' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF4655] shadow-[0_0_8px_#FF4655] absolute bottom-2" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-3.5">
        <span className="hidden xl:inline-block font-display font-bold text-[13px] tracking-[0.04em] text-[#2DD4A0]">
          {onlineCount} ONLINE
        </span>

        <div className="relative">
          <button
            type="button"
            aria-label="Notificações e convites"
            onClick={() => {
              setNotifOpen((v) => !v);
              if (!notifOpen && notifications.some((n) => !n.isRead)) {
                onReadNotifications?.();
              }
            }}
            className="p-2 rounded hover:bg-[#152230] text-[#B8C7D6] hover:text-white transition relative cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2DD4A0]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-84 rounded bg-[#101A25] border border-[#24384C] shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1D2E40]">
                <span className="font-display font-bold text-[13px] uppercase tracking-[0.06em] text-white">
                  Convites e Notificações
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#182838] text-[#8DA3B8]">
                  Tempo Real
                </span>
              </div>

              {invites.length > 0 && (
                <div className="space-y-2 mb-2.5">
                  {invites.map((inv) => (
                    <div
                      key={inv.id}
                      className="text-[12px] bg-[#142434] border border-[#2DD4A0]/40 rounded p-2.5"
                    >
                      <div className="text-white font-semibold">
                        Convite: {inv.groupName} ({inv.compatibilityScore}% compatível)
                      </div>
                      <div className="text-[#9AB0C4] text-[11px] mb-2">
                        De {inv.inviterName} • {inv.inviterRank}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onAcceptInvite?.(inv.id)}
                          className="flex-1 h-7 rounded bg-[#2DD4A0] text-[#0A1017] font-bold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeclineInvite?.(inv.id)}
                          className="flex-1 h-7 rounded bg-[#1A2A3B] border border-[#32485E] text-[#C8D5E3] text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Recusar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {notifications.length === 0 && invites.length === 0 ? (
                  <p className="text-[12px] text-[#7D93A8] py-2">Nenhuma notificação recente.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="text-[12px] text-[#D7E2EC] bg-[#152231] border border-[#213447] rounded px-2.5 py-2"
                    >
                      {n.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {user && (() => {
          const gp = resolveGameProfile(user, selectedGame);
          return (
          <div className="h-10 px-2.5 rounded-[4px] bg-[#101A24] border border-[#223447] flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('perfil')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src={
                  user.discordAvatarUrl ||
                  getVisualAssetForGame(selectedGame, gp.avatarItem || user.avatarAgent, gp.roleName, 'icon')
                }
                alt={user.displayName}
                className="w-7 h-7 rounded-[3px] object-cover border border-[#2E465E] bg-[#0D1620]"
              />
              <div className="leading-tight">
                <div className="text-[12px] font-semibold text-white">{user.displayName}</div>
                <RankBadge
                  rankTier={gp.rankTier}
                  game={selectedGame}
                  size="xs"
                  className="text-[11px] text-[#9BB0C4]"
                />
              </div>
            </button>

            <button
              type="button"
              onClick={onToggleAvailability}
              title="Alternar disponibilidade para jogar agora"
              className={`ml-1 px-2 py-0.5 rounded-[3px] text-[10px] font-bold tracking-[0.05em] uppercase border transition cursor-pointer ${
                user.availabilityStatus
                  ? 'bg-[#2DD4A0]/12 border-[#2DD4A0]/45 text-[#2DD4A0] hover:bg-[#2DD4A0]/20'
                  : 'bg-[#64748B]/15 border-[#64748B]/40 text-[#94A3B8]'
              }`}
            >
              {user.availabilityStatus ? 'ONLINE' : 'AUSENTE'}
            </button>
          </div>
          );
        })()}

        <div className="relative">
          <button
            type="button"
            aria-label="Configurações e moderação"
            onClick={() => setSettingsOpen((v) => !v)}
            className="p-2 rounded hover:bg-[#152230] text-[#9EB2C5] hover:text-white transition cursor-pointer"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          {settingsOpen && (
            <div className="absolute right-0 top-11 w-64 rounded bg-[#101A25] border border-[#24384C] shadow-2xl py-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenEditProfile?.();
                }}
                className="w-full px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] flex items-center gap-2.5 cursor-pointer"
              >
                <UserCog className="w-4 h-4 text-[#2DD4A0]" />
                <span>Editar perfil e privacidade</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenRegisterMatch?.();
                }}
                className="w-full px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] flex items-center gap-2.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#60A5FA]" />
                <span>Registrar partida</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenModeration?.();
                }}
                className="w-full px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] flex items-center gap-2.5 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-[#FBBF24]" />
                <span>Denúncias e Moderação</span>
              </button>
              <div className="my-1 border-t border-[#1D2E40]" />
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onLogout?.();
                }}
                className="w-full px-3.5 py-2 text-left text-[12px] text-[#FF6B77] hover:bg-[#1E222B] flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
