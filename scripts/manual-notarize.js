require('dotenv').config();
const { notarize } = require('@electron/notarize');
const path = require('path');
(async () => {
  try {
    const appPath = process.argv[2];
    if (!appPath) throw new Error('Usage: node scripts/manual-notarize.js /path/to/Your.app');
    console.log('📦 Notarizing app:', appPath);
    await notarize({
      appBundleId: 'com.nebula.star-system',
      appPath: appPath,
      appleId: process.env.APPLE_ID,
      appleIdPassword: process.env.APPLE_ID_PASSWORD,
      teamId: process.env.APPLE_TEAM_ID
    });
    console.log('✅ Notarization request submitted and completed');
  } catch (e) {
    console.error('❌ Notarization failed:', e);
    process.exit(1);
  }
})();
