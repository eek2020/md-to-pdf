const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: (options) => ipcRenderer.invoke('open-file-dialog', options),
  saveFileDialog: (options) => ipcRenderer.invoke('save-file-dialog', options),
  saveFile: (filePath, buffer) => ipcRenderer.invoke('save-file', filePath, buffer),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
});
