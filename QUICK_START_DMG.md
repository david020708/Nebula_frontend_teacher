# 🚀 DMG 构建快速开始

## 一键构建（推荐）

```bash
./build-dmg.sh
```

## 手动构建

### 构建当前架构版本
```bash
npm run dist:mac
```

### 构建特定架构
```bash
# Apple Silicon (M1/M2/M3)
npm run dist:mac:arm64

# Intel Mac
npm run dist:mac:x64

# 通用版本（同时支持两种架构）
npm run dist:mac:universal
```

## 输出位置

构建完成后，DMG 文件位于：
```
dist/Nebula Star-System-1.2.3-[arch].dmg
```

## 测试 DMG

```bash
# 挂载 DMG
open dist/Nebula\ Star-System-*.dmg

# 或者使用命令行
hdiutil attach dist/Nebula\ Star-System-*.dmg
```

## 分发

1. 将 DMG 文件上传到服务器
2. 用户下载并双击打开
3. 拖拽应用到 Applications 文件夹
4. 启动应用

---

详细说明请查看 [BUILD_DMG.md](./BUILD_DMG.md)

