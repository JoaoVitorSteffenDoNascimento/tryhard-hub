import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { GameCode } from '../types';

interface CreateGroupModalProps {
  selectedGame: GameCode;
  onClose: () => void;
  onCreate: (payload: { name: string; game: GameCode; maxSize: number; scheduleLabel: string }) => Promise<void>;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  selectedGame,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [maxSize, setMaxSize] = useState(5);
  const [scheduleLabel, setScheduleLabel] = useState('Seg a Sex 19h–23h');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onCreate({ name: name.trim(), game: selectedGame, maxSize, scheduleLabel });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] hud-panel rounded-[6px] border border-[#2D445B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
            Criar Novo Grupo Fixo (F09)
          </h2>
          <button type="button" onClick={onClose} className="text-[#9FB2C5] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[12px]">
          <div>
            <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Nome do Grupo</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Squad Ascendente"
              className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Tamanho</label>
              <select
                value={maxSize}
                onChange={(e) => setMaxSize(Number(e.target.value))}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value={2}>Duo (2 vagas)</option>
                <option value={3}>Trio (3 vagas)</option>
                <option value={5}>Squad Completo (5 vagas)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Horário Habitual</label>
              <input
                value={scheduleLabel}
                onChange={(e) => setScheduleLabel(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-9 rounded bg-[#131F2C] border border-[#2B4055] text-[#C8D5E3] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 h-9 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
            >
              {saving ? 'CRIANDO...' : 'CRIAR GRUPO'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
