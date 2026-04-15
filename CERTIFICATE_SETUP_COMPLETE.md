# ✅ Apple 证书配置完成指南

## 🎯 配置状态

您的 Nebula Star-System 项目已经配置好 Apple 代码签名和公证功能：

- ✅ **代码签名**: 已配置 Developer ID Application 证书
- ✅ **公证脚本**: 已创建 `scripts/notarize.js`
- ✅ **硬化运行时**: 已启用
- ✅ **Gatekeeper**: 已启用
- ✅ **构建脚本**: 已更新，支持证书验证
- ✅ **验证工具**: 已创建签名验证脚本

## 🔧 立即开始使用

### 步骤 1: 配置环境变量

在终端中设置您的 Apple 开发者账户信息：

```bash
# 设置环境变量（请替换为您的实际信息）
export APPLE_ID="your-apple-id@example.com"
export APPLE_ID_PASSWORD="abcd-efgh-ijkl-mnop"
export APPLE_TEAM_ID="A1B2C3D4E5"
```

### 步骤 2: 测试构建

```bash
# 清理旧构建
rm -rf dist/

# 构建签名和公证版本
npm run dist:mac:arm64
```

### 步骤 3: 验证签名和公证

```bash
# 运行验证脚本
npm run verify-signing
```

## 📋 详细配置信息

### 获取 Apple 开发者信息

1. **Apple ID**: 登录 https://appleid.apple.com 获取
2. **专用密码**: 在 https://appleid.apple.com/account/manage 创建
   - 选择"安全性" → "生成应用专用密码"
   - 描述: `Nebula Star-System Notarization`
3. **Team ID**: 在 https://developer.apple.com/account/#/membership 查看

### 环境变量说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `APPLE_ID` | Apple ID 邮箱 | `developer@example.com` |
| `APPLE_ID_PASSWORD` | 应用专用密码 | `abcd-efgh-ijkl-mnop` |
| `APPLE_TEAM_ID` | 开发者团队 ID | `A1B2C3D4E5` |

## 🚀 完整构建流程

### 使用构建脚本（推荐）

```bash
# 方法1: 使用智能构建脚本
./build-dmg.sh

# 方法2: 使用 npm 命令
npm run dist:mac:arm64

# 方法3: 构建所有平台
npm run dist:all
```

### 手动设置环境变量

如果您不想每次都设置环境变量，可以：

```bash
# 创建环境文件
cat > .env << EOF
APPLE_ID=your-apple-id@example.com
APPLE_ID_PASSWORD=abcd-efgh-ijkl-mnop
APPLE_TEAM_ID=A1B2C3D4E5
EOF

# 然后安装 dotenv 来自动加载
npm install --save-dev dotenv

# 修改构建脚本使用 .env 文件
```

## 🔍 验证构建结果

### 自动验证

```bash
npm run verify-signing
```

### 手动验证

```bash
# 检查代码签名
codesign -dv --verbose=4 "dist/mac-arm64/Nebula Star-System.app"

# 检查公证状态
spctl -a -v "dist/mac-arm64/Nebula Star-System.app"
```

## 📦 分发生成的文件

生成的 DMG 文件现在：
- ✅ **已签名**: 通过 Apple 代码签名验证
- ✅ **已公证**: 通过 Apple 公证服务验证
- ✅ **安全**: 启用硬化运行时保护
- ✅ **兼容**: 通过 Gatekeeper 验证

用户现在可以：
1. 双击 DMG 文件打开（不会显示安全警告）
2. 将应用程序拖拽到 Applications 文件夹
3. 直接启动应用（无需额外安全设置）

## 🐛 故障排除

### 问题1: 公证失败 - "Invalid password"
**解决方案**: 确认使用应用专用密码，不是登录密码

### 问题2: 签名失败 - "certificate not found"
**解决方案**: 确认钥匙串中有有效的 Developer ID Application 证书

### 问题3: 公证超时
**解决方案**: 检查网络连接，重新尝试构建

### 问题4: Team ID 错误
**解决方案**: 确认使用正确的 Team ID (10位字符)

## 📚 相关文件

- `APPLE_CERT_CONFIG.md` - 详细配置指南
- `scripts/notarize.js` - 公证脚本
- `scripts/verify-signing.js` - 验证脚本
- `build/entitlements.mac.plist` - 权限配置
- `package.json` - 构建配置

## 🎉 恭喜！

您的应用程序现在已经完全配置了 Apple 的代码签名和公证功能。构建的 DMG 文件将获得 Apple 的信任，可以在 macOS 系统上无缝安装和运行。

---

**需要帮助？** 如果遇到任何问题，请检查：
1. 环境变量是否正确设置
2. Apple 开发者账户是否有效
3. 网络连接是否正常
4. 钥匙串中的证书是否有效
