const { app, BrowserWindow, ipcMain, dialog, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const axios = require('axios');
const COS = require('cos-nodejs-sdk-v5');

const { getConfigManager } = require('./app/utils/config_manager');
const cosConfigModule = require('./app/utils/cos_config');

const DEFAULT_API_BASE_URL = 'https://jcososnvyogo.sealosbja.site';
const MIN_STS_DURATION_SECONDS = 30 * 60;
const STS_REFRESH_WINDOW_SECONDS = 5 * 60;
const MULTIPART_CHUNK_SIZE = 5 * 1024 * 1024;
const REGION_OPTIONS = {
  cn: {
    regionCode: 'cn',
    cosRegion: 'ap-guangzhou',
    bucket: 'nebula-1352755232',
    label: 'China/Guangzhou'
  },
  eu: {
    regionCode: 'eu',
    cosRegion: 'eu-frankfurt',
    bucket: 'nebulaeu-1352755232',
    label: 'EU/Frankfurt'
  }
};

let mainWindow;
const spawnedProcesses = new Set();
let powerSaveBlockerId = null;
let isShuttingDown = false;

const isDev = process.argv.includes('--dev');
const isPackaged = app.isPackaged;
const configManager = getConfigManager();

if (isPackaged) {
  const packageJson = require('./package.json');
  if (packageJson.build && packageJson.build.productName) {
    app.setName(packageJson.build.productName);
  }
}

function getResourcePath(relativePath) {
  if (isPackaged) {
    return path.join(process.resourcesPath, relativePath);
  }
  return path.join(__dirname, relativePath);
}

function getPythonPath() {
  if (!isPackaged) {
    return null;
  }

  const possiblePaths = [
    path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python3'),
    path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python'),
    path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python3.9')
  ];

  for (const pythonPath of possiblePaths) {
    if (fs.existsSync(pythonPath)) {
      return pythonPath;
    }
  }

  dialog.showErrorBox('Bundle Error', 'Python runtime missing from app bundle. Please reinstall the application.');
  app.quit();
  return null;
}

function normalizeApiBaseUrl(apiBaseUrl) {
  const fallback = process.env.API_BASE_URL || DEFAULT_API_BASE_URL;
  return (apiBaseUrl || fallback).trim().replace(/\/+$/, '');
}

function resolveRegionOption(regionCode) {
  if (regionCode === 'na') {
    throw new Error('北美区域当前未开放，请选择中国或欧洲。');
  }

  const normalized = typeof regionCode === 'string' ? regionCode.trim().toLowerCase() : '';
  if (REGION_OPTIONS[normalized]) {
    return REGION_OPTIONS[normalized];
  }

  const defaultRegionCode = cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn';
  return REGION_OPTIONS[defaultRegionCode];
}

function getSavedRegionCode() {
  const saved = configManager.loadConfig() || {};
  if (saved.PREFERRED_COS_REGION && REGION_OPTIONS[saved.PREFERRED_COS_REGION]) {
    return saved.PREFERRED_COS_REGION;
  }
  return cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn';
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'app', 'preload.js'),
      webSecurity: true
    },
    icon: path.join(__dirname, 'build', 'icon.png'),
    titleBarStyle: 'default',
    show: false
  });

  const loginPath = path.join(__dirname, 'app', 'pages', 'login.html');
  mainWindow.loadFile(loginPath);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();

    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('close', async (event) => {
    if (!isShuttingDown) {
      event.preventDefault();
      await performCompleteShutdown();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    require('electron').shell.openExternal(url);
    return { action: 'deny' };
  });
}

function sendUploadStatus(status) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  mainWindow.webContents.send('upload-status', {
    timestamp: new Date().toISOString(),
    ...status
  });
}

function formatAxiosError(error, fallbackMessage) {
  if (error && error.response) {
    const detail =
      error.response.data?.detail ||
      error.response.data?.message ||
      error.response.statusText ||
      fallbackMessage;
    return `${fallbackMessage} (${error.response.status}): ${detail}`;
  }

  return `${fallbackMessage}: ${error?.message || '未知错误'}`;
}

async function requestStsCredentials(uploadContext) {
  const region = resolveRegionOption(uploadContext.regionCode);
  const apiBaseUrl = normalizeApiBaseUrl(uploadContext.apiBaseUrl);

  sendUploadStatus({
    stage: 'requesting_sts',
    progress: 0,
    uploadedBytes: 0,
    totalBytes: uploadContext.fileSize || 0
  });

  try {
    const response = await axios.post(
      `${apiBaseUrl}/api/get-sts-credentials`,
      {
        region: region.cosRegion,
        teacher_id: uploadContext.teacherId,
        student_id: uploadContext.studentId,
        duration_seconds: uploadContext.durationSeconds
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${uploadContext.authToken}`
        },
        timeout: 30000
      }
    );

    const data = response.data || {};
    if (!data.success || !data.credentials) {
      throw new Error(data.message || '后端未返回有效的 STS 临时凭证');
    }

    return {
      bucket: data.bucket || region.bucket,
      region: data.region || region.cosRegion,
      allowPrefix: data.allow_prefix || `audio/${uploadContext.studentId}/*`,
      TmpSecretId: data.credentials.tmpSecretId,
      TmpSecretKey: data.credentials.tmpSecretKey,
      SecurityToken: data.credentials.sessionToken,
      ExpiredTime: data.credentials.expiredTime
    };
  } catch (error) {
    throw new Error(formatAxiosError(error, '请求 STS 临时凭证失败'));
  }
}

function createCredentialProvider(uploadContext) {
  let cachedCredentials = null;
  let inflightPromise = null;

  async function fetchCredentials(forceRefresh = false) {
    const now = Math.floor(Date.now() / 1000);
    const isValid =
      cachedCredentials &&
      cachedCredentials.ExpiredTime &&
      cachedCredentials.ExpiredTime - now > STS_REFRESH_WINDOW_SECONDS;

    if (!forceRefresh && isValid) {
      return cachedCredentials;
    }

    if (inflightPromise) {
      return inflightPromise;
    }

    inflightPromise = requestStsCredentials(uploadContext)
      .then((credentials) => {
        cachedCredentials = credentials;
        return credentials;
      })
      .finally(() => {
        inflightPromise = null;
      });

    return inflightPromise;
  }

  return {
    async getCurrentCredentials(forceRefresh = false) {
      return fetchCredentials(forceRefresh);
    },
    async getAuthorizationData() {
      const credentials = await fetchCredentials(false);
      return {
        TmpSecretId: credentials.TmpSecretId,
        TmpSecretKey: credentials.TmpSecretKey,
        SecurityToken: credentials.SecurityToken,
        ExpiredTime: credentials.ExpiredTime
      };
    }
  };
}

function buildObjectKey(allowPrefix, uploadContext) {
  const prefix = (allowPrefix || `audio/${uploadContext.studentId}/*`).replace(/\*$/, '');
  const safeTeacherId = String(uploadContext.teacherId || 'unknown_teacher').replace(/[^\w-]/g, '_');
  const safeStudentId = String(uploadContext.studentId || 'unknown_student').replace(/[^\w-]/g, '_');
  const ext = path.extname(uploadContext.fileName || '').toLowerCase() || '.webm';
  const finalPrefix = prefix.endsWith('/') ? prefix : `${prefix}/`;
  return `${finalPrefix}${Date.now()}_${safeTeacherId}_${safeStudentId}${ext}`;
}

function createCosClient(credentialProvider) {
  return new COS({
    ChunkSize: MULTIPART_CHUNK_SIZE,
    getAuthorization: (_options, callback) => {
      credentialProvider
        .getAuthorizationData()
        .then((authData) => callback(authData))
        .catch((error) => {
          console.error('Failed to refresh STS credentials during upload:', error);
          callback({
            TmpSecretId: '',
            TmpSecretKey: '',
            SecurityToken: '',
            ExpiredTime: 0
          });
        });
    }
  });
}

function uploadFileWithMultipart(cos, uploadParams) {
  return new Promise((resolve, reject) => {
    cos.sliceUploadFile(uploadParams, (err, data) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(data);
    });
  });
}

async function writeTempAudioFile(audioData, fileName) {
  let audioBuffer;
  if (Buffer.isBuffer(audioData)) {
    audioBuffer = audioData;
  } else if (typeof audioData === 'string') {
    const base64Data = audioData.includes(',') ? audioData.split(',')[1] : audioData;
    audioBuffer = Buffer.from(base64Data, 'base64');
  } else {
    throw new Error('无效的音频数据格式');
  }

  if (!audioBuffer || audioBuffer.length === 0) {
    throw new Error('音频数据为空');
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nebula-upload-'));
  const ext = path.extname(fileName || '').toLowerCase() || '.webm';
  const tempFilePath = path.join(tempDir, `audio${ext}`);
  fs.writeFileSync(tempFilePath, audioBuffer);

  return {
    tempDir,
    tempFilePath,
    audioBuffer,
    fileSize: audioBuffer.length
  };
}

function removeTempUploadArtifacts(tempDir, tempFilePath) {
  try {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  } catch (error) {
    console.warn('Failed to remove temp upload file:', error.message);
  }

  try {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmdirSync(tempDir);
    }
  } catch (error) {
    console.warn('Failed to remove temp upload directory:', error.message);
  }
}

function requestCloudAnalysisInBackground(uploadContext, audioUrl) {
  sendUploadStatus({
    stage: 'analysis_in_cloud',
    progress: 95,
    uploadedBytes: uploadContext.fileSize || 0,
    totalBytes: uploadContext.fileSize || 0,
    fileUrl: audioUrl,
    analysisRequested: true
  });

  axios
    .post(
      `${normalizeApiBaseUrl(uploadContext.apiBaseUrl)}/api/transcribe-and-analyze`,
      {
        recording_mode: uploadContext.recordingMode || 'offline',
        teacher_id: uploadContext.teacherId,
        student_id: uploadContext.studentId,
        MIC: {
          url: audioUrl
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${uploadContext.authToken}`
        },
        timeout: 120000
      }
    )
    .then((response) => {
      console.log('Cloud analysis request completed:', response.data?.message || 'ok');
    })
    .catch((error) => {
      console.error(formatAxiosError(error, '云端分析请求失败'));
    });
}

async function uploadAudioViaSts(uploadContext) {
  const tempUpload = await writeTempAudioFile(uploadContext.audioData, uploadContext.fileName);
  uploadContext.fileSize = tempUpload.fileSize;

  try {
    const credentialProvider = createCredentialProvider(uploadContext);
    const initialCredentials = await credentialProvider.getCurrentCredentials(false);
    const objectKey = buildObjectKey(initialCredentials.allowPrefix, uploadContext);
    const cos = createCosClient(credentialProvider);

    sendUploadStatus({
      stage: 'multipart_uploading',
      progress: 0,
      uploadedBytes: 0,
      totalBytes: tempUpload.fileSize
    });

    await uploadFileWithMultipart(cos, {
      Bucket: initialCredentials.bucket,
      Region: initialCredentials.region,
      Key: objectKey,
      FilePath: tempUpload.tempFilePath,
      ChunkSize: MULTIPART_CHUNK_SIZE,
      SliceSize: MULTIPART_CHUNK_SIZE,
      ContentType: uploadContext.contentType || 'audio/webm',
      onProgress: (progressData) => {
        sendUploadStatus({
          stage: 'multipart_uploading',
          progress: Math.round((progressData.percent || 0) * 100),
          uploadedBytes: progressData.loaded || 0,
          totalBytes: progressData.total || tempUpload.fileSize
        });
      }
    });

    const audioUrl = `https://${initialCredentials.bucket}.cos.${initialCredentials.region}.myqcloud.com/${objectKey}`;
    requestCloudAnalysisInBackground(uploadContext, audioUrl);

    sendUploadStatus({
      stage: 'completed',
      progress: 100,
      uploadedBytes: tempUpload.fileSize,
      totalBytes: tempUpload.fileSize,
      fileUrl: audioUrl,
      analysisRequested: true
    });

    return {
      success: true,
      url: audioUrl,
      key: objectKey,
      bucket: initialCredentials.bucket,
      region: initialCredentials.region,
      size: tempUpload.fileSize,
      analysis: {
        requested: true,
        mode: 'background'
      }
    };
  } catch (error) {
    sendUploadStatus({
      stage: 'error',
      progress: 0,
      uploadedBytes: 0,
      totalBytes: tempUpload.fileSize,
      error: error.message
    });
    throw error;
  } finally {
    removeTempUploadArtifacts(tempUpload.tempDir, tempUpload.tempFilePath);
  }
}

async function performCompleteShutdown() {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  try {
    if (powerSaveBlockerId !== null) {
      try {
        powerSaveBlocker.stop(powerSaveBlockerId);
      } catch (error) {
        console.error('Error releasing power save blocker:', error);
      }
      powerSaveBlockerId = null;
    }

    if (spawnedProcesses.size > 0) {
      for (const proc of spawnedProcesses) {
        try {
          if (proc && !proc.killed) {
            proc.kill('SIGTERM');
          }
        } catch (error) {
          console.warn('Failed to terminate spawned process:', error.message);
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));

      for (const proc of spawnedProcesses) {
        try {
          if (proc && !proc.killed) {
            proc.kill('SIGKILL');
          }
        } catch (error) {
          console.warn('Failed to force kill spawned process:', error.message);
        }
      }

      spawnedProcesses.clear();
    }

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.destroy();
    }

    process.exit(0);
  } catch (error) {
    console.error('Shutdown failed:', error);
    process.exit(1);
  }
}

app.whenReady().then(() => {
  configManager.loadConfig();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  await performCompleteShutdown();
});

app.on('before-quit', async (event) => {
  if (!isShuttingDown) {
    event.preventDefault();
    await performCompleteShutdown();
  }
});

process.on('SIGINT', async () => {
  await performCompleteShutdown();
});

process.on('SIGTERM', async () => {
  await performCompleteShutdown();
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

ipcMain.handle('navigate-to-dashboard', () => {
  if (mainWindow) {
    const dashboardPath = path.join(__dirname, 'app', 'pages', 'dashboard.html');
    mainWindow.loadFile(dashboardPath);
  }
});

ipcMain.handle('navigate-to-login', () => {
  if (mainWindow) {
    const loginPath = path.join(__dirname, 'app', 'pages', 'login.html');
    mainWindow.loadFile(loginPath);
  }
});

ipcMain.handle('show-error-dialog', async (_event, title, content) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'error',
    title,
    message: content,
    buttons: ['OK']
  });
  return result;
});

ipcMain.handle('show-info-dialog', async (_event, title, content) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'info',
    title,
    message: content,
    buttons: ['OK']
  });
  return result;
});

ipcMain.handle('shutdown-app', async () => {
  await performCompleteShutdown();
});

ipcMain.handle('call-python', async (_event, scriptName, args = []) => {
  return new Promise((resolve, reject) => {
    const bundledExecutable = isPackaged
      ? path.join(process.resourcesPath, 'python-dist', 'nebula_python_bundled')
      : path.join(__dirname, 'python-dist', 'nebula_python_bundled');

    if (!fs.existsSync(bundledExecutable)) {
      reject(new Error(`PyInstaller bundled executable not found: ${bundledExecutable}. Please rebuild with: python3 build_nebula_bundle.py`));
      return;
    }

    const pythonProcess = spawn(bundledExecutable, args, {
      cwd: isPackaged ? process.resourcesPath : __dirname,
      env: process.env
    });

    spawnedProcesses.add(pythonProcess);

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    pythonProcess.on('close', (code) => {
      spawnedProcesses.delete(pythonProcess);
      resolve({
        code,
        stdout,
        stderr
      });
    });

    pythonProcess.on('error', (error) => {
      spawnedProcesses.delete(pythonProcess);
      reject(error);
    });
  });
});

ipcMain.handle('upload-audio-cos', async (_event, uploadRequest, legacyFileName) => {
  let normalizedRequest = uploadRequest;

  if (typeof uploadRequest === 'string') {
    normalizedRequest = {
      audioData: uploadRequest,
      fileName: legacyFileName || `audio/${Date.now()}.webm`,
      studentId: 'unknown_student',
      teacherId: 'unknown_teacher',
      authToken: '',
      regionCode: getSavedRegionCode(),
      durationSeconds: MIN_STS_DURATION_SECONDS,
      recordingMode: 'offline',
      apiBaseUrl: DEFAULT_API_BASE_URL
    };
  }

  if (!normalizedRequest || typeof normalizedRequest !== 'object') {
    throw new Error('上传参数无效');
  }

  if (!normalizedRequest.audioData) {
    throw new Error('缺少音频数据');
  }

  if (!normalizedRequest.studentId || !normalizedRequest.teacherId) {
    throw new Error('缺少学生或老师信息，无法上传音频');
  }

  if (!normalizedRequest.authToken) {
    throw new Error('登录状态失效，请重新登录后再上传');
  }

  const resolvedRegion = resolveRegionOption(normalizedRequest.regionCode);
  const sanitizedDuration = Math.max(
    MIN_STS_DURATION_SECONDS,
    Number.parseInt(normalizedRequest.durationSeconds, 10) || MIN_STS_DURATION_SECONDS
  );

  return uploadAudioViaSts({
    ...normalizedRequest,
    regionCode: resolvedRegion.regionCode,
    durationSeconds: sanitizedDuration,
    apiBaseUrl: normalizeApiBaseUrl(normalizedRequest.apiBaseUrl),
    fileName: normalizedRequest.fileName || `audio/${Date.now()}_${normalizedRequest.studentId}.webm`,
    contentType: normalizedRequest.contentType || 'audio/webm'
  });
});

ipcMain.handle('get-recording-state', () => {
  return { isRecording: false };
});

ipcMain.handle('get-bucket-preference', async () => {
  try {
    const regionCode = getSavedRegionCode();
    return {
      regionCode,
      regionName: REGION_OPTIONS[regionCode].label
    };
  } catch (error) {
    console.error('Error reading bucket preference:', error);
    return {
      regionCode: 'cn',
      regionName: REGION_OPTIONS.cn.label
    };
  }
});

ipcMain.handle('set-bucket-preference', async (_event, regionCode) => {
  try {
    const resolved = resolveRegionOption(regionCode);
    const success = configManager.saveConfig({ PREFERRED_COS_REGION: resolved.regionCode });
    if (!success) {
      return { success: false, error: '保存区域偏好失败' };
    }
    return { success: true };
  } catch (error) {
    console.error('Error setting bucket preference:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('prevent-screen-sleep', () => {
  try {
    if (powerSaveBlockerId !== null) {
      return { success: true, id: powerSaveBlockerId };
    }

    powerSaveBlockerId = powerSaveBlocker.start('prevent-display-sleep');
    return { success: true, id: powerSaveBlockerId };
  } catch (error) {
    console.error('Error preventing screen sleep:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('allow-screen-sleep', () => {
  try {
    if (powerSaveBlockerId === null) {
      return { success: true, message: 'No active blocker' };
    }

    powerSaveBlocker.stop(powerSaveBlockerId);
    powerSaveBlockerId = null;
    return { success: true };
  } catch (error) {
    console.error('Error allowing screen sleep:', error);
    powerSaveBlockerId = null;
    return { success: false, error: error.message };
  }
});
