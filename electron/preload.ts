import { contextBridge, ipcRenderer } from 'electron';

export interface WordbookMeta {
  id: string;
  name: string;
  count: number;
  path: string;
  deletable: boolean;
}

export interface DeleteWordbookResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
}

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.invoke('window:minimize'),
  close: () => ipcRenderer.invoke('window:close'),
  resetToPrimary: () => ipcRenderer.invoke('window:resetToPrimary'),
  moveWindowBy: (dx: number, dy: number) => ipcRenderer.invoke('window:moveBy', dx, dy),
  setWindowBackground: (color: string) => ipcRenderer.invoke('window:setWindowBackground', color),
  beginMinimalDrag: () => ipcRenderer.invoke('window:beginMinimalDrag'),
  endMinimalDrag: () => ipcRenderer.invoke('window:endMinimalDrag'),
  beginMinimalDragSync: () => ipcRenderer.sendSync('window:beginMinimalDragSync'),
  endMinimalDragSync: () => ipcRenderer.sendSync('window:endMinimalDragSync'),
  setAlwaysOnTop: (value: boolean) => ipcRenderer.invoke('window:setAlwaysOnTop', value),
  enterMinimalMode: () => ipcRenderer.invoke('window:enterMinimalMode'),
  enterMinimalModeSync: () => ipcRenderer.sendSync('window:enterMinimalModeSync'),
  fitMinimalContent: (width: number, height: number) =>
    ipcRenderer.invoke('window:fitMinimalContent', width, height),
  fitMinimalContentSync: (width: number, height: number) =>
    ipcRenderer.sendSync('window:fitMinimalContentSync', width, height),
  exitMinimalMode: () => ipcRenderer.invoke('window:exitMinimalMode'),
  exitMinimalModeSync: () => ipcRenderer.sendSync('window:exitMinimalModeSync'),
  expandMinimalOverlaySync: () => ipcRenderer.sendSync('window:expandMinimalOverlaySync'),
  resumeMinimalFitSync: () => ipcRenderer.sendSync('window:resumeMinimalFitSync'),
  expandMinimalOverlay: () => ipcRenderer.invoke('window:expandMinimalOverlay'),
  resumeMinimalFit: () => ipcRenderer.invoke('window:resumeMinimalFit'),
  listWordbooks: (): Promise<WordbookMeta[]> => ipcRenderer.invoke('wordbooks:list'),
  loadWordbook: (path: string, format?: string) =>
    ipcRenderer.invoke('wordbooks:load', path, format),
  importWordbook: () => ipcRenderer.invoke('wordbooks:import'),
  deleteWordbook: (filePath: string, bookName: string): Promise<DeleteWordbookResult> =>
    ipcRenderer.invoke('wordbooks:delete', filePath, bookName),
  selectBackgroundImage: () => ipcRenderer.invoke('dialog:selectImage'),
});
