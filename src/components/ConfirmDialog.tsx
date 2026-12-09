import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  loading?: boolean;
  testId?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  loading = false,
  testId = 'confirm-dialog',
  onConfirm,
  onCancel,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const busy = loading || submitting;

  async function handleConfirm(requestClose: () => void) {
    if (busy) return;
    setSubmitting(true);
    try {
      await Promise.resolve(onConfirm());
      requestClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      onClose={onCancel}
      maxWidthClass="max-w-[440px]"
      zIndexClass="z-[70]"
      testId={testId}
      ariaLabel={title}
    >
      {({ requestClose }) => (
        <div>
          <div className="px-5 py-3.5 border-b border-[#1E3144] flex items-center justify-between bg-[#0C141D]">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#FF4655] shrink-0" />
              <h2 className="font-display font-bold text-[15px] uppercase tracking-[0.04em] text-white truncate">
                {title}
              </h2>
            </div>
            <button
              type="button"
              disabled={busy}
              aria-label="Fechar"
              onClick={requestClose}
              className="p-1 text-[#9FB2C5] hover:text-white transition-[color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-5 text-[13px] text-[#B8C7D6] leading-relaxed">
            <p>{description}</p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={requestClose}
                className="px-4 h-9 rounded-none border-2 border-[#2B4055] bg-[#131F2C] hover:bg-[#1A2A3B] hover:border-[#3D5B78] text-[12px] font-display font-bold uppercase tracking-[0.05em] text-[#C8D5E3] hover:text-white transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleConfirm(requestClose)}
                className="px-5 h-9 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-[12px] font-display font-bold uppercase tracking-[0.05em] text-white transition-[color,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-60"
              >
                {busy ? 'PROCESSANDO...' : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
