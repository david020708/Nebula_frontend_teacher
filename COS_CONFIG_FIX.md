# COS 配置路径修复说明

## 🐛 问题描述

在 Windows 上，应用尝试从错误的路径读取配置文件：
- **错误路径**: `C:\Users\zz2820\AppData\Roaming\nebula-star-system\cos-config.json`
- **正确路径**: `C:\Users\zz2820\AppData\Roaming\Nebula Star-System\cos-config.json`

## ✅ 已修复

### 1. 修复了 `app/utils/config_manager.js`

**问题**: `app.getPath('userData')` 在 Windows 上可能返回错误的目录名（`nebula-star-system` 而不是 `Nebula Star-System`）

**修复**:
- ✅ 在获取 `userData` 路径前，确保 `app.setName()` 已正确设置
- ✅ 添加了 Windows 特定的路径检查和修正
- ✅ 如果检测到错误的路径，自动修正为正确的路径
- ✅ 添加了从旧路径到新路径的自动迁移功能
- ✅ 增强了日志输出，便于调试

### 2. 改进了错误信息

**改进**:
- ✅ 更详细的错误信息
- ✅ 显示配置文件路径
- ✅ 显示目录和文件是否存在
- ✅ 提供用户友好的错误提示

## 🔧 修复内容

### config_manager.js 的关键修复

```javascript
// 确保应用名称正确设置
app.setName(productName);

// 获取 userData 路径
let userDataPath = app.getPath('userData');

// Windows 特定修复：如果路径包含错误的目录名，自动修正
if (process.platform === 'win32' && userDataPath.includes('nebula-star-system')) {
    const appDataPath = app.getPath('appData');
    const correctPath = path.join(appDataPath, productName);
    userDataPath = correctPath;
}
```

### 自动迁移功能

如果检测到旧路径的配置文件，会自动：
1. 创建正确的配置目录
2. 复制配置文件到新位置
3. 使用新路径

## 📝 用户操作

### 如果配置文件在错误位置

应用会自动处理，但如果您想手动迁移：

1. **找到旧配置文件**:
   ```
   C:\Users\你的用户名\AppData\Roaming\nebula-star-system\cos-config.json
   ```

2. **创建新目录**（如果不存在）:
   ```
   C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\
   ```

3. **复制配置文件**:
   - 将 `cos-config.json` 从旧目录复制到新目录

### 如果配置文件不存在

1. **创建配置文件**:
   ```
   C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\cos-config.json
   ```

2. **添加内容**:
   ```json
   {
     "TENCENT_SECRET_ID": "你的SecretID",
     "TENCENT_SECRET_KEY": "你的SecretKey"
   }
   ```

## 🚀 重新构建

修复后，需要重新构建应用：

```bash
npm run dist:win
```

## ✅ 验证修复

重新安装应用后：

1. **检查日志** - 应用启动时应该看到：
   ```
   📁 Config directory (userData): C:\Users\...\AppData\Roaming\Nebula Star-System
   📄 Final config file path: C:\Users\...\AppData\Roaming\Nebula Star-System\cos-config.json
   ```

2. **测试上传** - 尝试上传音频，应该不再出现路径错误

3. **检查配置文件** - 确认配置文件在正确位置

## 📋 配置文件格式

配置文件应该是 JSON 格式：

```json
{
  "TENCENT_SECRET_ID": "YOUR_SECRET_ID_HERE",
  "TENCENT_SECRET_KEY": "YOUR_SECRET_KEY_HERE"
}
```

## 🔍 调试

如果问题仍然存在，检查：

1. **应用日志** - 查看控制台输出中的路径信息
2. **配置文件位置** - 确认文件在正确位置
3. **文件权限** - 确保应用有读写权限
4. **文件格式** - 确认 JSON 格式正确

---

**修复已完成！请重新构建应用并测试。** ✅

