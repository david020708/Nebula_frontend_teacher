# 🚀 快速构建指南

## 多平台构建（推荐）

### 方法 1: 使用智能构建脚本（推荐）

```bash
# 一键构建 macOS 和 Windows 版本
npm run dist:all

# 或直接运行脚本
./build-all-platforms.sh
```

**功能：**
- ✅ 自动检查必要文件
- ✅ 自动转换 Windows 图标（如果可能）
- ✅ 依次构建 macOS 和 Windows
- ✅ 验证构建结果
- ✅ 详细的日志输出

### 方法 2: 使用 electron-builder 直接命令（简单）

```bash
# 一行命令构建所有平台
npm run dist:all:simple

# 或直接使用
npx electron-builder --mac --win --publish=never
```

**注意：** 需要确保 `build/icon.ico` 已存在

---

## 单平台构建

### macOS

```bash
# 自动检测架构
npm run dist:mac

# 指定架构
npm run dist:mac:arm64    # Apple Silicon
npm run dist:mac:x64      # Intel
npm run dist:mac:universal # 通用版本
```

### Windows

```bash
# 构建 Windows 版本
npm run dist:win

# 指定架构
npm run dist:win:x64
```

---

## 构建前准备

### 必需文件

**macOS:**
- ✅ `icon.icns` - macOS 图标
- ✅ `build/entitlements.mac.plist` - macOS 权限配置

**Windows:**
- ✅ `build/icon.ico` - Windows 图标
  - 如果不存在，脚本会自动尝试从 `icon.icns` 转换
  - 需要安装 Pillow: `pip3 install Pillow`

### 检查清单

```bash
# 检查 macOS 资源
ls -la icon.icns
ls -la build/entitlements.mac.plist

# 检查 Windows 资源
ls -la build/icon.ico

# 如果 icon.ico 不存在，可以手动转换
python3 -c "from PIL import Image; img = Image.open('icon.icns'); img.save('build/icon.ico', format='ICO', sizes=[(256,256), (128,128), (64,64), (32,32), (16,16)])"
```

---

## 构建输出

构建完成后，文件位于 `dist/` 目录：

### macOS
```
dist/
├── Nebula Star-System-1.2.3-arm64.dmg
├── Nebula Star-System-1.2.3.dmg
└── mac-arm64/
    └── Nebula Star-System.app
```

### Windows
```
dist/
├── Nebula Star-System Setup 1.2.3.exe
└── win-unpacked/
    └── Nebula Star-System.exe
```

---

## 常见问题

### Q: Windows 构建失败？

**A:** 可能的原因：
1. 缺少 `build/icon.ico` - 脚本会自动尝试转换
2. 缺少 Windows 版本的 Python 可执行文件 - 需要先完成代码修改和 Python 构建
3. 配置错误 - 检查 `package.json` 中的 `win` 配置

### Q: 如何只构建 macOS？

```bash
npm run dist:mac
```

### Q: 如何只构建 Windows？

```bash
npm run dist:win
```

### Q: 构建时间需要多久？

- macOS: 约 2-5 分钟
- Windows: 约 2-5 分钟
- 总计: 约 5-10 分钟

### Q: 需要多少磁盘空间？

- 临时文件: 约 500 MB - 1 GB
- 最终输出: 约 200-400 MB（两个平台）

---

## 下一步

1. **首次使用**: 运行 `npm run dist:all` 测试构建
2. **完成代码修改**: 参考 `WINDOWS_PORTING_GUIDE.md`
3. **构建 Windows Python**: 在 Windows 上构建 Python 可执行文件
4. **正式构建**: 完成所有修改后，使用 `npm run dist:all` 构建发布版本

---

## 相关文档

- `MULTI_PLATFORM_BUILD_STRATEGY.md` - 详细的构建策略说明
- `WINDOWS_PORTING_GUIDE.md` - Windows 移植指南
- `BUILD_DMG.md` - macOS 构建详细说明
- `BUILD_PROCESS.md` - Windows 构建详细说明

