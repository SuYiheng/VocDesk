import { useEffect, useState } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { TitleBar } from '@/components/TitleBar';
import { WordCard } from '@/components/WordCard';
import { VocabPanel } from '@/components/VocabPanel';
import { SettingsPanel } from '@/components/SettingsPanel';
import { resolveBackgroundFit } from '@/backgrounds/presets';
import { applyGlassCssVars, applyWindowAppearance, getShellBackground } from '@/utils/glassStyle';
import styles from './App.module.css';

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bootstrapDone, setBootstrapDone] = useState(false);
  const settings = useAppStore((s) => s.settings);
  const loadBookMetas = useAppStore((s) => s.loadBookMetas);
  const selectBook = useAppStore((s) => s.selectBook);
  const bookMetas = useAppStore((s) => s.bookMetas);
  const buildReviewQueue = useAppStore((s) => s.buildReviewQueue);
  const mode = useAppStore((s) => s.mode);

  useEffect(() => {
    let cancelled = false;

    loadBookMetas()
      .then(async () => {
        const metas = useAppStore.getState().bookMetas;
        const savedId = useAppStore.getState().settings.selectedBookId;
        if (savedId) {
          const meta = metas.find((b) => b.id === savedId);
          if (meta) await selectBook(meta);
        } else if (metas.length > 0) {
          await selectBook(metas[0]);
        }
      })
      .finally(() => {
        if (!cancelled) setBootstrapDone(true);
      });

    return () => {
      cancelled = true;
    };
  }, [loadBookMetas, selectBook]);

  useEffect(() => {
    window.electronAPI?.setAlwaysOnTop(settings.alwaysOnTop);
  }, [settings.alwaysOnTop]);

  useEffect(() => {
    if (mode === 'review') buildReviewQueue();
  }, [mode, buildReviewQueue, bookMetas]);

  const minimalActive = useAppStore((s) => s.minimalActive);
  const hideChrome = minimalActive && mode !== 'vocab' && bootstrapDone;

  const [hydrated, setHydrated] = useState(
    () => useAppStore.persist.hasHydrated?.() ?? true
  );

  useEffect(() => {
    if (hydrated) return;
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, [hydrated]);

  useEffect(() => {
    document.documentElement.classList.toggle('minimalWindow', hideChrome);
    return () => document.documentElement.classList.remove('minimalWindow');
  }, [hideChrome]);

  useEffect(() => {
    applyGlassCssVars(settings);
  }, [settings.backgroundMode, settings.backgroundColor, settings.backgroundOpacity]);

  useEffect(() => {
    if (!hydrated) return;

    applyWindowAppearance(settings, hideChrome);
    const timer = window.setTimeout(() => applyWindowAppearance(settings, hideChrome), 80);

    return () => {
      window.clearTimeout(timer);
      document.body.style.background = '';
    };
  }, [
    hydrated,
    hideChrome,
    settings.backgroundMode,
    settings.backgroundColor,
    settings.backgroundOpacity,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    const api = window.electronAPI;
    if (!api) return;
    if (hideChrome) {
      void api.enterMinimalMode?.();
    } else {
      void api.exitMinimalMode?.();
    }
  }, [hideChrome, hydrated]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api || !hideChrome) return;
    if (settingsOpen) {
      void api.expandMinimalOverlay?.();
    } else {
      void api.resumeMinimalFit?.();
    }
  }, [hideChrome, settingsOpen, hydrated]);

  const isImageBg =
    settings.backgroundMode === 'image' && Boolean(settings.backgroundImage);

  const innerClass = [
    styles.inner,
    isImageBg && styles.innerImage,
    hideChrome && styles.innerMinimal,
  ]
    .filter(Boolean)
    .join(' ');

  const shellStyle: React.CSSProperties = { background: getShellBackground(settings) };
  const innerStyle: React.CSSProperties = { background: 'transparent' };
  if (!hideChrome && settings.backgroundMode === 'transparent') {
    innerStyle.border = '1px solid var(--glass-panel-border, var(--border))';
  }

  const bgFit = hideChrome ? 'cover' : resolveBackgroundFit(settings.backgroundImage);
  const bgImageClass =
    bgFit === 'contain'
      ? `${styles.bgImage} ${styles.bgContain}`
      : `${styles.bgImage} ${styles.bgCover}`;

  return (
    <div
      className={`${styles.shell} ${hideChrome ? styles.shellMinimal : ''}`}
      style={shellStyle}
    >
      {isImageBg && (
        <div className={styles.bgLayer} aria-hidden>
          <img
            key={settings.backgroundImage!}
            src={settings.backgroundImage!}
            alt=""
            className={bgImageClass}
            style={{ opacity: settings.backgroundOpacity }}
            draggable={false}
          />
        </div>
      )}
      <div
        className={innerClass}
        style={innerStyle}
        onContextMenu={
          hideChrome
            ? (e) => {
                e.preventDefault();
                setSettingsOpen(true);
              }
            : undefined
        }
      >
        {!hideChrome && <TitleBar onOpenSettings={() => setSettingsOpen(true)} />}
        {mode === 'vocab' ? (
          <VocabPanel />
        ) : (
          <WordCard suspendMinimalFit={hideChrome && settingsOpen} />
        )}
      </div>
      <SettingsPanel
        open={settingsOpen}
        compact={hideChrome}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
