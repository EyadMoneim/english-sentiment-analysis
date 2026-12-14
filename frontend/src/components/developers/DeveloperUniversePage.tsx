import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEVELOPER_PROFILES, getDeveloperById } from '../../data/developers';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';
import type { ThemeMode } from '../../hooks/useTheme';
import { DeveloperProfileStage } from './DeveloperProfileStage';
import { OrbitalUniverseStage, type OrbScreenOffset } from './OrbitalUniverseStage';

interface DeveloperUniversePageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  reducedMotion: boolean;
  onExitToHome: () => void;
}

export function DeveloperUniversePage({
  theme,
  onToggleTheme,
  reducedMotion,
  onExitToHome,
}: DeveloperUniversePageProps) {
  const coarsePointer = useCoarsePointer();
  const [selectedDeveloperId, setSelectedDeveloperId] = useState<string | null>(null);
  const [selectedOrigin, setSelectedOrigin] = useState<OrbScreenOffset>({ x: 0, y: 0 });

  const selectedDeveloper = getDeveloperById(selectedDeveloperId);

  const handleSelectDeveloper = useCallback(
    (developerId: string, originOffset: OrbScreenOffset) => {
      setSelectedOrigin(originOffset);
      setSelectedDeveloperId(developerId);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  const handleBackToUniverse = useCallback(() => {
    setSelectedDeveloperId(null);
  }, []);

  const handleSwitchDeveloper = useCallback(
    (developerId: string) => {
      setSelectedOrigin({ x: 0, y: -24 });
      setSelectedDeveloperId(developerId);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  // Keyboard Escape navigation: Profile -> Orbital Universe -> Home Studio
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (selectedDeveloperId !== null) {
        setSelectedDeveloperId(null);
      } else {
        onExitToHome();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDeveloperId, onExitToHome]);

  return (
    <motion.div
      className="dev-universe"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.97)' }}
      animate={{ opacity: 1, transform: 'scale(1)' }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.985)' }}
      transition={{ duration: reducedMotion ? 0.16 : 0.36, ease: [0.23, 1, 0.32, 1] }}
    >
      {/* Dedicated Minimal Universe Navigation Bar */}
      <header className="dev-universe__bar">
        <div className="dev-universe__bar-group">
          <button
            type="button"
            className="dev-pill-btn"
            onClick={onExitToHome}
            aria-label="Return to Sentiment Studio Home Screen"
          >
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Sentiment Studio</span>
          </button>
        </div>

        <div className="dev-universe__bar-group">
          <span className="dev-universe__count mono" aria-hidden="true">
            {DEVELOPER_PROFILES.length} Devs · 1 TA
          </span>
          <button
            type="button"
            className="chrome-btn chrome-btn--icon"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun size={15} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Moon size={15} strokeWidth={1.8} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Atmospheric Universe Header (visible in Orbital Overview) */}
      <AnimatePresence>
        {!selectedDeveloper ? (
          <motion.div
            key="universe-heading"
            className="dev-universe__hero"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-10px)' }}
            transition={{ duration: reducedMotion ? 0.14 : 0.32, ease: [0.23, 1, 0.32, 1] }}
          >
            <span className="dev-universe__kicker mono">Sentiment Studio · Team Universe</span>
            <h1 className="dev-universe__title">Six minds in one orbit</h1>
            <p className="dev-universe__subtitle">
              {coarsePointer
                ? 'Tap any glowing orb to enter a developer’s space and inspect their contributions.'
                : 'Move near an orb to slow its orbit, or select one to explore their models and work.'}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Continuous Orbital Stage (dims smoothly into background when a developer is selected) */}
      <OrbitalUniverseStage
        selectedDeveloperId={selectedDeveloperId}
        reducedMotion={reducedMotion}
        coarsePointer={coarsePointer}
        onSelectDeveloper={handleSelectDeveloper}
      />

      {/* Cinematic Developer Profile Stage */}
      <AnimatePresence mode="wait">
        {selectedDeveloper ? (
          <DeveloperProfileStage
            key={selectedDeveloper.id}
            developer={selectedDeveloper}
            originOffset={selectedOrigin}
            reducedMotion={reducedMotion}
            onBackToUniverse={handleBackToUniverse}
            onSwitchDeveloper={handleSwitchDeveloper}
          />
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
