const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  navigateToDashboard: () => ipcRenderer.invoke('navigate-to-dashboard'),
  navigateToLogin: () => ipcRenderer.invoke('navigate-to-login'),
  showErrorDialog: (title, content) => ipcRenderer.invoke('show-error-dialog', title, content),
  showInfoDialog: (title, content) => ipcRenderer.invoke('show-info-dialog', title, content),
  shutdownApp: () => ipcRenderer.invoke('shutdown-app'),
  callPython: (scriptName, args) => ipcRenderer.invoke('call-python', scriptName, args),
  uploadAudioToCOS: (uploadRequest) => ipcRenderer.invoke('upload-audio-cos', uploadRequest),
  getAudioRecordingState: () => ipcRenderer.invoke('get-recording-state'),
  onUploadStatus: (listener) => {
    const wrappedListener = (_event, payload) => listener(payload);
    ipcRenderer.on('upload-status', wrappedListener);
    return () => {
      ipcRenderer.removeListener('upload-status', wrappedListener);
    };
  },
  preventScreenSleep: () => ipcRenderer.invoke('prevent-screen-sleep'),
  allowScreenSleep: () => ipcRenderer.invoke('allow-screen-sleep'),
  getBucketPreference: () => ipcRenderer.invoke('get-bucket-preference'),
  setBucketPreference: (useEurope) => ipcRenderer.invoke('set-bucket-preference', useEurope)
});
