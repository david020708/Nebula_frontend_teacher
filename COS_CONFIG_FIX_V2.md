# COS 配置路径修复 V2

## 🐛 问题

Windows 上仍然出现路径错误：
```
C:\Users\zz2820\AppData\Roaming\nebula-star-system\cos-config.json
```

应该是：
```
C:\Users\zz2820\AppData\Roaming\Nebula Star-System\cos-config.json
```

## 🔍 根本原因

在 Windows 上，`app.getPath('userData')` 可能返回错误的路径，即使已经调用了 `app.setName()`。这是因为：
1. Electron 在 Windows 上可能使用 `package.json` 的 `name` 字段而不是 `productName`
2. 或者 `app.setName()` 在某些情况下不会立即生效

## ✅ 修复方案

**直接构造路径**，不依赖 `app.getPath('userData')`：

```javascript
if (process.platform === 'win32') {
    // Windows: 直接使用 appData + productName 构造路径
    const appDataPath = app.getPath('appData');
    userDataPath = path.join(appDataPath, productName);
    // 这样确保路径始终正确
}
```

## 🔧 修复内容

### config_manager.js

- ✅ Windows 上直接构造路径：`appData + productName`
- ✅ 不再依赖 `app.getPath('userData')`（在 Windows 上不可靠）
- ✅ 添加了详细的日志输出
- ✅ 保留了自动迁移功能

## 🚀 重新构建

```bash
npm run dist:win
```

## ✅ 验证

重新安装后，检查日志应该看到：

```
📱 App name set to: Nebula Star-System
🖥️  Platform: win32
📁 Windows: Constructing path directly
   appData: C:\Users\zz2820\AppData\Roaming
   productName: Nebula Star-System
   Final path: C:\Users\zz2820\AppData\Roaming\Nebula Star-System
📄 Final config file path: C:\Users\zz2820\AppData\Roaming\Nebula Star-System\cos-config.json
```

## 📝 用户操作

### 如果配置文件在旧位置

应用会自动迁移，但也可以手动：

1. **旧位置**: `C:\Users\你的用户名\AppData\Roaming\nebula-star-system\cos-config.json`
2. **新位置**: `C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\cos-config.json`
3. **操作**: 复制文件到新位置

### 如果配置文件不存在

创建配置文件：
```
C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\cos-config.json
```

内容：
```json
{
  "TENCENT_SECRET_ID": "你的SecretID",
  "TENCENT_SECRET_KEY": "你的SecretKey"
}
```

---

**这次修复应该能彻底解决问题！** ✅

