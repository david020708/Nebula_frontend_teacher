# COS 凭证修复总结

## ✅ 已完成的修复

### 1. 强制使用正确路径（Windows）
- ✅ 在 Windows 上**始终直接构造路径**，不依赖 `app.getPath('userData')`
- ✅ 路径格式：`%APPDATA%\Nebula Star-System`（不是 `nebula-star-system`）

### 2. 增强的调试日志
- ✅ 详细的路径构造过程日志
- ✅ 配置文件存在性检查
- ✅ 配置文件内容读取和解析日志
- ✅ 凭证加载状态详细输出

### 3. 自动迁移功能
- ✅ 自动检测旧位置配置文件（`nebula-star-system`）
- ✅ 自动迁移到新位置（`Nebula Star-System`）
- ✅ 自动创建配置目录

### 4. 错误处理增强
- ✅ 详细的错误信息
- ✅ 配置文件读取错误处理
- ✅ 目录创建错误处理

## 🔍 关键代码更改

### config_manager.js

1. **路径构造**（Windows）：
   ```javascript
   if (process.platform === 'win32') {
       // ALWAYS use appData + productName directly
       const appDataPath = app.getPath('appData');
       userDataPath = path.join(appDataPath, productName);
       // 不再使用 app.getPath('userData')
   }
   ```

2. **详细日志**：
   - 路径构造过程
   - 配置文件存在性
   - 配置文件内容
   - 凭证加载状态

3. **自动迁移**：
   - 检测旧位置配置文件
   - 自动复制到新位置
   - 自动创建目录

### main.win.js

1. **早期设置应用名称**：
   ```javascript
   // 在应用启动时立即设置
   app.setName(productName);
   ```

2. **增强的错误信息**：
   - 显示完整路径信息
   - 显示配置文件内容（如果存在）
   - 显示目录存在性

## 📦 新安装包

**文件**: `dist/Nebula Star-System Setup 1.2.3.exe`

## 🚀 下一步

1. **安装新版本**
2. **从命令行运行**以查看详细日志
3. **检查日志输出**，确认路径正确
4. **如果配置文件在旧位置**，应用会自动迁移

## 📝 验证清单

安装新版本后，检查日志应该看到：

- [ ] `Constructed path: C:\Users\...\AppData\Roaming\Nebula Star-System`
- [ ] `✅ Constructed path is correct (does not contain "nebula-star-system")`
- [ ] `📄 Final config file path: ...\Nebula Star-System\cos-config.json`
- [ ] `✅ Loaded COS config from: ...`
- [ ] `✅ COS credentials found and loaded`

如果看到 `nebula-star-system` 在路径中，请提供完整日志。

---

**新版本已构建，包含完整的调试功能！** ✅

