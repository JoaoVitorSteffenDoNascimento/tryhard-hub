import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Star, Flag, UserPlus } from 'lucide-react';
import { Modal } from './Modal';
import { RankBadge } from './RankBadge';
import { TacticalImage } from './TacticalImage';
import { useToast } from './ToastProvider';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type { GameCode, MatchRecord, PartnerReviewItem, UserProfile } from '../types';
import { api } from '../services/api';

interface PlayerProfileModalProps {
  player: UserProfile;
  selectedGame?: GameCode;
  currentUserId: number;
  matches: MatchRecord[];
  alreadyInGroup: boolean;
  inviteSent?: boolean;
  onClose: () => void;
  onInvite: () => void;
  onUpdated: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  selectedGame = 'VALORANT',
  currentUserId,
  matches,
  alreadyInGroup,
  inviteSent = false,
  onClose,
  onInvite,
  onUpdated,
}) => {
  const [tab, setTab] = useState<'perfil' | 'avaliar' | 'denunciar'>('perfil');
  const [copiedField, setCopiedField] = useState<'riot' | 'discord' | null>(null);

  const [selectedMatchId, setSelectedMatchId] = useState<number>(matches[0]?.id || 0);
  const [rating, setRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<string[]>(['Bom Comunicador']);
  const [comment, setComment] = useState('');

  const [reason, setReason] = useState('Comportamento Tóxico em Call');
  const [description, setDescription] = useState('');

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviews, setReviews] = useState<PartnerReviewItem[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .getUserReviews(player.id)
      .then((res) => setReviews(res.reviews))
      .catch(() => setReviews([]));
  }, [player.id]);

  const isSelf = player.id === currentUserId;
  const gp = resolveGameProfile(player, selectedGame);
  const kdVal = gp.kdRatio ?? player.kdRatio ?? 0;
  const wrVal = gp.winRate ?? player.winRate ?? 0;
  const adrVal = gp.adr ?? player.adr ?? 0;
  const kdaVal = gp.kda ?? kdVal;
  const csMinVal = gp.csPerMin ?? 0;
  const statsVerified = gp.statsVerified ?? player.statsVerified;

  function copyText(text: string, field: 'riot' | 'discord') {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    showToast('Contato copiado para a área de transferência', 'success');
    setTimeout(() => setCopiedField(null), 1500);
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMatchId) {
      setError('Registre uma partida antes de avaliar um parceiro.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await api.submitReview({
        matchId: selectedMatchId,
        targetUserId: player.id,
        rating,
        tags: reviewTags,
        comment,
      });
      setFeedback('Avaliação registrada e reputação recalculada!');
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar avaliação');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createReport({
        targetUserId: player.id,
        reason,
        description,
      });
      setFeedback('Denúncia enviada para moderação (prazo de atendimento: 48h).');
      setDescription('');
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar denúncia');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[560px]"
      testId="player-profile-modal"
      ariaLabel={`Perfil de ${player.displayName}`}
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-4 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <div className="flex items-center gap-3">
            <TacticalImage
              src={
                player.discordAvatarUrl ||
                getVisualAssetForGame(selectedGame, gp.avatarItem || player.avatarAgent, gp.roleName, 'icon')
              }
              fallbackSrc={getVisualAssetForGame(selectedGame, undefined, gp.roleName, 'icon')}
              alt={player.displayName}
              width={44}
              height={44}
              className="w-11 h-11 aspect-square rounded-[4px] object-cover border border-[#3B5570] bg-[#0B121A] shrink-0"
            />
            <div>
              <div className="text-[16px] font-bold text-white">{player.displayName}</div>
              <div className="text-[12px] text-[#A2B6C9] flex items-center gap-2">
                <RankBadge rankTier={gp.rankTier || player.rankTier} game={selectedGame} size="xs" />
                {!isSelf && (
                  <span className="text-[#2DD4A0] font-semibold">
                    • {player.compatibility ?? 85}% compatível
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Fechar"
            onClick={requestClose}
            className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 flex items-center justify-center p-1.5 rounded-none hover:bg-[#182838] text-[#9FB2C5] hover:text-white transition-[color,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-2 border-b border-[#1A2B3C]">
          <button
            type="button"
            onClick={() => {
              setTab('perfil');
              setError('');
              setFeedback('');
            }}
            className={`pb-2.5 px-2 text-[12px] font-display font-bold uppercase tracking-[0.05em] border-b-2 cursor-pointer ${
              tab === 'perfil'
                ? 'border-[#FF4655] text-white'
                : 'border-transparent text-[#8599AD] hover:text-white'
            }`}
          >
            Perfil & Contato
          </button>
          {!isSelf && (
            <>
              <button
                type="button"
                onClick={() => {
                  setTab('avaliar');
                  setError('');
                  setFeedback('');
                }}
                className={`pb-2.5 px-2 text-[12px] font-display font-bold uppercase tracking-[0.05em] border-b-2 cursor-pointer ${
                  tab === 'avaliar'
                    ? 'border-[#2DD4A0] text-white'
                    : 'border-transparent text-[#8599AD] hover:text-white'
                }`}
              >
                Avaliar Parceiro
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('denunciar');
                  setError('');
                  setFeedback('');
                }}
                className={`pb-2.5 px-2 text-[12px] font-display font-bold uppercase tracking-[0.05em] border-b-2 cursor-pointer ${
                  tab === 'denunciar'
                    ? 'border-[#FBBF24] text-white'
                    : 'border-transparent text-[#8599AD] hover:text-white'
                }`}
              >
                Denunciar
              </button>
            </>
          )}
        </div>

        <div className="p-5">
          {error && (
            <div className="mb-3 px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[12px] text-[#FF99A1]">
              {error}
            </div>
          )}
          {feedback && (
            <div className="mb-3 px-3 py-2 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/45 text-[12px] text-[#7EF0CB]">
              {feedback}
            </div>
          )}

          {tab === 'perfil' && (
            <div className="space-y-4">
              {statsVerified ? (
                <div className="px-3 py-1.5 rounded bg-[#2DD4A0]/12 border border-[#2DD4A0]/35 text-[11px] text-[#7EF0CB]">
                  ✓ Estatísticas verificadas
                </div>
              ) : (
                <div className="px-3 py-1.5 rounded bg-[#FBBF24]/12 border border-[#FBBF24]/35 text-[11px] text-[#FDE68A]">
                  ⚠ Elo e estatísticas não verificados (informados manualmente pelo jogador)
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {(selectedGame === 'LOL'
                  ? [
                      ['KDA', kdaVal.toFixed(2)],
                      ['Win Rate', `${wrVal.toFixed(1)}%`],
                      ['CS/min', csMinVal.toFixed(1)],
                      ['Reputação', `★ ${player.reputationScore.toFixed(1)}`],
                    ]
                  : selectedGame === 'CS2'
                    ? [
                        ['K/D', kdVal.toFixed(2)],
                        ['Win Rate', `${wrVal.toFixed(1)}%`],
                        ['ADR / RTG', (gp.rating ?? 0) > 0 ? (gp.rating ?? 0).toFixed(2) : adrVal.toFixed(1)],
                        ['Reputação', `★ ${player.reputationScore.toFixed(1)}`],
                      ]
                    : [
                        ['K/D', kdVal.toFixed(2)],
                        ['Win Rate', `${wrVal.toFixed(1)}%`],
                        ['ADR', adrVal.toFixed(1)],
                        ['Reputação', `★ ${player.reputationScore.toFixed(1)}`],
                      ]
                ).map(([label, val]) => (
                  <div key={label} className="rounded bg-[#121D29] border border-[#223548] p-2.5">
                    <div className="text-[10px] uppercase text-[#8398AD]">{label}</div>
                    <div className="text-[15px] font-bold text-white mt-0.5">{val}</div>
                  </div>
                ))}
              </div>

              {!isSelf && player.knnBreakdown && (
                <div className="rounded bg-[#101A24] border border-[#203345] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-display font-bold uppercase tracking-[0.06em] text-[#2DD4A0]">
                      Combinação por estilo de jogo
                    </div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-[11px]">
                    {[
                      ['Objetivos', player.knnBreakdown.objetivo],
                      ['Convivência', player.knnBreakdown.convivencia],
                      ['Comunicação', player.knnBreakdown.comunicacao],
                      ['Elo & Perf.', player.knnBreakdown.elo],
                      ['Horário', player.knnBreakdown.horario],
                      ['Formato', player.knnBreakdown.modoJogo],
                    ].map(([k, v]) => {
                      const pct = Number(v ?? 0);
                      return (
                        <div key={String(k)} className="rounded bg-[#152230] py-1.5 px-1.5">
                          <div className="text-[9px] text-[#8499AE] uppercase truncate">{k}</div>
                          <div className="font-bold text-white mt-0.5">{pct}%</div>
                          <div className="mt-1 h-1 rounded-full bg-[#0C141D] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2DD4A0]"
                              style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {player.matchReasons && player.matchReasons.length > 0 && (
                    <div className="pt-1">
                      <div className="text-[10px] uppercase text-[#7EF0CB] font-semibold mb-1">
                        Pontos em Comum
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {player.matchReasons.map((reason) => (
                          <span
                            key={reason}
                            className="px-2 py-0.5 rounded bg-[#2DD4A0]/12 border border-[#2DD4A0]/35 text-[10px] text-[#B8F7E3]"
                          >
                            ✓ {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {player.matchMismatches && player.matchMismatches.length > 0 && (
                    <div className="pt-0.5">
                      <div className="text-[10px] uppercase text-[#FCD34D] font-semibold mb-1">
                        Pontos de Atenção
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {player.matchMismatches.map((mismatch) => (
                          <span
                            key={mismatch}
                            className="px-2 py-0.5 rounded bg-[#FBBF24]/12 border border-[#FBBF24]/35 text-[10px] text-[#FDE68A]"
                          >
                            ! {mismatch}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded bg-[#121D29] border border-[#223548] p-3.5 space-y-2.5">
                <div className="text-[11px] font-display font-bold uppercase tracking-[0.05em] text-[#9FB2C5]">
                  Contatos para Jogar
                </div>

                {selectedGame === 'CS2' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#889CB0]">Steam ID:</span>
                    <button
                      type="button"
                      data-testid="copy-contact-riot"
                      onClick={() => copyText(player.steamId || '', 'riot')}
                      className="th-press min-h-[44px] lg:min-h-0 inline-flex items-center gap-1.5 text-white hover:text-[#2DD4A0] cursor-pointer px-2 lg:px-1"
                    >
                      <span>{player.steamId || 'Não informado'}</span>
                      {player.steamId &&
                        (copiedField === 'riot' ? (
                          <Check className="w-3.5 h-3.5 text-[#2DD4A0] th-copy-confirmed" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#8599AD]" />
                        ))}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#889CB0]">Riot ID:</span>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {player.riotVerified ? (
                        <span className="px-1.5 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[10px] font-semibold text-[#2DD4A0]">
                          Verificado
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-[#64748B]/15 border border-[#64748B]/30 text-[10px] text-[#94A3B8]">
                          Não verificado
                        </span>
                      )}
                      <button
                        type="button"
                        data-testid="copy-contact-riot"
                        onClick={() => copyText(player.riotId || '', 'riot')}
                        className="th-press min-h-[44px] lg:min-h-0 inline-flex items-center gap-1.5 text-white hover:text-[#2DD4A0] cursor-pointer px-2 lg:px-1"
                      >
                        <span>{player.riotId || 'Não informado'}</span>
                        {player.riotId &&
                          (copiedField === 'riot' ? (
                            <Check className="w-3.5 h-3.5 text-[#2DD4A0] th-copy-confirmed" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#8599AD]" />
                          ))}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="text-[#889CB0]">Discord:</span>
                  <button
                    type="button"
                    data-testid="copy-contact-discord"
                    onClick={() => copyText(player.discordHandle || '', 'discord')}
                    className="th-press min-h-[44px] lg:min-h-0 inline-flex items-center gap-1.5 text-white hover:text-[#5865F2] cursor-pointer px-2 lg:px-1"
                  >
                    <span>{player.discordHandle || 'Não informado'}</span>
                    {player.discordHandle &&
                      (copiedField === 'discord' ? (
                        <Check className="w-3.5 h-3.5 text-[#2DD4A0] th-copy-confirmed" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#8599AD]" />
                      ))}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#889CB0]">Jogos / Frequência:</span>
                  <span className="text-[#C8D5E3]">
                    {(player.games && player.games.length > 0 ? player.games : [player.game]).join(', ')} •{' '}
                    {player.playFrequency || '3 a 5x por semana'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#889CB0]">Perfil atualizado:</span>
                  <span className="text-[#C8D5E3]">
                    {new Date(player.trackerSyncedAt).toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>

              {reviews.length > 0 && (
                <div className="rounded bg-[#101A24] border border-[#203345] p-3 space-y-2 max-h-36 overflow-y-auto custom-scroll">
                  <div className="text-[10px] font-display font-bold uppercase tracking-[0.05em] text-[#9FB2C5]">
                    Avaliações Recebidas
                  </div>
                  {reviews.slice(0, 4).map((rev) => (
                    <div key={rev.id} className="rounded bg-[#142230] px-2.5 py-2 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-white">
                        <span className="font-semibold">{rev.reviewerName}</span>
                        <span className="text-[#FBBF24] font-bold">★ {rev.rating}.0</span>
                      </div>
                      {rev.comment && <p className="text-[#B8C7D6]">{rev.comment}</p>}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {player.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded-full bg-[#162332] border border-[#283B4E] text-[11px] text-[#C8D5E3]"
                  >
                    {t}
                  </span>
                ))}
              </div>

              {!isSelf && (
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={alreadyInGroup || inviteSent}
                    onClick={onInvite}
                    className={`th-press flex-1 h-9 rounded-none font-display font-bold text-[12px] uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 cursor-pointer ${
                      alreadyInGroup
                        ? 'bg-[#2DD4A0]/15 border-2 border-[#2DD4A0]/45 text-[#2DD4A0]'
                        : inviteSent
                          ? 'bg-[#1B2B3C] border-2 border-[#324D68] text-[#9EB5CC]'
                          : 'bg-[#FF3D4E] hover:bg-[#FF5261] border-2 border-[#FF4655] text-white'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {alreadyInGroup
                        ? 'Já está no grupo ativo'
                        : inviteSent
                          ? 'Convite pendente enviado'
                          : 'Enviar Convite para Grupo'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'avaliar' && (
            <form onSubmit={handleReview} className="space-y-3.5">
              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1">
                  Partida Registrada (1 avaliação por parceiro/partida)
                </label>
                <select
                  value={selectedMatchId}
                  onChange={(e) => setSelectedMatchId(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-[12px] text-white"
                >
                  {matches.length === 0 ? (
                    <option value={0}>Nenhuma partida registrada</option>
                  ) : (
                    matches.map((m) => (
                      <option key={m.id} value={m.id}>
                        #{m.id} • {m.result} ({m.score}) • {m.agent}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1.5">
                  Nota de Convivência e Comunicação
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1.5 rounded bg-[#131F2C] border border-[#293F54] cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          n <= rating ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-[#4D6379]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1.5">
                  Características observadas
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Bom Comunicador', 'Respeitoso', 'Focado em Objetivos', 'Calmo'].map((tag) => {
                    const active = reviewTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setReviewTags((prev) =>
                            active ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${
                          active
                            ? 'bg-[#2DD4A0]/20 border-[#2DD4A0] text-[#5DE2BA]'
                            : 'bg-[#131F2C] border-[#293F54] text-[#9FB2C5]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1">
                  Comentário (opcional)
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Call limpa e ótima leitura de jogo."
                  className="w-full p-2.5 rounded bg-[#131F2C] border border-[#293F54] text-[12px] text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-9 rounded bg-[#2DD4A0] text-[#0A1017] font-display font-bold text-[12px] uppercase tracking-[0.05em] cursor-pointer"
              >
                {submitting ? 'SALVANDO...' : 'ENVIAR AVALIAÇÃO'}
              </button>
            </form>
          )}

          {tab === 'denunciar' && (
            <form onSubmit={handleReport} className="space-y-3.5">
              <div className="flex items-center gap-2 text-[12px] text-[#FCD34D] bg-[#FBBF24]/10 border border-[#FBBF24]/30 rounded px-3 py-2">
                <Flag className="w-4 h-4 shrink-0" />
                <span>
                  Apenas denúncias confirmadas pela moderação afetam a reputação. Análise em até 48h.
                </span>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1">Motivo</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-[12px] text-white"
                >
                  <option>Comportamento Tóxico em Call</option>
                  <option>Abandono / AFK Intencional</option>
                  <option>Atrapalhou Partida Propositalmente</option>
                  <option>Dados Falsos de Perfil</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#92A6BA] mb-1">
                  Descrição detalhada
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o ocorrido na partida..."
                  className="w-full p-2.5 rounded bg-[#131F2C] border border-[#293F54] text-[12px] text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[12px] uppercase tracking-[0.05em] transition-[color,background-color,border-color] duration-150 ease-out cursor-pointer"
              >
                {submitting ? 'REGISTRANDO...' : 'REGISTRAR DENÚNCIA'}
              </button>
            </form>
          )}
        </div>
        </>
      )}
    </Modal>
  );
};
