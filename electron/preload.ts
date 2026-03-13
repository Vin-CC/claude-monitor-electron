import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  getBalance: () => ipcRenderer.invoke('get-balance'),
  getCosts: (days: number) => ipcRenderer.invoke('get-costs', days),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (s: unknown) => ipcRenderer.invoke('save-settings', s),
  getHistory: () => ipcRenderer.invoke('get-history'),
  openSettings: () => ipcRenderer.send('open-settings'),
  testNotify: () => ipcRenderer.invoke('test-notify'),
  onDataUpdate: (cb: (data: unknown) => void) => {
    ipcRenderer.on('data-update', (_, data) => cb(data));
    return () => ipcRenderer.removeAllListeners('data-update');
  },
});
