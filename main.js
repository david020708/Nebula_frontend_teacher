// Main entry point - Platform-specific loader
// This file automatically loads the correct platform-specific implementation

const path = require('path');
const fs = require('fs');

// Determine platform
const platform = process.platform;
let platformFile;

if (platform === 'darwin') {
    // macOS
    platformFile = path.join(__dirname, 'main.mac.js');
} else if (platform === 'win32') {
    // Windows
    platformFile = path.join(__dirname, 'main.win.js');
} else {
    // Linux or other - default to macOS version for now
    console.warn(`⚠️  Unsupported platform: ${platform}, using macOS version as fallback`);
    platformFile = path.join(__dirname, 'main.mac.js');
}

// Check if platform file exists
if (!fs.existsSync(platformFile)) {
    console.error(`❌ Error: Platform-specific file not found: ${platformFile}`);
    console.error(`   Please ensure ${platform === 'darwin' ? 'main.mac.js' : 'main.win.js'} exists.`);
    process.exit(1);
}

// Load and execute platform-specific file
console.log(`🖥️  Loading platform-specific implementation: ${platformFile}`);
console.log(`📦 Platform: ${platform}`);

try {
    require(platformFile);
} catch (error) {
    console.error(`❌ Error loading platform-specific file: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
}
