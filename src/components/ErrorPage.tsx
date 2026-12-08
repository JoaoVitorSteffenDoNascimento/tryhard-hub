import React from 'react';
import { BrandLogo } from './BrandLogo';

export type ErrorCode = 400 | 401 | 403 | 404 | 500 | 502 | 503 | 504;

interface ErrorConfig {
  message: string;
  primaryLabel: string;
  primaryAction: 'retry' | 'login' | 'home' | 'reload';
  secondaryLabel?: string;
  secondaryAction?: 'retry' | 'login' | 'home';
}

export const ERROR_CONFIGS: Record<ErrorCode, ErrorConfig> = {
  400: {
    message: 'Algo deu errado com essa ação.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  401: {
    message: 'Entre na sua conta para continuar.',
    primaryLabel: 'Ir para o login',
    primaryAction: 'login',
  },
  403: {
    message: 'Você não tem permissão para acessar esta área.',
    primaryLabel: 'Voltar ao lobby',
    primaryAction: 'home',
  },
  404: {
    message: 'Essa página sumiu do mapa.',
    primaryLabel: 'Voltar ao lobby',
    primaryAction: 'home',
  },
  500: {
    message: 'Tivemos uma instabilidade por aqui. Tente novamente em instantes.',
    primaryLabel: 'Recarregar',
    primaryAction: 'reload',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  502: {
    message: 'Perdemos a conexão no caminho. Tente novamente.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  503: {
    message: 'Estamos em manutenção rápida. Voltamos logo.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
  },
  504: {
    message: 'A resposta demorou mais que o esperado.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
};

export function normalizeErrorCode(raw: number): ErrorCode {
  if (raw === 400 || raw === 401 || raw === 403 || raw === 404 || raw === 500 || raw === 502 || raw === 503 || raw === 504) {
    return raw;
  }
  return raw >= 500 ? 500 : 400;
}

interface ErrorPageProps {
  code: ErrorCode;
  onRetry?: () => void;
  onGoHome?: () => void;
  onGoLogin?: () => void;
}

export const ErrorPage: React.FC<ErrorPageProps> = ({
  code,
  onRetry,
  onGoHome,
  onGoLogin,
}) => {
  const cfg = ERROR_CONFIGS[code];

  function runAction(action?: 'retry' | 'login' | 'home' | 'reload') {
    if (action === 'login') {
      if (onGoLogin) onGoLogin();
      else window.location.href = '/login';
      return;
    }
    if (action === 'home') {
      if (onGoHome) onGoHome();
      else window.location.href = '/lobby';
      return;
    }
    if (action === 'reload') {
      window.location.reload();
      return;
    }
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  }

  return (
    <div className="min-h-screen flex flex-col tactical-bg text-[#EEF3F8]">
      <header className="h-[60px] w-full border-b border-[#1A2938] bg-[#0B121A]/95 px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => runAction('home')}
          className="cursor-pointer focus:outline-none"
        >
          <BrandLogo size="md" />
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[560px] hud-panel rounded-[2px] border border-[#24384C] px-6 py-8 sm:px-10 sm:py-10 flex flex-col items-center text-center relative overflow-hidden">
          <div
            className="w-[260px] sm:w-[320px] aspect-square flex items-center justify-center overflow-hidden rounded-[2px] select-none mb-4"
            style={{
              WebkitMaskImage:
                'radial-gradient(circle at center, rgba(0,0,0,1) 54%, rgba(0,0,0,0) 96%)',
              maskImage:
                'radial-gradient(circle at center, rgba(0,0,0,1) 54%, rgba(0,0,0,0) 96%)',
            }}
          >
            <img
              src={`/images/errors/${code}.jpeg`}
              alt={`Erro ${code}`}
              className="w-full h-full object-contain mix-blend-lighten scale-105 pointer-events-none"
            />
          </div>

          <h1 className="font-display font-bold text-[24px] sm:text-[28px] tracking-[0.02em] text-white leading-snug max-w-[420px]">
            {cfg.message}
          </h1>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => runAction(cfg.primaryAction)}
              className="h-10 px-6 rounded-[2px] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[13px] tracking-[0.06em] uppercase transition cursor-pointer"
            >
              {cfg.primaryLabel}
            </button>

            {cfg.secondaryLabel && cfg.secondaryAction && (
              <button
                type="button"
                onClick={() => runAction(cfg.secondaryAction)}
                className="h-10 px-5 rounded-[2px] bg-[#121D29] hover:bg-[#192838] border border-[#2B3F54] text-[#DFE8F0] font-display font-bold text-[13px] tracking-[0.06em] uppercase transition cursor-pointer"
              >
                {cfg.secondaryLabel}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
