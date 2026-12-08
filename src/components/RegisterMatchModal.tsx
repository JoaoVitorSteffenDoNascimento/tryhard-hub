import React, { useState } from 'react';
import { X, Star } from 'lucide-react';
import type { MatchRecord } from '../types';
import { api } from '../services/api';

interface RegisterMatchModalProps {
  initialMatch?: MatchRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export const RegisterMatchModal: React.FC<RegisterMatchModalProps> = ({
  initialMatch,
  onClose,
  onSaved,
}) => {
  const [result, setResult] = useState<'VITÓRIA' | 'DERROTA'>(initialMatch?.result || 'VITÓRIA');
  const [score, setScore] = useState(initialMatch?.score || '13 - 9');
  const [agent, setAgent] = useState(initialMatch?.agent || 'Omen');
  const [rrDelta, setRrDelta] = useState(initialMatch?.rrDelta ?? 18);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createMatch({
        result,
        score,
        agent,
        rrDelta: Number(rrDelta),
        teammates: [
          { id: 2, name: 'Otavio#BR2', agent: 'jett' },
          { id: 6, name: 'ViperMain#BR1', agent: 'viper' },
        ],
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar partida');
    } finally {
      setSaving(false);
    }
  }

  async function quickReview(teammateId: number, teammateName: string) {
    if (!initialMatch) return;
    setError('');
    setFeedback('');
    try {
      await api.submitReview({
        matchId: initialMatch.id,
        targetUserId: teammateId,
        rating: 5,
        tags: ['Bom Comunicador', 'Respeitoso'],
      });
      setFeedback(`Avaliação 5★ registrada para ${teammateName}!`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[470px] hud-panel rounded-[6px] border border-[#2D445B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
            {initialMatch ? `Detalhes da Partida (${initialMatch.score})` : 'Registrar Partida (F07)'}
          </h2>
          <button type="button" onClick={onClose} className="text-[#9FB2C5] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-[12px]">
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
              <div className="rounded bg-[#121D29] border border-[#223548] p-3 flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-[14px] text-white">
                    {initialMatch.result} • {initialMatch.score} • {initialMatch.agent}
                  </div>
                  <div className="text-[11px] text-[#8EA3B7]">
                    Encerramento registrado • {initialMatch.rrDelta >= 0 ? `+${initialMatch.rrDelta}` : initialMatch.rrDelta} RR
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-display font-bold uppercase text-[#9FB2C5] mb-2">
                  Parceiros da Partida (Avaliação F05 — 1 por partida)
                </div>
                <div className="space-y-2">
                  {initialMatch.teammates.map((tm) => {
                    const already = initialMatch.reviewedUserIds?.includes(tm.id);
                    return (
                      <div
                        key={tm.id}
                        className="rounded bg-[#121D29] border border-[#223548] px-3 py-2 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={`/assets/agents/icon-${tm.agent}.png`}
                            alt={tm.name}
                            className="w-7 h-7 rounded-full border border-[#344B61]"
                          />
                          <span className="text-white font-medium">{tm.name}</span>
                        </div>

                        <button
                          type="button"
                          disabled={already}
                          onClick={() => quickReview(tm.id, tm.name)}
                          className={`px-3 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            already
                              ? 'bg-[#2DD4A0]/15 text-[#2DD4A0]'
                              : 'bg-[#172738] hover:bg-[#22374D] border border-[#304961] text-white'
                          }`}
                        >
                          <Star className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]" />
                          <span>{already ? 'Avaliado ✓' : 'Avaliar 5★'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateMatch} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Resultado</label>
                  <select
                    value={result}
                    onChange={(e) => setResult(e.target.value as 'VITÓRIA' | 'DERROTA')}
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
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
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Agente</label>
                  <select
                    value={agent}
                    onChange={(e) => setAgent(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  >
                    {['Omen', 'Brimstone', 'Clove', 'Jett', 'Viper', 'Sova'].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Variação RR</label>
                  <input
                    type="number"
                    value={rrDelta}
                    onChange={(e) => setRrDelta(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-9 rounded bg-[#FF3D4E] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
              >
                {saving ? 'REGISTRANDO...' : 'SALVAR PARTIDA NO HISTÓRICO'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
