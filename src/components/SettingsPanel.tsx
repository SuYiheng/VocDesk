import { X, Pin, Image as ImageIcon, Check } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { STAGE_LABELS } from '@/services/srs';
import { BACKGROUND_PRESETS } from '@/backgrounds/presets';
import { BookSelector } from '@/components/BookSelector';
import { minimalFitControl } from '@/hooks/minimalFitControl';
import type { BackgroundMode } from '@/types';
import styles from './SettingsPanel.module.css';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  compact?: boolean;
}

export function SettingsPanel({ open, onClose, compact = false }: SettingsPanelProps) {
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const minimalActive = useAppStore((s) => s.minimalActive);
  const setMinimalActive = useAppStore((s) => s.setMinimalActive);
  if (!open) return null;

  const handleAlwaysOnTop = async (value: boolean) => {
    setSettings({ alwaysOnTop: value });
    await window.electronAPI?.setAlwaysOnTop(value);
  };

  const handleBgMode = (mode: BackgroundMode) => {
    if (mode === 'image' && !settings.backgroundImage) {
      setSettings({
        backgroundMode: mode,
        backgroundImage: BACKGROUND_PRESETS[0].url,
      });
      return;
    }
    setSettings({ backgroundMode: mode });
  };

  const handlePickImage = async () => {
    const dataUrl = await window.electronAPI?.selectBackgroundImage();
    if (dataUrl) setSettings({ backgroundImage: dataUrl, backgroundMode: 'image' });
  };

  return (
    <div
      className={compact ? `${styles.overlay} ${styles.overlayCompact}` : styles.overlay}
      onClick={onClose}
    >
      <div
        className={compact ? `${styles.panel} ${styles.panelCompact}` : styles.panel}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2>设置</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <section className={styles.section}>
          <h3>单词书</h3>
          <BookSelector variant="settings" />
        </section>

        <section className={styles.section}>
          <h3>窗口</h3>
          <label className={styles.switchRow}>
            <span>
              <Pin size={14} />
              始终置顶
            </span>
            <input
              type="checkbox"
              checked={settings.alwaysOnTop}
              onChange={(e) => handleAlwaysOnTop(e.target.checked)}
            />
          </label>
          <p className={styles.desc}>关闭后窗口将随桌面正常层叠显示</p>
          <label className={styles.switchRow}>
            <span>极简模式</span>
            <input
              type="checkbox"
              checked={minimalActive}
              onChange={(e) => {
                minimalFitControl.forceResume();
                setMinimalActive(e.target.checked);
              }}
            />
          </label>
          <p className={styles.desc}>仅显示单词区域，按 M 切换；右键打开设置</p>
        </section>

        <section className={styles.section}>
          <h3>背景</h3>
          <div className={styles.bgModes}>
            {(['transparent', 'solid', 'image'] as BackgroundMode[]).map((m) => (
              <button
                key={m}
                className={settings.backgroundMode === m ? styles.modeActive : styles.modeBtn}
                onClick={() => handleBgMode(m)}
              >
                {m === 'transparent' ? '透明' : m === 'solid' ? '纯色' : '图片'}
              </button>
            ))}
          </div>

          {settings.backgroundMode === 'solid' && (
            <div className={styles.colorRow}>
              <label>背景颜色</label>
              <input
                type="color"
                value={settings.backgroundColor}
                onChange={(e) => setSettings({ backgroundColor: e.target.value })}
              />
            </div>
          )}

          {settings.backgroundMode === 'image' && (
            <>
              <p className={styles.presetLabel}>内置背景</p>
              <div className={styles.presetGrid}>
                {BACKGROUND_PRESETS.map((preset) => {
                  const selected = settings.backgroundImage === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={selected ? styles.presetActive : styles.presetBtn}
                      onClick={() =>
                        setSettings({ backgroundImage: preset.url, backgroundMode: 'image' })
                      }
                      title={preset.name}
                    >
                      <img src={preset.url} alt={preset.name} className={styles.presetThumb} />
                      {selected && (
                        <span className={styles.presetCheck}>
                          <Check size={12} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <button className={styles.imageBtn} onClick={handlePickImage}>
                <ImageIcon size={15} />
                {settings.backgroundImage && !BACKGROUND_PRESETS.some((p) => p.url === settings.backgroundImage)
                  ? '更换自定义图片'
                  : '选择自定义图片'}
              </button>
            </>
          )}

          {(settings.backgroundMode === 'solid' || settings.backgroundMode === 'image') && (
            <div className={styles.sliderRow}>
              <label>
                {settings.backgroundMode === 'image' ? '图片浓度' : '透明度'}{' '}
                {Math.round(settings.backgroundOpacity * 100)}%
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={settings.backgroundOpacity}
                onChange={(e) =>
                  setSettings({ backgroundOpacity: parseFloat(e.target.value) })
                }
              />
              {settings.backgroundMode === 'image' && (
                <p className={styles.desc}>数值越高背景越清晰，越低则越淡</p>
              )}
            </div>
          )}
        </section>

        <section className={styles.section}>
          <h3>文字颜色</h3>
          <div className={styles.colorRow}>
            <label>单词颜色</label>
            <input
              type="color"
              value={settings.wordColor}
              onChange={(e) => setSettings({ wordColor: e.target.value })}
            />
          </div>
          <div className={styles.colorRow}>
            <label>释义颜色</label>
            <input
              type="color"
              value={settings.translationColor}
              onChange={(e) => setSettings({ translationColor: e.target.value })}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3>艾宾浩斯复习间隔</h3>
          <p className={styles.desc}>生词本单词将按以下间隔自动安排复习：</p>
          <div className={styles.intervals}>
            {STAGE_LABELS.map((label, i) => (
              <span key={i} className={styles.intervalTag}>
                {i + 1}. {label}
              </span>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
