import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { prefersReducedMotion } from '../styles/motion';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  durationMs: number;
  exiting?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => number;
  dismissToast: (id: number) => void;
}

const MAX_TOASTS = 3;
const DEFAULT_DURATION_MS = 4000;
const EXIT_DURATION_MS = 140;

const ToastContext = createContext<ToastContextValue>({
  showToast: () => 0,
  dismissToast: () => {},
});

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

const VARIANT_META: Record<
  ToastVariant,
  { accent: string; Icon: React.FC<{ className?: string; style?: React.CSSProperties }> }
> = {
  success: { accent: '#2DD4A0', Icon: CheckCircle2 },
  error: { accent: '#FF4655', Icon: AlertCircle },
  info: { accent: '#60A5FA', Icon: Info },
};

const ToastCard: React.FC<{
  item: ToastItem;
  onDismiss: (id: number) => void;
}> = ({ item, onDismiss }) => {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.durationMs);
  const startedAtRef = useRef(Date.now());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (item.exiting || paused) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      onDismiss(item.id);
    }, remainingRef.current);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [item.id, item.exiting, paused, onDismiss]);

  function handlePause() {
    if (paused || item.exiting) return;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(250, remainingRef.current - elapsed);
    setPaused(true);
  }

  function handleResume() {
    if (!paused || item.exiting) return;
    startedAtRef.current = Date.now();
    setPaused(false);
  }

  const { accent, Icon } = VARIANT_META[item.variant];

  return (
    <div
      data-testid="tactical-toast"
      data-variant={item.variant}
      data-paused={paused ? 'true' : 'false'}
      data-exiting={item.exiting ? 'true' : 'false'}
      role={item.variant === 'error' ? 'alert' : 'status'}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      className="th-toast-item pointer-events-auto relative overflow-hidden rounded-none border-2 border-[#263C52] bg-[#0E1722]/96 shadow-[0_14px_34px_rgba(3,8,14,0.72)] pl-3.5 pr-3 py-2.5 flex items-start gap-2.5"
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: accent }}
        className="absolute left-0 top-0 bottom-0 w-[3px]"
      />
      <Icon
        aria-hidden="true"
        style={{ color: accent }}
        className="w-4 h-4 shrink-0 mt-0.5"
      />
      <p className="text-[12px] text-[#E6EEF6] leading-snug flex-1 pr-1">{item.message}</p>
      <button
        type="button"
        aria-label="Fechar aviso"
        data-testid="toast-close-btn"
        onClick={() => onDismiss(item.id)}
        className="th-press p-0.5 text-[#8DA2B6] hover:text-white cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <span
        aria-hidden="true"
        className="absolute left-[3px] right-0 bottom-0 h-[2px] bg-white/8 overflow-hidden"
      >
        <span
          data-testid="toast-progress"
          className="th-toast-progress block h-full w-full"
          style={{
            backgroundColor: accent,
            animationDuration: `${item.durationMs}ms`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      </span>
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const exitTimersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    if (prefersReducedMotion()) {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      return;
    }

    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );

    if (!exitTimersRef.current.has(id)) {
      const timer = window.setTimeout(() => {
        exitTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, EXIT_DURATION_MS);
      exitTimersRef.current.set(id, timer);
    }
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info', durationMs = DEFAULT_DURATION_MS) => {
      const cleanMsg = message.trim();
      if (!cleanMsg) return 0;

      const id = nextIdRef.current++;
      setToasts((prev) => {
        const next = [...prev, { id, message: cleanMsg, variant, durationMs }];
        if (next.length > MAX_TOASTS) {
          return next.slice(next.length - MAX_TOASTS);
        }
        return next;
      });
      return id;
    },
    []
  );

  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        data-testid="toast-viewport"
        aria-live="polite"
        className="fixed bottom-[72px] lg:bottom-5 right-3 sm:right-5 z-[80] flex flex-col gap-2.5 w-[calc(100vw-1.5rem)] sm:w-[340px] max-w-[340px] pointer-events-none"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
