import React from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';

interface LgpdTermsModalProps {
  onClose: () => void;
}

export const LgpdTermsModal: React.FC<LgpdTermsModalProps> = ({ onClose }) => {
  return (
    <Modal
      onClose={onClose}
      maxWidthClass="max-w-[560px]"
      testId="terms-modal"
      ariaLabel="Termos de Uso e Política de Privacidade"
    >
      {({ requestClose }) => (
        <>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2DD4A0]" />
              <h2 className="font-display font-bold text-[15px] uppercase tracking-[0.04em] text-white">
                Termos de Uso e Política de Privacidade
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

        <div className="p-5 space-y-3 text-[12px] text-[#B8C7D6] max-h-[70vh] overflow-y-auto custom-scroll leading-relaxed">
          <p>
            O <strong>Tryhard Hub</strong> usa suas informações apenas para conectar você a jogadores compatíveis e organizar grupos nas suas partidas.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Dados da conta:</strong> nome de exibição, e-mail, senha protegida, preferências de jogo, objetivos, horários, frequência, Riot ID e Discord (quando vinculados).
            </li>
            <li>
              <strong>Privacidade de contato:</strong> seu e-mail nunca é mostrado para outros jogadores. Você pode ocultar seu usuário do Discord a qualquer momento em <em>Editar perfil e privacidade</em>.
            </li>
            <li>
              <strong>Integrações externas:</strong> estatísticas públicas de jogo são consultadas apenas quando você solicita atualização ou vincula sua conta do Discord ou da Riot.
            </li>
            <li>
              <strong>Controle dos seus dados:</strong> em <em>Editar perfil e privacidade</em>, você pode <strong>baixar uma cópia dos seus dados</strong> ou solicitar a <strong>exclusão definitiva da sua conta</strong> e de todo histórico vinculado.
            </li>
          </ul>
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={requestClose}
              className="px-5 h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold uppercase tracking-[0.05em] transition-[color,background-color] duration-150 ease-out cursor-pointer"
            >
              Entendi e Fechar
            </button>
          </div>
        </div>
        </>
      )}
    </Modal>
  );
};
