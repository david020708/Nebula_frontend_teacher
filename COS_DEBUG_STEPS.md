# COS 凭证调试步骤

## 🔍 问题现状

路径现在是正确的（`Nebula Star-System`），但配置文件不存在，说明凭证没有被保存。

## 📋 调试步骤

### 1. 安装新版本

安装最新的 `Nebula Star-System Setup 1.2.3.exe`

### 2. 从命令行运行应用（查看日志）

在 Windows 上：

1. **打开 PowerShell 或 CMD**
2. **导航到安装目录**：
   ```cmd
   cd "C:\Users\你的用户名\AppData\Local\Programs\Nebula Star-System"
   ```
3. **运行应用**：
   ```cmd
   "Nebula Star-System.exe"
   ```

### 3. 登录并查看控制台日志

登录时，控制台应该显示：

#### 3.1 登录响应检查
```
🔍 Login successful, checking for COS credentials in response...
   Response keys: [...]
   response.env_content exists: true/false
   response.TENCENT_SECRET_ID exists: true/false
   response.TENCENT_SECRET_KEY exists: true/false
```

#### 3.2 凭证提取
如果找到凭证：
```
✅ Found COS credentials in env_content
```
或
```
✅ Found COS credentials in direct response fields
```

如果没有找到：
```
⚠️  No COS credentials found in login response
```

#### 3.3 保存凭证
```
🔍 Checking for COS credentials in login response...
   authResult.cosCredentials: {...}
   window.electronAPI exists: true
   window.electronAPI.setCOSCredentials exists: true
💾 Saving COS credentials from API response...
   secretId length: ...
   secretKey length: ...
   Save result: {...}
✅ COS credentials saved successfully
```

### 4. 检查 API 响应格式

**请提供登录 API 的实际响应格式**，特别是：
- 是否包含 `env_content` 字段？
- 是否包含 `TENCENT_SECRET_ID` 和 `TENCENT_SECRET_KEY` 字段？
- `env_content` 是字符串还是对象？

### 5. 可能的问题

#### 问题 1: API 不返回凭证
- **症状**: 日志显示 `⚠️  No COS credentials found in login response`
- **解决**: 检查 API 服务器配置，确保返回凭证

#### 问题 2: 凭证格式不匹配
- **症状**: 日志显示找到 `env_content` 但解析失败
- **解决**: 检查 `env_content` 的格式，可能需要调整解析逻辑

#### 问题 3: IPC 调用失败
- **症状**: 日志显示 `window.electronAPI.setCOSCredentials not available`
- **解决**: 检查 `preload.js` 是否正确加载

#### 问题 4: 保存失败
- **症状**: 日志显示 `⚠️  Failed to save COS credentials`
- **解决**: 检查文件权限和路径

## 🔧 手动测试凭证保存

如果自动保存失败，可以手动测试：

1. **打开浏览器控制台**（在应用内按 F12）
2. **运行以下代码**：
   ```javascript
   if (window.electronAPI && window.electronAPI.setCOSCredentials) {
       window.electronAPI.setCOSCredentials('your-secret-id', 'your-secret-key')
           .then(result => console.log('Save result:', result))
           .catch(error => console.error('Save error:', error));
   } else {
       console.error('setCOSCredentials not available');
   }
   ```

## 📝 需要的信息

请提供以下信息以便进一步调试：

1. **完整的控制台日志**（从启动到登录完成）
2. **登录 API 的实际响应**（隐藏敏感信息）
3. **是否有任何错误信息**

---

**新版本包含详细的调试日志，请安装并查看控制台输出！** 🔍

