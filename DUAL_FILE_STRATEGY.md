# 双文件策略说明

## 📋 概述

本项目采用双文件策略来支持 macOS 和 Windows 两个平台：
- `main.mac.js` - macOS 特定实现
- `main.win.js` - Windows 特定实现
- `main.js` - 入口文件，根据平台自动加载对应的实现

## 🎯 优势

1. **清晰的平台分离** - 每个平台有独立的文件，代码更清晰
2. **易于维护** - 更新时同时修改两个文件，但逻辑分离
3. **构建时自动选择** - electron-builder 会根据目标平台自动使用正确的文件
4. **开发时自动适配** - 开发时 `main.js` 会自动加载当前平台的实现

## 📁 文件结构

```
项目根目录/
├── main.js          # 入口文件（平台加载器）
├── main.mac.js      # macOS 实现
└── main.win.js      # Windows 实现
```

## 🔧 工作原理

### 开发时

运行 `npm start` 时：
1. Electron 启动 `main.js`
2. `main.js` 检测当前平台（`process.platform`）
3. 自动加载对应的平台文件：
   - macOS (`darwin`) → `main.mac.js`
   - Windows (`win32`) → `main.win.js`
   - 其他平台 → 默认使用 `main.mac.js`

### 构建时

electron-builder 构建时：
1. 读取 `package.json` 中的 `main: "main.js"`
2. 打包时，`main.js` 会被包含在应用中
3. 运行时，`main.js` 会根据运行平台加载对应的实现

## 📝 如何更新代码

### 场景 1: 添加新功能（两个平台都需要）

1. **同时修改两个文件**：
   ```bash
   # 编辑 macOS 版本
   vim main.mac.js
   
   # 编辑 Windows 版本
   vim main.win.js
   ```

2. **确保两个文件的逻辑一致**（除了平台特定的部分）

### 场景 2: 只修改 macOS 特定功能

只修改 `main.mac.js` 即可。

### 场景 3: 只修改 Windows 特定功能

只修改 `main.win.js` 即可。

## 🔍 主要差异点

两个文件的主要差异在于：

### 1. Python 路径检测

**macOS (`main.mac.js`)**:
```javascript
const possiblePaths = [
    path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python3'),
    path.join(process.resourcesPath, 'python-dist', 'venv', 'bin', 'python'),
    // ...
];
```

**Windows (`main.win.js`)**:
```javascript
const possiblePaths = [
    path.join(process.resourcesPath, 'python-dist', 'venv', 'Scripts', 'python.exe'),
    path.join(process.resourcesPath, 'python-dist', 'venv', 'Scripts', 'python3.exe'),
    path.join(process.resourcesPath, 'python-dist', 'nebula_python_bundled.exe'),
    // ...
];
```

### 2. 进程终止

**macOS (`main.mac.js`)**:
```javascript
proc.kill('SIGTERM');
// ...
proc.kill('SIGKILL');
```

**Windows (`main.win.js`)**:
```javascript
proc.kill();  // Windows 版本
// ...
exec(`taskkill /PID ${proc.pid} /T /F`);  // 强制终止
```

### 3. 图标路径

**macOS (`main.mac.js`)**:
```javascript
icon: path.join(__dirname, 'build', 'icon.png')
```

**Windows (`main.win.js`)**:
```javascript
icon: path.join(__dirname, 'build', 'icon.ico')
```

### 4. Python 可执行文件扩展名

**macOS (`main.mac.js`)**:
```javascript
const bundledExecutable = path.join(..., 'nebula_python_bundled');
```

**Windows (`main.win.js`)**:
```javascript
const bundledExecutable = path.join(..., 'nebula_python_bundled.exe');
```

## ✅ 验证

### 开发环境测试

```bash
# macOS 上测试
npm start
# 应该加载 main.mac.js

# Windows 上测试
npm start
# 应该加载 main.win.js
```

### 构建测试

```bash
# 构建 macOS 版本
npm run dist:mac
# 构建的应用应该使用 main.mac.js 的逻辑

# 构建 Windows 版本
npm run dist:win
# 构建的应用应该使用 main.win.js 的逻辑
```

## 📚 相关文档

- `WINDOWS_PORTING_GUIDE.md` - Windows 移植详细指南
- `WINDOWS_MODIFICATIONS_EXAMPLE.md` - Windows 修改示例
- `QUICK_BUILD_GUIDE.md` - 快速构建指南

## 💡 提示

1. **保持同步** - 更新功能时，记得同时更新两个文件
2. **平台特定代码** - 只在对应平台文件中修改平台特定的代码
3. **测试** - 在两个平台上都测试新功能
4. **注释** - 在代码中添加注释说明平台差异

## ⚠️ 注意事项

1. **不要修改 `main.js`** - 这是自动加载器，除非需要添加新平台支持
2. **保持接口一致** - 两个平台文件应该导出相同的函数和变量（如果需要）
3. **路径处理** - 使用 Node.js 的 `path.join()` 确保跨平台兼容
4. **测试** - 每次更新后，在两个平台上都进行测试

---

**现在您可以分别维护 macOS 和 Windows 版本的代码了！** 🎉

