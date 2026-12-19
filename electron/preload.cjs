const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('textcraft', {
  getApiKey: () => ipcRenderer.invoke('textcraft:get-api-key'),
  setApiKey: (key) => ipcRenderer.invoke('textcraft:set-api-key', key),
  generate: (payload) => ipcRenderer.invoke('textcraft:generate', payload)
});
