import React, { useState } from 'react';
import { X, Mic, MicOff, Volume2, Copy, Check } from 'lucide-react';
import type { FixedGroup } from '../types';

interface VoiceRoomModalProps {
  group: FixedGroup;
  onClose: () => void;
}

export const VoiceRoomModal: React.FC<VoiceRoomModalProps> = ({ group, onClose }) => {
  const [muted, setMuted] = useState(false);
  const [connected, setConnected] = useState(true);
  const [copied, setCopied] = useState(false);

  function copyDiscordRoom() {
    navigator.clipboard?.writeText(`https://discord.gg/tryhard-${group.id}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] hud-panel rounded-[6px] border border-[#2D445B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <div>
            <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
              Sala de Voz • {group.name} (F08)
            </h2>
            <p className="text-[11px] text-[#2DD4A0]">
              {connected ? 'Conectado via canal interno Tryhard Hub' : 'Desconectado'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[#9FB2C5] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            {group.members.map((m, idx) => (
              <div
                key={m.user.id}
                className="rounded bg-[#121D29] border border-[#223548] px-3 py-2 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={`/assets/agents/icon-${m.user.avatarAgent || 'omen'}.png`}
                    alt={m.user.displayName}
                    className={`w-8 h-8 rounded-full border-2 ${
                      idx === 0 && !muted && connected ? 'border-[#2DD4A0]' : 'border-[#324960]'
                    }`}
                  />
                  <div>
                    <div className="text-[13px] font-semibold text-white">{m.user.displayName}</div>
                    <div className="text-[10px] text-[#889CB0]">{m.roleLabel}</div>
                  </div>
                </div>
                <Volume2 className="w-4 h-4 text-[#2DD4A0]" />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className={`flex-1 h-9 rounded font-display font-bold text-[12px] uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 cursor-pointer border ${
                muted
                  ? 'bg-[#FF4655]/20 border-[#FF4655] text-[#FF8C96]'
                  : 'bg-[#131F2C] border-[#2C4257] text-white'
              }`}
            >
              {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#2DD4A0]" />}
              <span>{muted ? 'Microfone Mutado' : 'Microfone Ativo'}</span>
            </button>

            <button
              type="button"
              onClick={copyDiscordRoom}
              className="px-3.5 h-9 rounded bg-[#5865F2] hover:bg-[#6673F5] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado!' : 'Link Discord'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConnected((v) => !v)}
            className="w-full h-9 rounded bg-[#152230] border border-[#2A3F54] text-[12px] text-[#D7E3EE] cursor-pointer"
          >
            {connected ? 'Sair da Sala de Voz' : 'Reconectar à Sala'}
          </button>
        </div>
      </div>
    </div>
  );
};
