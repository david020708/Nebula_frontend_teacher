#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🔍 验证应用程序签名和公证状态...\n');

// 查找最新的 DMG 文件
let dmgFile;
try {
  const files = fs.readdirSync('dist');
  const dmgFiles = files.filter(f => f.endsWith('.dmg'));
  if (dmgFiles.length === 0) {
    console.error('❌ 未找到 DMG 文件，请先构建应用程序');
    process.exit(1);
  }

  // 选择最新的 DMG 文件
  dmgFiles.sort((a, b) => {
    const statA = fs.statSync(path.join('dist', a));
    const statB = fs.statSync(path.join('dist', b));
    return statB.mtime - statA.mtime;
  });
  dmgFile = path.join('dist', dmgFiles[0]);

  console.log(`📦 找到 DMG 文件: ${dmgFile}`);
} catch (error) {
  console.error('❌ 无法读取 dist 目录:', error.message);
  process.exit(1);
}

// 挂载 DMG
console.log('\n📂 挂载 DMG 文件...');
try {
  execSync(`hdiutil attach "${dmgFile}"`, { stdio: 'inherit' });
} catch (error) {
  console.error('❌ 挂载 DMG 失败:', error.message);
  process.exit(1);
}

// 查找应用程序
let appPath;
try {
  const mountPoint = execSync('hdiutil info | grep "Nebula" | awk \'{print $3}\' | head -1')
    .toString().trim();

  if (!mountPoint) {
    console.error('❌ 无法找到挂载点');
    process.exit(1);
  }

  const appName = 'Nebula.app';
  appPath = path.join(mountPoint, appName);

  if (!fs.existsSync(appPath)) {
    console.error(`❌ 在 ${mountPoint} 中未找到 ${appName}`);
    process.exit(1);
  }

  console.log(`🎯 找到应用程序: ${appPath}`);
} catch (error) {
  console.error('❌ 查找应用程序失败:', error.message);
  process.exit(1);
}

// 验证代码签名
console.log('\n🔐 验证代码签名...');
try {
  const signatureOutput = execSync(`codesign -dv --verbose=4 "${appPath}" 2>&1`, {
    encoding: 'utf8',
    stdio: 'pipe'
  });

  console.log('✅ 代码签名验证成功');
  console.log('📋 签名信息:');

  // 提取关键信息
  const lines = signatureOutput.split('\n');
  for (const line of lines) {
    if (line.includes('Authority=Developer ID Application:') ||
        line.includes('TeamIdentifier=') ||
        line.includes('Identifier=')) {
      console.log(`   ${line.trim()}`);
    }
  }
} catch (error) {
  console.log('❌ 代码签名验证失败:');
  console.log(error.stdout || error.stderr);
}

// 验证公证状态
console.log('\n🏛️ 验证公证状态...');
try {
  const notarizeOutput = execSync(`spctl -a -vv "${appPath}" 2>&1`, {
    encoding: 'utf8',
    stdio: 'pipe'
  });

  if (notarizeOutput.includes('accepted')) {
    console.log('✅ 公证验证通过');
  } else if (notarizeOutput.includes('rejected')) {
    console.log('❌ 公证验证失败');
  } else {
    console.log('⚠️ 公证状态未知');
  }

  console.log('📋 公证详细信息:');
  console.log(notarizeOutput);
} catch (error) {
  console.log('❌ 公证验证失败:');
  console.log(error.stdout || error.stderr);
}

// 检查硬化运行时
console.log('\n🛡️ 检查硬化运行时...');
try {
  const hardenedOutput = execSync(`codesign -dv --entitlements :- "${appPath}" 2>&1`, {
    encoding: 'utf8',
    stdio: 'pipe'
  });

  if (hardenedOutput.includes('<key>com.apple.security.cs.hardened-runtime</key>')) {
    console.log('✅ 硬化运行时已启用');
  } else {
    console.log('❌ 硬化运行时未启用');
  }
} catch (error) {
  console.log('❌ 检查硬化运行时失败:');
  console.log(error.stdout || error.stderr);
}

// 卸载 DMG
console.log('\n📂 卸载 DMG 文件...');
try {
  execSync('hdiutil detach "/Volumes/Nebula"', { stdio: 'inherit' });
  console.log('✅ DMG 已卸载');
} catch (error) {
  console.warn('⚠️ 卸载 DMG 时出现警告:', error.message);
}

console.log('\n🎉 验证完成！');
console.log('\n💡 如果所有检查都通过，您的应用程序已经正确签名和公证。');
