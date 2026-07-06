const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSetting: (key, value) => ipcRenderer.invoke('save-setting', key, value),
  saveSession: (sessionData) => ipcRenderer.invoke('save-session', sessionData),
  getSessions: () => ipcRenderer.invoke('get-sessions'),
  deleteSession: (id) => ipcRenderer.invoke('delete-session', id),
  showNotification: (title, body, sound) => ipcRenderer.invoke('show-notification', title, body, sound),
  toggleStartup: (enable) => ipcRenderer.invoke('toggle-startup', enable),
  updateTrayStatus: (status) => ipcRenderer.send('update-tray-status', status),
  onTrayCommand: (callback) => {
    const subscription = (event, command) => callback(command);
    ipcRenderer.on('tray-command', subscription);
    return () => ipcRenderer.removeListener('tray-command', subscription);
  }
});
