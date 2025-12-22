# 如何查看浏览器控制台日志

## 🔍 问题

前端的 `console.log` 不会显示在终端中，它们只显示在**浏览器的开发者工具控制台**中。

## 📋 查看浏览器控制台的步骤

### 方法 1: 在应用内打开开发者工具

1. **打开应用**
2. **按 `F12` 或 `Ctrl + Shift + I`**（Windows）
3. **点击 "Console" 标签**
4. **登录应用**
5. **查看控制台输出**

### 方法 2: 右键菜单

1. **在应用窗口内右键点击**
2. **选择 "检查" 或 "Inspect"**
3. **点击 "Console" 标签**

### 方法 3: 菜单栏（如果可用）

1. **查看应用菜单栏**
2. **找到 "View" → "Toggle Developer Tools"**
3. **点击打开开发者工具**

## 🔍 登录时应该看到的日志

登录时，在**浏览器控制台**（不是终端）中应该看到：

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
```

如果没找到：
```
⚠️  No COS credentials found in login response
```

## 📝 同时查看两个控制台

1. **终端**：显示主进程（main process）日志
   - 路径构造
   - 配置文件操作
   - IPC 调用

2. **浏览器控制台**：显示渲染进程（renderer process）日志
   - 登录 API 响应
   - 凭证提取
   - 前端操作

## 🚀 调试步骤

1. **打开终端运行应用**（查看主进程日志）
2. **在应用内按 F12 打开开发者工具**（查看渲染进程日志）
3. **登录应用**
4. **同时查看两个控制台的输出**

---

**请同时查看终端和浏览器控制台！** 🔍

