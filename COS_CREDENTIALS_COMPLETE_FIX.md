# COS 凭证完整修复方案

## 🔍 问题分析

1. **路径问题**: Windows 上配置文件路径错误（`nebula-star-system` 而不是 `Nebula Star-System`）
2. **凭证获取**: 凭证应该从 API 服务器返回，但前端没有自动保存

## ✅ 修复内容

### 1. 强制使用正确路径（Windows）

**文件**: `app/utils/config_manager.js`

- ✅ 使用**硬编码的正确名称** `'Nebula Star-System'` 构造路径
- ✅ 不再依赖 `productName` 变量（可能读取失败）
- ✅ 确保路径始终正确，即使其他逻辑失败

```javascript
if (process.platform === 'win32') {
    const appDataPath = app.getPath('appData');
    // CRITICAL: Use hardcoded correct name
    const correctAppName = 'Nebula Star-System';
    userDataPath = path.join(appDataPath, correctAppName);
}
```

### 2. 自动保存 API 返回的凭证

**文件**: `app/scripts/login.js`

- ✅ 从登录 API 响应中提取 COS 凭证
- ✅ 支持 `env_content` 字段（JSON 字符串或对象）
- ✅ 支持直接响应字段 `TENCENT_SECRET_ID` 和 `TENCENT_SECRET_KEY`
- ✅ 登录成功后自动保存凭证到配置文件

**文件**: `app/preload.js`

- ✅ 添加 `setCOSCredentials` IPC 方法
- ✅ 添加 `getCOSCredentials` IPC 方法

### 3. 增强的调试日志

- ✅ 详细的路径构造过程
- ✅ 配置文件存在性检查
- ✅ 凭证加载状态
- ✅ API 响应解析日志

## 📋 API 响应格式支持

应用现在支持以下两种格式的 API 响应：

### 格式 1: env_content 字段
```json
{
  "success": true,
  "teacher": { ... },
  "env_content": {
    "TENCENT_SECRET_ID": "your-secret-id",
    "TENCENT_SECRET_KEY": "your-secret-key"
  }
}
```

或 `env_content` 为 JSON 字符串：
```json
{
  "success": true,
  "teacher": { ... },
  "env_content": "{\"TENCENT_SECRET_ID\":\"...\",\"TENCENT_SECRET_KEY\":\"...\"}"
}
```

### 格式 2: 直接字段
```json
{
  "success": true,
  "teacher": { ... },
  "TENCENT_SECRET_ID": "your-secret-id",
  "TENCENT_SECRET_KEY": "your-secret-key"
}
```

## 🚀 工作流程

1. **用户登录** → API 返回凭证
2. **前端提取凭证** → 从响应中解析
3. **自动保存** → 调用 `setCOSCredentials` IPC
4. **主进程保存** → 写入配置文件到正确路径
5. **后续使用** → 从配置文件读取凭证

## 📦 新安装包

**文件**: `dist/Nebula Star-System Setup 1.2.3.exe`

## ✅ 验证清单

安装新版本后：

- [ ] 路径应该是 `C:\Users\...\AppData\Roaming\Nebula Star-System`（不是 `nebula-star-system`）
- [ ] 登录成功后，凭证自动保存
- [ ] 配置文件在正确位置创建
- [ ] 音频上传功能正常工作

## 🔍 调试

如果问题仍然存在，检查控制台日志：

1. **路径构造日志**:
   ```
   📁 Windows: ALWAYS constructing path directly
   ✅ Constructed path is correct (does not contain "nebula-star-system")
   ```

2. **凭证保存日志**:
   ```
   💾 Saving COS credentials from API response...
   ✅ COS credentials saved successfully
   ```

3. **凭证加载日志**:
   ```
   🔍 getCOSCredentials() called
   ✅ Loaded COS config from: ...
   ✅ COS credentials found and loaded
   ```

## 📝 注意事项

1. **路径修复**: 使用硬编码名称确保路径始终正确
2. **自动保存**: 登录成功后自动保存凭证，无需手动配置
3. **向后兼容**: 仍然支持手动创建配置文件
4. **错误处理**: 凭证保存失败不会阻止登录流程

---

**修复完成！新版本包含路径修复和自动凭证保存功能。** ✅

