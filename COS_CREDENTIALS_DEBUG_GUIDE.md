# COS 凭证调试指南

## 🔍 问题诊断

如果仍然看到路径错误，请按照以下步骤诊断：

## 📋 步骤 1: 查看应用日志

### Windows 上查看日志的方法：

1. **从命令行运行应用**（推荐）：
   ```cmd
   cd "C:\Users\你的用户名\AppData\Local\Programs\Nebula Star-System"
   "Nebula Star-System.exe"
   ```

2. **查看控制台输出**，应该看到类似这样的日志：
   ```
   🚀 App initialized
      Platform: win32
      App name set to: Nebula Star-System
   📱 ConfigManager: Initializing paths
      Platform: win32
      Product name: Nebula Star-System
   📁 Windows: ALWAYS constructing path directly
      appData: C:\Users\你的用户名\AppData\Roaming
      productName: Nebula Star-System
      Constructed path: C:\Users\你的用户名\AppData\Roaming\Nebula Star-System
   ```

## 📋 步骤 2: 检查配置文件位置

### 正确的配置文件位置：
```
C:\Users\你的用户名\AppData\Roaming\Nebula Star-System\cos-config.json
```

### 错误的配置文件位置（旧版本）：
```
C:\Users\你的用户名\AppData\Roaming\nebula-star-system\cos-config.json
```

## 📋 步骤 3: 手动迁移配置文件（如果需要）

如果配置文件在旧位置，可以手动迁移：

1. **打开文件资源管理器**
2. **导航到旧位置**：
   ```
   %APPDATA%\nebula-star-system
   ```
3. **复制 `cos-config.json` 文件**
4. **粘贴到新位置**：
   ```
   %APPDATA%\Nebula Star-System
   ```
5. **如果新目录不存在，先创建它**

## 📋 步骤 4: 创建配置文件（如果不存在）

如果配置文件不存在，创建它：

1. **创建目录**（如果不存在）：
   ```
   %APPDATA%\Nebula Star-System
   ```

2. **创建文件** `cos-config.json`，内容：
   ```json
   {
     "TENCENT_SECRET_ID": "你的SecretID",
     "TENCENT_SECRET_KEY": "你的SecretKey"
   }
   ```

## 📋 步骤 5: 验证修复

重新运行应用后，检查日志应该看到：

```
✅ Constructed path is correct (does not contain "nebula-star-system")
📄 Final config file path: C:\Users\...\AppData\Roaming\Nebula Star-System\cos-config.json
✅ Loaded COS config from: C:\Users\...\AppData\Roaming\Nebula Star-System\cos-config.json
   Config keys: ["TENCENT_SECRET_ID","TENCENT_SECRET_KEY"]
✅ COS credentials found and loaded
```

## 🔧 增强的调试功能

新版本包含详细的调试日志：

- ✅ 路径构造过程
- ✅ 配置文件存在性检查
- ✅ 配置文件内容读取
- ✅ 凭证加载状态
- ✅ 自动迁移功能

## 📝 如果问题仍然存在

请提供以下信息：

1. **完整的控制台日志**（从应用启动到错误发生）
2. **配置文件路径**（从日志中）
3. **配置文件是否存在**（从日志中）
4. **配置文件内容**（如果存在，隐藏敏感信息）

## 🚀 新安装包

**文件**: `dist/Nebula Star-System Setup 1.2.3.exe`

新版本包含：
- ✅ 强制使用正确路径（Windows）
- ✅ 详细的调试日志
- ✅ 自动迁移旧配置文件
- ✅ 自动创建配置目录

---

**请安装新版本并查看控制台日志！** 🔍

