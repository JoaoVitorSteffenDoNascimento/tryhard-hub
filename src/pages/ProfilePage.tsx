import React, { useEffect, useState } from 'react';
import { Star, CheckCircle2, RefreshCw, Pencil } from 'lucide-react';
import { RankBadge } from '../components/RankBadge';
import { SavedGroupsCard } from '../components/SavedGroupsCard';
import { api } from '../services/api';
import { AGENT_OPTIONS, RANKS_BY_GAME } from '../constants/gameOptions';
import type {
  AvailabilityNotification,
  FixedGroup,
  MatchRecord,
  PartnerReviewItem,
  UserProfile,
} from '../types';

interface ProfilePageProps {
  user: UserProfile;
  matches: MatchRecord[];
  groups: FixedGroup[];
  notifications: AvailabilityNotification[];
  onEditProfile: () => void;
  onOpenVerifyRiot: () => void;
  onSaveManualStats: (payload: Partial<UserProfile>) => Promise<void>;
  onSyncTracker: () => Promise<{ synced: boolean; message: string; source: string }>;
  onSelectMatch: (match: MatchRecord) => void;
  onOpenLobby: (groupId: number) => void;
  onInviteToGroup: (groupId: number) => void;
  onCreateGroup: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  matches,
  groups,
  notifications,
  onEditProfile,
  onOpenVerifyRiot,
  onSaveManualStats,
  onSyncTracker,
  onSelectMatch,
  onOpenLobby,
  onInviteToGroup,
  onCreateGroup,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncError, setSyncError] = useState('');

  const [editingStats, setEditingStats] = useState(false);
  const [savingStats, setSavingStats] = useState(false);
  const [reviews, setReviews] = useState<PartnerReviewItem[]>([]);
  const [draftRank, setDraftRank] = useState(user.rankTier);
  const [draftAgent, setDraftAgent] = useState(user.avatarAgent || 'omen');
  const [draftKd, setDraftKd] = useState(String(user.kdRatio || 0));
  const [draftWr, setDraftWr] = useState(String(user.winRate || 0));
  const [draftWins, setDraftWins] = useState(String(user.wins || 0));
  const [draftLosses, setDraftLosses] = useState(String(user.losses || 0));
  const [draftAdr, setDraftAdr] = useState(String(user.adr || 0));
  const [draftHs, setDraftHs] = useState(String(user.hsPct || 0));

  useEffect(() => {
    setDraftRank(user.rankTier);
    setDraftAgent(user.avatarAgent || 'omen');
    setDraftKd(String(user.kdRatio || 0));
    setDraftWr(String(user.winRate || 0));
    setDraftWins(String(user.wins || 0));
    setDraftLosses(String(user.losses || 0));
    setDraftAdr(String(user.adr || 0));
    setDraftHs(String(user.hsPct || 0));
  }, [user]);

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
      await onSaveManualStats({
        rankTier: draftRank,
        avatarAgent: draftAgent,
        kdRatio: Number(draftKd) || 0,
        winRate: Number(draftWr) || 0,
        wins: Number(draftWins) || 0,
        losses: Number(draftLosses) || 0,
        adr: Number(draftAdr) || 0,
        hsPct: Number(draftHs) || 0,
      });
      setEditingStats(false);
      setSyncMessage('Dados salvos! Exibidos como Não verificado até sincronizar com conta Riot verificada.');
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
      const outcome = await onSyncTracker();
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
        setSyncError(res.error || 'Discord OAuth2 não configurado neste ambiente.');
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

  return (
    <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-5">
      <h1 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white mb-4">
        MEU PERFIL &nbsp;•&nbsp; {user.displayName.toUpperCase()}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-[295px_1fr_305px] gap-4 items-start">
        <aside className="hud-panel rounded-[6px] p-4">
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#1C2D3F]">
            <div className="w-[68px] h-[68px] rounded-[4px] border-2 border-[#3E5872] bg-[#0B121A] overflow-hidden shrink-0">
              <img
                src={
                  user.discordAvatarUrl ||
                  `/assets/agents/icon-${user.avatarAgent || 'omen'}.png`
                }
                alt={user.displayName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[18px] font-bold text-white leading-tight truncate">
                {user.displayName}
              </div>
              <div className="text-[12px] text-[#B8C7D6] mt-0.5">
                <RankBadge rankTier={user.rankTier} size="xs" />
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
                <dt className="text-[#8196AA]">Jogos (F03):</dt>
                <dd className="text-[#E6EEF6]">
                  {(user.games && user.games.length > 0 ? user.games : [user.game]).join(', ')}
                </dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Objetivo:</dt>
                <dd className="text-[#E6EEF6]">{user.objective}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Modo (F02):</dt>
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
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenVerifyRiot}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      Verificar
                    </button>
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2 items-center">
                <dt className="text-[#8196AA]">Discord:</dt>
                <dd className="text-white flex items-center justify-between gap-2">
                  <span className="truncate">{user.discordHandle || 'Não vinculado'}</span>
                  {!user.discordConnected && (
                    <button
                      type="button"
                      onClick={handleLinkDiscord}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#5865F2] hover:bg-[#6673F5] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      Conectar
                    </button>
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Origem:</dt>
                <dd className="text-[#C8D5E3]">{user.trackerSource}</dd>
              </div>
              <div className="grid grid-cols-[88px_1fr] gap-2">
                <dt className="text-[#8196AA]">Atualizado:</dt>
                <dd className="text-[#9EB2C5]">
                  {new Date(user.trackerSyncedAt).toLocaleString('pt-BR')}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={onEditProfile}
            className="w-full h-9 rounded-[3px] bg-[#131F2C] hover:bg-[#1B2C3E] border border-[#2D4257] font-display font-bold text-[12px] tracking-[0.05em] uppercase text-[#E4ECF4] transition cursor-pointer"
          >
            EDITAR PERFIL & PREFERÊNCIAS
          </button>
        </aside>

        <section className="hud-panel rounded-[6px] p-4">
          <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-[16px] tracking-[0.04em] uppercase text-white leading-tight">
                  ESTATÍSTICAS DO TRACKER.GG ({user.game})
                </h2>
                {user.statsVerified ? (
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
                Fonte ativa: {user.trackerSource} • Atualizado em{' '}
                {new Date(user.trackerSyncedAt).toLocaleString('pt-BR')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEditingStats((v) => !v)}
              className="h-8 px-3 rounded-[3px] bg-[#131F2C] hover:bg-[#1B2C3E] border border-[#2D4257] text-[11px] font-display font-bold uppercase tracking-[0.04em] text-[#E4ECF4] inline-flex items-center gap-1.5 cursor-pointer"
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
                <strong>Não verificado</strong> até você verificar sua conta Riot e sincronizar.
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Ranking / Elo
                  </label>
                  <select
                    value={draftRank}
                    onChange={(e) => setDraftRank(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {(RANKS_BY_GAME[user.game] || RANKS_BY_GAME.VALORANT).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Agente Principal
                  </label>
                  <select
                    value={draftAgent}
                    onChange={(e) => setDraftAgent(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {AGENT_OPTIONS.map((ag) => (
                      <option key={ag.slug} value={ag.slug}>
                        {ag.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    K/D Ratio
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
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
                    Vitórias (V)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99999"
                    value={draftWins}
                    onChange={(e) => setDraftWins(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Derrotas (D)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99999"
                    value={draftLosses}
                    onChange={(e) => setDraftLosses(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    ADR (Dano médio)
                  </label>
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
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    HS %
                  </label>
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
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingStats(false)}
                  className="px-3.5 h-8 rounded bg-[#131F2C] border border-[#2B4055] text-[#C8D5E3] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingStats}
                  className="px-4 h-8 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer disabled:opacity-60"
                >
                  {savingStats ? 'SALVANDO...' : 'SALVAR ESTATÍSTICAS'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
            <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center">
              <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                K/D RATIO
              </div>
              <div className="font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums">
                {user.kdRatio.toFixed(2)}
              </div>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded-[3px] border text-[10px] font-semibold ${
                  user.statsVerified
                    ? 'bg-[#2DD4A0]/15 border-[#2DD4A0]/40 text-[#2DD4A0]'
                    : user.kdRatio > 0 || user.winRate > 0 || user.adr > 0 || user.hsPct > 0
                      ? 'bg-[#FBBF24]/15 border-[#FBBF24]/35 text-[#FCD34D]'
                      : 'bg-[#182635] border-[#2B3E52] text-[#9EB2C5]'
                }`}
              >
                {user.statsVerified
                  ? 'Verificado'
                  : user.kdRatio > 0 || user.winRate > 0 || user.adr > 0 || user.hsPct > 0
                    ? 'Não verificado (manual)'
                    : 'Aguardando dados'}
              </span>
            </div>

            <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center">
              <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                WIN RATE
              </div>
              <div className="font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums">
                {user.winRate.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-[#8DA2B6]">
                {user.wins}V / {user.losses}D
              </div>
            </div>

            <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center">
              <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                ADR
              </div>
              <div className="font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums">
                {user.adr.toFixed(1)}
              </div>
              <div className="mt-1 text-[11px] text-[#8DA2B6]">Dano médio</div>
            </div>

            <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 text-center">
              <div className="font-display font-semibold text-[11px] tracking-[0.05em] uppercase text-[#93A7BA]">
                HS %
              </div>
              <div className="font-display font-bold text-[26px] text-white leading-tight mt-0.5 tabular-nums">
                {user.hsPct.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-[#8DA2B6]">Headshots</div>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              AGENTES MAIS JOGADOS
            </h3>
            {user.topAgents.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-4 text-[12px] text-[#8DA2B6]">
                Nenhum agente sincronizado ainda. Vincule seu Riot ID e clique em{' '}
                <strong>FORÇAR ATUALIZAÇÃO TRACKER.GG</strong> abaixo.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {user.topAgents.slice(0, 3).map((agent) => (
                  <div
                    key={agent.slug}
                    className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3"
                  >
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#1E2F41]">
                      <img
                        src={`/assets/agents/icon-${agent.slug}.png`}
                        alt={agent.name}
                        className="w-9 h-9 rounded-[4px] object-cover border border-[#344B61] bg-[#0B121A]"
                      />
                      <div className="leading-tight">
                        <div className="text-[13px] font-semibold text-white capitalize">
                          {agent.name}
                        </div>
                        <div className="text-[11px] text-[#8EA3B7]">{agent.matches} partidas</div>
                      </div>
                    </div>
                    <div className="pt-2 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#8A9FB4]">Win Rate</span>
                        <span className="font-semibold text-white">{agent.winRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8A9FB4]">K/D</span>
                        <span className="font-semibold text-white">{Number(agent.kd).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              HISTÓRICO DE PARTIDAS RECENTES
            </h3>
            {matches.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-4 text-[12px] text-[#8DA2B6]">
                Nenhuma partida registrada ainda. Sincronize seu Tracker.gg ou registre uma partida na engrenagem superior.
              </div>
            ) : (
              <div className="space-y-2">
                {matches.slice(0, 5).map((m) => {
                  const isWin = m.result === 'VITÓRIA';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMatch(m)}
                      title="Clique para avaliar parceiros desta partida (F05)"
                      className={`w-full rounded-[3px] px-3 py-2 border-l-[3px] flex items-center justify-between transition cursor-pointer text-left ${
                        isWin
                          ? 'bg-[#12312C]/80 hover:bg-[#163D36] border-l-[#2DD4A0] border border-[#214D44]'
                          : 'bg-[#361A20]/80 hover:bg-[#432028] border-l-[#FF4655] border border-[#592A33]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={`/assets/agents/icon-${m.agent.toLowerCase()}.png`}
                          alt={m.agent}
                          className="w-7 h-7 rounded-[3px] object-cover border border-white/15 bg-[#0B121A]"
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
                        {m.rrDelta >= 0 ? `+${m.rrDelta} RR` : `${m.rrDelta} RR`}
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
            className="mt-3.5 w-full h-9 rounded-[3px] bg-[#131F2C] hover:bg-[#1B2C3E] border border-[#2D4257] font-display font-bold text-[12px] tracking-[0.06em] uppercase text-[#E4ECF4] inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'SINCRONIZANDO...' : 'FORÇAR ATUALIZAÇÃO TRACKER.GG'}</span>
          </button>

          {syncMessage && (
            <p className="mt-2 text-center text-[11px] text-[#2DD4A0]">{syncMessage}</p>
          )}
          {syncError && (
            <p className="mt-2 text-center text-[11px] text-[#FBBF24]">{syncError}</p>
          )}

          <div className="mt-4 pt-4 border-t border-[#1C2D3F]">
            <h3 className="font-display font-bold text-[13px] tracking-[0.04em] uppercase text-[#DCE5EE] mb-2">
              AVALIAÇÕES RECEBIDAS (F05)
            </h3>
            {reviews.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3.5 text-[12px] text-[#8DA2B6]">
                Você ainda não recebeu avaliações individuais. Ao jogar em grupo e registrar partidas (F07), seus colegas poderão avaliar sua comunicação e respeito.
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
