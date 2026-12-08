import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Star } from 'lucide-react';
import { RankBadge } from '../components/RankBadge';
import { SavedGroupsCard } from '../components/SavedGroupsCard';
import {
  ELO_RANGES_BY_GAME,
  GAME_META,
  getVisualAssetForGame,
  PLAY_FREQUENCIES,
  resolveGameProfile,
  ROLES_BY_GAME,
} from '../constants/gameOptions';
import type {
  AvailabilityNotification,
  FeedbackSummary,
  FixedGroup,
  GameCode,
  UserProfile,
} from '../types';

export interface PartnerFilters {
  objective: string;
  eloRange: string;
  schedule: string;
  partyMode: string;
  playFrequency: string;
  role: string;
  discord: boolean;
  mic: boolean;
  calm: boolean;
  noToxic: boolean;
  focused: boolean;
}

interface FindPartnersPageProps {
  selectedGame: GameCode;
  players: UserProfile[];
  totalOnline: number;
  activeGroup: FixedGroup;
  groups: FixedGroup[];
  notifications: AvailabilityNotification[];
  invitedUserIds: Set<number>;
  filters: PartnerFilters;
  feedbackSummary: FeedbackSummary | null;
  onSubmitFeedback: (rating: number, comment?: string) => Promise<void>;
  onApplyFilters: (filters: PartnerFilters) => void;
  onClearFilters: () => void;
  onInvitePlayer: (groupId: number, userId: number) => void;
  onInspectPlayer: (user: UserProfile) => void;
  onOpenLobby: (groupId: number) => void;
  onCreateGroup: () => void;
}

export const FindPartnersPage: React.FC<FindPartnersPageProps> = ({
  selectedGame,
  players,
  totalOnline,
  activeGroup,
  groups,
  notifications,
  invitedUserIds,
  filters,
  feedbackSummary,
  onSubmitFeedback,
  onApplyFilters,
  onClearFilters,
  onInvitePlayer,
  onInspectPlayer,
  onOpenLobby,
  onCreateGroup,
}) => {
  const [draft, setDraft] = useState<PartnerFilters>(filters);
  const [eloDropdownOpen, setEloDropdownOpen] = useState(false);
  const [fbRating, setFbRating] = useState<number>(feedbackSummary?.userRating || 5);
  const [fbComment, setFbComment] = useState(feedbackSummary?.userComment || '');
  const [fbSaving, setFbSaving] = useState(false);

  const eloRanges = ELO_RANGES_BY_GAME[selectedGame] || ELO_RANGES_BY_GAME.VALORANT;
  const roleOptions = ROLES_BY_GAME[selectedGame] || ROLES_BY_GAME.VALORANT;

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      eloRange: 'todos',
      role: 'Todas',
    }));
    setEloDropdownOpen(false);
  }, [selectedGame]);

  const memberIds = new Set(activeGroup.members.map((m) => m.user.id));
  const currentEloOption = eloRanges.find((e) => e.value === draft.eloRange) || eloRanges[0];

  const CheckboxRow: React.FC<{
    label: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ label, checked, onChange }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5 text-[13px] text-[#DCE5EE] hover:text-white cursor-pointer w-full text-left"
    >
      <span
        className={`w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition ${
          checked
            ? 'bg-[#E8EEF4] border-[#E8EEF4] text-[#0D1620]'
            : 'bg-[#121D29] border-[#385068]'
        }`}
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
      <span>{label}</span>
    </button>
  );

  return (
    <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-5">
      <div className="mb-4">
        <h1 className="font-display font-bold text-[24px] tracking-[0.03em] uppercase text-white leading-none">
          BUSCAR PARCEIROS &nbsp;•&nbsp; {GAME_META[selectedGame].shortName}
        </h1>
        <p className="text-[12px] text-[#8FA2B5] mt-1">
          Jogadores ordenados por afinidade com suas preferências, elo, estatísticas e objetivos
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr_305px] gap-4 items-start">
        <aside className="hud-panel rounded-[6px] p-4">
          <h2 className="font-display font-bold text-[15px] tracking-[0.04em] uppercase text-white mb-4">
            FILTROS DE BUSCA
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                Objetivo
              </label>
              <div className="relative">
                <select
                  value={draft.objective}
                  onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
                  className="w-full h-9 pl-3 pr-8 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white appearance-none focus:outline-none focus:border-[#496D8F] cursor-pointer"
                >
                  <option value="Todos">Todos os Objetivos</option>
                  <option value="Subir de Elo / Tryhard">Subir de Elo / Tryhard</option>
                  <option value="Evoluir / Melhorar no Jogo">Evoluir / Melhorar no Jogo</option>
                  <option value="Scrims / Campeonatos">Scrims / Campeonatos</option>
                  <option value="Competitivo Casual">Competitivo Casual</option>
                  <option value="Diversão">Diversão / Sem Pressão</option>
                </select>
                <ChevronDown className="pointer-events-none w-4 h-4 text-[#8DA2B6] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="relative">
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                Elo / Classificação
              </label>
              <button
                type="button"
                onClick={() => setEloDropdownOpen((v) => !v)}
                className="w-full h-9 px-3 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <RankBadge rankTier={currentEloOption.sampleRank} game={selectedGame} size="xs" showLabel={false} />
                  <span>{currentEloOption.label}</span>
                </span>
                <ChevronDown className="w-4 h-4 text-[#8DA2B6] shrink-0" />
              </button>

              {eloDropdownOpen && (
                <div className="absolute left-0 right-0 top-[62px] rounded bg-[#101A25] border border-[#273D53] shadow-2xl py-1 z-30">
                  {eloRanges.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDraft({ ...draft, eloRange: opt.value });
                        setEloDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-[12px] text-[#DCE6F0] hover:bg-[#1A2B3C] cursor-pointer flex items-center gap-2"
                    >
                      <RankBadge rankTier={opt.sampleRank} game={selectedGame} size="xs" showLabel={false} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                {selectedGame === 'LOL' ? 'Rota' : 'Função'}
              </label>
              <div className="relative">
                <select
                  value={draft.role || 'Todas'}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  className="w-full h-9 pl-3 pr-8 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white appearance-none focus:outline-none focus:border-[#496D8F] cursor-pointer"
                >
                  <option value="Todas">Todas as {selectedGame === 'LOL' ? 'Rotas' : 'Funções'}</option>
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none w-4 h-4 text-[#8DA2B6] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                Horário
              </label>
              <div className="relative">
                <select
                  value={draft.schedule}
                  onChange={(e) => setDraft({ ...draft, schedule: e.target.value })}
                  className="w-full h-9 pl-3 pr-8 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white appearance-none focus:outline-none focus:border-[#496D8F] cursor-pointer"
                >
                  <option value="Todos">Qualquer Horário</option>
                  <option value="Manhã (08h – 12h)">Manhã (08h – 12h)</option>
                  <option value="Tarde (14h – 18h)">Tarde (14h – 18h)</option>
                  <option value="Noite (19h – 23h)">Noite (19h – 23h)</option>
                  <option value="Madrugada (23h – 03h)">Madrugada (23h – 03h)</option>
                  <option value="Flexível / Fins de Semana">Flexível / Fins de Semana</option>
                </select>
                <ChevronDown className="pointer-events-none w-4 h-4 text-[#8DA2B6] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                Como prefere jogar
              </label>
              <div className="relative">
                <select
                  value={draft.partyMode}
                  onChange={(e) => setDraft({ ...draft, partyMode: e.target.value })}
                  className="w-full h-9 pl-3 pr-8 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white appearance-none focus:outline-none focus:border-[#496D8F] cursor-pointer"
                >
                  <option value="todos">Todas as Formas</option>
                  <option value="grupo">Em Grupo (5v5)</option>
                  <option value="duo">Em Dupla (Duo)</option>
                  <option value="solo">Sozinho (Solo)</option>
                </select>
                <ChevronDown className="pointer-events-none w-4 h-4 text-[#8DA2B6] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#C5D2DF] mb-1.5">
                Frequência de jogo
              </label>
              <div className="relative">
                <select
                  value={draft.playFrequency}
                  onChange={(e) => setDraft({ ...draft, playFrequency: e.target.value })}
                  className="w-full h-9 pl-3 pr-8 rounded-[4px] bg-[#131F2C] border border-[#263B50] text-[13px] text-white appearance-none focus:outline-none focus:border-[#496D8F] cursor-pointer"
                >
                  <option value="Todos">Qualquer Frequência</option>
                  {PLAY_FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>{freq}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none w-4 h-4 text-[#8DA2B6] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <div className="text-[12px] font-medium text-[#C5D2DF] mb-2">Comunicação</div>
              <div className="space-y-2">
                <CheckboxRow
                  label="Discord"
                  checked={draft.discord}
                  onChange={(v) => setDraft({ ...draft, discord: v })}
                />
                <CheckboxRow
                  label="Microfone Ativo"
                  checked={draft.mic}
                  onChange={(v) => setDraft({ ...draft, mic: v })}
                />
              </div>
            </div>

            <div>
              <div className="text-[12px] font-medium text-[#C5D2DF] mb-2">Estilo de Jogo</div>
              <div className="space-y-2">
                <CheckboxRow
                  label="Calmo"
                  checked={draft.calm}
                  onChange={(v) => setDraft({ ...draft, calm: v })}
                />
                <CheckboxRow
                  label="Sem Toxicidade"
                  checked={draft.noToxic}
                  onChange={(v) => setDraft({ ...draft, noToxic: v })}
                />
                <CheckboxRow
                  label="Focado"
                  checked={draft.focused}
                  onChange={(v) => setDraft({ ...draft, focused: v })}
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onApplyFilters(draft)}
                className="flex-1 h-9 rounded-[3px] bg-[#E7EDF3] hover:bg-white text-[#0D1620] font-display font-bold text-[12px] tracking-[0.06em] uppercase transition cursor-pointer"
              >
                APLICAR FILTROS
              </button>
              <button
                type="button"
                onClick={() => {
                  const clean: PartnerFilters = {
                    objective: 'Todos',
                    eloRange: 'todos',
                    schedule: 'Todos',
                    partyMode: 'todos',
                    playFrequency: 'Todos',
                    role: 'Todas',
                    discord: false,
                    mic: false,
                    calm: false,
                    noToxic: false,
                    focused: false,
                  };
                  setDraft(clean);
                  onClearFilters();
                }}
                className="text-[12px] text-[#9FB2C5] hover:text-white whitespace-nowrap px-1 cursor-pointer"
              >
                Limpar Filtros
              </button>
            </div>
          </div>
        </aside>

        <section className="hud-panel rounded-[6px] p-4">
          <h2 className="font-display font-bold text-[15px] tracking-[0.04em] uppercase text-white mb-3.5">
            PARCEIROS COMPATÍVEIS ENCONTRADOS ({totalOnline} ONLINE)
          </h2>

          <div className="max-h-[615px] overflow-y-auto custom-scroll pr-1.5 space-y-3">
            {players.length === 0 ? (
              <div className="rounded-[4px] bg-[#121D29] border border-[#223548] p-7 text-center text-[13px] text-[#93A7BA] space-y-1.5">
                <div className="text-white font-semibold">Nenhum parceiro encontrado ainda</div>
                <p className="text-[12px] text-[#7D92A7]">
                  Ainda não há outros jogadores disponíveis para {selectedGame}. Assim que novos jogadores entrarem, os mais compatíveis aparecerão aqui.
                </p>
              </div>
            ) : (
              players.map((player) => {
                const alreadyInGroup = memberIds.has(player.id);
                const inviteSent = invitedUserIds.has(player.id);
                const gp = resolveGameProfile(player, selectedGame);
                const icons =
                  gp.topIcons && gp.topIcons.length > 0
                    ? gp.topIcons
                    : [gp.avatarItem || player.avatarAgent];
                const kdVal = gp.kdRatio ?? player.kdRatio ?? 0;
                const wrVal = gp.winRate ?? player.winRate ?? 0;
                const adrVal = gp.adr ?? player.adr ?? 0;
                const kdaVal = gp.kda ?? kdVal;
                const csMinVal = gp.csPerMin ?? 0;
                const kpVal = gp.kpPct ?? 0;
                const ratingVal = gp.rating ?? 0;
                const verifiedStats = gp.statsVerified ?? player.statsVerified;

                return (
                  <article
                    key={player.id}
                    className="rounded-[4px] bg-[#121D29]/90 border border-[#22364A] hover:border-[#324E69] p-3.5 transition"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={
                            player.discordAvatarUrl ||
                            getVisualAssetForGame(selectedGame, gp.avatarItem || player.avatarAgent, gp.roleName, 'icon')
                          }
                          alt={player.displayName}
                          className="w-11 h-11 rounded-full object-cover border border-[#38526B] bg-[#0B121A] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-white truncate flex items-center gap-1.5 flex-wrap">
                            <span className="truncate">{player.displayName}</span>
                            {verifiedStats ? (
                              <span
                                title="Conta e estatísticas verificadas"
                                className="px-1.5 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[9px] font-bold uppercase text-[#2DD4A0] shrink-0"
                              >
                                Verificado ✓
                              </span>
                            ) : player.riotVerified && selectedGame === 'VALORANT' ? (
                              <>
                                <span
                                  title="Conta Riot verificada"
                                  className="px-1.5 py-0.5 rounded bg-[#2DD4A0]/15 border border-[#2DD4A0]/40 text-[9px] font-bold uppercase text-[#2DD4A0] shrink-0"
                                >
                                  Riot ✓
                                </span>
                                <span
                                  title="Estatísticas e ranking informados manualmente"
                                  className="px-1.5 py-0.5 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/35 text-[9px] font-semibold uppercase text-[#FCD34D] shrink-0"
                                >
                                  Stats não verificados
                                </span>
                              </>
                            ) : (
                              <span
                                title="Ranking e estatísticas informados manualmente pelo jogador"
                                className="px-1.5 py-0.5 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/35 text-[9px] font-semibold uppercase text-[#FCD34D] shrink-0"
                              >
                                Não verificado
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[#B7C7D6] flex items-center gap-1.5 flex-wrap">
                            <RankBadge rankTier={gp.rankTier || player.rankTier} game={selectedGame} size="xs" />
                            <span className="text-[#6E8499]">•</span>
                            <span className="text-[#C8D5E3]">{gp.roleName || player.roleName}</span>
                            <span className="text-[#6E8499]">•</span>
                            <span className="text-[#2DD4A0] font-semibold">
                              Compatibilidade: {player.compatibility ?? 85}%
                            </span>
                            {selectedGame === 'LOL' ? (
                              (kdaVal > 0 || wrVal > 0 || csMinVal > 0) && (
                                <>
                                  <span className="text-[#6E8499]">•</span>
                                  <span className="text-[11px] text-[#A2B6C9]">
                                    KDA {kdaVal.toFixed(2)} • WR {wrVal.toFixed(0)}% • {csMinVal.toFixed(1)} CS/m{kpVal > 0 ? ` • KP ${Math.round(kpVal)}%` : ''}
                                  </span>
                                </>
                              )
                            ) : selectedGame === 'CS2' ? (
                              (kdVal > 0 || wrVal > 0 || adrVal > 0 || ratingVal > 0) && (
                                <>
                                  <span className="text-[#6E8499]">•</span>
                                  <span className="text-[11px] text-[#A2B6C9]">
                                    K/D {kdVal.toFixed(2)} • WR {wrVal.toFixed(0)}% • ADR {Math.round(adrVal)}{ratingVal > 0 ? ` • RTG ${ratingVal.toFixed(2)}` : ''}
                                  </span>
                                </>
                              )
                            ) : (
                              (kdVal > 0 || wrVal > 0 || adrVal > 0) && (
                                <>
                                  <span className="text-[#6E8499]">•</span>
                                  <span className="text-[11px] text-[#A2B6C9]">
                                    K/D {kdVal.toFixed(2)} • WR {wrVal.toFixed(0)}% • ADR {Math.round(adrVal)}
                                  </span>
                                </>
                              )
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {icons.slice(0, 3).map((itemSlug, i) => (
                          <img
                            key={`${player.id}-ag-${i}`}
                            src={getVisualAssetForGame(selectedGame, itemSlug, gp.roleName, 'icon')}
                            alt={itemSlug}
                            className="w-8 h-8 rounded-full object-cover border border-[#344B61] bg-[#0B121A]"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {player.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full bg-[#182534] border border-[#283B4E] text-[11px] text-[#C8D5E3]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {player.knnBreakdown && (
                      <div className="mt-2 text-[11px] text-[#8FA2B5] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span>Obj <strong className="text-white">{player.knnBreakdown.objetivo}%</strong></span>
                        <span>•</span>
                        <span>Conv <strong className="text-white">{player.knnBreakdown.convivencia}%</strong></span>
                        <span>•</span>
                        <span>Com <strong className="text-white">{player.knnBreakdown.comunicacao}%</strong></span>
                        <span>•</span>
                        <span>Elo <strong className="text-white">{player.knnBreakdown.elo}%</strong></span>
                      </div>
                    )}

                    {((player.matchReasons && player.matchReasons.length > 0) ||
                      (player.matchMismatches && player.matchMismatches.length > 0)) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {player.matchReasons?.slice(0, 3).map((reason) => (
                          <span
                            key={reason}
                            className="px-2 py-0.5 rounded bg-[#2DD4A0]/10 border border-[#2DD4A0]/35 text-[10px] text-[#7EF0CB]"
                          >
                            ✓ {reason}
                          </span>
                        ))}
                        {player.matchMismatches?.[0] && (
                          <span className="px-2 py-0.5 rounded bg-[#FBBF24]/10 border border-[#FBBF24]/35 text-[10px] text-[#FDE68A]">
                            ! {player.matchMismatches[0]}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={alreadyInGroup || inviteSent}
                        onClick={() => onInvitePlayer(activeGroup.id, player.id)}
                        className={`h-8 rounded-[3px] font-display font-bold text-[12px] tracking-[0.05em] uppercase transition cursor-pointer ${
                          alreadyInGroup
                            ? 'bg-[#2DD4A0]/15 border border-[#2DD4A0]/45 text-[#2DD4A0] cursor-default'
                            : inviteSent
                              ? 'bg-[#1B2B3C] border border-[#324D68] text-[#9EB5CC] cursor-default'
                              : 'bg-[#E7EDF3] hover:bg-white text-[#0D1620]'
                        }`}
                      >
                        {alreadyInGroup
                          ? 'JÁ ESTÁ NO GRUPO ✓'
                          : inviteSent
                            ? 'CONVITE ENVIADO ✓'
                            : 'CONVIDAR PARA GRUPO'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectPlayer(player)}
                        className="h-8 rounded-[3px] bg-[#131F2C] hover:bg-[#1C2D40] border border-[#2D4359] text-[#E4ECF4] font-display font-bold text-[12px] tracking-[0.05em] uppercase transition cursor-pointer"
                      >
                        VER PERFIL
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <SavedGroupsCard
            groups={groups}
            notifications={notifications}
            selectedGame={selectedGame}
            onOpenLobby={onOpenLobby}
            onInviteToGroup={(groupId) => {
              const firstCandidate = players.find((p) => !memberIds.has(p.id));
              if (firstCandidate) onInvitePlayer(groupId, firstCandidate.id);
            }}
            onCreateGroup={onCreateGroup}
          />

          <div className="hud-panel rounded-[6px] p-4 space-y-2.5 text-[12px]">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[13px] uppercase tracking-[0.04em] text-white">
                Avalie as Sugestões
              </h3>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  feedbackSummary?.goalMet
                    ? 'bg-[#2DD4A0]/15 text-[#2DD4A0] border border-[#2DD4A0]/40'
                    : 'bg-[#182635] text-[#9EB2C5] border border-[#2A3F54]'
                }`}
              >
                {feedbackSummary && feedbackSummary.totalCount > 0
                  ? `${feedbackSummary.averageRating.toFixed(2)} / 5`
                  : 'Sem avaliações'}
              </span>
            </div>
            <p className="text-[11px] text-[#8EA3B7]">
              O que você achou das sugestões de parceiros?{' '}
              {feedbackSummary && feedbackSummary.totalCount > 0 && `(${feedbackSummary.totalCount} votos)`}
            </p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setFbRating(n)}
                  className="p-1 rounded bg-[#121D29] border border-[#24394E] cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${
                      n <= fbRating ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-[#4B6278]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              placeholder="As sugestões combinaram com seu objetivo?"
              className="w-full h-8 px-2.5 rounded bg-[#131F2C] border border-[#263B50] text-[11px] text-white"
            />
            <button
              type="button"
              disabled={fbSaving}
              onClick={async () => {
                setFbSaving(true);
                try {
                  await onSubmitFeedback(fbRating, fbComment);
                } finally {
                  setFbSaving(false);
                }
              }}
              className="w-full h-8 rounded bg-[#182738] hover:bg-[#22374D] border border-[#2E465E] text-[11px] font-display font-bold uppercase text-white cursor-pointer"
            >
              {fbSaving ? 'SALVANDO...' : 'ENVIAR AVALIAÇÃO'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
