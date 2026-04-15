# 🍎 Apple 开发者证书配置指南

## 📋 必需的配置信息

### 1. Apple ID
- **获取位置**: https://appleid.apple.com
- **用途**: 用于应用程序公证
- **格式**: your-email@example.com

### 2. Apple ID 专用密码 (App-Specific Password)
- **获取位置**: https://appleid.apple.com/account/manage
- **步骤**:
  1. 登录 Apple ID
  2. 选择"安全性"选项卡
  3. 点击"生成应用专用密码"
  4. 输入描述: `Nebula Star-System Notarization`
  5. 复制生成的密码
- **格式**: abcd-efgh-ijkl-mnop (16位字符)

### 3. Apple Developer Team ID
- **获取位置**: https://developer.apple.com/account/#/membership
- **查找位置**: 在"Membership Details"下的"Team ID"
- **格式**: A1B2C3D4E5 (10位字母数字)

## 🔧 配置方法

### 方法1: 环境变量 (推荐)

创建 `.env` 文件在项目根目录:

```bash
# Apple 开发者配置
APPLE_ID=your-apple-id@example.com
APPLE_ID_PASSWORD=abcd-efgh-ijkl-mnop
APPLE_TEAM_ID=A1B2C3D4E5
```

### 方法2: 系统环境变量

```bash
# 在终端中设置 (临时)
export APPLE_ID="your-apple-id@example.com"
export APPLE_ID_PASSWORD="abcd-efgh-ijkl-mnop"
export APPLE_TEAM_ID="A1B2C3D4E5"

# 或添加到 ~/.zshrc 或 ~/.bash_profile (永久)
echo 'export APPLE_ID="your-apple-id@example.com"' >> ~/.zshrc
echo 'export APPLE_ID_PASSWORD="abcd-efgh-ijkl-mnop"' >> ~/.zshrc
echo 'export APPLE_TEAM_ID="A1B2C3D4E5"' >> ~/.zshrc
```

## 🏗️ 构建测试

配置完成后，测试构建:

```bash
# 清理旧构建
rm -rf dist/

# 构建测试
npm run dist:mac:arm64

# 查看构建结果
ls -la dist/*.dmg
```

## 🔍 验证签名和公证

### 检查代码签名:
```bash
# 检查应用签名
codesign -dv --verbose=4 "dist/mac-arm64/Nebula Star-System.app"

# 检查公证状态
spctl -a -v "dist/mac-arm64/Nebula Star-System.app"
```

### 检查公证状态 (另一种方法):
```bash
# 使用 xcrun 检查公证状态
xcrun altool --notarization-info YOUR_REQUEST_UUID --username "your-apple-id@example.com" --password "abcd-efgh-ijkl-mnop"
```

## ⚠️ 注意事项

1. **专用密码**: 不要使用您的 Apple ID 登录密码，使用应用专用密码
2. **Team ID**: 确保使用正确的 Team ID，不是个人账号的
3. **网络连接**: 公证需要稳定的网络连接
4. **时间**: 公证通常需要 5-15 分钟

## 🐛 常见问题

### 问题1: "Invalid password"
**解决方案**: 确认使用的是应用专用密码，不是登录密码

### 问题2: "Team ID is required"
**解决方案**: 确认 APPLE_TEAM_ID 设置正确

### 问题3: "Unable to find application bundle"
**解决方案**: 检查应用路径是否正确

### 问题4: 公证超时
**解决方案**: 网络问题，重新尝试或检查网络连接

## 📚 相关链接

- [Apple Developer 账户](https://developer.apple.com/account)
- [创建应用专用密码](https://support.apple.com/zh-cn/HT204397)
- [Electron 公证文档](https://www.electronjs.org/docs/latest/tutorial/code-signing#notarizing-macos-builds)
