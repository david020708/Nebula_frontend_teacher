# 📦 Nebula Star-System DMG 构建指南

本指南将帮助您构建可安装和分发的 macOS DMG 文件。

## 📋 前置要求

### 系统要求
- **macOS 10.15+** (Catalina 或更高版本)
- **Node.js 16+** 和 **npm 8+**
- **Xcode Command Line Tools** (用于代码签名，可选)

### 检查环境
```bash
# 检查 Node.js
node --version

# 检查 npm
npm --version

# 安装 Xcode Command Line Tools (如果未安装)
xcode-select --install
```

## 🚀 快速开始

### 方法 1: 使用构建脚本（推荐）

```bash
# 运行构建脚本
./build-dmg.sh
```

脚本会自动：
1. ✅ 检查必要文件
2. ✅ 验证环境
3. ✅ 安装依赖（如果需要）
4. ✅ 清理旧构建
5. ✅ 构建 DMG
6. ✅ 验证结果

### 方法 2: 使用 npm 命令

```bash
# 构建 ARM64 版本 (Apple Silicon)
npm run dist:mac:arm64

# 构建 x64 版本 (Intel)
npm run dist:mac:x64

# 构建通用版本 (同时支持 ARM64 和 x64)
npm run dist:mac:universal

# 或者让 electron-builder 自动选择
npm run dist:mac
```

## 📁 构建输出

构建完成后，DMG 文件将位于：
```
dist/Nebula Star-System-1.2.3-[arch].dmg
```

例如：
- `dist/Nebula Star-System-1.2.3-arm64.dmg` (Apple Silicon)
- `dist/Nebula Star-System-1.2.3-x64.dmg` (Intel)
- `dist/Nebula Star-System-1.2.3-universal.dmg` (通用)

## 🎯 DMG 内容

生成的 DMG 文件包含：
- **Nebula Star-System.app** - 主应用程序
- **Applications 快捷方式** - 方便拖拽安装

## 📦 分发和安装

### 分发 DMG
1. 将 DMG 文件上传到您的服务器或文件共享服务
2. 用户下载 DMG 文件
3. 用户双击 DMG 文件打开
4. 将应用程序拖拽到 Applications 文件夹
5. 在 Applications 中启动应用

### 用户安装步骤
1. **下载 DMG 文件**
2. **双击 DMG 文件** - 系统会自动挂载
3. **拖拽安装** - 将 "Nebula Star-System.app" 拖到 "Applications" 文件夹
4. **启动应用** - 在 Applications 文件夹中找到并双击应用图标

### 首次运行注意事项
- macOS 可能会显示安全警告（因为应用未经过 Apple 公证）
- 用户需要在"系统偏好设置 > 安全性与隐私"中允许运行
- 或者右键点击应用，选择"打开"

## 🔧 高级配置

### 自定义 DMG 窗口大小
编辑 `package.json` 中的 `dmg.window` 配置：
```json
"dmg": {
  "window": {
    "width": 540,
    "height": 380
  }
}
```

### 添加 DMG 背景图片
1. 准备背景图片（推荐尺寸：540x380 像素）
2. 将图片保存为 `build/dmg-background.png`
3. 在 `package.json` 中设置：
```json
"dmg": {
  "background": "build/dmg-background.png"
}
```

### 代码签名（可选）
如果您有 Apple Developer 证书，可以配置代码签名：

1. 在 `package.json` 中设置证书：
```json
"mac": {
  "identity": "Developer ID Application: Your Name (TEAM_ID)"
}
```

2. 构建时会自动签名

### 公证（可选）
对于 macOS 10.15+，建议进行公证：

1. 配置 `package.json`：
```json
"mac": {
  "hardenedRuntime": true,
  "gatekeeperAssess": true
}
```

2. 使用 `electron-notarize` 进行公证（需要 Apple Developer 账号）

## 🐛 常见问题

### 问题 1: 构建失败 - 找不到 entitlements.mac.plist
**解决方案：**
```bash
# 确保 build 目录存在
mkdir -p build

# 检查文件是否存在
ls -la build/entitlements.mac.plist
```

### 问题 2: 构建失败 - 找不到 icon.icns
**解决方案：**
- 确保项目根目录有 `icon.icns` 文件
- 或者使用在线工具将 PNG 转换为 ICNS

### 问题 3: DMG 文件太大
**解决方案：**
- 检查 `package.json` 中的 `files` 配置，排除不必要的文件
- 确保 `node_modules` 中只包含生产依赖

### 问题 4: 应用无法启动
**解决方案：**
- 检查控制台日志：`Console.app` > 查看崩溃报告
- 确保所有 Python 可执行文件都已正确打包
- 检查 `main.js` 中的资源路径是否正确

### 问题 5: 权限问题
**解决方案：**
- 确保 `build/entitlements.mac.plist` 包含必要的权限
- 检查应用是否请求了相机、麦克风等权限

## 📝 构建检查清单

在构建 DMG 之前，请确认：

- [ ] ✅ `package.json` 中的版本号正确
- [ ] ✅ `icon.icns` 文件存在
- [ ] ✅ `build/entitlements.mac.plist` 文件存在
- [ ] ✅ `main.js` 文件存在
- [ ] ✅ 所有必要的 Python 可执行文件已准备
- [ ] ✅ 所有依赖已安装 (`npm install`)
- [ ] ✅ 测试应用在开发模式下正常运行 (`npm start`)

## 🔍 验证构建

构建完成后，验证 DMG：

```bash
# 检查 DMG 文件
ls -lh dist/*.dmg

# 挂载 DMG（测试）
hdiutil attach dist/Nebula\ Star-System-*.dmg

# 检查应用包
ls -la /Volumes/Nebula\ Star-System-*/Nebula\ Star-System.app

# 卸载 DMG
hdiutil detach /Volumes/Nebula\ Star-System-*
```

## 📚 相关资源

- [Electron Builder 文档](https://www.electron.build/)
- [macOS 代码签名指南](https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution)
- [DMG 创建最佳实践](https://www.electron.build/configuration/dmg)

## 🆘 获取帮助

如果遇到问题：
1. 检查构建日志中的错误信息
2. 查看 `dist` 目录中的构建日志文件
3. 运行 `npm run dist:mac -- --debug` 获取详细日志

---

**祝您构建顺利！** 🎉

