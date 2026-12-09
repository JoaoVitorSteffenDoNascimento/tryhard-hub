import React, { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../styles/motion';

let openModalCount = 0;
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';
const topModalStack: Array<() => void> = [];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('aria-hidden') && el.offsetParent !== null
  );
}

interface ModalProps {
  onClose: () => void;
  maxWidthClass?: string;
  zIndexClass?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  testId?: string;
  children: React.ReactNode | ((helpers: { requestClose: () => void }) => React.ReactNode);
}

export const Modal: React.FC<ModalProps> = ({
  onClose,
  maxWidthClass = 'max-w-[560px]',
  zIndexClass = 'z-[60]',
  ariaLabel,
  ariaLabelledBy,
  testId = 'modal-dialog',
  children,
}) => {
  const [exiting, setExiting] = useState(false);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const requestClose = useCallback(() => {
    if (exiting) return;
    if (prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, 150);
  }, [exiting]);

  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  // Trava rolagem da página compensando scrollbar (zero salto lateral)
  useEffect(() => {
    if (openModalCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      savedBodyPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    openModalCount += 1;

    return () => {
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.paddingRight = savedBodyPaddingRight;
      }
    };
  }, []);

  // Pilha de Escape + restauração do foco ao fechar
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const closeHandler = () => requestCloseRef.current();
    topModalStack.push(closeHandler);

    const rafId = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      if (!panel.contains(document.activeElement)) {
        const focusables = getFocusableElements(panel);
        if (focusables.length > 0) {
          focusables[0].focus();
        } else {
          panel.focus();
        }
      }
    });

    function handleKeyDown(e: KeyboardEvent) {
      if (topModalStack[topModalStack.length - 1] !== closeHandler) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        requestCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !panel.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !panel.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);
      const idx = topModalStack.lastIndexOf(closeHandler);
      if (idx >= 0) {
        topModalStack.splice(idx, 1);
      }
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, []);

  return (
    <div
      ref={backdropRef}
      data-testid={`${testId}-backdrop`}
      data-exiting={exiting ? 'true' : 'false'}
      onMouseDown={(e) => {
        if (e.target === backdropRef.current) {
          requestClose();
        }
      }}
      className={`fixed inset-0 ${zIndexClass} bg-[#050A10]/75 flex items-center justify-center p-3 sm:p-4 th-modal-backdrop`}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        data-testid={testId}
        data-exiting={exiting ? 'true' : 'false'}
        className={`w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scroll hud-panel rounded-none border-2 border-[#2D445B] shadow-[0_24px_60px_rgba(3,8,14,0.78)] focus:outline-none th-modal-panel`}
      >
        {typeof children === 'function' ? children({ requestClose }) : children}
      </div>
    </div>
  );
};
