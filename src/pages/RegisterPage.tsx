import React, { useState } from 'react';
import { Eye, EyeOff, Check, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { TopNavbar } from '../components/TopNavbar';
import { PageTransition } from '../components/PageTransition';
import { LgpdTermsModal } from '../components/LgpdTermsModal';
import {
  OBJECTIVES,
  PLAY_FREQUENCIES,
  RANKS_BY_GAME,
  ROLES_BY_GAME,
  SCHEDULES,
} from '../constants/gameOptions';
import type { AppRoute, GameCode, UserProfile } from '../types';
import { api } from '../services/api';

interface RegisterPageProps {
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}

const CornerBrackets: React.FC<{ color?: string }> = ({ color = 'border-[#4D6882]' }) => (
  <>
    <span className={`pointer-events-none absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 ${color}`} />
    <span className={`pointer-events-none absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 ${color}`} />
    <span className={`pointer-events-none absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 ${color}`} />
    <span className={`pointer-events-none absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 ${color}`} />
  </>
);

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate, onAuthenticated }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Passo 01
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass1, setShowPass1] = useState(false);
  const [showPass2, setShowPass2] = useState(false);
  const [acceptedLgpd, setAcceptedLgpd] = useState(true);

  // Passo 02
  const [game, setGame] = useState<GameCode>('VALORANT');
  const [games, setGames] = useState<GameCode[]>(['VALORANT']);
  const [riotId, setRiotId] = useState('');
  const [steamId, setSteamId] = useState('');
  const [discordHandle, setDiscordHandle] = useState('');
  const [rankTier, setRankTier] = useState('Diamante II');
  const [roleName, setRoleName] = useState('Flex');
  const [lgpdOpen, setLgpdOpen] = useState(false);

  // Passo 03
  const [objective, setObjective] = useState('Subir de Elo / Tryhard');
  const [schedule, setSchedule] = useState('Noite (19h – 23h)');
  const [playFrequency, setPlayFrequency] = useState('3 a 5x por semana');
  const [partyMode, setPartyMode] = useState<'solo' | 'duo' | 'grupo'>('grupo');
  const [commDiscord, setCommDiscord] = useState(true);
  const [commMic, setCommMic] = useState(true);
  const [styleCalm, setStyleCalm] = useState(true);
  const [styleNoToxic, setStyleNoToxic] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleStep1Next(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!displayName.trim() || !email.trim() || !password) {
      setError('Preencha nome de exibição, e-mail e senha.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem.');
      return;
    }
    if (!acceptedLgpd) {
      setError('Você precisa aceitar os Termos de Uso e a Política de Privacidade.');
      return;
    }
    if (!riotId) setRiotId(displayName.trim());
    setStep(2);
  }

  async function handleFinish(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        riotId: riotId.trim() || (game !== 'CS2' ? displayName.trim() : ''),
        steamId: steamId.trim(),
        discordHandle: discordHandle.trim(),
        game,
        games: games.length > 0 ? games : [game],
        rankTier,
        roleName,
        objective,
        schedule,
        playFrequency,
        partyMode,
        commDiscord,
        commMic,
        styleCalm,
        styleNoToxic,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta');
    } finally {
      setLoading(false);
    }
  }

  const stepsMeta = [
    {
      num: '01',
      id: 1 as const,
      title: 'DADOS DA CONTA',
      sub: 'Nome de exibição, e-mail e senha',
    },
    {
      num: '02',
      id: 2 as const,
      title: 'CONECTAR SERVIÇOS',
      sub: 'Discord e Riot ID — opcional',
    },
    {
      num: '03',
      id: 3 as const,
      title: 'PREFERÊNCIAS DE JOGO',
      sub: 'Objetivo, horários e convivência',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col tactical-bg relative overflow-hidden">
      <TopNavbar mode="auth-register" currentRoute="register" onNavigate={onNavigate} />

      <PageTransition routeKey="register" className="flex-1 flex flex-col">
        <main className="flex-1 flex items-center justify-center px-3.5 sm:px-4 py-5 sm:py-8">
        <div className="w-full max-w-[830px] grid grid-cols-1 md:grid-cols-[1fr_1.03fr] gap-5 items-stretch">
          {/* Card Esquerdo: Stepper vertical exato à Imagem 4 */}
          <section
            data-testid="register-hero-card"
            className="order-2 md:order-1 relative bg-[#0D1620]/90 border border-[#233649] p-5 sm:p-8 flex flex-col justify-between overflow-hidden"
          >
            <CornerBrackets color="border-[#3E5871]" />

            <svg
              className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
              viewBox="0 0 400 480"
              fill="none"
            >
              <path d="M235 0 V95 L295 155 V265 L350 320 H400" stroke="#4D7094" strokeWidth="1" />
              <path d="M300 0 V70 L360 130 H400" stroke="#4D7094" strokeWidth="1" />
              <path d="M40 240 V350 L95 405 V480" stroke="#4D7094" strokeWidth="1" />
            </svg>

            <div className="relative z-10">
              <BrandLogo size="lg" showWordmark={false} />

              <h1 className="mt-5 sm:mt-7 font-display font-bold text-[28px] sm:text-[36px] leading-[1.03] tracking-[0.02em] uppercase text-white">
                CRIE SUA CONTA
              </h1>

              <p className="mt-3 text-[13px] leading-[1.55] text-[#9EB1C3] max-w-[300px]">
                Comece criando seu acesso padrão na plataforma. As integrações opcionais vêm logo em seguida.
              </p>

              <div className="mt-8 relative">
                {/* Linha vertical pontilhada conectando os 3 passos */}
                <span className="absolute left-3.5 top-5 bottom-5 border-l border-dashed border-[#344A60]" />

                <div className="space-y-6 relative">
                  {stepsMeta.map((s) => {
                    const isActive = step === s.id;
                    const isDone = step > s.id;
                    return (
                      <div key={s.num} className="flex items-start gap-3.5">
                        <span
                          className={`w-7 h-7 rounded-[2px] flex items-center justify-center font-display font-bold text-[12px] shrink-0 relative z-10 ${
                            isActive
                              ? 'bg-[#FF3D4E] text-white shadow-[0_0_12px_rgba(255,61,78,0.5)]'
                              : isDone
                                ? 'bg-[#2DD4A0] text-[#0A1017]'
                                : 'bg-[#223140] text-[#9EB1C3]'
                          }`}
                        >
                          {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
                        </span>
                        <div className="leading-tight pt-0.5">
                          <div
                            className={`font-display font-bold text-[14px] tracking-[0.04em] uppercase ${
                              isActive ? 'text-white' : 'text-[#9FB2C4]'
                            }`}
                          >
                            {s.title}
                          </div>
                          <div className="text-[11px] text-[#7D91A5] mt-0.5">{s.sub}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Card Direito: Formulário por passo */}
          <section
            data-testid="register-form-card"
            className="order-1 md:order-2 relative bg-[#0D1620]/95 border border-[#2A4258] p-1.5"
          >
            <CornerBrackets color="border-[#527494]" />
            <div className="border border-[#1A2B3B] bg-[#0E1722]/95 p-5 sm:p-7 h-full flex flex-col justify-center">
              <div className="md:hidden mb-4 pb-3 border-b border-[#1A2B3B]">
                <div className="flex items-center justify-between text-[10px] font-display font-bold uppercase tracking-[0.06em] text-[#9FB2C4] mb-1.5">
                  <span>PASSO 0{step} / 03</span>
                  <span className="text-white">{stepsMeta[step - 1].title}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {stepsMeta.map((s) => (
                    <span
                      key={s.num}
                      className={`h-[3px] ${
                        step === s.id
                          ? 'bg-[#FF4655]'
                          : step > s.id
                            ? 'bg-[#2DD4A0]'
                            : 'bg-[#24384C]'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {error && (
                <div className="mb-3 px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[12px] text-[#FF99A1]">
                  {error}
                </div>
              )}

              {step === 1 && (
                <form onSubmit={handleStep1Next} className="space-y-3.5">
                  <div>
                    <h2 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white">
                      CRIAR CONTA
                    </h2>
                    <p className="text-[12px] text-[#8FA2B5] mt-0.5">
                      Preencha seus dados básicos para acessar o Tryhard Hub
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      NOME DE EXIBIÇÃO (NICK)
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Steffen#BR1"
                      className="th-input w-full h-11 md:h-10 px-3 bg-[#131F2C] text-[13px] text-white placeholder-[#7F95AA]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      E-MAIL
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="steffen@tryhardhub.com"
                      className="th-input w-full h-11 md:h-10 px-3 bg-[#131F2C] text-[13px] text-white placeholder-[#7F95AA]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      SENHA
                    </label>
                    <div className="relative">
                      <input
                        type={showPass1 ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="th-input w-full h-11 md:h-10 pl-3 pr-10 bg-[#131F2C] text-[13px] text-white placeholder-[#7F95AA]"
                      />
                      <button
                        type="button"
                        aria-label={showPass1 ? 'Ocultar senha' : 'Mostrar senha'}
                        onClick={() => setShowPass1((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-none text-[#8DA2B6] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
                      >
                        {showPass1 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      CONFIRMAR SENHA
                    </label>
                    <div className="relative">
                      <input
                        type={showPass2 ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="th-input w-full h-11 md:h-10 pl-3 pr-10 bg-[#131F2C] text-[13px] text-white placeholder-[#7F95AA]"
                      />
                      <button
                        type="button"
                        aria-label={showPass2 ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}
                        onClick={() => setShowPass2((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-none text-[#8DA2B6] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer"
                      >
                        {showPass2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[11px] text-[#C8D5E3] pt-0.5 text-left">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={acceptedLgpd}
                      aria-label="Aceitar Termos de Uso e Política de Privacidade"
                      onClick={() => setAcceptedLgpd((v) => !v)}
                      className={`w-4 h-4 rounded-none border-2 flex items-center justify-center shrink-0 mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655] cursor-pointer ${
                        acceptedLgpd
                          ? 'bg-white border-white text-[#0D1620]'
                          : 'bg-[#131F2C] border-[#385068]'
                      }`}
                    >
                      {acceptedLgpd && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span>
                      Li e aceito os{' '}
                      <button
                        type="button"
                        onClick={() => setLgpdOpen(true)}
                        className="text-white underline hover:text-[#2DD4A0] cursor-pointer"
                      >
                        Termos de Uso e a Política de Privacidade
                      </button>
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="th-press w-full h-11 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[14px] tracking-[0.06em] uppercase shadow-[0_6px_22px_rgba(255,61,78,0.28)] cursor-pointer mt-1"
                  >
                    CRIAR CONTA E AVANÇAR
                  </button>

                  <p className="pt-1 text-center text-[11px] text-[#90A4B8]">
                    Já possui uma conta?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="text-white underline hover:text-[#FF4655] cursor-pointer"
                    >
                      Entrar
                    </button>
                  </p>
                </form>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#8FA2B5] hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao passo 01
                  </button>

                  <div>
                    <h2 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white">
                      CONECTAR SERVIÇOS
                    </h2>
                    <p className="text-[12px] text-[#8FA2B5] mt-0.5">
                      Informe seu Riot ID e Discord ou escolha seu elo manualmente
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      JOGO PRINCIPAL E JOGOS PRATICADOS
                    </label>
                    <select
                      value={game}
                      onChange={(e) => {
                        const next = e.target.value as GameCode;
                        setGame(next);
                        setGames((prev) => (prev.includes(next) ? prev : [...prev, next]));
                        setRankTier(RANKS_BY_GAME[next][0]);
                        setRoleName('Flex');
                      }}
                      className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                    >
                      <option value="VALORANT">Valorant</option>
                      <option value="CS2">Counter-Strike 2 (CS2)</option>
                      <option value="LOL">League of Legends (LoL)</option>
                    </select>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#C8D5E3]">
                      {(['VALORANT', 'CS2', 'LOL'] as GameCode[]).map((g) => (
                        <label key={g} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={games.includes(g)}
                            onChange={() =>
                              setGames((prev) =>
                                prev.includes(g)
                                  ? prev.length > 1 && g !== game
                                    ? prev.filter((x) => x !== g)
                                    : prev
                                  : [...prev, g]
                              )
                            }
                            className="accent-[#FF4655]"
                          />
                          <span>{g}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      {game === 'CS2' ? 'STEAM ID / PERFIL (OPCIONAL)' : 'RIOT ID (OPCIONAL)'}
                    </label>
                    {game === 'CS2' ? (
                      <input
                        type="text"
                        value={steamId}
                        onChange={(e) => setSteamId(e.target.value)}
                        placeholder="Ex: 76561198000000000 ou /id/nick"
                        className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                      />
                    ) : (
                      <input
                        type="text"
                        value={riotId}
                        onChange={(e) => setRiotId(e.target.value)}
                        placeholder="Ex: Steffen#BR1"
                        className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      DISCORD (OPCIONAL)
                    </label>
                    <input
                      type="text"
                      value={discordHandle}
                      onChange={(e) => setDiscordHandle(e.target.value)}
                      placeholder="Ex: steffen_vitor"
                      className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                        ELO / CLASSIFICAÇÃO ATUAL
                      </label>
                      <select
                        value={rankTier}
                        onChange={(e) => setRankTier(e.target.value)}
                        className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                      >
                        {RANKS_BY_GAME[game].map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                        FUNÇÃO PREFERIDA
                      </label>
                      <select
                        value={roleName}
                        onChange={(e) => setRoleName(e.target.value)}
                        className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                      >
                        {ROLES_BY_GAME[game].map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="w-full h-11 rounded-[3px] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[14px] tracking-[0.06em] uppercase cursor-pointer"
                  >
                    AVANÇAR PARA PREFERÊNCIAS
                  </button>
                </div>
              )}

              {step === 3 && (
                <form onSubmit={handleFinish} className="space-y-3.5">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#8FA2B5] hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao passo 02
                  </button>

                  <div>
                    <h2 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white">
                      PREFERÊNCIAS DE JOGO
                    </h2>
                    <p className="text-[12px] text-[#8FA2B5] mt-0.5">
                      Defina como você prefere jogar e seu estilo de convivência
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                      OBJETIVO PRINCIPAL
                    </label>
                    <select
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[13px] text-white"
                    >
                      {OBJECTIVES.map((obj) => (
                        <option key={obj} value={obj}>{obj}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                        FORMATO
                      </label>
                      <select
                        value={partyMode}
                        onChange={(e) => setPartyMode(e.target.value as 'solo' | 'duo' | 'grupo')}
                        className="w-full h-10 px-2.5 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[12px] text-white"
                      >
                        <option value="grupo">Em Grupo (5v5)</option>
                        <option value="duo">Em Dupla (Duo)</option>
                        <option value="solo">Sozinho (Solo)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                        HORÁRIO
                      </label>
                      <select
                        value={schedule}
                        onChange={(e) => setSchedule(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[12px] text-white"
                      >
                        {SCHEDULES.map((sc) => (
                          <option key={sc} value={sc}>{sc}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                        FREQUÊNCIA
                      </label>
                      <select
                        value={playFrequency}
                        onChange={(e) => setPlayFrequency(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-[3px] bg-[#131F2C] border border-[#2D4359] text-[12px] text-white"
                      >
                        {PLAY_FREQUENCIES.map((freq) => (
                          <option key={freq} value={freq}>{freq}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[12px] text-[#C8D5E3]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={commDiscord}
                        onChange={(e) => setCommDiscord(e.target.checked)}
                        className="accent-[#FF4655]"
                      />
                      Discord
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={commMic}
                        onChange={(e) => setCommMic(e.target.checked)}
                        className="accent-[#FF4655]"
                      />
                      Microfone Ativo
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={styleCalm}
                        onChange={(e) => setStyleCalm(e.target.checked)}
                        className="accent-[#FF4655]"
                      />
                      Calmo / Tranquilo
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={styleNoToxic}
                        onChange={(e) => setStyleNoToxic(e.target.checked)}
                        className="accent-[#FF4655]"
                      />
                      Sem Toxicidade
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="th-press w-full h-11 rounded-none border-2 border-[#FF4655] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[14px] tracking-[0.06em] uppercase cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'FINALIZANDO...' : 'CONCLUIR CADASTRO E ENTRAR'}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
        </main>
      </PageTransition>

      {lgpdOpen && <LgpdTermsModal onClose={() => setLgpdOpen(false)} />}
    </div>
  );
};
