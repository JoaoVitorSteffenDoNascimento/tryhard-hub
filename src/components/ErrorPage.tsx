import React from 'react';
import { BrandLogo } from './BrandLogo';
import { TacticalImage } from './TacticalImage';

export type ErrorCode = 400 | 401 | 403 | 404 | 500 | 502 | 503 | 504;

interface ErrorConfig {
  message: string;
  subtitle: string;
  primaryLabel: string;
  primaryAction: 'retry' | 'login' | 'home' | 'reload';
  secondaryLabel?: string;
  secondaryAction?: 'retry' | 'login' | 'home';
}

export const ERROR_CONFIGS: Record<ErrorCode, ErrorConfig> = {
  400: {
    message: 'Algo deu errado com essa ação.',
    subtitle: 'Confira os dados e tente de novo ou volte para o lobby.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  401: {
    message: 'Entre na sua conta para continuar.',
    subtitle: 'Sua sessão expirou ou você ainda não entrou no Tryhard Hub.',
    primaryLabel: 'Ir para o login',
    primaryAction: 'login',
  },
  403: {
    message: 'Você não tem permissão para acessar esta área.',
    subtitle: 'Esta área é restrita. Volte para o lobby para continuar jogando.',
    primaryLabel: 'Voltar ao lobby',
    primaryAction: 'home',
  },
  404: {
    message: 'Essa página sumiu do mapa.',
    subtitle: 'O endereço pode estar incorreto ou o conteúdo não existe mais.',
    primaryLabel: 'Voltar ao lobby',
    primaryAction: 'home',
  },
  500: {
    message: 'Tivemos uma instabilidade por aqui.',
    subtitle: 'Recarregue a página em instantes ou volte para o lobby.',
    primaryLabel: 'Recarregar',
    primaryAction: 'reload',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  502: {
    message: 'Perdemos a conexão no caminho.',
    subtitle: 'A conexão oscilou por um momento. Tente novamente agora.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
    secondaryLabel: 'Voltar ao lobby',
    secondaryAction: 'home',
  },
  503: {
    message: 'Estamos em manutenção rápida.',
    subtitle: 'Voltamos em instantes para você encontrar seu próximo squad.',
    primaryLabel: 'Tentar novamente',
    primaryAction: 'retry',
  },
  504: {
    message: 'A resposta demorou mais que o esperado.',
    subtitle: 'O retorno atrasou dessa vez. Tente novamente ou volte ao lobby.',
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
      <header className="h-[60px] w-full border-b border-[#1A2938] bg-[#0B121A]/95 px-3.5 sm:px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => runAction('home')}
          className="cursor-pointer focus:outline-none"
        >
          <BrandLogo size="md" />
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-3.5 sm:px-5 py-6 sm:py-10">
        <div
          data-testid="error-page-card"
          data-error-code={code}
          className="w-full max-w-[560px] hud-panel th-error-card px-5 py-7 sm:px-10 sm:py-10 flex flex-col items-center text-center relative overflow-hidden"
        >
          <span aria-hidden="true" className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF4655]/80" />

          <div
            data-testid="error-page-art"
            className="th-error-art-frame th-error-art-enter w-[min(220px,68vw)] sm:w-[290px] aspect-square flex items-center justify-center overflow-hidden select-none mb-5 relative"
          >
            <div
              className="w-full h-full flex items-center justify-center"
              style={{
                WebkitMaskImage:
                  'radial-gradient(circle at center, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
                maskImage:
                  'radial-gradient(circle at center, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
              }}
            >
              <TacticalImage
                src={`/images/errors/${code}.jpeg`}
                alt={`Ilustração de aviso ${code}`}
                width={290}
                height={290}
                className="w-full h-full object-contain pointer-events-none select-none"
              />
            </div>
          </div>

          <div data-testid="error-page-copy" className="th-error-copy-enter flex flex-col items-center">
            <h1 className="font-display font-bold text-[24px] sm:text-[28px] tracking-[0.02em] text-white leading-snug max-w-[430px]">
              {cfg.message}
            </h1>
            <p className="mt-2 text-[13px] sm:text-[14px] text-[#95A9BD] leading-relaxed max-w-[410px]">
              {cfg.subtitle}
            </p>

            <div className="mt-6 w-full sm:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => runAction(cfg.primaryAction)}
                className="th-press min-h-[44px] sm:h-10 px-6 rounded-none border-2 border-[#FF4655] bg-[#FF4655] hover:bg-[#FF5B69] text-white font-display font-bold text-[13px] tracking-[0.06em] uppercase cursor-pointer"
              >
                {cfg.primaryLabel}
              </button>

              {cfg.secondaryLabel && cfg.secondaryAction && (
                <button
                  type="button"
                  onClick={() => runAction(cfg.secondaryAction)}
                  className="th-press min-h-[44px] sm:h-10 px-5 rounded-none border-2 border-[#2B3F54] hover:border-[#426282] bg-[#121D29] hover:bg-[#192838] text-[#DFE8F0] font-display font-bold text-[13px] tracking-[0.06em] uppercase cursor-pointer"
                >
                  {cfg.secondaryLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
