# 多平台构建策略方案

本文档提供了几种方案，让您可以在一次构建中同时生成 macOS 和 Windows 两个版本的安装文件。

## 🎯 方案对比

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **方案1: electron-builder 多平台命令** | 最简单，一行命令 | 需要确保所有资源文件存在 | ⭐⭐⭐⭐⭐ |
| **方案2: npm scripts 组合** | 灵活，可控制顺序 | 需要修改 package.json | ⭐⭐⭐⭐ |
| **方案3: 构建脚本** | 最灵活，可添加检查 | 需要维护脚本 | ⭐⭐⭐⭐ |
| **方案4: CI/CD 自动化** | 完全自动化 | 需要 CI/CD 环境 | ⭐⭐⭐ |

## 📋 方案1: electron-builder 多平台命令（推荐）

### 原理
electron-builder 支持一次性构建多个平台，使用 `--mac --win` 参数即可。

### 实施步骤

#### 1. 在 package.json 中添加脚本

```json
{
  "scripts": {
    // ... 现有脚本 ...
    "dist:all": "electron-builder --mac --win --publish=never",
    "dist:all:mac-universal": "electron-builder --mac --universal --win --publish=never"
  }
}
```

#### 2. 确保资源文件存在

在构建前，需要确保：
- ✅ `icon.icns` 存在（macOS）
- ✅ `build/icon.ico` 存在（Windows）
- ✅ `build/entitlements.mac.plist` 存在（macOS）

#### 3. 使用方式

```bash
# 构建所有平台
npm run dist:all

# 或者直接使用 electron-builder
npx electron-builder --mac --win --publish=never
```

### 优点
- ✅ 最简单，一行命令搞定
- ✅ electron-builder 原生支持
- ✅ 自动处理平台差异

### 缺点
- ⚠️ 如果某个平台的资源文件缺失，整个构建会失败
- ⚠️ 无法控制构建顺序

### 输出
```
dist/
├── mac/
│   └── Nebula Star-System.app
├── mac-arm64/
│   └── Nebula Star-System.app
├── Nebula Star-System-1.2.3-arm64.dmg
├── Nebula Star-System-1.2.3.dmg
├── win-unpacked/
│   └── Nebula Star-System.exe
└── Nebula Star-System Setup 1.2.3.exe
```

---

## 📋 方案2: npm scripts 组合构建

### 原理
在 package.json 中创建一个脚本，依次调用 macOS 和 Windows 构建命令。

### 实施步骤

#### 1. 在 package.json 中添加脚本

```json
{
  "scripts": {
    // ... 现有脚本 ...
    "dist:all": "npm run dist:mac && npm run dist:win",
    "dist:all:sequential": "npm run dist:mac:universal && npm run dist:win",
    "dist:mac": "electron-builder --mac --publish=never",
    "dist:win": "electron-builder --win --publish=never"
  }
}
```

#### 2. 使用方式

```bash
npm run dist:all
```

### 优点
- ✅ 可以控制构建顺序
- ✅ 如果第一个失败，不会继续第二个
- ✅ 可以分别处理错误

### 缺点
- ⚠️ 串行构建，时间较长
- ⚠️ 需要确保两个脚本都存在

### 输出
同方案1

---

## 📋 方案3: 智能构建脚本（最推荐）

### 原理
创建一个 shell 脚本，自动检查资源文件，然后构建两个平台。

### 实施步骤

#### 1. 创建 `build-all-platforms.sh`

```bash
#!/bin/bash

# 多平台构建脚本
# 自动构建 macOS 和 Windows 版本

set -e  # 遇到错误立即退出

echo "🚀 开始多平台构建..."

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# 检查必要文件
echo -e "${YELLOW}📋 检查必要文件...${NC}"

# macOS 资源
if [ ! -f "icon.icns" ]; then
    echo -e "${RED}❌ 错误: 找不到 icon.icns${NC}"
    exit 1
fi

if [ ! -f "build/entitlements.mac.plist" ]; then
    echo -e "${RED}❌ 错误: 找不到 build/entitlements.mac.plist${NC}"
    exit 1
fi

# Windows 资源
if [ ! -f "build/icon.ico" ]; then
    echo -e "${YELLOW}⚠️  警告: 找不到 build/icon.ico，尝试从 icon.icns 转换...${NC}"
    if command -v python3 &> /dev/null; then
        python3 -c "
from PIL import Image
import sys
try:
    img = Image.open('icon.icns')
    img.save('build/icon.ico', format='ICO', sizes=[(256,256), (128,128), (64,64), (32,32), (16,16)])
    print('✅ 图标转换成功')
except Exception as e:
    print(f'❌ 转换失败: {e}')
    sys.exit(1)
" || {
            echo -e "${RED}❌ 图标转换失败，请手动创建 build/icon.ico${NC}"
            exit 1
        }
    else
        echo -e "${RED}❌ 无法转换图标，请手动创建 build/icon.ico${NC}"
        exit 1
    fi
fi

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ 错误: 未安装 Node.js${NC}"
    exit 1
fi

# 安装依赖（如果需要）
if [ ! -d "node_modules" ] || [ ! -d "node_modules/electron" ]; then
    echo -e "${YELLOW}📦 安装依赖...${NC}"
    npm install
fi

# 清理旧构建
echo -e "${YELLOW}🧹 清理旧构建...${NC}"
if [ -d "dist" ]; then
    rm -rf dist/*
fi

# 构建 macOS
echo -e "${GREEN}🍎 构建 macOS 版本...${NC}"
ARCH=$(uname -m)
if [ "$ARCH" == "arm64" ]; then
    npm run dist:mac:arm64
elif [ "$ARCH" == "x86_64" ]; then
    npm run dist:mac:x64
else
    npm run dist:mac:universal
fi

# 构建 Windows
echo -e "${GREEN}🪟 构建 Windows 版本...${NC}"
npm run dist:win

# 验证构建结果
echo -e "${YELLOW}📋 验证构建结果...${NC}"

# 检查 macOS DMG
DMG_FILES=$(find dist -name "*.dmg" -type f 2>/dev/null | wc -l)
if [ "$DMG_FILES" -eq 0 ]; then
    echo -e "${RED}❌ 警告: 未找到 macOS DMG 文件${NC}"
else
    echo -e "${GREEN}✅ 找到 $DMG_FILES 个 macOS DMG 文件${NC}"
fi

# 检查 Windows 安装程序
WIN_FILES=$(find dist -name "*.exe" -type f 2>/dev/null | wc -l)
if [ "$WIN_FILES" -eq 0 ]; then
    echo -e "${RED}❌ 警告: 未找到 Windows 安装程序${NC}"
else
    echo -e "${GREEN}✅ 找到 $WIN_FILES 个 Windows 安装程序${NC}"
fi

# 显示构建结果
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 多平台构建完成！${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# 列出所有生成的文件
echo -e "${YELLOW}📦 生成的文件:${NC}"
echo ""
echo -e "${GREEN}macOS:${NC}"
find dist -name "*.dmg" -type f -exec ls -lh {} \; | awk '{print "  " $9 " (" $5 ")"}'
echo ""
echo -e "${GREEN}Windows:${NC}"
find dist -name "*.exe" -type f -exec ls -lh {} \; | awk '{print "  " $9 " (" $5 ")"}'
echo ""
```

#### 2. 设置执行权限

```bash
chmod +x build-all-platforms.sh
```

#### 3. 在 package.json 中添加脚本（可选）

```json
{
  "scripts": {
    "dist:all": "./build-all-platforms.sh"
  }
}
```

#### 4. 使用方式

```bash
# 直接运行脚本
./build-all-platforms.sh

# 或使用 npm
npm run dist:all
```

### 优点
- ✅ 自动检查资源文件
- ✅ 自动转换图标（如果可能）
- ✅ 详细的构建日志
- ✅ 验证构建结果
- ✅ 错误处理完善

### 缺点
- ⚠️ 需要维护脚本
- ⚠️ 只在 macOS/Linux 上运行

### 输出
同方案1，但会有更详细的日志

---

## 📋 方案4: 并行构建（高级）

### 原理
使用 Node.js 脚本或工具（如 `npm-run-all`）并行构建两个平台。

### 实施步骤

#### 1. 安装 npm-run-all

```bash
npm install --save-dev npm-run-all
```

#### 2. 在 package.json 中添加脚本

```json
{
  "scripts": {
    "dist:mac:bg": "electron-builder --mac --publish=never",
    "dist:win:bg": "electron-builder --win --publish=never",
    "dist:all:parallel": "npm-run-all --parallel dist:mac:bg dist:win:bg"
  }
}
```

#### 3. 使用方式

```bash
npm run dist:all:parallel
```

### 优点
- ✅ 并行构建，速度快
- ✅ 充分利用多核 CPU

### 缺点
- ⚠️ 错误处理复杂
- ⚠️ 日志可能混乱
- ⚠️ 需要额外依赖

---

## 🎯 推荐方案

### 对于您的项目，我推荐：**方案3（智能构建脚本）**

**理由：**
1. ✅ 自动检查资源文件，避免构建失败
2. ✅ 自动转换图标（如果可能）
3. ✅ 详细的日志和错误提示
4. ✅ 验证构建结果
5. ✅ 易于维护和扩展

### 快速实施

1. **创建脚本文件**（我已经在上面提供了完整代码）
2. **设置权限**：`chmod +x build-all-platforms.sh`
3. **添加到 package.json**（可选）：
   ```json
   {
     "scripts": {
       "dist:all": "./build-all-platforms.sh"
     }
   }
   ```
4. **运行**：`npm run dist:all` 或 `./build-all-platforms.sh`

---

## ⚠️ 注意事项

### 1. 资源文件准备

在构建前，确保以下文件存在：

**macOS:**
- ✅ `icon.icns` - macOS 图标
- ✅ `build/entitlements.mac.plist` - macOS 权限配置

**Windows:**
- ✅ `build/icon.ico` - Windows 图标（脚本可以自动转换）

### 2. Python 可执行文件

**重要**：Windows 版本的 Python 可执行文件（`.exe`）需要在 Windows 上构建，或使用交叉编译工具。

**当前状态**：您的 `package.json` 中配置的 Python 文件都是 macOS 版本：
- `nebula_python_bundled` (macOS)
- `nebula_python_macos13_compatible` (macOS)
- `nebula_python_pure_audio` (macOS)

**解决方案**：
- 选项A：在 Windows 上构建 Windows 版本的 Python 可执行文件
- 选项B：使用条件配置，根据平台选择不同的 Python 文件
- 选项C：暂时只构建 macOS 版本，Windows 版本等代码修改完成后再构建

### 3. 构建时间

- macOS 构建：约 2-5 分钟
- Windows 构建：约 2-5 分钟
- 总计：约 5-10 分钟（串行）或 3-5 分钟（并行）

### 4. 磁盘空间

确保有足够的磁盘空间：
- macOS DMG：约 100-200 MB
- Windows 安装程序：约 100-200 MB
- 临时文件：约 500 MB - 1 GB

---

## 🚀 快速开始

### 最简单的方案（方案1）

```bash
# 1. 确保 Windows 图标存在
# （如果不存在，脚本会自动尝试转换）

# 2. 运行构建
npx electron-builder --mac --win --publish=never
```

### 推荐的方案（方案3）

```bash
# 1. 创建脚本（使用上面提供的代码）
# 2. 设置权限
chmod +x build-all-platforms.sh

# 3. 运行
./build-all-platforms.sh
```

---

## 📝 下一步

1. **选择方案**：根据您的需求选择最适合的方案
2. **准备资源**：确保所有必要的资源文件存在
3. **测试构建**：先测试单个平台，再测试多平台
4. **代码修改**：完成 Windows 代码修改后，再正式使用多平台构建

