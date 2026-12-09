import React from 'react';
import { SkeletonBlock, SkeletonLine } from './Skeleton';
import type { GameCode } from '../types';

export const LobbySkeleton: React.FC = () => {
  return (
    <div
      data-testid="lobby-skeleton"
      aria-busy="true"
      aria-label="Carregando lobby"
      className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-6 flex flex-col justify-between gap-5"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[225px_1fr_270px] gap-5 items-start">
        {/* Lateral Esquerda: Filtros do Grupo */}
        <aside className="hud-panel rounded-[6px] p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D2E40]">
            <SkeletonLine className="h-4 w-32" />
            <SkeletonBlock className="w-6 h-6" />
          </div>
          <div className="divide-y divide-[#1A2B3B]">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className={idx === 0 ? 'pb-3' : 'py-3'}>
                <SkeletonLine className="h-2.5 w-20" />
                <SkeletonLine className="h-3.5 w-36 mt-1.5" />
              </div>
            ))}
          </div>
        </aside>

        {/* Centro: 5 Banners Verticais em Pentágono + Botões */}
        <section className="flex flex-col items-center">
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
            {[0, 1, 2, 3, 4].map((idx) => {
              const elevated = idx === 2;
              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center ${elevated ? 'lg:-mt-2.5' : ''}`}
                >
                  <SkeletonLine className="h-[16.5px] w-28 mb-2" />
                  <div className={`relative w-full ${elevated ? 'h-[454px]' : 'h-[438px]'}`}>
                    <div
                      className="absolute inset-0 bg-[#101C28] overflow-hidden"
                      style={{
                        clipPath: 'polygon(0 0, 100% 0, 100% 89%, 50% 100%, 0 89%)',
                      }}
                    >
                      <div className="h-full flex flex-col justify-between p-3.5 pb-11">
                        {/* Placeholder da arte */}
                        <SkeletonBlock className="w-full h-[54%]" />

                        {/* Nick, elo, compatibilidade, stats e botão */}
                        <div className="flex flex-col items-center gap-2">
                          <SkeletonLine className="h-4 w-24" />
                          <SkeletonLine className="h-3 w-20" />
                          <SkeletonBlock className="h-5 w-24" />

                          <div className="w-full mt-1 pt-2 border-t border-[#263B50] grid grid-cols-3 gap-1.5">
                            <SkeletonBlock className="h-7 w-full" />
                            <SkeletonBlock className="h-7 w-full" />
                            <SkeletonBlock className="h-7 w-full" />
                          </div>

                          <SkeletonBlock className="mt-1 w-[112px] h-7" />
                        </div>
                      </div>
                    </div>

                    <svg
                      viewBox="0 0 200 440"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full z-10"
                    >
                      <polygon
                        points="1,1 199,1 199,391 100,439 1,391"
                        fill="none"
                        stroke="#32485E"
                        strokeWidth="1.5"
                      />
                      <polygon
                        points="5,5 195,5 195,388 100,434 5,388"
                        fill="none"
                        stroke="#253A4E"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <SkeletonBlock className="h-11 w-[172px]" />
            <SkeletonBlock className="h-[52px] w-[236px]" />
            <SkeletonBlock className="h-11 w-[138px]" />
          </div>
        </section>

        {/* Lateral Direita: Disponíveis Agora + Meus Grupos Fixos */}
        <aside className="flex flex-col gap-4">
          <div className="hud-panel rounded-[6px] p-4">
            <div className="flex items-center gap-2 mb-3">
              <SkeletonBlock className="w-2.5 h-2.5" />
              <SkeletonLine className="h-4 w-36" />
            </div>
            <div className="space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="rounded-[4px] bg-[#121D29]/90 border border-[#213346] px-2.5 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SkeletonBlock className="w-8 h-8 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <SkeletonLine className="h-3 w-28" />
                      <SkeletonLine className="h-2.5 w-20" />
                    </div>
                  </div>
                  <SkeletonBlock className="w-7 h-7 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="hud-panel rounded-[6px] p-4">
            <div className="flex items-center justify-between mb-3">
              <SkeletonLine className="h-4 w-36" />
              <SkeletonLine className="h-3.5 w-10" />
            </div>
            <div className="space-y-2">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="rounded-[4px] p-2.5 border border-[#1C2C3D] bg-[#101A24]/70 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <SkeletonLine className="h-3.5 w-28" />
                    <SkeletonBlock className="w-10 h-4" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2, 3, 4].map((slot) => (
                      <SkeletonBlock key={slot} className="w-6 h-6" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const FindPartnersSkeleton: React.FC = () => {
  return (
    <div
      data-testid="partners-skeleton"
      aria-busy="true"
      aria-label="Carregando parceiros"
      className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-5"
    >
      <div className="mb-4">
        <SkeletonLine className="h-6 w-72" />
        <SkeletonLine className="h-3.5 w-96 max-w-full mt-2" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr_305px] gap-4 items-start">
        {/* Lateral Esquerda: Filtros de Busca */}
        <aside className="hud-panel rounded-[6px] p-4 space-y-4">
          <SkeletonLine className="h-4 w-36" />
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="space-y-1.5">
              <SkeletonLine className="h-3 w-24" />
              <SkeletonBlock className="h-9 w-full" />
            </div>
          ))}
          <div className="space-y-2 pt-1">
            <SkeletonLine className="h-3 w-28" />
            <SkeletonLine className="h-4 w-40" />
            <SkeletonLine className="h-4 w-36" />
          </div>
          <div className="pt-2 flex items-center gap-3">
            <SkeletonBlock className="h-9 flex-1" />
            <SkeletonLine className="h-4 w-20" />
          </div>
        </aside>

        {/* Centro: Lista Horizontal de Parceiros */}
        <section className="hud-panel rounded-[6px] p-4">
          <SkeletonLine className="h-4 w-72 mb-3.5" />
          <div className="space-y-3">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-[4px] bg-[#121D29]/90 border border-[#22364A] p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <SkeletonBlock className="w-11 h-11 shrink-0" />
                    <div className="space-y-2 flex-1 min-w-0">
                      <SkeletonLine className="h-4 w-44 max-w-full" />
                      <SkeletonLine className="h-3 w-64 max-w-full" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <SkeletonBlock className="w-8 h-8" />
                    <SkeletonBlock className="w-8 h-8" />
                    <SkeletonBlock className="w-8 h-8" />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <SkeletonBlock className="h-5 w-20" />
                  <SkeletonBlock className="h-5 w-24" />
                  <SkeletonBlock className="h-5 w-16" />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <SkeletonBlock className="h-8 w-full" />
                  <SkeletonBlock className="h-8 w-full" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Lateral Direita: Grupos Salvos + Avaliação */}
        <aside className="space-y-4">
          <div className="hud-panel rounded-[6px] p-4 space-y-3">
            <SkeletonLine className="h-4 w-40" />
            {[0, 1].map((idx) => (
              <div key={idx} className="rounded-[4px] bg-[#121D29]/90 border border-[#213346] p-3 space-y-2.5">
                <SkeletonLine className="h-3.5 w-32" />
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4].map((slot) => (
                    <SkeletonBlock key={slot} className="w-8 h-8" />
                  ))}
                </div>
                <SkeletonBlock className="h-8 w-full" />
              </div>
            ))}
            <SkeletonBlock className="h-9 w-full" />
          </div>

          <div className="hud-panel rounded-[6px] p-4 space-y-2.5">
            <SkeletonLine className="h-4 w-36" />
            <SkeletonLine className="h-3 w-48" />
            <SkeletonBlock className="h-8 w-full" />
          </div>
        </aside>
      </div>
    </div>
  );
};

export const ProfileSkeleton: React.FC<{ selectedGame?: GameCode }> = ({ selectedGame = 'VALORANT' }) => {
  const statCount = selectedGame === 'CS2' ? 5 : 4;

  return (
    <div
      data-testid="profile-skeleton"
      aria-busy="true"
      aria-label="Carregando perfil"
      className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-5"
    >
      <SkeletonLine className="h-6 w-64 mb-4" />

      <div className="grid grid-cols-1 lg:grid-cols-[295px_1fr_305px] gap-4 items-start">
        {/* Coluna Esquerda: Perfil, Reputação, Preferências e Contatos */}
        <aside className="hud-panel rounded-[6px] p-4">
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#1C2D3F]">
            <SkeletonBlock className="w-[68px] h-[68px] shrink-0" />
            <div className="space-y-2 flex-1">
              <SkeletonLine className="h-4 w-28" />
              <SkeletonLine className="h-3 w-24" />
              <SkeletonBlock className="h-5 w-24" />
            </div>
          </div>

          <div className="py-4 border-b border-[#1C2D3F] space-y-2.5">
            <SkeletonLine className="h-3.5 w-44" />
            <SkeletonLine className="h-5 w-28" />
            <div className="flex gap-1.5">
              <SkeletonBlock className="h-5 w-24" />
              <SkeletonBlock className="h-5 w-20" />
            </div>
          </div>

          <div className="py-4 border-b border-[#1C2D3F] space-y-2">
            <SkeletonLine className="h-3.5 w-48 mb-2.5" />
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="grid grid-cols-[88px_1fr] gap-2">
                <SkeletonLine className="h-3 w-16" />
                <SkeletonLine className="h-3 w-32" />
              </div>
            ))}
          </div>

          <div className="py-4 space-y-2.5">
            <SkeletonLine className="h-3.5 w-36" />
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="grid grid-cols-[88px_1fr] gap-2">
                <SkeletonLine className="h-3 w-16" />
                <SkeletonLine className="h-3 w-36" />
              </div>
            ))}
          </div>

          <SkeletonBlock className="w-full h-9" />
        </aside>

        {/* Coluna Central: Stats, Destaques e 5 Partidas Recentes */}
        <section className="hud-panel rounded-[6px] p-4">
          <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1.5">
              <SkeletonLine className="h-4 w-44" />
              <SkeletonLine className="h-3 w-52" />
            </div>
            <SkeletonBlock className="h-8 w-40" />
          </div>

          <div className={`grid grid-cols-2 ${selectedGame === 'CS2' ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-2.5 mb-4`}>
            {Array.from({ length: statCount }, (_, idx) => (
              <div
                key={idx}
                className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 flex flex-col items-center gap-2"
              >
                <SkeletonLine className="h-3 w-14" />
                <SkeletonLine className="h-7 w-16" />
                <SkeletonLine className="h-4 w-20" />
              </div>
            ))}
          </div>

          <div className="mb-4">
            <SkeletonLine className="h-3.5 w-48 mb-2" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="rounded-[4px] bg-[#121D29] border border-[#223548] p-3 space-y-2.5">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#1E2F41]">
                    <SkeletonBlock className="w-9 h-9 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <SkeletonLine className="h-3.5 w-20" />
                      <SkeletonLine className="h-2.5 w-16" />
                    </div>
                  </div>
                  <SkeletonLine className="h-3 w-full" />
                  <SkeletonLine className="h-3 w-full" />
                </div>
              ))}
            </div>
          </div>

          <div>
            <SkeletonLine className="h-3.5 w-56 mb-2" />
            <div className="space-y-2">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-[46px] rounded-[3px] bg-[#121D29] border border-[#223548] px-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <SkeletonBlock className="w-7 h-7 shrink-0" />
                    <SkeletonLine className="h-3.5 w-44" />
                  </div>
                  <SkeletonLine className="h-3.5 w-14" />
                </div>
              ))}
            </div>
          </div>

          <SkeletonBlock className="mt-3.5 w-full h-9" />
        </section>

        {/* Coluna Direita: Grupos Salvos + Notificações */}
        <aside className="space-y-3.5">
          <div className="hud-panel rounded-[6px] p-4 space-y-3">
            <SkeletonLine className="h-4 w-40" />
            {[0, 1].map((idx) => (
              <div key={idx} className="rounded-[4px] bg-[#121D29]/90 border border-[#213346] p-3 space-y-2.5">
                <SkeletonLine className="h-3.5 w-32" />
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4].map((slot) => (
                    <SkeletonBlock key={slot} className="w-8 h-8" />
                  ))}
                </div>
                <SkeletonBlock className="h-8 w-full" />
              </div>
            ))}
            <SkeletonBlock className="h-9 w-full" />
          </div>

          <div className="hud-panel rounded-[6px] p-4 space-y-2">
            <SkeletonLine className="h-4 w-28" />
            <SkeletonLine className="h-3.5 w-full" />
            <SkeletonLine className="h-3.5 w-4/5" />
          </div>
        </aside>
      </div>
    </div>
  );
};
