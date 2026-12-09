/**
 * Base centralizada de Motion e Acessibilidade do Tryhard Hub.
 *
 * Princípios (emilkowalski/skills + jakubkrehel/skills):
 * - Animar apenas propriedades compostas na GPU (`transform` e `opacity`).
 * - Nunca usar `transition: all` nem `ease-in` em elementos de interface.
 * - Durações táticas curtas e secas, sem bounce exagerado.
 * - Respeitar `prefers-reduced-motion: reduce`.
 */

export const GPU_ONLY_PROPERTIES = ['transform', 'opacity'] as const;
export type GpuAnimatedProperty = (typeof GPU_ONLY_PROPERTIES)[number];

export const MOTION_DURATIONS = {
  /** Feedback rápido (press, tooltips, saídas curtas) */
  fast: 150,
  /** Padrão para transições de estado e elementos pequenos */
  normal: 200,
  /** Abertura/fechamento de modais e painéis */
  modal: 220,
  /** Intervalo de stagger entre itens em listas/slots */
  stagger: 40,
} as const;

export type MotionDurationKey = keyof typeof MOTION_DURATIONS;

export const MOTION_DURATION_VARS: Record<MotionDurationKey, string> = {
  fast: 'var(--th-duration-fast)',
  normal: 'var(--th-duration-normal)',
  modal: 'var(--th-duration-modal)',
  stagger: 'var(--th-stagger-step)',
};

export const MOTION_EASINGS = {
  /** Curva principal forte de saída (entradas/saídas de UI) */
  out: 'cubic-bezier(0.23, 1, 0.32, 1)',
  /** Curva seca sem overshoot para painéis e overlays táticos */
  tactical: 'cubic-bezier(0.2, 0, 0, 1)',
  /** Movimentação ou alternância de elementos já visíveis em tela */
  inOut: 'cubic-bezier(0.77, 0, 0.175, 1)',
  /** Mudanças sutis de hover/cor */
  hover: 'ease',
} as const;

export type MotionEasingKey = keyof typeof MOTION_EASINGS;

export const MOTION_EASING_TUPLES: Record<
  Exclude<MotionEasingKey, 'hover'>,
  readonly [number, number, number, number]
> = {
  out: [0.23, 1, 0.32, 1],
  tactical: [0.2, 0, 0, 1],
  inOut: [0.77, 0, 0.175, 1],
};

export const MOTION_OFFSETS = {
  /** Micro deslocamento (troca de texto/badge) */
  xs: 4,
  /** Deslocamento discreto de entrada (cards/menus) */
  sm: 8,
  /** Escala de feedback ao pressionar botão (:active) */
  pressScale: 0.96,
  /** Escala inicial sutil para modais/popovers (nunca scale(0)) */
  modalEnterScale: 0.98,
} as const;

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export const GAME_SWITCH_STAGGER_MS = [0, 35, 65, 90, 110] as const;

export function getStaggerDelayMs(index: number, maxItems = 8): number {
  if (index <= 0 || prefersReducedMotion()) return 0;
  return Math.min(index, maxItems) * MOTION_DURATIONS.stagger;
}

export function getGameSwitchDelayMs(index: number): number {
  if (index <= 0 || prefersReducedMotion()) return 0;
  return GAME_SWITCH_STAGGER_MS[Math.min(index, GAME_SWITCH_STAGGER_MS.length - 1)];
}

export function buildGpuTransition(
  properties: ReadonlyArray<GpuAnimatedProperty> = GPU_ONLY_PROPERTIES,
  duration: Exclude<MotionDurationKey, 'stagger'> = 'normal',
  easing: MotionEasingKey = 'out'
): string {
  const ms = MOTION_DURATIONS[duration];
  const curve = MOTION_EASINGS[easing];
  return properties.map((prop) => `${prop} ${ms}ms ${curve}`).join(', ');
}
