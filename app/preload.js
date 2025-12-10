const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  navigateToDashboard: () => ipcRenderer.invoke('navigate-to-dashboard'),
  navigateToLogin: () => ipcRenderer.invoke('navigate-to-login'),
  showErrorDialog: (title, content) => ipcRenderer.invoke('show-error-dialog', title, content),
  showInfoDialog: (title, content) => ipcRenderer.invoke('show-info-dialog', title, content),
  shutdownApp: () => ipcRenderer.invoke('shutdown-app'),
  callPython: (scriptName, args) => ipcRenderer.invoke('call-python', scriptName, args),
  // Audio recording and upload methods
  uploadAudioToCOS: (audioData, fileName) => ipcRenderer.invoke('upload-audio-cos', audioData, fileName),
  getAudioRecordingState: () => ipcRenderer.invoke('get-recording-state'),
  // Screen sleep prevention methods
  preventScreenSleep: () => ipcRenderer.invoke('prevent-screen-sleep'),
  allowScreenSleep: () => ipcRenderer.invoke('allow-screen-sleep')
});

