import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSound } from './SoundProvider';
import { useAnimationSettings } from '@/hooks/useAnimationSettings';
import { XPPopup } from '@/components/effects/XPPopup';
import { LevelUpOverlay } from '@/components/effects/LevelUpOverlay';
import { SeasonBanner } from '@/components/effects/SeasonBanner';

interface XPPopupData {
  id: string;
  xp: number;
  x: number;
  y: number;
}

interface SeasonBannerData {
  seasonNumber: number;
  xpEarned: number;
  xpTarget: number;
  badgeEarned: boolean;
}

interface GameEffectsContextValue {
  triggerQuestComplete: (
    result: {
      xpGained: number;
      leveledUp: boolean;
      newLevel: number;
      seasonCompleted: boolean;
    },
    position: { x: number; y: number },
  ) => void;
}

const GameEffectsContext = createContext<GameEffectsContextValue>({
  triggerQuestComplete: () => {},
});

export function GameEffectsProvider({ children }: { children: React.ReactNode }) {
  const [xpPopups, setXpPopups] = useState<XPPopupData[]>([]);
  const [levelUpLevel, setLevelUpLevel] = useState<number | null>(null);
  const [seasonBanner, setSeasonBanner] = useState<SeasonBannerData | null>(null);
  const { play } = useSound();
  const { animationsEnabled } = useAnimationSettings();
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mountedRef = useRef(true);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const removePopup = useCallback((id: string) => {
    setXpPopups((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const dismissLevelUp = useCallback(() => {
    setLevelUpLevel(null);
  }, []);

  const dismissSeasonBanner = useCallback(() => {
    setSeasonBanner(null);
  }, []);

  const triggerQuestComplete = useCallback(
    (
      result: {
        xpGained: number;
        leveledUp: boolean;
        newLevel: number;
        seasonCompleted: boolean;
      },
      position: { x: number; y: number },
    ) => {
      // XP popup
      if (animationsEnabled) {
        const id = `${Date.now()}-${Math.random()}`;
        setXpPopups((prev) => [
          ...prev,
          { id, xp: result.xpGained, x: position.x, y: position.y },
        ]);
      }
      play('quest-complete');

      // Level up
      if (result.leveledUp) {
        timersRef.current.push(
          setTimeout(() => {
            if (!mountedRef.current) return;
            if (animationsEnabled) setLevelUpLevel(result.newLevel);
            play('level-up');
          }, 600),
        );
      }

      // Season complete
      if (result.seasonCompleted) {
        const delay = result.leveledUp ? 3500 : 800;
        timersRef.current.push(
          setTimeout(() => {
            if (!mountedRef.current) return;
            play('season-complete');
            if (animationsEnabled) {
              setSeasonBanner({
                seasonNumber: 0, // will be visible from the SeasonBar
                xpEarned: 0,
                xpTarget: 0,
                badgeEarned: true,
              });
            }
          }, delay),
        );
      }
    },
    [animationsEnabled, play],
  );

  return (
    <GameEffectsContext.Provider value={{ triggerQuestComplete }}>
      {children}
      {createPortal(
        <>
          {xpPopups.map((popup) => (
            <XPPopup
              key={popup.id}
              xp={popup.xp}
              x={popup.x}
              y={popup.y}
              onDone={() => removePopup(popup.id)}
            />
          ))}
          <LevelUpOverlay level={levelUpLevel} onDismiss={dismissLevelUp} />
          <SeasonBanner data={seasonBanner} onDismiss={dismissSeasonBanner} />
        </>,
        document.body,
      )}
    </GameEffectsContext.Provider>
  );
}

export function useGameEffects() {
  return useContext(GameEffectsContext);
}
