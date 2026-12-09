import React, { useState } from 'react';
import { X, ShieldCheck, Download, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import type { GameCode, GameProfileData, UserProfile } from '../types';
import {
  GAME_META,
  getHighlightOptionsForGame,
  OBJECTIVES,
  PLAY_FREQUENCIES,
  RANKS_BY_GAME,
  resolveGameProfile,
  ROLES_BY_GAME,
  SCHEDULES,
} from '../constants/gameOptions';
import { api } from '../services/api';

interface EditProfileModalProps {
  user: UserProfile;
  selectedGame?: GameCode;
  onClose: () => void;
  onSave: (
    payload: Partial<UserProfile> & {
      manualStats?: boolean;
      gameProfile?: Partial<GameProfileData> & { game: GameCode; manualStats?: boolean };
    }
  ) => Promise<void>;
  onAccountDeleted: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  user,
  selectedGame,
  onClose,
  onSave,
  onAccountDeleted,
}) => {
  const initialGame = selectedGame || user.game || 'VALORANT';
  const initialGp = resolveGameProfile(user, initialGame);

  const [displayName, setDisplayName] = useState(user.displayName);
  const [riotId, setRiotId] = useState(user.riotId || '');
  const [steamId, setSteamId] = useState(user.steamId || '');
  const [discordHandle, setDiscordHandle] = useState(user.discordHandle || '');
  const [game, setGame] = useState<GameCode>(initialGame);
  const [games, setGames] = useState<GameCode[]>(
    user.games && user.games.length > 0 ? user.games : [initialGame]
  );
  const [rankTier, setRankTier] = useState(initialGp.rankTier);
  const [roleName, setRoleName] = useState(initialGp.roleName || 'Flex');
  const [objective, setObjective] = useState(user.objective);
  const [schedule, setSchedule] = useState(user.schedule);
  const [playFrequency, setPlayFrequency] = useState(user.playFrequency || '3 a 5x por semana');
  const [partyMode, setPartyMode] = useState<'solo' | 'duo' | 'grupo'>(user.partyMode || 'grupo');
  const [commDiscord, setCommDiscord] = useState(user.commDiscord);
  const [commMic, setCommMic] = useState(user.commMic);
  const [styleCalm, setStyleCalm] = useState(user.styleCalm);
  const [styleNoToxic, setStyleNoToxic] = useState(user.styleNoToxic);
  const [styleFocused, setStyleFocused] = useState(user.styleFocused);
  const [privacyShowDiscord, setPrivacyShowDiscord] = useState(user.privacyShowDiscord);
  const [kdRatio, setKdRatio] = useState(String((initialGame === 'LOL' ? initialGp.kda ?? initialGp.kdRatio : initialGp.kdRatio) || 0));
  const [winRate, setWinRate] = useState(String(initialGp.winRate || 0));
  const [adr, setAdr] = useState(String(initialGp.adr || 0));
  const [hsPct, setHsPct] = useState(String(initialGp.hsPct || 0));
  const [rating, setRating] = useState(String(initialGp.rating || 0));
  const [csPerMin, setCsPerMin] = useState(String(initialGp.csPerMin || 0));
  const [kpPct, setKpPct] = useState(String(initialGp.kpPct || 0));
  const [avatarItem, setAvatarItem] = useState(
    initialGp.avatarItem || getHighlightOptionsForGame(initialGame)[0].slug
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rankList = RANKS_BY_GAME[game] || RANKS_BY_GAME.VALORANT;
  const roleList = ROLES_BY_GAME[game] || ROLES_BY_GAME.VALORANT;
  const highlightList = getHighlightOptionsForGame(game);
  const meta = GAME_META[game];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextKd = Number(kdRatio) || 0;
      const nextWr = Number(winRate) || 0;
      const nextAdr = Number(adr) || 0;
      const nextHs = Number(hsPct) || 0;
      const nextRating = Number(rating) || 0;
      const nextCsMin = Number(csPerMin) || 0;
      const nextKp = Number(kpPct) || 0;
      const prevGp = resolveGameProfile(user, game);
      const statsChanged =
        rankTier !== prevGp.rankTier ||
        nextKd !== ((game === 'LOL' ? prevGp.kda ?? prevGp.kdRatio : prevGp.kdRatio) || 0) ||
        nextWr !== (prevGp.winRate || 0) ||
        nextAdr !== (prevGp.adr || 0) ||
        nextHs !== (prevGp.hsPct || 0) ||
        nextRating !== (prevGp.rating || 0) ||
        nextCsMin !== (prevGp.csPerMin || 0) ||
        nextKp !== (prevGp.kpPct || 0);

      await onSave({
        displayName,
        riotId,
        steamId,
        discordHandle,
        game,
        games: games.includes(game) ? games : [game, ...games],
        rankTier,
        roleName,
        objective,
        schedule,
        playFrequency,
        partyMode,
        commDiscord,
        commMic,
        styleCalm,
        styleNoToxic,
        styleFocused,
        privacyShowDiscord,
        gameProfile: {
          game,
          rankTier,
          roleName,
          avatarItem,
          kdRatio: nextKd,
          winRate: nextWr,
          adr: nextAdr,
          hsPct: nextHs,
          rating: nextRating,
          kda: nextKd,
          csPerMin: nextCsMin,
          kpPct: nextKp,
          topIcons: [avatarItem],
          ...(statsChanged ? { manualStats: true } : {}),
        },
        ...(statsChanged && game === user.game
          ? {
              kdRatio: nextKd,
              winRate: nextWr,
              adr: nextAdr,
              hsPct: nextHs,
              manualStats: true,
            }
          : {}),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleExportLgpd() {
    const data = await api.exportProfile();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tryhard-hub-meus-dados-${user.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteLgpd() {
    setSaving(true);
    try {
      await api.deleteAccount();
      onAccountDeleted();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal
        onClose={onClose}
        maxWidthClass="max-w-[600px]"
        testId="edit-profile-modal"
        ariaLabel="Editar perfil e privacidade"
      >
        {({ requestClose }) => (
          <>
            <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
              <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
                Editar perfil e privacidade
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={requestClose}
                className="p-1 text-[#9FB2C5] hover:text-white transition-[color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[12px] max-h-[82vh] overflow-y-auto custom-scroll">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Nick / Exibição</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Jogo Principal</label>
              <select
                value={game}
                onChange={(e) => {
                  const next = e.target.value as GameCode;
                  setGame(next);
                  setGames((prev) => (prev.includes(next) ? prev : [...prev, next]));
                  const nextGp = resolveGameProfile(user, next);
                  setRankTier(
                    RANKS_BY_GAME[next].includes(nextGp.rankTier)
                      ? nextGp.rankTier
                      : RANKS_BY_GAME[next][0]
                  );
                  setRoleName(
                    ROLES_BY_GAME[next].includes(nextGp.roleName) ? nextGp.roleName : 'Flex'
                  );
                  setAvatarItem(
                    nextGp.avatarItem || getHighlightOptionsForGame(next)[0].slug
                  );
                  setKdRatio(String((next === 'LOL' ? nextGp.kda ?? nextGp.kdRatio : nextGp.kdRatio) || 0));
                  setWinRate(String(nextGp.winRate || 0));
                  setAdr(String(nextGp.adr || 0));
                  setHsPct(String(nextGp.hsPct || 0));
                  setRating(String(nextGp.rating || 0));
                  setCsPerMin(String(nextGp.csPerMin || 0));
                  setKpPct(String(nextGp.kpPct || 0));
                }}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="VALORANT">VALORANT</option>
                <option value="CS2">CS2</option>
                <option value="LOL">League of Legends</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#D7E3EE] bg-[#101A24] border border-[#223548] rounded px-3 py-2">
            <span className="text-[10px] uppercase text-[#8FA2B5] font-semibold">Jogos que você joga:</span>
            {(['VALORANT', 'CS2', 'LOL'] as GameCode[]).map((g) => (
              <label key={g} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={games.includes(g)}
                  onChange={() =>
                    setGames((prev) =>
                      prev.includes(g)
                        ? prev.length > 1 && g !== game
                          ? prev.filter((x) => x !== g)
                          : prev
                        : [...prev, g]
                    )
                  }
                  className="accent-[#FF4655]"
                />
                <span>{g}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Elo / Classificação</label>
              <select
                value={rankList.includes(rankTier) ? rankTier : rankList[0]}
                onChange={(e) => setRankTier(e.target.value)}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                {rankList.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                {game === 'CS2' ? 'Steam ID / Perfil' : 'Riot ID / Conta'}
              </label>
              {game === 'CS2' ? (
                <input
                  value={steamId}
                  onChange={(e) => setSteamId(e.target.value)}
                  placeholder="76561198... ou /id/nick"
                  className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              ) : (
                <input
                  value={riotId}
                  onChange={(e) => setRiotId(e.target.value)}
                  placeholder="Ex: Steffen#BR1"
                  className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              )}
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Discord</label>
              <input
                value={discordHandle}
                onChange={(e) => setDiscordHandle(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Objetivo</label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Função</label>
              <select
                value={roleList.includes(roleName) ? roleName : 'Flex'}
                onChange={(e) => setRoleName(e.target.value)}
                className="w-full h-9 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                {roleList.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Formato</label>
              <select
                value={partyMode}
                onChange={(e) => setPartyMode(e.target.value as 'solo' | 'duo' | 'grupo')}
                className="w-full h-9 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="grupo">Em Grupo</option>
                <option value="duo">Em Dupla</option>
                <option value="solo">Sozinho</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Frequência</label>
              <select
                value={playFrequency}
                onChange={(e) => setPlayFrequency(e.target.value)}
                className="w-full h-9 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                {PLAY_FREQUENCIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Horário Preferido</label>
            <select
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
            >
              {SCHEDULES.map((sc) => (
                <option key={sc} value={sc}>{sc}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-[#D7E3EE]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={commDiscord} onChange={(e) => setCommDiscord(e.target.checked)} className="accent-[#FF4655]" />
              Discord
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={commMic} onChange={(e) => setCommMic(e.target.checked)} className="accent-[#FF4655]" />
              Microfone Ativo
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={styleCalm} onChange={(e) => setStyleCalm(e.target.checked)} className="accent-[#FF4655]" />
              Calmo
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={styleNoToxic} onChange={(e) => setStyleNoToxic(e.target.checked)} className="accent-[#FF4655]" />
              Sem Toxicidade
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={styleFocused} onChange={(e) => setStyleFocused(e.target.checked)} className="accent-[#FF4655]" />
              Focado
            </label>
          </div>

          <div className="rounded bg-[#101A24] border border-[#24394E] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-display font-bold uppercase tracking-[0.04em] text-[#9EB2C5]">
                Estatísticas ({meta.shortName})
              </span>
              <span className="text-[10px] text-[#FCD34D]">
                Exibidas como Não verificado até sincronizar sua conta
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">{meta.itemLabel}</label>
                <select
                  value={avatarItem}
                  onChange={(e) => setAvatarItem(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                >
                  {highlightList.map((opt) => (
                    <option key={opt.slug} value={opt.slug}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">
                  {game === 'LOL' ? 'KDA' : 'K/D'}
                </label>
                <input type="number" step="0.01" min="0" max="30" value={kdRatio} onChange={(e) => setKdRatio(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
              </div>
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">Win Rate %</label>
                <input type="number" step="0.1" min="0" max="100" value={winRate} onChange={(e) => setWinRate(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
              </div>
              {game === 'LOL' ? (
                <>
                  <div>
                    <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">CS / min</label>
                    <input type="number" step="0.1" min="0" max="20" value={csPerMin} onChange={(e) => setCsPerMin(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">KP %</label>
                    <input type="number" step="0.1" min="0" max="100" value={kpPct} onChange={(e) => setKpPct(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">ADR</label>
                    <input type="number" step="0.1" min="0" max="500" value={adr} onChange={(e) => setAdr(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">
                      {game === 'CS2' ? 'Rating' : 'HS %'}
                    </label>
                    {game === 'CS2' ? (
                      <input type="number" step="0.01" min="0" max="10" value={rating} onChange={(e) => setRating(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
                    ) : (
                      <input type="number" step="0.1" min="0" max="100" value={hsPct} onChange={(e) => setHsPct(e.target.value)} className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white" />
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Privacidade e controle da conta */}
          <div className="rounded bg-[#111C28] border border-[#24394E] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#B7C8D8]">
                <ShieldCheck className="w-4 h-4 text-[#2DD4A0]" />
                <span>Mostrar meu Discord para jogadores compatíveis</span>
              </div>
              <input
                type="checkbox"
                checked={privacyShowDiscord}
                onChange={(e) => setPrivacyShowDiscord(e.target.checked)}
                className="accent-[#2DD4A0] w-4 h-4 cursor-pointer"
              />
            </div>

            <div className="pt-2 border-t border-[#1D2E40] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleExportLgpd}
                className="px-2.5 h-7 rounded bg-[#162433] border border-[#2B4055] text-[11px] text-[#B7C8D8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3 h-3" /> Baixar meus dados
              </button>

              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-2.5 h-7 rounded-none bg-[#FF4655]/15 hover:bg-[#FF4655]/25 border border-[#FF4655]/40 text-[11px] text-[#FF8C96] inline-flex items-center gap-1 transition-[background-color] duration-150 ease-out cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Excluir minha conta
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={requestClose}
              className="px-4 h-9 rounded-none bg-[#131F2C] hover:bg-[#192838] border-2 border-[#2B4055] text-[#C8D5E3] hover:text-white transition-[color,background-color] duration-150 ease-out cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] transition-[color,background-color] duration-150 ease-out cursor-pointer disabled:opacity-60"
            >
              {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
            </button>
          </div>
        </form>
          </>
        )}
      </Modal>

      {confirmDelete && (
        <ConfirmDialog
          testId="confirm-delete-account"
          title="Excluir conta permanentemente?"
          description="Sua conta, grupos criados e histórico na plataforma serão removidos de forma definitiva. Essa ação não pode ser desfeita."
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          loading={saving}
          onConfirm={handleDeleteLgpd}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
};
