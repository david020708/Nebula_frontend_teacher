// Configuration Manager for Nebula Star-System
// Handles COS credentials and other app settings
// Works in both development and packaged environments

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class ConfigManager {
    constructor() {
        this.configDir = null;
        this.configFile = null;
        this.config = null;
        this.initializePaths();
    }

    initializePaths() {
        // Get user data directory
        // In packaged app: ~/Library/Application Support/Nebula Star-System
        // In dev: ~/Library/Application Support/electron
        if (app && app.isPackaged) {
            this.configDir = app.getPath('userData');
            
            // Check for legacy path (nebula-star-system) for backward compatibility
            const appSupportPath = app.getPath('appData');
            const legacyPath = path.join(appSupportPath, 'nebula-star-system');
            const currentPath = this.configDir;
            const legacyConfigFile = path.join(legacyPath, 'cos-config.json');
            const currentConfigFile = path.join(currentPath, 'cos-config.json');
            
            // If legacy config exists but current doesn't, use legacy path
            if (fs.existsSync(legacyConfigFile) && !fs.existsSync(currentConfigFile)) {
                console.log('📦 Found legacy config, using:', legacyPath);
                this.configDir = legacyPath;
            }
        } else {
            // For development, use project root
            this.configDir = path.join(__dirname, '../../');
        }
        
        this.configFile = path.join(this.configDir, 'cos-config.json');
    }

    // Load configuration from file
    loadConfig() {
        try {
            if (fs.existsSync(this.configFile)) {
                const configData = fs.readFileSync(this.configFile, 'utf8');
                this.config = JSON.parse(configData);
                console.log('✅ Loaded COS config from:', this.configFile);
                return this.config;
            } else {
                console.log('ℹ️  COS config file not found:', this.configFile);
                this.config = {};
                return this.config;
            }
        } catch (error) {
            console.error('❌ Error loading config:', error);
            this.config = {};
            return this.config;
        }
    }

    // Save configuration to file
    saveConfig(config) {
        try {
            // Ensure config directory exists
            if (!fs.existsSync(this.configDir)) {
                fs.mkdirSync(this.configDir, { recursive: true });
            }

            // Merge with existing config
            this.config = { ...this.config, ...config };
            
            // Write to file
            fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2), 'utf8');
            console.log('✅ Saved COS config to:', this.configFile);
            return true;
        } catch (error) {
            console.error('❌ Error saving config:', error);
            return false;
        }
    }

    // Get COS credentials
    getCOSCredentials() {
        // First try to load from file
        if (!this.config) {
            this.loadConfig();
        }

        // Priority order:
        // 1. Config file (for packaged apps)
        // 2. Environment variables (for development)
        const secretId = this.config?.TENCENT_SECRET_ID || process.env.TENCENT_SECRET_ID;
        const secretKey = this.config?.TENCENT_SECRET_KEY || process.env.TENCENT_SECRET_KEY;

        return {
            secretId,
            secretKey,
            hasCredentials: !!(secretId && secretKey)
        };
    }

    // Set COS credentials
    setCOSCredentials(secretId, secretKey) {
        return this.saveConfig({
            TENCENT_SECRET_ID: secretId,
            TENCENT_SECRET_KEY: secretKey
        });
    }

    // Get config file path (for user reference)
    getConfigFilePath() {
        return this.configFile;
    }
}

// Create singleton instance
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

