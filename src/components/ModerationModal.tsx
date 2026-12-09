import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, CheckCircle2, Archive } from 'lucide-react';
import { Modal } from './Modal';
import type { ReportRecord } from '../types';
import { api } from '../services/api';

interface ModerationModalProps {
  onClose: () => void;
  onUpdated: () => void;
}

export const ModerationModal: React.FC<ModerationModalProps> = ({ onClose, onUpdated }) => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [isModerator, setIsModerator] = useState(false);
  const [restrictHours, setRestrictHours] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getReports();
      setReports(res.reports);
      setIsModerator(Boolean(res.isModerator));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar denúncias');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleResolve(id: number, status: 'PROCEDENTE' | 'ARQUIVADA') {
    setError('');
    try {
      const hours = status === 'PROCEDENTE' ? (restrictHours[id] ?? 24) : 0;
      await api.resolveReport(id, status, hours);
      await load();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sem permissão ou erro ao julgar denúncia');
    }
  }

  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[680px]"
      testId="moderation-modal"
      ariaLabel={isModerator ? 'Moderação • Denúncias' : 'Minhas Denúncias'}
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#FBBF24]" />
              <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
                {isModerator
                  ? 'Moderação • Denúncias'
                  : 'Minhas Denúncias'}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fechar"
              onClick={requestClose}
              className="p-1 text-[#9FB2C5] hover:text-white transition-[color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        <div className="p-5 max-h-[520px] overflow-y-auto custom-scroll space-y-3">
          {error && (
            <div className="px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[12px] text-[#FF99A1]">
              {error}
            </div>
          )}

          {!isModerator && !loading && (
            <div className="px-3 py-2 rounded bg-[#121D29] border border-[#24394E] text-[11px] text-[#9EB2C5]">
              Apenas moderadores podem analisar denúncias. Aqui você acompanha o andamento das suas denúncias, com retorno em até 48 horas.
            </div>
          )}

          {loading ? (
            <p className="text-[12px] text-[#8DA2B6]">Carregando fila de denúncias...</p>
          ) : reports.length === 0 ? (
            <p className="text-[12px] text-[#8DA2B6]">Nenhuma denúncia registrada ainda.</p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3.5 text-[12px]"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="font-semibold text-white">
                    #{r.id} • Denunciado: <span className="text-[#FF7884]">{r.target_name}</span>{' '}
                    <span className="text-[#7E94A8] font-normal">(por {r.reporter_name})</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      r.status === 'PENDENTE'
                        ? 'bg-[#FBBF24]/15 text-[#FCD34D] border border-[#FBBF24]/40'
                        : r.status === 'PROCEDENTE'
                          ? 'bg-[#FF4655]/15 text-[#FF8590] border border-[#FF4655]/40'
                          : 'bg-[#64748B]/20 text-[#CBD5E1] border border-[#64748B]/40'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>

                <div className="text-[#B8C7D6] font-medium mb-1">Motivo: {r.reason}</div>
                <p className="text-[#8DA2B6] mb-2">{r.description}</p>
                <div className="text-[11px] text-[#788D9F] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Responsável: {r.assigned_moderator} • Prazo de análise:{' '}
                    {new Date(r.deadline_at).toLocaleString('pt-BR')}
                  </span>
                  {isModerator && r.status === 'PENDENTE' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={restrictHours[r.id] ?? 24}
                        onChange={(e) =>
                          setRestrictHours((prev) => ({ ...prev, [r.id]: Number(e.target.value) }))
                        }
                        className="h-7 px-2 rounded bg-[#0E1722] border border-[#2C4257] text-[11px] text-white"
                      >
                        <option value={0}>Só penalizar reputação</option>
                        <option value={24}>Restringir 24h</option>
                        <option value={72}>Restringir 72h</option>
                        <option value={168}>Restringir 7 dias</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleResolve(r.id, 'PROCEDENTE')}
                        className="px-2.5 py-1 rounded bg-[#FF3D4E] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Procedente
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolve(r.id, 'ARQUIVADA')}
                        className="px-2.5 py-1 rounded bg-[#182738] border border-[#2C4257] text-[#C8D5E3] text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Archive className="w-3 h-3" /> Arquivar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        </>
      )}
    </Modal>
  );
};
