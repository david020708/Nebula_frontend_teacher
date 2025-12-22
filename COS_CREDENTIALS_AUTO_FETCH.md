# COS 凭证自动获取功能

## ✅ 新增功能

在 dashboard 加载时，应用会自动：
1. **检查凭证**：检查是否已有 COS 凭证
2. **从 API 获取**：如果没有，尝试从多个可能的 API 端点获取
3. **自动保存**：获取成功后自动保存到配置文件

## 🔍 工作流程

### 1. Dashboard 加载时
```
loadUserInfo() 
  → checkAndLoadCOSCredentials()
    → 检查现有凭证
    → 如果没有，调用 fetchCOSCredentialsFromAPI()
```

### 2. 尝试的 API 端点
应用会按顺序尝试以下端点：
- `/nodejs/api/user/info`
- `/nodejs/api/user/config`
- `/nodejs/api/config/cos`
- `/api/user/info`
- `/api/user/config`
- `/api/config/cos`

### 3. 凭证提取逻辑
从 API 响应中查找凭证，支持以下格式：

#### 格式 1: env_content 字段
```json
{
  "env_content": {
    "TENCENT_SECRET_ID": "...",
    "TENCENT_SECRET_KEY": "..."
  }
}
```

#### 格式 2: 直接字段
```json
{
  "TENCENT_SECRET_ID": "...",
  "TENCENT_SECRET_KEY": "..."
}
```

#### 格式 3: 嵌套在 user 对象
```json
{
  "user": {
    "TENCENT_SECRET_ID": "...",
    "TENCENT_SECRET_KEY": "..."
  }
}
```

#### 格式 4: 嵌套在 config 对象
```json
{
  "config": {
    "TENCENT_SECRET_ID": "...",
    "TENCENT_SECRET_KEY": "..."
  }
}
```

## 📋 调试日志

在浏览器控制台中，你应该看到：

```
🔍 Checking COS credentials...
   Current credentials status: {...}
✅ COS credentials already configured
```

或者：

```
⚠️  No COS credentials found, attempting to fetch from API...
   Trying endpoint: /nodejs/api/user/info
   Response from /nodejs/api/user/info: {...}
✅ Found COS credentials from API, saving...
💾 Saving COS credentials...
✅ COS credentials saved successfully
```

## 🚀 新安装包

**文件**: `dist/Nebula Star-System Setup 1.2.3.exe`

## 📝 下一步

1. **安装新版本**
2. **打开应用并登录**（如果还没有登录）
3. **查看浏览器控制台**，应该看到凭证检查的日志
4. **如果 API 端点不正确**，请告诉我正确的端点，我会更新代码

## ❓ 需要的信息

如果自动获取失败，请提供：
1. **浏览器控制台的完整日志**（特别是凭证检查部分）
2. **API 的实际端点**（用于获取用户配置或 COS 凭证）
3. **API 响应的实际格式**（隐藏敏感信息）

---

**新版本会在 dashboard 加载时自动尝试获取凭证！** ✅

