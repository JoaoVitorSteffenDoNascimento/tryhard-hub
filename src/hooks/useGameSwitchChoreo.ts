import type React from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import { getGameSwitchDelayMs } from '../styles/motion';
import type { GameCode } from '../types';

export function useGameSwitchChoreo(selectedGame: GameCode) {
  const prevGameRef = useRef<GameCode>(selectedGame);
  const [switchEpoch, setSwitchEpoch] = useState(0);

  useLayoutEffect(() => {
    if (prevGameRef.current !== selectedGame) {
      prevGameRef.current = selectedGame;
      setSwitchEpoch((epoch) => epoch + 1);
    }
  }, [selectedGame]);

  const shouldAnimate = switchEpoch > 0;
  const choreoKey = `${selectedGame}-${switchEpoch}`;

  function getItemProps(index: number): {
    className: string;
    style: React.CSSProperties | undefined;
  } {
    if (!shouldAnimate) {
      return { className: '', style: undefined };
    }
    return {
      className: 'th-game-choreo-item',
      style: { '--th-choreo-delay': `${getGameSwitchDelayMs(index)}ms` } as React.CSSProperties,
    };
  }

  return { shouldAnimate, choreoKey, getItemProps };
}
