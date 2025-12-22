# COS 配置路径修复总结

## ✅ 修复完成

### 问题
Windows 上配置文件路径错误：
- ❌ 错误: `C:\Users\...\AppData\Roaming\nebula-star-system\cos-config.json`
- ✅ 正确: `C:\Users\...\AppData\Roaming\Nebula Star-System\cos-config.json`

### 根本原因
在 Windows 上，`app.getPath('userData')` 可能返回错误的路径，即使已经设置了 `app.setName()`。

### 解决方案
**在 Windows 上直接构造路径**，不依赖 `app.getPath('userData')`：

```javascript
if (process.platform === 'win32') {
    const appDataPath = app.getPath('appData');
    userDataPath = path.join(appDataPath, productName);
    // 直接构造: %APPDATA%\Nebula Star-System
}
```

## 📦 新安装包已生成

**文件**: `dist/Nebula Star-System Setup 1.2.3.exe`

## 🚀 下一步

1. **在 Windows 上安装新版本**
2. **测试上传功能** - 应该不再出现路径错误
3. **如果配置文件在旧位置** - 应用会自动迁移

## 📝 配置文件位置

**Windows**:
```
C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\cos-config.json
```

**配置文件格式**:
```json
{
  "TENCENT_SECRET_ID": "你的SecretID",
  "TENCENT_SECRET_KEY": "你的SecretKey"
}
```

## 🔍 验证修复

安装新版本后，检查日志应该看到：

```
📱 App name set to: Nebula Star-System
🖥️  Platform: win32
📁 Windows: Constructing path directly
   Final path: C:\Users\...\AppData\Roaming\Nebula Star-System
📄 Final config file path: C:\Users\...\AppData\Roaming\Nebula Star-System\cos-config.json
```

如果路径仍然显示 `nebula-star-system`，请检查日志并告诉我。

---

**修复已完成，新安装包已生成！** ✅

