#!/usr/bin/env node

/**
 * Setup COS Configuration Script
 * 
 * This script helps migrate COS credentials from .env file to the user config file
 * that will be used by the packaged application.
 * 
 * Usage:
 *   node setup-cos-config.js
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

// Load .env file
require('dotenv').config();

const SECRET_ID = process.env.TENCENT_SECRET_ID;
const SECRET_KEY = process.env.TENCENT_SECRET_KEY;

if (!SECRET_ID || !SECRET_KEY) {
    console.error('❌ Error: TENCENT_SECRET_ID and TENCENT_SECRET_KEY not found in .env file');
    console.error('   Please make sure .env file exists and contains these variables.');
    process.exit(1);
}

// Determine config directories (support both paths for compatibility)
const appSupportPath = path.join(os.homedir(), 'Library', 'Application Support');
const configDir1 = path.join(appSupportPath, 'Nebula Star-System');
const configDir2 = path.join(appSupportPath, 'nebula-star-system');
const configFile1 = path.join(configDir1, 'cos-config.json');
const configFile2 = path.join(configDir2, 'cos-config.json');

// Create config object
const config = {
    TENCENT_SECRET_ID: SECRET_ID,
    TENCENT_SECRET_KEY: SECRET_KEY
};

// Write config file to both locations for maximum compatibility
let successCount = 0;
const configs = [
    { dir: configDir1, file: configFile1, name: 'Nebula Star-System' },
    { dir: configDir2, file: configFile2, name: 'nebula-star-system' }
];

for (const { dir, file, name } of configs) {
    try {
        // Create config directory if it doesn't exist
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`📁 Created config directory: ${dir}`);
        }

        // Write config file
        fs.writeFileSync(file, JSON.stringify(config, null, 2), 'utf8');
        console.log(`✅ Created config file: ${file}`);
        successCount++;
    } catch (error) {
        console.warn(`⚠️  Warning: Could not create config in ${name}:`, error.message);
    }
}

if (successCount > 0) {
    console.log('');
    console.log('✅ COS configuration files created successfully!');
    console.log('💡 Configuration created in both possible locations for compatibility.');
    console.log('   The application will automatically use the correct one.');
    console.log('');
    console.log('💡 This configuration will be used by the packaged application.');
    console.log('   You can now build and distribute the DMG file.');
} else {
    console.error('❌ Error: Could not create any config files.');
    process.exit(1);
}

