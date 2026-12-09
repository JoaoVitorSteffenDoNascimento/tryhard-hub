import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { Bell, ChevronDown, Settings, ShieldAlert, LogOut, UserCog, PlusCircle, Check, X, Shield, Users, User } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { EmptyState } from './EmptyState';
import { RankBadge } from './RankBadge';
import { TacticalImage } from './TacticalImage';
import { GAME_ACCENTS, getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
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
      <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-[#FF4655] shrink-0">
        <path d="M3 5.5L9.5 18.5H13.5L6.2 5.5H3ZM14.5 14.5L21 5.5H17.5L12.7 12.1L14.5 14.5Z" />
      </svg>
    );
  }
  if (code === 'CS2') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 shrink-0">
        <rect x="2" y="4" width="20" height="16" rx="1" fill="#E5A93C" fillOpacity="0.18" stroke="#E5A93C" strokeWidth="1.8" />
        <text x="12" y="15.5" textAnchor="middle" fill="#E5A93C" fontFamily="sans-serif" fontWeight="900" fontSize="9">CS2</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 shrink-0">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#0AC8B9" fillOpacity="0.16" stroke="#0AC8B9" strokeWidth="1.8" />
      <text x="12" y="15" textAnchor="middle" fill="#0AC8B9" fontFamily="sans-serif" fontWeight="900" fontSize="9">L</text>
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
  const [indicator, setIndicator] = useState({ x: 0, scaleX: 0, visible: false });
  const [indicatorReady, setIndicatorReady] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);
  const tabsNavRef = useRef<HTMLElement>(null);
  const tabButtonRefs = useRef<Partial<Record<'lobby' | 'buscar' | 'perfil', HTMLButtonElement | null>>>({});
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameTriggerRef = useRef<HTMLButtonElement>(null);
  const gameOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const notifTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);

  const activeTab: 'lobby' | 'buscar' | 'perfil' =
    currentRoute === 'buscar' || currentRoute === 'perfil' ? currentRoute : 'lobby';

  const measureIndicator = useCallback(() => {
    const navEl = tabsNavRef.current;
    const btnEl = tabButtonRefs.current[activeTab];
    if (!navEl || !btnEl) return;

    const navRect = navEl.getBoundingClientRect();
    const btnRect = btnEl.getBoundingClientRect();
    if (navRect.width <= 0) return;

    setIndicator({
      x: btnRect.left - navRect.left,
      scaleX: btnRect.width / navRect.width,
      visible: true,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    if (mode !== 'app') {
      setIndicatorReady(false);
      return;
    }

    measureIndicator();
  }, [mode, measureIndicator]);

  useEffect(() => {
    if (mode !== 'app' || indicatorReady) return;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setIndicatorReady(true);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [mode, indicatorReady]);

  useEffect(() => {
    if (mode !== 'app') return;

    const handleResize = () => measureIndicator();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && tabsNavRef.current) {
      observer = new ResizeObserver(handleResize);
      observer.observe(tabsNavRef.current);
      Object.values(tabButtonRefs.current).forEach((btn) => {
        if (btn) observer?.observe(btn);
      });
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureIndicator();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [mode, measureIndicator]);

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

  useEffect(() => {
    if (!gameOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setGameOpen(false);
        gameTriggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [gameOpen]);

  useEffect(() => {
    if (!notifOpen && !settingsOpen) return;
    function handlePopoverEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (settingsOpen) {
          setSettingsOpen(false);
          settingsTriggerRef.current?.focus();
        } else if (notifOpen) {
          setNotifOpen(false);
          notifTriggerRef.current?.focus();
        }
      }
    }
    document.addEventListener('keydown', handlePopoverEscape);
    return () => document.removeEventListener('keydown', handlePopoverEscape);
  }, [notifOpen, settingsOpen]);

  const openGameMenuAndFocus = (targetIndex: number) => {
    setGameOpen(true);
    setNotifOpen(false);
    setSettingsOpen(false);
    requestAnimationFrame(() => {
      gameOptionRefs.current[targetIndex]?.focus();
    });
  };

  const selectGameAndClose = (code: GameCode, restoreFocus = false) => {
    onSelectGame?.(code);
    setGameOpen(false);
    if (restoreFocus) {
      gameTriggerRef.current?.focus();
    }
  };

  if (mode !== 'app') {
    return (
      <header className="h-[60px] w-full border-b border-[#1A2938] bg-[#0B121A]/95 backdrop-blur-sm px-3.5 sm:px-6 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="rounded-[2px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B121A]"
        >
          <BrandLogo size="md" />
        </button>

        {mode === 'auth-register' ? (
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[12px] text-[#9EB0C2]">Já tem conta?</span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[44px] sm:min-h-0 px-4 py-1.5 border border-[#2A3E52] bg-[#121D29] hover:bg-[#192838] hover:border-[#3A536D] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-white transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B121A] cursor-pointer"
            >
              ENTRAR
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[12px] text-[#9EB0C2]">Não tem conta?</span>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="btn-corner-accent min-h-[44px] sm:min-h-0 px-4 py-1.5 border border-[#2A3E52] bg-[#121D29] hover:bg-[#192838] hover:border-[#3A536D] text-[12px] font-display font-bold tracking-[0.06em] uppercase text-white transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B121A] cursor-pointer"
            >
              CRIAR CONTA
            </button>
          </div>
        )}
      </header>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length + invites.length;
  const appTabs: { id: 'lobby' | 'buscar' | 'perfil'; label: string; shortLabel: string }[] = [
    { id: 'lobby', label: 'LOBBY & BUSCA', shortLabel: 'LOBBY' },
    { id: 'buscar', label: 'BUSCAR PARCEIROS', shortLabel: 'PARCEIROS' },
    { id: 'perfil', label: 'MEU PERFIL', shortLabel: 'PERFIL' },
  ];

  return (
    <>
    <header
      ref={navRef}
      className="h-[60px] w-full border-b border-[#1D2D3D] bg-[#0B131C]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-2 relative z-40"
    >
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('lobby')}
          className="rounded-[2px] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B131C]"
        >
          <BrandLogo size="md" hideWordmarkOnMobile />
        </button>

        <div className="hidden sm:block h-6 w-px bg-[#1E3144] shrink-0" />

        <div ref={gameContainerRef} className="relative">
          <button
            ref={gameTriggerRef}
            type="button"
            data-testid="game-selector-trigger"
            aria-haspopup="listbox"
            aria-expanded={gameOpen}
            aria-controls="game-selector-listbox"
            aria-label="Selecionar jogo"
            onClick={() => {
              setNotifOpen(false);
              setSettingsOpen(false);
              setGameOpen((v) => !v);
            }}
            onKeyDown={(e) => {
              const selectedIdx = Math.max(
                0,
                GAME_OPTIONS.findIndex((g) => g.code === selectedGame)
              );
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                openGameMenuAndFocus(
                  gameOpen ? (selectedIdx + 1) % GAME_OPTIONS.length : selectedIdx
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                openGameMenuAndFocus(
                  gameOpen
                    ? (selectedIdx - 1 + GAME_OPTIONS.length) % GAME_OPTIONS.length
                    : GAME_OPTIONS.length - 1
                );
              } else if (e.key === 'Escape' && gameOpen) {
                e.preventDefault();
                setGameOpen(false);
              }
            }}
            style={{
              borderLeftColor: 'var(--th-game-accent)',
            }}
            className={`h-10 sm:h-9 px-2 sm:pl-2.5 sm:pr-3 rounded-[2px] bg-[#131F2C] border-2 border-[#223549] border-l-[3px] hover:bg-[#182737] hover:border-[#324D68] flex items-center gap-2 sm:gap-2.5 text-[12px] font-display font-semibold tracking-[0.06em] text-[#E6EEF6] th-game-accent-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B131C] cursor-pointer ${
              gameOpen ? 'border-[#35506B] bg-[#172636]' : ''
            }`}
          >
            <GameMark code={selectedGame} />
            <span className="sm:hidden">{selectedGame === 'LOL' ? 'LoL' : selectedGame}</span>
            <span className="hidden sm:inline">{selectedGame === 'LOL' ? 'League of Legends' : selectedGame}</span>
            <ChevronDown
              aria-hidden="true"
              className={`w-3.5 h-3.5 text-[#889CB0] transition-transform duration-150 ease-out ${
                gameOpen ? 'rotate-180 text-white' : ''
              }`}
            />
          </button>

          <div
            id="game-selector-listbox"
            role="listbox"
            aria-label="Selecionar jogo"
            aria-hidden={!gameOpen}
            data-testid="game-selector-menu"
            data-open={gameOpen ? 'true' : 'false'}
            className="th-game-menu absolute left-0 top-11 w-[min(14rem,calc(100vw-1.5rem))] sm:w-56 rounded-none bg-[#0E1722] border-2 border-[#263C52] shadow-[0_14px_32px_rgba(3,8,14,0.68)] py-1 z-50"
          >
            {GAME_OPTIONS.map((g, idx) => {
              const isSelected = selectedGame === g.code;
              const accent = GAME_ACCENTS[g.code];
              return (
                <button
                  key={g.code}
                  ref={(el) => {
                    gameOptionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={gameOpen ? 0 : -1}
                  onClick={() => selectGameAndClose(g.code, false)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      gameOptionRefs.current[(idx + 1) % GAME_OPTIONS.length]?.focus();
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      gameOptionRefs.current[(idx - 1 + GAME_OPTIONS.length) % GAME_OPTIONS.length]?.focus();
                    } else if (e.key === 'Home') {
                      e.preventDefault();
                      gameOptionRefs.current[0]?.focus();
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      gameOptionRefs.current[GAME_OPTIONS.length - 1]?.focus();
                    } else if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectGameAndClose(g.code, true);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setGameOpen(false);
                      gameTriggerRef.current?.focus();
                    } else if (e.key === 'Tab') {
                      setGameOpen(false);
                    }
                  }}
                  style={isSelected ? { backgroundColor: accent.softBg } : undefined}
                  className={`relative w-full min-h-[44px] lg:min-h-0 pl-3.5 pr-3 py-2 text-left text-[12px] flex items-center justify-between gap-2 transition-[color,background-color] duration-150 ease-out hover:bg-[#172636] focus-visible:outline-none focus-visible:bg-[#19293A] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4655] cursor-pointer ${
                    isSelected ? 'text-white font-semibold' : 'text-[#9AB0C4] hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: isSelected ? accent.hex : 'transparent' }}
                    className="absolute left-0 top-0 bottom-0 w-[2px] transition-[background-color] duration-150 ease-out"
                  />
                  <span className="flex items-center gap-2.5 min-w-0">
                    <GameMark code={g.code} />
                    <span className="truncate">{g.label}</span>
                  </span>
                  {isSelected && (
                    <Check
                      aria-hidden="true"
                      style={{ color: accent.hex }}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <nav ref={tabsNavRef} className="hidden lg:flex h-full items-center gap-1 relative">
        {appTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[tab.id] = el;
              }}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`h-full px-5 font-display font-bold text-[14px] tracking-[0.06em] uppercase transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-inset flex flex-col items-center justify-center relative cursor-pointer ${
                active ? 'nav-tab-active' : 'text-[#8FA3B7] hover:text-white hover:bg-[#13202E]/45'
              }`}
            >
              <span>{tab.label}</span>
              {active && tab.id === 'lobby' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF4655] shadow-[0_0_8px_#FF4655] absolute bottom-2" />
              )}
            </button>
          );
        })}

        <span
          aria-hidden="true"
          data-testid="nav-sliding-indicator"
          className={`nav-sliding-indicator${indicatorReady ? ' nav-sliding-indicator--ready' : ''}`}
          style={{
            opacity: indicator.visible ? 1 : 0,
            transform: `translate3d(${indicator.x}px, 0, 0) scaleX(${indicator.scaleX})`,
          }}
        />
      </nav>

      <div className="flex items-center gap-1 sm:gap-2 lg:gap-3.5 shrink-0">
        <span className="hidden xl:inline-block font-display font-bold text-[13px] tracking-[0.04em] text-[#2DD4A0]">
          {onlineCount} ONLINE
        </span>

        <div className="relative">
          <button
            ref={notifTriggerRef}
            type="button"
            data-testid="notifications-trigger"
            aria-label="Notificações e convites"
            aria-haspopup="dialog"
            aria-expanded={notifOpen}
            onClick={() => {
              setGameOpen(false);
              setSettingsOpen(false);
              setNotifOpen((v) => !v);
              if (!notifOpen && notifications.some((n) => !n.isRead)) {
                onReadNotifications?.();
              }
            }}
            className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 flex items-center justify-center p-2 rounded-none hover:bg-[#152230] text-[#B8C7D6] hover:text-white transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B131C] relative cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 lg:top-1.5 lg:right-1.5 w-2 h-2 rounded-full bg-[#2DD4A0]" />
            )}
          </button>

          <div
            data-testid="notifications-popover"
            data-open={notifOpen ? 'true' : 'false'}
            aria-hidden={!notifOpen}
            className="th-popover-top-right fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-11 w-[calc(100vw-1.5rem)] sm:w-84 max-w-[340px] rounded-none bg-[#0E1722] border-2 border-[#263C52] shadow-[0_16px_36px_rgba(3,8,14,0.72)] p-3 z-50"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1D2E40]">
              <span className="font-display font-bold text-[13px] uppercase tracking-[0.06em] text-white">
                Convites e Notificações
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-none bg-[#182838] text-[#8DA3B8]">
                Tempo Real
              </span>
            </div>

            {invites.length > 0 && (
              <div className="space-y-2 mb-2.5">
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="text-[12px] bg-[#142434] border border-[#2DD4A0]/40 rounded-none p-2.5"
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
                        tabIndex={notifOpen ? 0 : -1}
                        onClick={() => onAcceptInvite?.(inv.id)}
                        className="flex-1 h-7 rounded-none bg-[#2DD4A0] hover:bg-[#3CE2AE] text-[#0A1017] font-bold text-[11px] inline-flex items-center justify-center gap-1 transition-[background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Aceitar
                      </button>
                      <button
                        type="button"
                        tabIndex={notifOpen ? 0 : -1}
                        onClick={() => onDeclineInvite?.(inv.id)}
                        className="flex-1 h-7 rounded-none bg-[#1A2A3B] hover:bg-[#22374D] border border-[#32485E] text-[#C8D5E3] text-[11px] inline-flex items-center justify-center gap-1 transition-[background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Recusar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 max-h-60 overflow-y-auto custom-scroll">
              {notifications.length === 0 && invites.length === 0 ? (
                <EmptyState
                  testId="empty-notifications"
                  compact
                  dashed={false}
                  icon={<Bell className="w-3.5 h-3.5" />}
                  title="Tudo tranquilo por aqui."
                  description="Nenhuma notificação nova."
                />
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="text-[12px] text-[#D7E2EC] bg-[#152231] border border-[#213447] rounded-none px-2.5 py-2"
                  >
                    {n.message}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {user && (() => {
          const gp = resolveGameProfile(user, selectedGame);
          return (
          <>
          <button
            type="button"
            onClick={() => onNavigate('perfil')}
            aria-label={`Abrir perfil de ${user.displayName}`}
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center relative rounded-none hover:bg-[#152230] cursor-pointer"
          >
            <TacticalImage
              src={
                user.discordAvatarUrl ||
                getVisualAssetForGame(selectedGame, gp.avatarItem || user.avatarAgent, gp.roleName, 'icon')
              }
              fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
              alt={user.displayName}
              width={32}
              height={32}
              className="w-8 h-8 aspect-square rounded-[3px] object-cover border-2 border-[#2E465E] bg-[#0D1620] shrink-0"
            />
            <span
              aria-hidden="true"
              className={`absolute bottom-1.5 right-1.5 w-2.5 h-2.5 rounded-full border border-[#0B131C] ${
                user.availabilityStatus ? 'bg-[#2DD4A0]' : 'bg-[#64748B]'
              }`}
            />
          </button>

          <div className="hidden md:flex h-10 px-2.5 rounded-[4px] bg-[#101A24] border border-[#223447] hover:border-[#2E465E] transition-[border-color,background-color] duration-150 ease-out items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('perfil')}
              className="flex items-center gap-2.5 text-left rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#101A24] cursor-pointer"
            >
              <TacticalImage
                src={
                  user.discordAvatarUrl ||
                  getVisualAssetForGame(selectedGame, gp.avatarItem || user.avatarAgent, gp.roleName, 'icon')
                }
                fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
                alt={user.displayName}
                width={28}
                height={28}
                className="w-7 h-7 aspect-square rounded-[3px] object-cover border border-[#2E465E] bg-[#0D1620] shrink-0"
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
              className={`ml-1 px-2 py-0.5 rounded-[3px] text-[10px] font-bold tracking-[0.05em] uppercase border transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#101A24] cursor-pointer ${
                user.availabilityStatus
                  ? 'bg-[#2DD4A0]/12 border-[#2DD4A0]/45 text-[#2DD4A0] hover:bg-[#2DD4A0]/20'
                  : 'bg-[#64748B]/15 border-[#64748B]/40 text-[#94A3B8] hover:border-[#7B8EA8]'
              }`}
            >
              {user.availabilityStatus ? 'ONLINE' : 'AUSENTE'}
            </button>
          </div>
          </>
          );
        })()}

        <div className="relative">
          <button
            ref={settingsTriggerRef}
            type="button"
            data-testid="settings-trigger"
            aria-label="Configurações e moderação"
            aria-haspopup="menu"
            aria-expanded={settingsOpen}
            onClick={() => {
              setGameOpen(false);
              setNotifOpen(false);
              setSettingsOpen((v) => !v);
            }}
            className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 flex items-center justify-center p-2 rounded-none hover:bg-[#152230] text-[#9EB2C5] hover:text-white transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B131C] cursor-pointer"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          <div
            role="menu"
            data-testid="settings-popover"
            data-open={settingsOpen ? 'true' : 'false'}
            aria-hidden={!settingsOpen}
            className="th-popover-top-right fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-11 w-[min(16rem,calc(100vw-1.5rem))] sm:w-64 rounded-none bg-[#0E1722] border-2 border-[#263C52] shadow-[0_16px_36px_rgba(3,8,14,0.72)] py-1.5 z-50"
          >
            <button
              type="button"
              role="menuitem"
              tabIndex={settingsOpen ? 0 : -1}
              onClick={() => {
                setSettingsOpen(false);
                onOpenEditProfile?.();
              }}
              className="w-full min-h-[44px] lg:min-h-0 px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] hover:text-white flex items-center gap-2.5 transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:bg-[#19293A] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4655] cursor-pointer"
            >
              <UserCog className="w-4 h-4 text-[#2DD4A0]" />
              <span>Editar perfil e privacidade</span>
            </button>
            <button
              type="button"
              role="menuitem"
              tabIndex={settingsOpen ? 0 : -1}
              onClick={() => {
                setSettingsOpen(false);
                onOpenRegisterMatch?.();
              }}
              className="w-full min-h-[44px] lg:min-h-0 px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] hover:text-white flex items-center gap-2.5 transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:bg-[#19293A] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4655] cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#60A5FA]" />
              <span>Registrar partida</span>
            </button>
            <button
              type="button"
              role="menuitem"
              tabIndex={settingsOpen ? 0 : -1}
              onClick={() => {
                setSettingsOpen(false);
                onOpenModeration?.();
              }}
              className="w-full min-h-[44px] lg:min-h-0 px-3.5 py-2 text-left text-[12px] text-[#D7E3EE] hover:bg-[#182736] hover:text-white flex items-center gap-2.5 transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:bg-[#19293A] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4655] cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-[#FBBF24]" />
              <span>Denúncias e Moderação</span>
            </button>
            <div className="my-1 border-t border-[#1D2E40]" />
            <button
              type="button"
              role="menuitem"
              tabIndex={settingsOpen ? 0 : -1}
              onClick={() => {
                setSettingsOpen(false);
                onLogout?.();
              }}
              className="w-full min-h-[44px] lg:min-h-0 px-3.5 py-2 text-left text-[12px] text-[#FF6B77] hover:bg-[#1E222B] flex items-center gap-2.5 transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:bg-[#231922] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF4655] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </div>
    </header>

    <nav
      aria-label="Navegação principal móvel"
      data-testid="mobile-bottom-nav"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-[#0B131C]/96 backdrop-blur-md border-t-2 border-[#1D2D3D] grid grid-cols-3"
    >
      {appTabs.map((tab) => {
        const active = activeTab === tab.id;
        const Icon = tab.id === 'lobby' ? Shield : tab.id === 'buscar' ? Users : User;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={`th-press relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] font-display font-bold text-[10px] tracking-[0.06em] uppercase cursor-pointer ${
              active
                ? 'text-white bg-gradient-to-b from-[#FF4655]/14 to-transparent'
                : 'text-[#8FA3B7] hover:text-white'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2px] bg-[#FF4655]"
              />
            )}
            <Icon className={`w-[18px] h-[18px] ${active ? 'text-[#FF4655]' : ''}`} />
            <span>{tab.shortLabel}</span>
          </button>
        );
      })}
    </nav>
    </>
  );
};
