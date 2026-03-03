const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),
  drag:     (dx, dy) => ipcRenderer.send('window-drag', { dx, dy }),

  store: {
    get:    (key)        => ipcRenderer.invoke('store-get', key),
    set:    (key, value) => ipcRenderer.invoke('store-set', key, value),
    delete: (key)        => ipcRenderer.invoke('store-delete', key),
  },

  notify: (title, body) => ipcRenderer.send('show-notification', { title, body }),

  // Обновления
  checkForUpdates: () => ipcRenderer.send('check-for-updates'),
  installUpdate:   () => ipcRenderer.send('install-update'),
  onUpdateStatus:  (cb) => ipcRenderer.on('update-status', (_, data) => cb(data)),
});
