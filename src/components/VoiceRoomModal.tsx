import React, { useState } from 'react';
import { X, Volume2, Copy, Check, ExternalLink, Trash2, Bot, Mic } from 'lucide-react';
import { Modal } from './Modal';
import { TacticalImage } from './TacticalImage';
import { useToast } from './ToastProvider';
import { getVisualAssetForGame, resolveGameProfile } from '../constants/gameOptions';
import type { FixedGroup } from '../types';
import { api } from '../services/api';

interface VoiceRoomModalProps {
  group: FixedGroup;
  onClose: () => void;
  onGroupsUpdated: (groups: FixedGroup[]) => void;
}

export const VoiceRoomModal: React.FC<VoiceRoomModalProps> = ({
  group,
  onClose,
  onGroupsUpdated,
}) => {
  const [tab, setTab] = useState<'discord' | 'webrtc'>('discord');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [customUrl, setCustomUrl] = useState(group.customDiscordUrl || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { showToast } = useToast();
  const activeDiscordUrl = group.voiceInviteUrl || group.customDiscordUrl || '';
  const jitsiUrl = group.jitsiUrl || `https://meet.jit.si/TryhardHub-Squad-${group.id}`;

  function copyLink(url: string) {
    if (!url) return;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    showToast('Contato copiado para a área de transferência', 'success');
    setTimeout(() => setCopied(false), 1600);
  }

  async function handleProvisionBotRoom() {
    setLoading(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await api.provisionVoiceRoom(group.id);
      onGroupsUpdated(res.groups);
      if (res.created) {
        setStatusMsg(res.message || 'Canal temporário criado pelo Bot no Discord!');
      } else {
        setErrorMsg(res.message || 'Bot Discord ainda não conectado ao servidor.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao criar canal de voz.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveCustomUrl(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await api.provisionVoiceRoom(group.id, customUrl.trim());
      onGroupsUpdated(res.groups);
      setStatusMsg('Link de Discord do grupo atualizado!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar link.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCloseBotRoom() {
    setLoading(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await api.closeVoiceRoom(group.id);
      onGroupsUpdated(res.groups);
      setStatusMsg('Canal temporário encerrado no Discord.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao encerrar canal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[640px]"
      testId="voice-room-modal"
      ariaLabel={`Sala de Voz • ${group.name}`}
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <div>
              <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
                Sala de Voz • {group.name}
              </h2>
              <p className="text-[11px] text-[#2DD4A0]">
                {group.voiceChannelName
                  ? `Canal ativo no Discord: ${group.voiceChannelName}`
                  : 'Bot Tryhard Hub no Discord ou sala de voz direto no navegador'}
              </p>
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

        <div className="px-5 pt-3 flex items-center gap-2 border-b border-[#1A2B3C]">
          <button
            type="button"
            onClick={() => setTab('discord')}
            className={`pb-2.5 px-2 text-[12px] font-display font-bold uppercase tracking-[0.05em] border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'discord'
                ? 'border-[#5865F2] text-white'
                : 'border-transparent text-[#8599AD] hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Discord (Bot Tryhard Hub)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('webrtc')}
            className={`pb-2.5 px-2 text-[12px] font-display font-bold uppercase tracking-[0.05em] border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'webrtc'
                ? 'border-[#2DD4A0] text-white'
                : 'border-transparent text-[#8599AD] hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Sala no Navegador</span>
          </button>
        </div>

        <div className="p-5 space-y-4 text-[12px]">
          {errorMsg && (
            <div className="px-3 py-2 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/45 text-[#FDE68A]">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="px-3 py-2 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/45 text-[#7EF0CB]">
              {statusMsg}
            </div>
          )}

          {tab === 'discord' ? (
            <>
              <div className="rounded-[4px] bg-[#121D29] border border-[#24394E] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-[13px] uppercase text-white">
                      Canal de Voz Temporário Automático
                    </div>
                    <div className="text-[11px] text-[#8FA2B5]">
                      Cria a call no servidor Tryhard Hub, move os jogadores conectados e envia convite por DM.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleProvisionBotRoom}
                    className="h-9 px-3.5 rounded bg-[#5865F2] hover:bg-[#6673F5] text-white font-display font-bold uppercase tracking-[0.04em] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Bot className="w-4 h-4" />
                    <span>{loading ? 'CONECTANDO...' : group.voiceChannelId ? 'ATUALIZAR / MOVER PLAYERS' : 'CRIAR CANAL COM BOT'}</span>
                  </button>
                </div>

                {activeDiscordUrl && (
                  <div className="rounded bg-[#0E1722] border border-[#2DD4A0]/40 p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase text-[#2DD4A0] font-semibold">
                        {group.voiceChannelName || 'Canal Discord do Grupo'}
                        {group.voiceExpiresAt &&
                          ` • Expira ${new Date(group.voiceExpiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
                      </div>
                      <div className="text-white truncate">{activeDiscordUrl}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={activeDiscordUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 h-8 rounded bg-[#2DD4A0] text-[#0A1017] font-bold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Entrar no Discord
                      </a>
                      <button
                        type="button"
                        onClick={() => copyLink(activeDiscordUrl)}
                        className="th-press px-2.5 h-8 rounded-none bg-[#182738] hover:bg-[#22364C] border border-[#2C4257] text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-[#2DD4A0] th-copy-confirmed" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copiado' : 'Copiar'}</span>
                      </button>
                      {group.voiceChannelId && (
                        <button
                          type="button"
                          onClick={handleCloseBotRoom}
                          title="Encerrar canal temporário"
                          className="p-2 h-8 rounded bg-[#FF4655]/15 border border-[#FF4655]/40 text-[#FF8C96] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-display font-bold uppercase text-[#8FA2B5]">
                  Integrantes do Squad ({group.members.length}/{group.maxSize})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.members.map((m) => (
                    <div
                      key={m.user.id}
                      className="rounded bg-[#121D29] border border-[#223548] px-3 py-2 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {(() => {
                          const groupGame = group.game || 'VALORANT';
                          const gp = resolveGameProfile(m.user, groupGame);
                          return (
                            <TacticalImage
                              src={
                                m.user.discordAvatarUrl ||
                                getVisualAssetForGame(groupGame, gp.avatarItem || m.user.avatarAgent, gp.roleName, 'icon')
                              }
                              fallbackSrc={getVisualAssetForGame(groupGame, undefined, gp.roleName, 'icon')}
                              alt={m.user.displayName}
                              width={28}
                              height={28}
                              className="w-7 h-7 aspect-square rounded-full border border-[#324960] bg-[#0B121A] object-cover shrink-0"
                            />
                          );
                        })()}
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-white truncate">{m.user.displayName}</div>
                          <div className="text-[10px] text-[#889CB0]">
                            {m.roleLabel} {m.user.discordConnected ? '• Discord conectado' : '• Discord não vinculado'}
                          </div>
                        </div>
                      </div>
                      <Volume2 className="w-4 h-4 text-[#2DD4A0] shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveCustomUrl} className="flex gap-2">
                <input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="Ou cole o convite Discord do seu servidor (https://discord.gg/...)"
                  className="flex-1 h-9 px-3 rounded bg-[#131F2C] border border-[#293F54] text-white"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3.5 h-9 rounded bg-[#182738] hover:bg-[#22364C] border border-[#2D445A] text-white font-semibold cursor-pointer"
                >
                  Salvar Link
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#9FB2C5]">
                <span>Sala de voz privada do grupo direto no navegador (alternativa sem Discord)</span>
                <a
                  href={jitsiUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2DD4A0] hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" /> Abrir em nova aba
                </a>
              </div>
              <div className="w-full h-[380px] rounded-none overflow-hidden border border-[#283E54] bg-[#0B121A]">
                <iframe
                  title={`Sala de Voz ${group.name}`}
                  src={`${jitsiUrl}#config.prejoinPageEnabled=false&config.startWithVideoMuted=true`}
                  allow="camera; microphone; fullscreen; display-capture"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          )}
        </div>
        </>
      )}
    </Modal>
  );
};
