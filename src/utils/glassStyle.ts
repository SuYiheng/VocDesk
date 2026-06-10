import type { AppSettings } from '@/types';

/** 底部栏默认：opacity=0.85 时背景为 rgba(10,12,26,0.55) */
const FOOTER_ALPHA_AT_DEFAULT = 0.55;
const DEFAULT_OPACITY = 0.85;

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getGlassPanelAlpha(opacity: number = DEFAULT_OPACITY): number {
  return Math.min(0.95, Math.max(0.12, opacity * (FOOTER_ALPHA_AT_DEFAULT / DEFAULT_OPACITY)));
}

export function getGlassPanelBackground(settings: AppSettings): string {
  const alpha = getGlassPanelAlpha(settings.backgroundOpacity);
  if (settings.backgroundMode === 'solid') {
    return hexToRgba(settings.backgroundColor, alpha);
  }
  return `rgba(10, 12, 26, ${alpha})`;
}

export function getShellBackground(settings: AppSettings): string {
  if (settings.backgroundMode === 'transparent') {
    return 'transparent';
  }
  if (settings.backgroundMode === 'solid') {
    return hexToRgba(settings.backgroundColor, settings.backgroundOpacity);
  }
  return 'transparent';
}

/** Electron 窗口底色：极简模式需透明以保留圆角外区域 */
export function getWindowBackgroundColor(settings: AppSettings, hideChrome: boolean): string {
  if (hideChrome) return '#00000000';
  if (settings.backgroundMode === 'transparent') return '#00000000';
  if (settings.backgroundMode === 'solid') {
    return hexToRgba(settings.backgroundColor, settings.backgroundOpacity);
  }
  return '#0a0c12';
}

export function getBodyBackground(settings: AppSettings, hideChrome: boolean): string {
  if (hideChrome || settings.backgroundMode === 'transparent') return 'transparent';
  if (settings.backgroundMode === 'solid') {
    return hexToRgba(settings.backgroundColor, settings.backgroundOpacity);
  }
  return '#0a0c12';
}

export function getMinimalCardBackground(settings: AppSettings): string {
  if (settings.backgroundMode === 'transparent') return 'transparent';
  if (settings.backgroundMode === 'solid') {
    return hexToRgba(settings.backgroundColor, settings.backgroundOpacity);
  }
  return getGlassPanelBackground(settings);
}

export function shouldUseMinimalPanelGlass(settings: AppSettings): boolean {
  return settings.backgroundMode === 'solid' || settings.backgroundMode === 'image';
}

export function applyWindowAppearance(settings: AppSettings, hideChrome: boolean) {
  const api = window.electronAPI;
  if (!api) return;
  void api.setWindowBackground?.(getWindowBackgroundColor(settings, hideChrome));
  document.body.style.background = getBodyBackground(settings, hideChrome);
}

export function applyGlassCssVars(settings: AppSettings) {
  const root = document.documentElement;
  root.style.setProperty('--glass-panel-bg', getGlassPanelBackground(settings));
  root.style.setProperty('--glass-panel-blur', '14px');
  root.style.setProperty('--glass-panel-border', 'rgba(255, 255, 255, 0.1)');
}
