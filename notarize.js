require('dotenv').config();
const { notarize } = require('@electron/notarize');

async function notarizeApp(context) {
  const { electronPlatformName, appOutDir } = context;

  if (electronPlatformName !== 'darwin') {
    return;
  }

  const appName = context.packager.appInfo.productFilename;

  console.log('🚀 开始公证应用程序...');
  console.log(`📦 应用路径: ${appOutDir}/${appName}.app`);
  console.log(`🆔 Bundle ID: com.nebula.star-system`);

  const appleId = process.env.APPLE_ID;
  const appleIdPassword = process.env.APPLE_ID_PASSWORD;
  const teamId = process.env.APPLE_TEAM_ID;

  if (!appleId || !appleIdPassword || !teamId) {
    console.log('⚠️  跳过公证: 未设置 Apple 开发者环境变量');
    console.log('   需要设置: APPLE_ID, APPLE_ID_PASSWORD, APPLE_TEAM_ID');
    return;
  }

  try {
    return await notarize({
      appBundleId: 'com.nebula.star-system',
      appPath: `${appOutDir}/${appName}.app`,
      appleId: appleId,
      appleIdPassword: appleIdPassword,
      teamId: teamId
    });
  } catch (error) {
    console.error('❌ 公证失败:', error);
    throw error;
  }
}

module.exports = notarizeApp;
