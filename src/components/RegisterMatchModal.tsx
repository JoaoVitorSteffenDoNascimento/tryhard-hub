import React, { useState } from 'react';
import { X, Star, Flag } from 'lucide-react';
import { Modal } from './Modal';
import { TacticalImage } from './TacticalImage';
import type { GameCode, MatchRecord, UserProfile } from '../types';
import { GAME_META, getHighlightOptionsForGame, getVisualAssetForGame } from '../constants/gameOptions';
import { api } from '../services/api';

interface RegisterMatchModalProps {
  initialMatch?: MatchRecord | null;
  availableTeammates: UserProfile[];
  selectedGame: GameCode;
  onClose: () => void;
  onSaved: () => void;
}

const REVIEW_TAG_OPTIONS = ['Bom Comunicador', 'Respeitoso', 'Colaborativo', 'Calmo'];

export const RegisterMatchModal: React.FC<RegisterMatchModalProps> = ({
  initialMatch,
  availableTeammates,
  selectedGame,
  onClose,
  onSaved,
}) => {
  const highlightOptions = getHighlightOptionsForGame(selectedGame);
  const meta = GAME_META[selectedGame];
  const [matchState, setMatchState] = useState<'ENCERRADA' | 'EM_ANDAMENTO'>(
    initialMatch?.status || 'ENCERRADA'
  );
  const [result, setResult] = useState<'VITÓRIA' | 'DERROTA'>(initialMatch?.result || 'VITÓRIA');
  const [score, setScore] = useState(initialMatch?.score || meta.defaultScore);
  const [agent, setAgent] = useState(initialMatch?.agent || highlightOptions[0].label);
  const [rrDelta, setRrDelta] = useState(initialMatch?.rrDelta ?? 18);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [activeReviewUserId, setActiveReviewUserId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<string[]>(['Bom Comunicador', 'Respeitoso']);
  const [reviewComment, setReviewComment] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  function toggleTeammate(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const teammates = availableTeammates
        .filter((u) => selectedIds.includes(u.id))
        .map((u) => ({
          id: u.id,
          name: u.displayName,
          agent: u.avatarAgent || 'omen',
        }));

      await api.createMatch({
        result,
        score,
        agent,
        rrDelta: Number(rrDelta),
        status: matchState,
        game: selectedGame,
        teammates,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar partida');
    } finally {
      setSaving(false);
    }
  }

  async function handleFinishMatch() {
    if (!initialMatch) return;
    setSaving(true);
    setError('');
    try {
      await api.finishMatch(initialMatch.id, {
        result,
        score,
        rrDelta: Number(rrDelta),
      });
      setMatchState('ENCERRADA');
      setFeedback('Partida encerrada e salva no histórico!');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao encerrar partida');
    } finally {
      setSaving(false);
    }
  }

  async function submitTeammateReview(teammateId: number, teammateName: string) {
    if (!initialMatch) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await api.submitReview({
        matchId: initialMatch.id,
        targetUserId: teammateId,
        rating: reviewRating,
        tags: reviewTags,
        comment: reviewComment.trim(),
      });
      setFeedback(`Avaliação ${reviewRating}★ registrada para ${teammateName}!`);
      setActiveReviewUserId(null);
      setReviewComment('');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[520px]"
      testId="register-match-modal"
      ariaLabel={initialMatch ? `Detalhes da Partida (${initialMatch.score})` : `Registrar Partida (${selectedGame})`}
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
              {initialMatch ? `Detalhes da Partida (${initialMatch.score})` : `Registrar Partida (${selectedGame})`}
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

        <div className="p-5 space-y-4 text-[12px] max-h-[75vh] overflow-y-auto custom-scroll">
          {error && (
            <div className="px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[#FF99A1]">
              {error}
            </div>
          )}
          {feedback && (
            <div className="px-3 py-2 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/45 text-[#7EF0CB]">
              {feedback}
            </div>
          )}

          {initialMatch ? (
            <div className="space-y-3">
              <div className="rounded bg-[#121D29] border border-[#223548] p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-[14px] text-white">
                    {result} • {score} • {initialMatch.agent}
                  </div>
                  <div className="text-[11px] text-[#8EA3B7]">
                    Status: <strong className="text-white">{matchState}</strong> •{' '}
                    {rrDelta >= 0 ? `+${rrDelta}` : rrDelta} RR
                    {initialMatch.endedAt && ` • Encerrada em ${new Date(initialMatch.endedAt).toLocaleString('pt-BR')}`}
                  </div>
                </div>
                {matchState === 'EM_ANDAMENTO' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleFinishMatch}
                    className="px-3 h-8 rounded bg-[#2DD4A0] text-[#0A1017] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" /> Encerrar Partida
                  </button>
                )}
              </div>

              {matchState === 'EM_ANDAMENTO' && (
                <div className="grid grid-cols-3 gap-2 rounded bg-[#101A24] border border-[#203345] p-2.5">
                  <select
                    value={result}
                    onChange={(e) => setResult(e.target.value as 'VITÓRIA' | 'DERROTA')}
                    className="h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    <option value="VITÓRIA">VITÓRIA</option>
                    <option value="DERROTA">DERROTA</option>
                  </select>
                  <input
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    placeholder="Placar (13 - 9)"
                    className="h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                  <input
                    type="number"
                    value={rrDelta}
                    onChange={(e) => setRrDelta(Number(e.target.value))}
                    className="h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
              )}

              <div>
                <div className="text-[11px] font-display font-bold uppercase text-[#9FB2C5] mb-2">
                  Participantes da Partida (1 avaliação por jogador)
                </div>
                {initialMatch.teammates.length === 0 ? (
                  <div className="rounded bg-[#121D29] border border-[#223548] p-3 text-[#8EA3B7]">
                    Nenhum participante externo vinculado a esta partida.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {initialMatch.teammates.map((tm) => {
                      const already = initialMatch.reviewedUserIds?.includes(tm.id);
                      const isExpanded = activeReviewUserId === tm.id;
                      return (
                        <div
                          key={tm.id}
                          className="rounded bg-[#121D29] border border-[#223548] p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <TacticalImage
                                src={getVisualAssetForGame(initialMatch.game || selectedGame, tm.agent, undefined, 'icon')}
                                fallbackSrc={getVisualAssetForGame(initialMatch.game || selectedGame, undefined, undefined, 'icon')}
                                alt={tm.name}
                                width={28}
                                height={28}
                                className="w-7 h-7 aspect-square rounded-full border border-[#344B61] bg-[#0B121A] object-cover shrink-0"
                              />
                              <span className="text-white font-medium">{tm.name}</span>
                            </div>

                            <button
                              type="button"
                              disabled={already}
                              onClick={() => setActiveReviewUserId(isExpanded ? null : tm.id)}
                              className={`px-3 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                already
                                  ? 'bg-[#2DD4A0]/15 text-[#2DD4A0] cursor-default'
                                  : 'bg-[#172738] hover:bg-[#22374D] border border-[#304961] text-white'
                              }`}
                            >
                              <Star className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]" />
                              <span>{already ? 'Avaliado ✓' : isExpanded ? 'Fechar' : 'Avaliar'}</span>
                            </button>
                          </div>

                          {isExpanded && !already && (
                            <div className="pt-2 border-t border-[#1D2E40] space-y-2.5">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#8FA2B5]">Nota:</span>
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    onClick={() => setReviewRating(n)}
                                    className="cursor-pointer"
                                  >
                                    <Star
                                      className={`w-4 h-4 ${
                                        n <= reviewRating ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-[#4B6278]'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {REVIEW_TAG_OPTIONS.map((tag) => {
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
                                      className={`px-2 py-0.5 rounded-full text-[10px] border cursor-pointer ${
                                        active
                                          ? 'bg-[#2DD4A0]/15 border-[#2DD4A0]/50 text-[#7EF0CB]'
                                          : 'bg-[#152230] border-[#283B4E] text-[#9EB2C5]'
                                      }`}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <input
                                value={reviewComment}
                                onChange={(e) => setReviewComment(e.target.value)}
                                placeholder="Comentário sobre comunicação, respeito ou colaboração..."
                                className="w-full h-8 px-2.5 rounded bg-[#0E1722] border border-[#293F54] text-white"
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => submitTeammateReview(tm.id, tm.name)}
                                className="w-full h-8 rounded bg-[#2DD4A0] text-[#0A1017] font-bold uppercase text-[11px] cursor-pointer"
                              >
                                Enviar Avaliação
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateMatch} className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Status</label>
                  <select
                    value={matchState}
                    onChange={(e) => setMatchState(e.target.value as 'ENCERRADA' | 'EM_ANDAMENTO')}
                    className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    <option value="ENCERRADA">Encerrada</option>
                    <option value="EM_ANDAMENTO">Em andamento</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Resultado</label>
                  <select
                    value={result}
                    onChange={(e) => setResult(e.target.value as 'VITÓRIA' | 'DERROTA')}
                    className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    <option value="VITÓRIA">VITÓRIA</option>
                    <option value="DERROTA">DERROTA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Placar</label>
                  <input
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">{meta.itemLabel}</label>
                  <select
                    value={agent}
                    onChange={(e) => setAgent(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {highlightOptions.map((a) => (
                      <option key={a.slug} value={a.label}>{a.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Variação ({meta.pointsUnit})</label>
                  <input
                    type="number"
                    value={rrDelta}
                    onChange={(e) => setRrDelta(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1.5">
                  Quem jogou com você (opcional)
                </label>
                {availableTeammates.length === 0 ? (
                  <div className="rounded bg-[#121D29] border border-[#223548] p-2.5 text-[11px] text-[#7F94A8]">
                    Nenhum outro jogador disponível no momento. Você ainda pode registrar a partida normalmente.
                  </div>
                ) : (
                  <div className="max-h-32 overflow-y-auto custom-scroll space-y-1.5 rounded bg-[#101A24] border border-[#223548] p-2">
                    {availableTeammates.map((u) => {
                      const checked = selectedIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center justify-between px-2 py-1 rounded hover:bg-[#162433] cursor-pointer"
                        >
                          <span className="flex items-center gap-2 text-white">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTeammate(u.id)}
                              className="accent-[#FF4655]"
                            />
                            <span>{u.displayName}</span>
                          </span>
                          <span className="text-[10px] text-[#8FA2B5]">{u.rankTier}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] transition-[color,background-color] duration-150 ease-out cursor-pointer disabled:opacity-60"
              >
                {saving ? 'REGISTRANDO...' : 'SALVAR PARTIDA NO HISTÓRICO'}
              </button>
            </form>
          )}
        </div>
        </>
      )}
    </Modal>
  );
};
