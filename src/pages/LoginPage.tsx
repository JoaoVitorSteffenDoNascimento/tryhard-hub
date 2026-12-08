import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, SlidersHorizontal, MonitorCheck, Users, Crosshair, Check } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { TopNavbar } from '../components/TopNavbar';
import { Footer } from '../components/Footer';
import type { AppRoute, UserProfile } from '../types';
import { api } from '../services/api';

interface LoginPageProps {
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

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, onAuthenticated }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [keepConnected, setKeepConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    if (oauthErr) {
      setError(oauthErr);
      window.history.replaceState({}, '', '/login');
    }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await api.login(email, password);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar');
    } finally {
      setLoading(false);
    }
  }

  async function handleDiscordLogin() {
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await api.getDiscordAuthUrl(false);
      if (res.configured && res.url) {
        window.location.href = res.url;
        return;
      }
      setError(res.error || 'Discord OAuth2 não configurado neste servidor.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar login com Discord');
    } finally {
      setLoading(false);
    }
  }

  function handleTrackerEntry() {
    setError('');
    setInfoMsg(
      'Crie sua conta e informe seu Riot ID no Passo 02 para sincronizar automaticamente via ParseBot / Tracker.gg!'
    );
    setTimeout(() => onNavigate('register'), 900);
  }

  return (
    <div className="min-h-screen flex flex-col tactical-bg relative overflow-hidden">
      <TopNavbar mode="auth-login" currentRoute="login" onNavigate={onNavigate} />

      <div className="pointer-events-none hidden lg:block absolute left-28 top-32 text-[9px] text-[#455B70]/70 font-mono select-none">
        <div className="text-lg leading-none mb-1">+</div>
        <div>Compatibilidade KNN</div>
        <div>Mic • Elo</div>
      </div>
      <div className="pointer-events-none hidden lg:block absolute right-24 top-32 text-[9px] text-[#455B70]/70 font-mono select-none text-right">
        <div>Matchmaking</div>
        <div className="text-lg leading-none mt-1">+</div>
      </div>
      <div className="pointer-events-none hidden lg:block absolute right-28 bottom-32 text-[9px] text-[#455B70]/70 font-mono select-none text-right">
        <div>LGPD Protegida</div>
        <div className="text-lg leading-none mt-1">+</div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[830px] grid grid-cols-1 md:grid-cols-[1fr_1.03fr] gap-5 items-stretch">
          <section className="relative bg-[#0D1620]/90 border border-[#233649] p-8 flex flex-col justify-between overflow-hidden">
            <CornerBrackets color="border-[#3E5871]" />

            <svg
              className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
              viewBox="0 0 400 480"
              fill="none"
            >
              <path d="M220 0 V90 L280 150 V260 L340 320 H400" stroke="#4D7094" strokeWidth="1" />
              <path d="M290 0 V70 L350 130 H400" stroke="#4D7094" strokeWidth="1" />
              <path d="M0 360 H90 L140 410 V480" stroke="#4D7094" strokeWidth="1" />
            </svg>

            <div className="relative z-10">
              <BrandLogo size="lg" showWordmark={false} />

              <h1 className="mt-7 font-display font-bold text-[36px] leading-[1.03] tracking-[0.02em] uppercase text-white">
                ENCONTRE SEU DUO
                <br />
                OU TIME IDEAL
              </h1>

              <p className="mt-3.5 text-[13px] leading-[1.55] text-[#9EB1C3] max-w-[300px]">
                Combine suas preferências de jogo com estatísticas reais do Tracker.gg via ParseBot e algoritmo KNN.
              </p>

              <ul className="mt-8 space-y-4">
                {[
                  {
                    icon: SlidersHorizontal,
                    text: 'Compatibilidade KNN por elo, objetivo e horários',
                  },
                  {
                    icon: MonitorCheck,
                    text: 'Estatísticas sincronizadas (Valorant • Tracker.gg)',
                  },
                  {
                    icon: Users,
                    text: 'Lobbies de 5 vagas e contato direto via Discord',
                  },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3.5 text-[13px] text-[#D7E2EC]">
                    <span className="relative w-8 h-8 flex items-center justify-center shrink-0">
                      <span className="absolute inset-0 border border-[#385068]/60" />
                      <CornerBrackets color="border-[#6F8AA3]" />
                      <Icon className="w-4 h-4 text-[#B7C8D8]" />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="relative bg-[#0D1620]/95 border border-[#2A4258] p-1.5">
            <CornerBrackets color="border-[#527494]" />
            <div className="border border-[#1A2B3B] bg-[#0E1722]/95 p-7 h-full flex flex-col justify-center">
              <h2 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white">
                ACESSAR CONTA
              </h2>
              <p className="text-[12px] text-[#8FA2B5] mt-1 mb-5">
                Entre para abrir lobbies e encontrar parceiros compatíveis
              </p>

              {error && (
                <div className="mb-3.5 px-3 py-2 rounded bg-[#FF4655]/15 border border-[#FF4655]/50 text-[12px] text-[#FF99A1]">
                  {error}
                </div>
              )}

              {infoMsg && (
                <div className="mb-3.5 px-3 py-2 rounded bg-[#2DD4A0]/12 border border-[#2DD4A0]/40 text-[12px] text-[#9DF2D5]">
                  {infoMsg}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDiscordLogin}
                  className="w-full h-10 rounded-[3px] bg-[#5865F2] hover:bg-[#6673F5] text-white font-display font-bold text-[13px] tracking-[0.05em] uppercase flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
                  </svg>
                  <span>ENTRAR COM DISCORD</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleTrackerEntry}
                  className="btn-corner-accent w-full h-10 rounded-[3px] bg-[#121D29] hover:bg-[#192837] border border-[#FF4655]/85 text-white font-display font-bold text-[13px] tracking-[0.05em] uppercase flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  <Crosshair className="w-4 h-4 text-[#FF4655]" />
                  <span>CADASTRAR COM TRACKER.GG (RIOT ID)</span>
                </button>
              </div>

              <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#223548]" />
                <span className="text-[10px] font-semibold tracking-[0.08em] text-[#7D91A5] uppercase">
                  OU ENTRE COM E-MAIL
                </span>
                <span className="h-px flex-1 bg-[#223548]" />
              </div>

              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                    E-MAIL
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-[3px] bg-[#131F2C] border border-[#324D66] focus:border-[#5D87AE] focus:outline-none text-[13px] text-white placeholder-[#5B7187]"
                    placeholder="seu@email.com"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold tracking-[0.06em] uppercase text-[#92A6BA] mb-1.5">
                    SENHA
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-10 pl-3 pr-10 rounded-[3px] bg-[#131F2C] border border-[#2B4056] focus:border-[#5D87AE] focus:outline-none text-[13px] text-white placeholder-[#5B7187]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8DA2B6] hover:text-white cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={() => setKeepConnected((v) => !v)}
                    className="inline-flex items-center gap-2 text-[11px] text-[#C8D5E3] cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-[2px] border flex items-center justify-center ${
                        keepConnected
                          ? 'bg-white border-white text-[#0D1620]'
                          : 'bg-[#131F2C] border-[#385068]'
                      }`}
                    >
                      {keepConnected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span>Manter conectado</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setInfoMsg('Entre via Discord OAuth2 ou crie uma nova conta com seu e-mail.')
                    }
                    className="text-[11px] text-[#9FB2C5] underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-[3px] bg-[#FF3D4E] hover:bg-[#FF5261] text-white font-display font-bold text-[14px] tracking-[0.06em] uppercase shadow-[0_6px_22px_rgba(255,61,78,0.28)] transition cursor-pointer disabled:opacity-60 mt-1"
                >
                  {loading ? 'ENTRANDO...' : 'ENTRAR NA PLATAFORMA'}
                </button>
              </form>

              <p className="mt-4 text-center text-[11px] text-[#90A4B8]">
                Ainda não tem conta?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="text-[#FF4655] hover:underline font-medium cursor-pointer"
                >
                  Criar conta
                </button>
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};
