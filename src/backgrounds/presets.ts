import bg1 from '../Background/Background_1.png';
import bg2 from '../Background/Background_2.png';

export type BackgroundFit = 'cover' | 'contain';

export interface BackgroundPreset {
  id: string;
  name: string;
  url: string;
  fit: BackgroundFit;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'preset-1', name: '背景 1', url: bg1, fit: 'contain' },
  { id: 'preset-2', name: '背景 2', url: bg2, fit: 'contain' },
];

export function resolveBackgroundFit(imageUrl: string | null): BackgroundFit {
  if (!imageUrl) return 'cover';
  const preset = BACKGROUND_PRESETS.find((p) => p.url === imageUrl);
  return preset?.fit ?? 'cover';
}
