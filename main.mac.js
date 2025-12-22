const { app, BrowserWindow, ipcMain, dialog, powerSaveBlocker } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const fs = require('fs');
const COS = require('cos-nodejs-sdk-v5');
require('dotenv').config();

// Keep a global reference of the window object
let mainWindow;
// Track spawned Python processes for cleanup
const spawnedProcesses = new Set();
// Track power save blocker ID
let powerSaveBlockerId = null;
const isDev = process.argv.includes('--dev');
const isPackaged = app.isPackaged;

// Set app name to match productName from package.json
// This ensures app.getPath('userData') uses the correct directory name
if (isPackaged) {
    // In packaged app, use productName from package.json
    const packageJson = require('./package.json');
    if (packageJson.build && packageJson.build.productName) {
        app.setName(packageJson.build.productName);
    }
}

// Track cleanup state
let isShuttingDown = false;

// Get resource paths
function getResourcePath(relativePath) {
    if (isPackaged) {
        return path.join(process.resourcesPath, relativePath);
    }
    return path.join(__dirname, relativePath);
}

// Get Python executable path
function getPythonPath() {
    if (isPackaged) {
        // Try multiple possible Python paths in order of preference
        const possiblePaths = [
            path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python3'),
            path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python'),
            path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python3.9')
        ];
        
        console.log('🔍 Searching for bundled Python executable...');
        console.log('📁 process.resourcesPath:', process.resourcesPath);
        
        for (const pythonPath of possiblePaths) {
            console.log(`🔍 Checking: ${pythonPath}`);
            if (fs.existsSync(pythonPath)) {
                console.log(`✅ Found bundled Python: ${pythonPath}`);
                return pythonPath;
            } else {
                console.log(`❌ Not found: ${pythonPath}`);
            }
        }
        
        console.log('❌ CRITICAL ERROR: No bundled Python found!');
        console.log('❌ This indicates a broken app bundle.');
        console.log('📂 Contents of python-dist directory:');
        try {
            const pythonDistPath = path.join(process.resourcesPath, 'python-dist');
            if (fs.existsSync(pythonDistPath)) {
                const contents = fs.readdirSync(pythonDistPath);
                console.log('📂 python-dist contents:', contents);
                
                const venvPath = path.join(pythonDistPath, 'venv');
                if (fs.existsSync(venvPath)) {
                    const venvContents = fs.readdirSync(venvPath);
                    console.log('📂 venv contents:', venvContents);
                    
                    const binPath = path.join(venvPath, 'bin');
                    if (fs.existsSync(binPath)) {
                        const binContents = fs.readdirSync(binPath).filter(f => f.includes('python'));
                        console.log('📂 bin Python files:', binContents);
                    }
                }
            } else {
                console.log('❌ python-dist directory not found!');
            }
        } catch (error) {
            console.log('❌ Error checking python-dist:', error.message);
        }
        
        // NEVER fallback to system Python - this breaks isolation
        console.log('❌ TERMINATING: App bundle is incomplete, cannot proceed with system Python');
        dialog.showErrorBox('Bundle Error', 'Python runtime missing from app bundle. Please reinstall the application.');
        app.quit();
        return null;
    }
    // No system Python fallback - use launch script instead
}

function createWindow() {
    // Create the browser window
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

    // Always load the login page to force fresh authentication and .env download
    const loginPath = path.join(__dirname, 'app', 'pages', 'login.html');
    mainWindow.loadFile(loginPath);

    // Show window when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        
        if (isDev) {
            mainWindow.webContents.openDevTools();
        }
        
        // Remove this line since the function is commented out
        // checkSystemRequirements();
    });

    // Handle window close attempt
    mainWindow.on('close', async (event) => {
        if (!isShuttingDown) {
            event.preventDefault();
            await performCompleteShutdown();
        }
    });

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        require('electron').shell.openExternal(url);
        return { action: 'deny' };
    });
}

// Check system requirements
// Remove or comment out these functions:
// async function checkSystemRequirements() {
//     console.log('🔍 Checking system requirements...');
//     
//     // Check for BlackHole audio driver
//     exec('brew list blackhole-2ch', (error) => {
//         if (error) {
//             dialog.showMessageBox(mainWindow, {
//                 type: 'warning',
//                 title: 'Audio Driver Required',
//                 message: 'BlackHole Audio Driver Not Found',
//                 detail: 'Nebula requires BlackHole audio driver for dual audio recording. Would you like to install it now?',
//                 buttons: ['Install Now', 'Skip'],
//                 defaultId: 0
//             }).then((result) => {
//                 if (result.response === 0) {
//                     installBlackHole();
//                 }
//             });
//         }
//     });
// }

// function installBlackHole() {
//     console.log('🔊 Installing BlackHole audio driver...');
//     
//     const installProcess = spawn('brew', ['install', 'blackhole-2ch'], {
//         stdio: 'pipe'
//     });
//     
//     installProcess.on('close', (code) => {
//         if (code === 0) {
//             dialog.showMessageBox(mainWindow, {
//                 type: 'info',
//                 title: 'Installation Complete',
//                 message: 'BlackHole audio driver installed successfully!',
//                 detail: 'Please restart any audio applications to use the new driver.'
//             });
//         } else {
//             dialog.showMessageBox(mainWindow, {
//                 type: 'error',
//                 title: 'Installation Failed',
//                 message: 'Failed to install BlackHole audio driver.',
//                 detail: 'Please install it manually from: https://github.com/ExistentialAudio/BlackHole'
//             });
//         }
//     });
// }

// Complete shutdown function
async function performCompleteShutdown() {
  if (isShuttingDown) return;
  
  isShuttingDown = true;
  console.log('🛑 Starting complete shutdown process...');
  
  try {
    // Step 0: Release power save blocker if active
    if (powerSaveBlockerId !== null) {
      try {
        powerSaveBlocker.stop(powerSaveBlockerId);
        console.log('💤 Screen sleep prevention released during shutdown');
        powerSaveBlockerId = null;
      } catch (error) {
        console.error('⚠️ Error releasing power save blocker:', error);
      }
    }
    
    // Step 1: Gracefully terminate any spawned Python processes
    if (spawnedProcesses.size > 0) {
      console.log(`🛑 Terminating ${spawnedProcesses.size} spawned Python process(es)...`);
      for (const proc of spawnedProcesses) {
        try {
          if (proc && !proc.killed) {
            proc.kill('SIGTERM');
          }
        } catch (error) {
          console.log(`⚠️ Error terminating process ${proc.pid}:`, error.message);
        }
      }
      
      // Wait a moment for graceful shutdown
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Force kill any that are still running
      for (const proc of spawnedProcesses) {
        try {
          if (proc && !proc.killed) {
            console.log(`🔪 Force killing process ${proc.pid}...`);
            proc.kill('SIGKILL');
          }
        } catch (error) {
          console.log(`⚠️ Error force killing process ${proc.pid}:`, error.message);
        }
      }
      spawnedProcesses.clear();
    }

    // Step 2: Close the main window
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.destroy();
    }

    // Step 3: Exit the application
    console.log('✅ Shutdown complete');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
}

// Initialize COS credentials migration
function initializeCOSCredentials() {
    // Load config manager
    const credentials = configManager.getCOSCredentials();
    
    // If credentials exist in env but not in config file, migrate them
    if (!credentials.hasCredentials && process.env.TENCENT_SECRET_ID && process.env.TENCENT_SECRET_KEY) {
        console.log('🔄 Migrating COS credentials from environment variables to config file...');
        configManager.setCOSCredentials(process.env.TENCENT_SECRET_ID, process.env.TENCENT_SECRET_KEY);
        console.log('✅ COS credentials migrated successfully');
    } else if (credentials.hasCredentials) {
        console.log('✅ COS credentials found');
    } else {
        console.warn('⚠️  COS credentials not found. Audio upload will not work until credentials are configured.');
        console.warn(`   Config file location: ${configManager.getConfigFilePath()}`);
    }
}

// App event handlers
app.whenReady().then(() => {
  // Initialize COS credentials (migrate from env if needed)
  initializeCOSCredentials();
  
  // Create the window directly (no server needed for pure frontend)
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

// Handle system signals
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, shutting down...');
  await performCompleteShutdown();
});

process.on('SIGTERM', async () => {
  console.log('🛑 Received SIGTERM, shutting down...');
  await performCompleteShutdown();
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// IPC handlers for communication with renderer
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

ipcMain.handle('show-error-dialog', async (event, title, content) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'error',
    title: title,
    message: content,
    buttons: ['OK']
  });
  return result;
});

ipcMain.handle('show-info-dialog', async (event, title, content) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: title,
    message: content,
    buttons: ['OK']
  });
  return result;
});

// Handle app shutdown request from renderer
ipcMain.handle('shutdown-app', async () => {
  await performCompleteShutdown();
});

// Handle Python script calls - use PyInstaller bundled executable
ipcMain.handle('call-python', async (event, scriptName, args = []) => {
    return new Promise((resolve, reject) => {
        // Use PyInstaller bundled executable - truly self-contained
        const bundledExecutable = isPackaged 
            ? path.join(process.resourcesPath, 'python-dist', 'nebula_python_bundled')
            : path.join(__dirname, 'python-dist', 'nebula_python_bundled');
            
        const scriptPath = isPackaged
            ? path.join(process.resourcesPath, scriptName)
            : path.join(__dirname, scriptName);
        
        // Make sure bundled executable exists
        if (!fs.existsSync(bundledExecutable)) {
            reject(new Error(`PyInstaller bundled executable not found: ${bundledExecutable}. Please rebuild with: python3 build_nebula_bundle.py`));
            return;
        }
        
        console.log(`🚀 Using PyInstaller bundled Python: ${bundledExecutable}`);
        console.log(`📜 Built-in script: ${scriptName} (embedded in bundle)`);
        console.log(`🔧 Arguments: ${args.join(' ')}`);
        
        // PyInstaller bundles contain the script, so we just pass the arguments
        const pythonProcess = spawn(bundledExecutable, args, {
            cwd: isPackaged ? process.resourcesPath : __dirname,
            env: process.env  // PyInstaller bundles are self-contained, no environment clearing needed
        });
        
        // Track this process for cleanup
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
            // Remove from tracking when process completes
            spawnedProcesses.delete(pythonProcess);
            resolve({
                code: code,
                stdout: stdout,
                stderr: stderr
            });
        });
        
        pythonProcess.on('error', (error) => {
            // Remove from tracking on error
            spawnedProcesses.delete(pythonProcess);
            reject(error);
        });
    });
});

// COS Configuration (Node.js version)
// Use the shared config switch to keep regions/buckets consistent everywhere
const cosConfigModule = require('./app/utils/cos_config');

// Load configuration manager for COS credentials
const { getConfigManager } = require('./app/utils/config_manager');
const configManager = getConfigManager();

// Initialize COS_CONFIG with credentials from config manager
// This works in both development (from .env) and packaged (from user data directory)
function getCOSConfig() {
    const credentials = configManager.getCOSCredentials();
    // Load any saved app config (may include PREFERRED_COS_REGION or legacy USE_EUROPE_BUCKET)
    const savedCfg = configManager.loadConfig() || {};
    // Prefer explicit region code if present: 'eu' | 'cn' | 'na'
    const preferred = savedCfg.PREFERRED_COS_REGION || (typeof savedCfg.USE_EUROPE_BUCKET === 'boolean' ? (savedCfg.USE_EUROPE_BUCKET ? 'eu' : 'cn') : (cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn'));

    // Map region code to bucket/region values
    let bucket, region;
    if (preferred === 'eu') {
        bucket = 'nebulaeu-1352755232';
        region = 'eu-frankfurt';
    } else if (preferred === 'na') {
        bucket = 'nebulana-1352755232';
        region = 'na-ashburn';
    } else {
        // default to China
        bucket = 'nebula-1352755232';
        region = 'ap-guangzhou';
    }

    return {
        COS_BUCKET: bucket,
        COS_REGION: region,
        SECRET_ID: credentials.secretId,
        SECRET_KEY: credentials.secretKey
    };
}

const COS_CONFIG = getCOSConfig();

// Initialize COS client
function getCOSClient(secretId, secretKey) {
    // Get current config (may have been updated)
    const currentConfig = getCOSConfig();
    const id = secretId || currentConfig.SECRET_ID;
    const key = secretKey || currentConfig.SECRET_KEY;
    
    return new COS({
        SecretId: id,
        SecretKey: key,
        Region: currentConfig.COS_REGION
    });
}

// Handle audio upload to COS
ipcMain.handle('upload-audio-cos', async (event, audioData, fileName) => {
    return new Promise(async (resolve, reject) => {
        try {
            // Get credentials from config manager (supports both .env and user config file)
            const credentials = configManager.getCOSCredentials();
            const secretId = credentials.secretId;
            const secretKey = credentials.secretKey;
            
            if (!secretId || !secretKey) {
                const configPath = configManager.getConfigFilePath();
                reject(new Error(`COS credentials not found. Please configure TENCENT_SECRET_ID and TENCENT_SECRET_KEY in: ${configPath}`));
                return;
            }
            
            // Initialize COS client
            const cos = getCOSClient(secretId, secretKey);
            
            // Generate unique filename if not provided
            const timestamp = Date.now();
            const randomStr = Math.random().toString(36).substring(2, 8);
            const finalFileName = fileName || `audio/${timestamp}_${randomStr}.webm`;
            
            // Convert base64 string to buffer
            let audioBuffer;
            try {
                if (Buffer.isBuffer(audioData)) {
                    audioBuffer = audioData;
                } else if (typeof audioData === 'string') {
                    // Remove data URL prefix if present (data:audio/webm;base64,)
                    const base64Data = audioData.includes(',') ? audioData.split(',')[1] : audioData;
                    audioBuffer = Buffer.from(base64Data, 'base64');
                } else {
                    reject(new Error('Invalid audio data format. Expected base64 string or Buffer.'));
                    return;
                }
            } catch (conversionError) {
                console.error('Error converting audio data:', conversionError);
                reject(new Error('音频数据格式转换失败: ' + conversionError.message));
                return;
            }
            
            if (!audioBuffer || audioBuffer.length === 0) {
                reject(new Error('音频数据为空'));
                return;
            }
            
            console.log(`📤 Uploading audio to COS: ${finalFileName} (${audioBuffer.length} bytes)`);
            
            // Upload to COS
            cos.putObject({
                Bucket: COS_CONFIG.COS_BUCKET,
                Region: COS_CONFIG.COS_REGION,
                Key: finalFileName,
                Body: audioBuffer,
                ContentType: 'audio/webm',
                onProgress: (progressData) => {
                    const percent = Math.round((progressData.loaded / progressData.total) * 100);
                    console.log(`📊 Upload progress: ${percent}%`);
                }
            }, (err, data) => {
                if (err) {
                    console.error('❌ COS upload error:', err);
                    reject(new Error(`上传失败: ${err.message || '未知错误'}`));
                    return;
                }
                
                // Generate public URL
                const audioUrl = `https://${COS_CONFIG.COS_BUCKET}.cos.${COS_CONFIG.COS_REGION}.myqcloud.com/${finalFileName}`;
                
                console.log(`✅ Audio uploaded successfully: ${audioUrl}`);
                resolve({
                    success: true,
                    url: audioUrl,
                    key: finalFileName,
                    size: audioBuffer.length
                });
            });
            
        } catch (error) {
            console.error('❌ Upload error:', error);
            reject(error);
        }
    });
});

// Handle get recording state (for compatibility)
ipcMain.handle('get-recording-state', () => {
    // This is handled in renderer process, just return false for now
    return { isRecording: false };
});

// Handle COS credentials management
ipcMain.handle('get-cos-credentials', () => {
    const credentials = configManager.getCOSCredentials();
    return {
        hasCredentials: credentials.hasCredentials,
        configPath: configManager.getConfigFilePath()
    };
});

ipcMain.handle('set-cos-credentials', async (event, secretId, secretKey) => {
    try {
        if (!secretId || !secretKey) {
            return { success: false, error: 'Secret ID and Secret Key are required' };
        }
        
        const success = configManager.setCOSCredentials(secretId, secretKey);
        if (success) {
            // Update COS_CONFIG
            Object.assign(COS_CONFIG, getCOSConfig());
            return { success: true, message: 'COS credentials saved successfully' };
        } else {
            return { success: false, error: 'Failed to save credentials' };
        }
    } catch (error) {
        console.error('Error setting COS credentials:', error);
        return { success: false, error: error.message };
    }
});

// Bucket preference handlers (EU <-> China)
ipcMain.handle('get-bucket-preference', async () => {
    try {
        const cfg = configManager.loadConfig() || {};
        const regionCode = cfg.PREFERRED_COS_REGION || (typeof cfg.USE_EUROPE_BUCKET === 'boolean' ? (cfg.USE_EUROPE_BUCKET ? 'eu' : 'cn') : (cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn'));
        const regionName = regionCode === 'eu' ? 'EU/Frankfurt' : (regionCode === 'na' ? 'North America/Ashburn' : 'China/Guangzhou');
        return { regionCode, regionName };
    } catch (error) {
        console.error('Error reading bucket preference:', error);
        const fallback = cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn';
        return { regionCode: fallback, regionName: fallback === 'eu' ? 'EU/Frankfurt' : 'China/Guangzhou' };
    }
});

ipcMain.handle('set-bucket-preference', async (event, useEurope) => {
    try {
        // Accept either boolean (legacy) or string region code ('eu'|'cn'|'na')
        let regionCode = null;
        if (typeof useEurope === 'boolean') {
            regionCode = useEurope ? 'eu' : 'cn';
        } else if (typeof useEurope === 'string') {
            if (!['eu', 'cn', 'na'].includes(useEurope)) {
                return { success: false, error: 'Invalid region code' };
            }
            regionCode = useEurope;
        } else {
            return { success: false, error: 'Invalid parameter type' };
        }

        const success = configManager.saveConfig({ PREFERRED_COS_REGION: regionCode });
        if (success) {
            // Update in-memory COS config so subsequent uploads use new bucket
            Object.assign(COS_CONFIG, getCOSConfig());
            console.log('✅ Bucket preference updated:', regionCode);
            return { success: true };
        } else {
            return { success: false, error: 'Failed to save preference' };
        }
    } catch (error) {
        console.error('Error setting bucket preference:', error);
        return { success: false, error: error.message };
    }
});

// Handle prevent screen sleep (for recording)
ipcMain.handle('prevent-screen-sleep', () => {
    try {
        // If already blocking, return existing ID
        if (powerSaveBlockerId !== null) {
            console.log('💤 Screen sleep already prevented, ID:', powerSaveBlockerId);
            return { success: true, id: powerSaveBlockerId };
        }
        
        // Start preventing system from entering sleep mode
        // 'prevent-display-sleep' prevents the display from going to sleep
        powerSaveBlockerId = powerSaveBlocker.start('prevent-display-sleep');
        console.log('💤 Screen sleep prevention started, ID:', powerSaveBlockerId);
        return { success: true, id: powerSaveBlockerId };
    } catch (error) {
        console.error('Error preventing screen sleep:', error);
        return { success: false, error: error.message };
    }
});

// Handle allow screen sleep (after recording)
ipcMain.handle('allow-screen-sleep', () => {
    try {
        if (powerSaveBlockerId === null) {
            console.log('💤 No active screen sleep prevention to stop');
            return { success: true, message: 'No active blocker' };
        }
        
        // Stop preventing system from entering sleep mode
        powerSaveBlocker.stop(powerSaveBlockerId);
        console.log('💤 Screen sleep prevention stopped, ID:', powerSaveBlockerId);
        powerSaveBlockerId = null;
        return { success: true };
    } catch (error) {
        console.error('Error allowing screen sleep:', error);
        powerSaveBlockerId = null; // Reset on error
        return { success: false, error: error.message };
    }
});