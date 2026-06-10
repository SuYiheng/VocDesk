/// <reference types="vite/client" />

import type { DeleteWordbookResult, WordbookMeta } from '../electron/preload';

interface ElectronAPI {
  minimize: () => Promise<void>;
  close: () => Promise<void>;
  resetToPrimary: () => Promise<void>;
  moveWindowBy: (dx: number, dy: number) => Promise<void>;
  setWindowBackground: (color: string) => Promise<void>;
  beginMinimalDrag: () => Promise<void>;
  endMinimalDrag: () => Promise<void>;
  beginMinimalDragSync: () => void;
  endMinimalDragSync: () => void;
  setAlwaysOnTop: (value: boolean) => Promise<boolean>;
  enterMinimalMode: () => Promise<void>;
  enterMinimalModeSync: () => void;
  fitMinimalContent: (width: number, height: number) => Promise<void>;
  fitMinimalContentSync: (width: number, height: number) => void;
  exitMinimalMode: () => Promise<void>;
  exitMinimalModeSync: () => void;
  expandMinimalOverlaySync: () => void;
  resumeMinimalFitSync: () => void;
  expandMinimalOverlay: () => Promise<void>;
  resumeMinimalFit: () => Promise<void>;
  listWordbooks: () => Promise<WordbookMeta[]>;
  loadWordbook: (path: string, format?: string) => Promise<unknown>;
  importWordbook: () => Promise<string | null>;
  deleteWordbook: (filePath: string, bookName: string) => Promise<DeleteWordbookResult>;
  selectBackgroundImage: () => Promise<string | null>;
}

interface Window {
  electronAPI?: ElectronAPI;
}
