import { app, BrowserWindow, ipcMain, dialog, nativeImage, screen } from 'electron';
import path from 'path';
import fs from 'fs';

let mainWindow: BrowserWindow | null = null;
let savedWindowBounds: Electron.Rectangle | null = null;

const NORMAL_MIN_SIZE = { width: 460, height: 400 };
const NORMAL_DEFAULT_SIZE = { width: 500, height: 540 };
const MINIMAL_MIN_SIZE = { width: 160, height: 90 };
const MINIMAL_MAX_SIZE = { width: 540, height: 760 };
const MIN_VISIBLE_WIDTH = 400;
const MIN_VISIBLE_HEIGHT = 320;

let hasInitializedWindow = false;
let allowMinimalSizing = false;
let minimalDragActive = false;
let minimalDragLockedSize: { width: number; height: number } | null = null;
let lastMinimalFit: { width: number; height: number } | null = null;

const isDev = !app.isPackaged;

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

function getBuiltinWordbookDir(): string {
  return isDev
    ? path.join(__dirname, '..', 'wordbooks')
    : path.join(process.resourcesPath, 'wordbooks');
}

function getUserWordbookDirs(): string[] {
  const dirs = [
    path.join(app.getPath('documents'), 'VocDesk', 'wordbooks'),
    path.join(app.getPath('desktop'), 'VocBook'),
  ];
  return [...new Set(dirs)];
}

function getWordbookDirs(): string[] {
  const dirs = [getBuiltinWordbookDir(), ...getUserWordbookDirs()];
  return dirs.filter((d) => fs.existsSync(d));
}

function getImportDestDir(): string {
  const dir = path.join(app.getPath('documents'), 'VocDesk', 'wordbooks');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function isDeletable(filePath: string): boolean {
  const normalized = path.normalize(filePath);
  const builtin = path.normalize(getBuiltinWordbookDir());
  return !normalized.startsWith(builtin);
}

function countWords(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  const obj = data as Record<string, unknown>;
  if (Array.isArray(obj.words)) return obj.words.length;
  return 0;
}

function decodeFilename(filename: string): string {
  const base = filename.replace(/\.(json|txt)$/i, '');
  try {
    return decodeURIComponent(base);
  } catch {
    return base;
  }
}

function getBookName(data: unknown, filename: string): string {
  const fallback = decodeFilename(filename);
  if (Array.isArray(data)) return fallback;
  const obj = data as Record<string, unknown>;
  return (obj.name || obj.title || fallback) as string;
}

function countTxtLines(filePath: string): number {
  const raw = fs.readFileSync(filePath, 'utf-8');
  if (raw.includes('<!DOCTYPE')) return 0;
  return raw.split(/\r?\n/).filter((l) => l.includes('\t') && l.trim()).length;
}

function getBoundsCenter(bounds: Electron.Rectangle): { x: number; y: number } {
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
}

function isPointInRect(point: { x: number; y: number }, rect: Electron.Rectangle): boolean {
  return (
    point.x >= rect.x &&
    point.x < rect.x + rect.width &&
    point.y >= rect.y &&
    point.y < rect.y + rect.height
  );
}

function isBoundsVisibleOnAnyDisplay(bounds: Electron.Rectangle): boolean {
  const center = getBoundsCenter(bounds);
  return screen.getAllDisplays().some((display) => isPointInRect(center, display.workArea));
}

function moveBoundsToPrimaryDisplay(bounds: Electron.Rectangle): Electron.Rectangle {
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.min(bounds.width, workArea.width);
  const height = Math.min(bounds.height, workArea.height);
  return {
    x: workArea.x + Math.round((workArea.width - width) / 2),
    y: workArea.y + Math.round((workArea.height - height) / 2),
    width,
    height,
  };
}

function clampBoundsToWorkArea(bounds: Electron.Rectangle): Electron.Rectangle {
  if (!isBoundsVisibleOnAnyDisplay(bounds)) {
    return moveBoundsToPrimaryDisplay(bounds);
  }

  const display = screen.getDisplayNearestPoint(getBoundsCenter(bounds));
  const area = display.workArea;
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  let x = bounds.x;
  let y = bounds.y;

  if (x < area.x) x = area.x;
  if (y < area.y) y = area.y;
  if (x + width > area.x + area.width) x = area.x + area.width - width;
  if (y + height > area.y + area.height) y = area.y + area.height - height;

  return { x, y, width, height };
}

function isAbnormallySmallWindow(bounds: Electron.Rectangle): boolean {
  return bounds.width < MIN_VISIBLE_WIDTH || bounds.height < MIN_VISIBLE_HEIGHT;
}

function resetToNormalWindow() {
  if (!mainWindow) return;

  allowMinimalSizing = false;
  minimalDragActive = false;
  minimalDragLockedSize = null;
  savedWindowBounds = null;
  mainWindow.setBackgroundColor('#0a0c12');
  mainWindow.setResizable(true);
  mainWindow.setMinimumSize(NORMAL_MIN_SIZE.width, NORMAL_MIN_SIZE.height);
  mainWindow.setMaximumSize(100000, 100000);
  mainWindow.setBounds(
    moveBoundsToPrimaryDisplay({ ...NORMAL_DEFAULT_SIZE, x: 0, y: 0 }),
    false
  );
}

function ensureWindowOnVisibleDisplay() {
  if (!mainWindow) return;

  const current = mainWindow.getBounds();
  const next = clampBoundsToWorkArea(current);
  if (
    next.x !== current.x ||
    next.y !== current.y ||
    next.width !== current.width ||
    next.height !== current.height
  ) {
    mainWindow.setBounds(next, false);
  }
}

function prepareWindowForShow() {
  if (!mainWindow) return;

  if (!hasInitializedWindow) {
    hasInitializedWindow = true;
  }

  if (!allowMinimalSizing && isAbnormallySmallWindow(mainWindow.getBounds())) {
    resetToNormalWindow();
    return;
  }

  ensureWindowOnVisibleDisplay();
}

function showMainWindow() {
  if (!mainWindow) return;
  prepareWindowForShow();
  mainWindow.show();
  mainWindow.focus();
}

function setupDisplayWatcher() {
  const repositionIfNeeded = () => {
    if (!mainWindow || mainWindow.isMinimized()) return;
    ensureWindowOnVisibleDisplay();
  };

  screen.on('display-added', repositionIfNeeded);
  screen.on('display-removed', repositionIfNeeded);
  screen.on('display-metrics-changed', repositionIfNeeded);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 540,
    minWidth: 460,
    minHeight: 400,
    frame: false,
    transparent: true,
    backgroundColor: '#0a0c12',
    roundedCorners: true,
    resizable: true,
    show: false,
    center: true,
    alwaysOnTop: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', showMainWindow);

  mainWindow.webContents.once('did-finish-load', () => {
    setTimeout(() => {
      if (!mainWindow) return;
      prepareWindowForShow();
      if (!mainWindow.isVisible()) showMainWindow();
    }, 300);
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.on('did-fail-load', () => {
      setTimeout(() => {
        mainWindow?.loadURL('http://localhost:5173');
      }, 800);
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  setupDisplayWatcher();
  createWindow();
});

app.on('second-instance', () => {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  showMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:close', () => mainWindow?.close());
ipcMain.handle('window:resetToPrimary', () => {
  resetToNormalWindow();
  showMainWindow();
});
ipcMain.handle('window:setAlwaysOnTop', (_e, value: boolean) => {
  mainWindow?.setAlwaysOnTop(value);
  return value;
});
ipcMain.handle('window:moveBy', (_e, dx: number, dy: number) => {
  if (!mainWindow) return;
  const bounds = mainWindow.getBounds();
  const locked = minimalDragActive && minimalDragLockedSize;
  const width = locked ? minimalDragLockedSize!.width : bounds.width;
  const height = locked ? minimalDragLockedSize!.height : bounds.height;
  const next = clampBoundsToWorkArea({
    x: bounds.x + Math.round(dx),
    y: bounds.y + Math.round(dy),
    width,
    height,
  });
  if (locked) {
    mainWindow.setBounds(
      { x: next.x, y: next.y, width: next.width, height: next.height },
      false
    );
  } else {
    mainWindow.setPosition(next.x, next.y);
  }
});
ipcMain.handle('window:setWindowBackground', (_e, color: string) => {
  mainWindow?.setBackgroundColor(color);
});
function lockMinimalWindowSizeForDrag() {
  if (!mainWindow) return;
  const { width, height } = mainWindow.getBounds();
  minimalDragActive = true;
  minimalDragLockedSize = { width, height };
  mainWindow.setMinimumSize(width, height);
  mainWindow.setMaximumSize(width, height);
}

function unlockMinimalWindowSizeAfterDrag() {
  minimalDragActive = false;
  minimalDragLockedSize = null;
  if (!mainWindow || !savedWindowBounds) return;
  const { width, height } = mainWindow.getBounds();
  mainWindow.setMinimumSize(width, height);
  mainWindow.setMaximumSize(width, height);
}

ipcMain.on('window:beginMinimalDragSync', () => lockMinimalWindowSizeForDrag());
ipcMain.on('window:endMinimalDragSync', () => unlockMinimalWindowSizeAfterDrag());
ipcMain.handle('window:beginMinimalDrag', () => lockMinimalWindowSizeForDrag());
ipcMain.handle('window:endMinimalDrag', () => unlockMinimalWindowSizeAfterDrag());

function clampMinimalSize(width: number, height: number): { width: number; height: number } {
  return {
    width: Math.round(
      Math.min(Math.max(width, MINIMAL_MIN_SIZE.width), MINIMAL_MAX_SIZE.width)
    ),
    height: Math.round(
      Math.min(Math.max(height, MINIMAL_MIN_SIZE.height), MINIMAL_MAX_SIZE.height)
    ),
  };
}

function enterMinimalWindowMode() {
  if (!mainWindow || savedWindowBounds) return;

  minimalDragActive = false;
  minimalDragLockedSize = null;
  allowMinimalSizing = true;
  savedWindowBounds = mainWindow.getBounds();
  mainWindow.setBackgroundColor('#00000000');
  mainWindow.setResizable(false);
  mainWindow.setMinimumSize(MINIMAL_MIN_SIZE.width, MINIMAL_MIN_SIZE.height);
  mainWindow.setMaximumSize(MINIMAL_MAX_SIZE.width, MINIMAL_MAX_SIZE.height);
}

function applyMinimalWindowSize(width: number, height: number) {
  if (!mainWindow || minimalDragActive) return;

  if (!savedWindowBounds) {
    enterMinimalWindowMode();
  }

  const { width: w, height: h } = clampMinimalSize(width, height);
  const current = mainWindow.getBounds();
  if (
    lastMinimalFit?.width === w &&
    lastMinimalFit?.height === h &&
    current.width === w &&
    current.height === h
  ) {
    return;
  }

  lastMinimalFit = { width: w, height: h };
  const nextBounds = clampBoundsToWorkArea({
    ...current,
    width: w,
    height: h,
  });

  mainWindow.setMinimumSize(w, h);
  mainWindow.setMaximumSize(w, h);
  mainWindow.setBounds(nextBounds, false);
}

function exitMinimalWindowMode() {
  if (!mainWindow) return;

  minimalDragActive = false;
  minimalDragLockedSize = null;
  allowMinimalSizing = false;
  lastMinimalFit = null;
  mainWindow.setResizable(true);
  mainWindow.setMinimumSize(NORMAL_MIN_SIZE.width, NORMAL_MIN_SIZE.height);
  mainWindow.setMaximumSize(100000, 100000);

  if (savedWindowBounds) {
    mainWindow.setBounds(clampBoundsToWorkArea(savedWindowBounds));
    savedWindowBounds = null;
  } else {
    mainWindow.setBounds({ width: 500, height: 540 });
  }
}

function expandMinimalOverlay() {
  if (!mainWindow) return;

  const bounds = mainWindow.getBounds();
  mainWindow.setMinimumSize(280, 320);
  mainWindow.setMaximumSize(360, 640);
  mainWindow.setBounds(
    { x: bounds.x, y: bounds.y, width: 300, height: 480 },
    false
  );
}

function resumeMinimalFitBounds() {
  if (!mainWindow || !savedWindowBounds) return;

  mainWindow.setMinimumSize(MINIMAL_MIN_SIZE.width, MINIMAL_MIN_SIZE.height);
  mainWindow.setMaximumSize(MINIMAL_MAX_SIZE.width, MINIMAL_MAX_SIZE.height);
}

ipcMain.on('window:enterMinimalModeSync', () => enterMinimalWindowMode());
ipcMain.on('window:fitMinimalContentSync', (_e, width: number, height: number) => {
  applyMinimalWindowSize(width, height);
});
ipcMain.on('window:exitMinimalModeSync', () => exitMinimalWindowMode());
ipcMain.on('window:expandMinimalOverlaySync', () => expandMinimalOverlay());
ipcMain.on('window:resumeMinimalFitSync', () => resumeMinimalFitBounds());

ipcMain.handle('window:enterMinimalMode', () => enterMinimalWindowMode());
ipcMain.handle('window:fitMinimalContent', (_e, width: number, height: number) => {
  applyMinimalWindowSize(width, height);
});
ipcMain.handle('window:exitMinimalMode', () => exitMinimalWindowMode());
ipcMain.handle('window:expandMinimalOverlay', () => expandMinimalOverlay());
ipcMain.handle('window:resumeMinimalFit', () => resumeMinimalFitBounds());

ipcMain.handle('wordbooks:list', async () => {
  const metas: Array<{
    id: string;
    name: string;
    count: number;
    path: string;
    deletable: boolean;
  }> = [];
  const seen = new Set<string>();

  for (const dir of getWordbookDirs()) {
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(json|txt)$/i.test(f) && !f.startsWith('.'));

    for (const filename of files) {
      const filePath = path.join(dir, filename);
      if (seen.has(filePath)) continue;
      seen.add(filePath);

      try {
        let count = 0;
        let name = filename;

        if (filename.endsWith('.txt')) {
          count = countTxtLines(filePath);
          name = decodeFilename(filename);
        } else {
          const raw = fs.readFileSync(filePath, 'utf-8');
          if (raw.includes('<!DOCTYPE')) continue;
          const data = JSON.parse(raw);
          count = countWords(data);
          name = getBookName(data, filename);
        }

        const deletable = isDeletable(filePath);
        if (count === 0) continue;
        if (!deletable && count < 100) continue;

        metas.push({
          id: filePath,
          name,
          count,
          path: filePath,
          deletable,
        });
      } catch {
        continue;
      }
    }
  }

  return metas.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
});

ipcMain.handle('wordbooks:load', async (_e, filePath: string, format?: string) => {
  const raw = fs.readFileSync(filePath, 'utf-8');
  if (format === 'txt' || filePath.endsWith('.txt')) {
    return { __format: 'txt', content: raw };
  }
  return JSON.parse(raw);
});

ipcMain.handle('wordbooks:import', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: '导入单词书',
    filters: [{ name: '单词书', extensions: ['json', 'txt'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths[0]) return null;

  const src = result.filePaths[0];
  const destDir = getImportDestDir();
  const dest = path.join(destDir, path.basename(src));
  fs.copyFileSync(src, dest);
  return dest;
});

ipcMain.handle('wordbooks:delete', async (_e, filePath: string, bookName: string) => {
  if (!isDeletable(filePath)) {
    return { ok: false, error: '内置单词书不可删除' };
  }
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: '文件不存在' };
  }

  const result = await dialog.showMessageBox(mainWindow!, {
    type: 'warning',
    buttons: ['取消', '删除'],
    defaultId: 0,
    cancelId: 0,
    noLink: true,
    title: '删除单词书',
    message: `确定要删除「${bookName}」吗？`,
    detail: '此操作不可恢复，单词书文件将被永久删除。',
  });

  if (result.response !== 1) {
    return { ok: false, cancelled: true };
  }

  try {
    fs.unlinkSync(filePath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('dialog:selectImage', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: '选择背景图片',
    filters: [{ name: '图片', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const img = nativeImage.createFromPath(result.filePaths[0]);
  return img.toDataURL();
});
