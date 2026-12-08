import React from 'react';
import { X, ShieldCheck } from 'lucide-react';

interface LgpdTermsModalProps {
  onClose: () => void;
}

export const LgpdTermsModal: React.FC<LgpdTermsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[560px] hud-panel rounded-[6px] border border-[#2D445B] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2DD4A0]" />
            <h2 className="font-display font-bold text-[15px] uppercase tracking-[0.04em] text-white">
              Termos de Uso e Privacidade • LGPD (NF05)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9FB2C5] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-[12px] text-[#B8C7D6] max-h-[70vh] overflow-y-auto custom-scroll leading-relaxed">
          <p>
            Em conformidade com a <strong>Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 – LGPD)</strong>, o <strong>Tryhard Hub</strong> trata seus dados estritamente para viabilizar a busca por parceiros compatíveis e a formação de grupos em jogos competitivos.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Dados coletados:</strong> nome de exibição, e-mail, senha criptografada (BCrypt), preferências de jogo, objetivos, horários, frequência, Riot ID e Discord (quando vinculados).
            </li>
            <li>
              <strong>Privacidade de contato:</strong> seu e-mail nunca é exposto a outros jogadores. Você pode ocultar seu usuário do Discord a qualquer momento em <em>Editar Perfil &amp; LGPD</em>.
            </li>
            <li>
              <strong>Integrações externas:</strong> dados públicos de desempenho são consultados apenas mediante solicitação ou vinculação voluntária (Tracker.gg / HenrikDev / Discord OAuth2).
            </li>
            <li>
              <strong>Direitos do titular (Art. 18):</strong> dentro de <em>Editar Perfil &amp; Preferências</em>, você pode <strong>exportar todos os seus dados em JSON</strong> ou solicitar a <strong>exclusão definitiva da sua conta</strong> e de todo histórico vinculado.
            </li>
          </ul>
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 h-9 rounded bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] cursor-pointer"
            >
              Entendi e Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
