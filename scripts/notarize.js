require('dotenv').config();
const { notarize } = require('@electron/notarize');

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;

  if (electronPlatformName !== 'darwin') {
    return;
  }

  const appName = context.packager.appInfo.productFilename;

  console.log('🚀 开始公证应用程序...');

  try {
    await notarize({
      appBundleId: 'com.nebula.star-system',
      appPath: `${appOutDir}/${appName}.app`,
      appleId: process.env.APPLE_ID,
      appleIdPassword: process.env.APPLE_ID_PASSWORD,
      teamId: process.env.APPLE_TEAM_ID
    });

    console.log('✅ 应用程序公证成功！');
  } catch (error) {
    console.error('❌ 公证失败:', error);
    throw error;
  }
};
