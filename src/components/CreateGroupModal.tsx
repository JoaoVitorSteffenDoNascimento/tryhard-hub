import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Modal } from './Modal';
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
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[420px]"
      testId="create-group-modal"
      ariaLabel="Criar Novo Grupo"
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
              Criar Novo Grupo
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

          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[12px]">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Nome do Grupo</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Squad Ascendente"
                className="w-full h-9 px-3 rounded-none bg-[#131F2C] border-2 border-[#293F54] focus:outline-none focus:border-[#FF4655] text-white transition-[border-color] duration-150 ease-out"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Tamanho</label>
                <select
                  value={maxSize}
                  onChange={(e) => setMaxSize(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-none bg-[#131F2C] border-2 border-[#293F54] focus:outline-none focus:border-[#FF4655] text-white transition-[border-color] duration-150 ease-out"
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
                  className="w-full h-9 px-3 rounded-none bg-[#131F2C] border-2 border-[#293F54] focus:outline-none focus:border-[#FF4655] text-white transition-[border-color] duration-150 ease-out"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={requestClose}
                className="px-4 h-9 rounded-none bg-[#131F2C] hover:bg-[#192838] border-2 border-[#2B4055] hover:border-[#3E5C7A] text-[#C8D5E3] hover:text-white transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-60"
              >
                {saving ? 'CRIANDO...' : 'CRIAR GRUPO'}
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
};
