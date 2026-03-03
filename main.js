const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, Notification, dialog } = require('electron');
const path = require('path');
const Store = require('electron-store');
const { autoUpdater } = require('electron-updater');

const store = new Store();
let mainWindow;
let tray;

// ── Auto-updater config ───────────────────────────────────────────────────────
autoUpdater.autoDownload = true;       // скачивать автоматически
autoUpdater.autoInstallOnAppQuit = true; // устанавливать при закрытии

autoUpdater.on('checking-for-update', () => {
  mainWindow?.webContents.send('update-status', { status: 'checking' });
});

autoUpdater.on('update-available', (info) => {
  mainWindow?.webContents.send('update-status', {
    status: 'available',
    version: info.version
  });
});

autoUpdater.on('update-not-available', () => {
  mainWindow?.webContents.send('update-status', { status: 'latest' });
});

autoUpdater.on('download-progress', (progress) => {
  mainWindow?.webContents.send('update-status', {
    status: 'downloading',
    percent: Math.round(progress.percent)
  });
});

autoUpdater.on('update-downloaded', (info) => {
  mainWindow?.webContents.send('update-status', {
    status: 'downloaded',
    version: info.version
  });
});

autoUpdater.on('error', (err) => {
  mainWindow?.webContents.send('update-status', {
    status: 'error',
    message: err.message
  });
});

// Ручная установка по команде из рендерера
ipcMain.on('install-update', () => {
  app.isQuitting = true;
  autoUpdater.quitAndInstall();
});

// ── Window ────────────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    backgroundColor: '#87CEEB',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    show: false,
  });

  mainWindow.loadFile('renderer/index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    // Проверять обновления через 3 сек после запуска
    setTimeout(() => autoUpdater.checkForUpdates(), 3000);
  });

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

// ── Tray ──────────────────────────────────────────────────────────────────────
function createTray() {
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAALEgAACxIB0t1+/AAAABZ0RVh0Q3JlYXRpb24gVGltZQAxMC8yOS8xMiKqq3kAAAAcdEVYdFNvZnR3YXJlAEFkb2JlIEZpcmV3b3JrcyBDUzVxteM2AAAA4UlEQVQ4jZWTsQ3CMBBFnxOJhh4mYAUGSM8GrMAKrMAKrMAKrEADDd2xAiuwAiuwAvf4F1k4sZ34pJOu7vl/d+ckABERJTM7mdkDABHZAzCzHTMbAICZHQEAMzsDcANQASiAHMDMrNYAYGZXAGlmOwBpZjsAaWY7AOlmOwBpZrsA6Wa7AOlmOwDpZrsA6Wa7AOlm+wDpZvsA6Wb7AOlm+wDpZvsA6Ub7AOlG+wDpRvsA6Ub7AOlG+wDpRvsA6Ub7AOlG+wDpRvsA6Ub7AOlG+wDpRvsA6Ub7AOlGOwDpRjsA6UY7AOlGOwDpRjsA6UY7AOlGOwAAAABJRU5ErkJggg=='
  );
  tray = new Tray(icon);
  const menu = Menu.buildFromTemplate([
    { label: 'Показать SALT', click: () => mainWindow.show() },
    { label: 'Проверить обновления', click: () => autoUpdater.checkForUpdates() },
    { type: 'separator' },
    { label: 'Выйти', click: () => { app.isQuitting = true; app.quit(); } }
  ]);
  tray.setToolTip('SALT Messenger');
  tray.setContextMenu(menu);
  tray.on('click', () => mainWindow.show());
}

// ── IPC ───────────────────────────────────────────────────────────────────────
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('window-close', () => mainWindow.hide());
ipcMain.on('window-drag', (_, { dx, dy }) => {
  const [x, y] = mainWindow.getPosition();
  mainWindow.setPosition(x + dx, y + dy);
});
ipcMain.on('check-for-updates', () => autoUpdater.checkForUpdates());

ipcMain.handle('store-get', (_, key) => store.get(key));
ipcMain.handle('store-set', (_, key, value) => store.set(key, value));
ipcMain.handle('store-delete', (_, key) => store.delete(key));

ipcMain.on('show-notification', (_, { title, body }) => {
  if (Notification.isSupported()) new Notification({ title, body }).show();
});

// ── App ───────────────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
  else mainWindow.show();
});
