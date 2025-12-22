# 调试登录凭证问题

## 🔍 问题分析

macOS 版本正常工作，说明：
1. API 端点存在或登录时返回了凭证
2. 凭证保存逻辑应该是正确的

Windows 版本的问题可能是：
- 用户没有重新登录，所以没有触发凭证保存
- 或者登录时的日志没有显示

## 📋 调试步骤

### 1. 退出登录并重新登录

1. **点击"退出登录"按钮**
2. **重新输入用户名和密码登录**
3. **在浏览器控制台（F12）查看登录时的日志**

### 2. 查看登录时的关键日志

登录时，浏览器控制台应该显示：

```
🔍 Login successful, checking for COS credentials in response...
   Response keys: [...]
   response.env_content exists: true/false
   response.TENCENT_SECRET_ID exists: true/false
   response.TENCENT_SECRET_KEY exists: true/false
```

如果找到凭证：
```
✅ Found COS credentials in env_content
🔍 Checking for COS credentials in login response...
💾 Saving COS credentials from API response...
   Save result: {...}
✅ COS credentials saved successfully
```

同时，**终端**应该显示：
```
💾 set-cos-credentials IPC called
   secretId provided: true (length: ...)
   secretKey provided: true (length: ...)
   Saving credentials to config file...
✅ Credentials saved successfully
```

### 3. 如果登录时没有看到凭证相关日志

可能的原因：
- API 响应格式不同
- 凭证字段名称不同
- 需要检查实际的 API 响应

## 🚀 下一步

1. **退出登录**
2. **重新登录**
3. **同时查看浏览器控制台和终端**
4. **提供完整的登录日志**

---

**请重新登录并查看日志！** 🔍

