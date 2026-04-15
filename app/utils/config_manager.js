const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const ALLOWED_REGION_CODES = new Set(['cn', 'eu']);
const LEGACY_SECRET_KEYS = [
  'TENCENT_SECRET' + '_ID',
  'TENCENT_SECRET' + '_KEY',
  'CREDENTIALS' + '_SOURCE'
];

class ConfigManager {
  constructor() {
    this.configDir = null;
    this.configFile = null;
    this.config = null;
    this.initializePaths();
  }

  initializePaths() {
    if (app && app.isPackaged) {
      const packageJson = require('../../package.json');
      const productName = packageJson.build?.productName || packageJson.name || 'Nebula Star-System';

      if (process.platform === 'win32') {
        this.configDir = path.join(app.getPath('appData'), productName);
      } else {
        this.configDir = app.getPath('userData');
      }
    } else {
      this.configDir = path.join(__dirname, '../../');
    }

    this.configFile = path.join(this.configDir, 'cos-config.json');
  }

  sanitizeConfig(config = {}) {
    const sanitized = { ...config };
    let changed = false;

    for (const key of LEGACY_SECRET_KEYS) {
      if (Object.prototype.hasOwnProperty.call(sanitized, key)) {
        delete sanitized[key];
        changed = true;
      }
    }

    if (!ALLOWED_REGION_CODES.has(sanitized.PREFERRED_COS_REGION)) {
      if (sanitized.PREFERRED_COS_REGION) {
        changed = true;
      }
      sanitized.PREFERRED_COS_REGION = 'eu';
    }

    return { sanitized, changed };
  }

  ensureConfigDir() {
    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true });
    }
  }

  loadConfig() {
    try {
      this.ensureConfigDir();

      if (!fs.existsSync(this.configFile)) {
        this.config = { PREFERRED_COS_REGION: 'eu' };
        return this.config;
      }

      const configData = fs.readFileSync(this.configFile, 'utf8');
      const parsed = configData ? JSON.parse(configData) : {};
      const { sanitized, changed } = this.sanitizeConfig(parsed);
      this.config = sanitized;

      if (changed) {
        fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2), 'utf8');
      }

      return this.config;
    } catch (error) {
      console.error('Failed to load config:', error);
      this.config = { PREFERRED_COS_REGION: 'eu' };
      return this.config;
    }
  }

  saveConfig(config) {
    try {
      this.ensureConfigDir();
      if (!this.config) {
        this.loadConfig();
      }

      const merged = { ...(this.config || {}), ...(config || {}) };
      const { sanitized } = this.sanitizeConfig(merged);
      this.config = sanitized;
      fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Failed to save config:', error);
      return false;
    }
  }

  getConfigFilePath() {
    return this.configFile;
  }
}

let configManagerInstance = null;

function getConfigManager() {
  if (!configManagerInstance) {
    configManagerInstance = new ConfigManager();
  }
  return configManagerInstance;
}

module.exports = {
  ConfigManager,
  getConfigManager
};
