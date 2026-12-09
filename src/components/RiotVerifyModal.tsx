import React, { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import { Modal } from './Modal';
import { TacticalImage } from './TacticalImage';
import { api } from '../services/api';
import type { UserProfile } from '../types';

interface RiotVerifyModalProps {
  initialRiotId: string;
  onClose: () => void;
  onVerified: (user: UserProfile, msg: string) => void;
}

export const RiotVerifyModal: React.FC<RiotVerifyModalProps> = ({
  initialRiotId,
  onClose,
  onVerified,
}) => {
  const [riotId, setRiotId] = useState(initialRiotId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState<{
    challengeMode: 'EXACT_CARD' | 'CHANGE_FROM_CURRENT';
    riotId: string;
    targetCardName: string;
    targetCardArt: string;
    currentCardArt: string;
    instruction: string;
  } | null>(null);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.startRiotVerification(riotId);
      setChallenge(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar desafio.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    setError('');
    setLoading(true);
    try {
      const res = await api.confirmRiotVerification();
      onVerified(
        res.user,
        `Conta Riot ${res.user.riotId} verificada com sucesso! (${res.syncMessage})`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cartão ainda não atualizado.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDiscordConnections() {
    setError('');
    try {
      const res = await api.getDiscordAuthUrl(true);
      if (res.configured && res.url) {
        window.location.href = res.url;
      } else {
        setError(res.error || 'Conexão com o Discord indisponível no momento.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao conectar Discord');
    }
  }

  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[500px]"
      testId="riot-verify-modal"
      ariaLabel="Verificar Posse da Conta Riot"
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2DD4A0]" />
              <h2 className="font-display font-bold text-[16px] uppercase tracking-[0.04em] text-white">
                Verificar Posse da Conta Riot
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

        <div className="p-5 space-y-4 text-[12px]">
          {error && (
            <div className="px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[#FF99A1]">
              {error}
            </div>
          )}

          {!challenge ? (
            <>
              <p className="text-[#B7C8D8] leading-relaxed">
                Para garantir que ninguém use o nick ou elo de outra pessoa, escolha uma das duas formas reais de comprovação:
              </p>

              {/* Opção 1: Desafio do Cartão */}
              <form
                onSubmit={handleStart}
                className="rounded-[4px] bg-[#121D29] border border-[#24394E] p-3.5 space-y-3"
              >
                <div className="font-display font-bold text-[13px] uppercase text-white">
                  1. Desafio de Cartão no Valorant
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#8FA2B5] mb-1">
                    Seu Riot ID (Nome#TAG)
                  </label>
                  <input
                    required
                    value={riotId}
                    onChange={(e) => setRiotId(e.target.value)}
                    placeholder="Ex: Steffen#BR1"
                    className="w-full h-9 px-3 rounded bg-[#0E1722] border border-[#2C4257] text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-9 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'CONSULTANDO CONTA...' : 'INICIAR DESAFIO DE CARTÃO'}
                </button>
              </form>

              {/* Opção 2: Discord Connections */}
              <div className="rounded-[4px] bg-[#121D29] border border-[#24394E] p-3.5 space-y-2.5">
                <div className="font-display font-bold text-[13px] uppercase text-white">
                  2. Automático via Conexões do Discord
                </div>
                <p className="text-[#8EA3B7] text-[11px]">
                  Se a sua conta Riot Games já está vinculada nas <strong>Conexões</strong> do seu Discord, clique abaixo para verificar automaticamente sem abrir o jogo.
                </p>
                <button
                  type="button"
                  onClick={handleDiscordConnections}
                  className="w-full h-9 rounded bg-[#5865F2] hover:bg-[#6673F5] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
                >
                  VERIFICAR PELO DISCORD
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-[4px] bg-[#121D29] border border-[#2DD4A0]/40 p-3.5 flex items-center gap-3.5">
                {challenge.targetCardArt && (
                  <TacticalImage
                    src={challenge.targetCardArt}
                    alt={challenge.targetCardName}
                    width={64}
                    height={64}
                    className="w-16 h-16 aspect-square rounded-[4px] border border-[#3B5570] object-cover shrink-0 bg-[#0A1017]"
                  />
                )}
                <div>
                  <div className="text-[11px] uppercase text-[#2DD4A0] font-bold">
                    Conta: {challenge.riotId}
                  </div>
                  <div className="text-[14px] font-bold text-white mt-0.5">
                    {challenge.targetCardName}
                  </div>
                  <p className="text-[11px] text-[#B8C7D6] mt-1 leading-snug">
                    {challenge.instruction}
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-[#8DA2B6] bg-[#101A24] border border-[#1E3042] rounded p-2.5">
                <strong>Passo a passo:</strong> No Valorant, vá em <strong>Coleção → Cartão de Jogador</strong>, equipe o cartão pedido acima, aguarde ~15 segundos e clique no botão verde abaixo. Depois você pode voltar ao seu cartão favorito.
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setChallenge(null)}
                  className="px-4 h-9 rounded bg-[#131F2C] border border-[#2B4055] text-[#C8D5E3] cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleConfirm}
                  className="flex-1 h-9 rounded bg-[#2DD4A0] hover:bg-[#3CE2AE] text-[#0A1017] font-display font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>VERIFICANDO...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>CONFIRMAR POSSE DA CONTA</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
        </>
      )}
    </Modal>
  );
};
