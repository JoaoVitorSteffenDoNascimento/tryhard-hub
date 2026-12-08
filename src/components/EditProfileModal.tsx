import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types';

interface EditProfileModalProps {
  user: UserProfile;
  onClose: () => void;
  onSave: (payload: Partial<UserProfile> & { manualStats?: boolean }) => Promise<void>;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ user, onClose, onSave }) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [riotId, setRiotId] = useState(user.riotId || '');
  const [discordHandle, setDiscordHandle] = useState(user.discordHandle || '');
  const [rankTier, setRankTier] = useState(user.rankTier);
  const [roleName, setRoleName] = useState(user.roleName || 'Flex');
  const [objective, setObjective] = useState(user.objective);
  const [schedule, setSchedule] = useState(user.schedule);
  const [partyMode, setPartyMode] = useState<'solo' | 'duo' | 'grupo'>(user.partyMode || 'grupo');
  const [commDiscord, setCommDiscord] = useState(user.commDiscord);
  const [commMic, setCommMic] = useState(user.commMic);
  const [styleCalm, setStyleCalm] = useState(user.styleCalm);
  const [styleNoToxic, setStyleNoToxic] = useState(user.styleNoToxic);
  const [styleFocused, setStyleFocused] = useState(user.styleFocused);
  const [privacyShowDiscord, setPrivacyShowDiscord] = useState(user.privacyShowDiscord);
  const [kdRatio, setKdRatio] = useState(String(user.kdRatio || 0));
  const [winRate, setWinRate] = useState(String(user.winRate || 0));
  const [adr, setAdr] = useState(String(user.adr || 0));
  const [hsPct, setHsPct] = useState(String(user.hsPct || 0));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextKd = Number(kdRatio) || 0;
      const nextWr = Number(winRate) || 0;
      const nextAdr = Number(adr) || 0;
      const nextHs = Number(hsPct) || 0;
      const statsChanged =
        rankTier !== user.rankTier ||
        nextKd !== (user.kdRatio || 0) ||
        nextWr !== (user.winRate || 0) ||
        nextAdr !== (user.adr || 0) ||
        nextHs !== (user.hsPct || 0);

      await onSave({
        displayName,
        riotId,
        discordHandle,
        rankTier,
        roleName,
        objective,
        schedule,
        partyMode,
        commDiscord,
        commMic,
        styleCalm,
        styleNoToxic,
        styleFocused,
        privacyShowDiscord,
        ...(statsChanged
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

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[560px] hud-panel rounded-[6px] border border-[#2D445B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
            Editar Perfil, Preferências & LGPD
          </h2>
          <button type="button" onClick={onClose} className="text-[#9FB2C5] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[12px]">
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
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Elo / Classificação</label>
              <select
                value={rankTier}
                onChange={(e) => setRankTier(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                {[
                  'Ferro I', 'Ferro II', 'Ferro III',
                  'Bronze I', 'Bronze II', 'Bronze III',
                  'Prata I', 'Prata II', 'Prata III',
                  'Ouro I', 'Ouro II', 'Ouro III',
                  'Platina I', 'Platina II', 'Platina III',
                  'Diamante I', 'Diamante II', 'Diamante III',
                  'Ascendente I', 'Ascendente II', 'Ascendente III',
                  'Imortal I', 'Imortal II', 'Imortal III',
                  'Radiante',
                ].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Riot ID (ParseBot)</label>
              <input
                value={riotId}
                onChange={(e) => setRiotId(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
              />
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Objetivo</label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="Subir de Elo / Tryhard">Subir de Elo / Tryhard</option>
                <option value="Evoluir / Melhorar no Jogo">Evoluir / Melhorar no Jogo</option>
                <option value="Scrims / Campeonatos">Scrims / Campeonatos</option>
                <option value="Competitivo Casual">Competitivo Casual</option>
                <option value="Diversão / Sem Pressão">Diversão / Sem Pressão</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Função / Role</label>
              <select
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="Flex">Flex</option>
                <option value="Duelista">Duelista</option>
                <option value="Controlador">Controlador</option>
                <option value="Iniciador">Iniciador</option>
                <option value="Sentinela">Sentinela</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Forma (F02)</label>
              <select
                value={partyMode}
                onChange={(e) => setPartyMode(e.target.value as 'solo' | 'duo' | 'grupo')}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="grupo">Em Grupo</option>
                <option value="duo">Em Dupla</option>
                <option value="solo">Sozinho</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">Horário</label>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full h-9 px-2.5 rounded bg-[#131F2C] border border-[#293F54] text-white"
              >
                <option value="Manhã (08h – 12h)">Manhã (08h – 12h)</option>
                <option value="Tarde (14h – 18h)">Tarde (14h – 18h)</option>
                <option value="Noite (19h – 23h)">Noite (19h – 23h)</option>
                <option value="Madrugada (23h – 03h)">Madrugada (23h – 03h)</option>
                <option value="Flexível / Fins de Semana">Flexível / Fins de Semana</option>
              </select>
            </div>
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
                Estatísticas Manuais
              </span>
              <span className="text-[10px] text-[#FCD34D]">
                Exibidas como Não verificado até sincronizar Riot
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">K/D</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={kdRatio}
                  onChange={(e) => setKdRatio(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">Win Rate %</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={winRate}
                  onChange={(e) => setWinRate(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">ADR</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="500"
                  value={adr}
                  onChange={(e) => setAdr(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase text-[#8FA2B5] mb-1">HS %</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={hsPct}
                  onChange={(e) => setHsPct(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
              </div>
            </div>
          </div>

          {/* Privacidade LGPD (NF05) */}
          <div className="rounded bg-[#111C28] border border-[#24394E] p-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#B7C8D8]">
              <ShieldCheck className="w-4 h-4 text-[#2DD4A0]" />
              <span>Exibir meu Discord para parceiros compatíveis (LGPD)</span>
            </div>
            <input
              type="checkbox"
              checked={privacyShowDiscord}
              onChange={(e) => setPrivacyShowDiscord(e.target.checked)}
              className="accent-[#2DD4A0] w-4 h-4 cursor-pointer"
            />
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
              {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
