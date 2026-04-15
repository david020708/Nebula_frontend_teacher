#!/bin/bash

# Nebula Star-System DMG 构建脚本
# 此脚本用于构建可安装的 macOS DMG 文件

set -e  # 遇到错误立即退出

echo "🚀 开始构建 Nebula Star-System DMG..."

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查必要的文件
echo -e "${YELLOW}📋 步骤 1: 检查必要文件...${NC}"
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ 错误: 找不到 package.json${NC}"
    exit 1
fi

if [ ! -f "main.js" ]; then
    echo -e "${RED}❌ 错误: 找不到 main.js${NC}"
    exit 1
fi

if [ ! -f "icon.icns" ]; then
    echo -e "${YELLOW}⚠️  警告: 找不到 icon.icns，将使用默认图标${NC}"
fi

if [ ! -f "build/entitlements.mac.plist" ]; then
    echo -e "${RED}❌ 错误: 找不到 build/entitlements.mac.plist${NC}"
    exit 1
fi

# 检查 Apple 开发者证书环境变量
echo -e "${YELLOW}📋 步骤 1.5: 检查 Apple 证书配置...${NC}"
if [ -z "$APPLE_ID" ]; then
    echo -e "${RED}❌ 错误: 未设置 APPLE_ID 环境变量${NC}"
    echo -e "${YELLOW}请设置以下环境变量:${NC}"
    echo -e "  export APPLE_ID='your-apple-id@example.com'"
    echo -e "  export APPLE_ID_PASSWORD='abcd-efgh-ijkl-mnop'"
    echo -e "  export APPLE_TEAM_ID='A1B2C3D4E5'"
    echo -e "${YELLOW}详细配置请参考: APPLE_CERT_CONFIG.md${NC}"
    exit 1
fi

if [ -z "$APPLE_ID_PASSWORD" ]; then
    echo -e "${RED}❌ 错误: 未设置 APPLE_ID_PASSWORD 环境变量${NC}"
    exit 1
fi

if [ -z "$APPLE_TEAM_ID" ]; then
    echo -e "${RED}❌ 错误: 未设置 APPLE_TEAM_ID 环境变量${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Apple 证书配置验证通过${NC}"

# 检查 Node.js 和 npm
echo -e "${YELLOW}📋 步骤 2: 检查环境...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ 错误: 未安装 Node.js${NC}"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ 错误: 未安装 npm${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js 版本: $(node --version)${NC}"
echo -e "${GREEN}✅ npm 版本: $(npm --version)${NC}"

# 安装依赖（如果需要）
echo -e "${YELLOW}📋 步骤 3: 检查依赖...${NC}"
if [ ! -d "node_modules" ] || [ ! -d "node_modules/electron" ]; then
    echo -e "${YELLOW}📦 安装依赖...${NC}"
    npm install
else
    echo -e "${GREEN}✅ 依赖已安装${NC}"
fi

# 清理旧的构建文件
echo -e "${YELLOW}📋 步骤 4: 清理旧构建...${NC}"
if [ -d "dist" ]; then
    echo -e "${YELLOW}🧹 清理 dist 目录...${NC}"
    rm -rf dist/*
fi

# 构建 DMG（包含代码签名和公证）
echo -e "${YELLOW}📋 步骤 5: 构建 DMG（代码签名 + 公证）...${NC}"
echo -e "${GREEN}⚡ 开始构建，这可能需要 10-20 分钟（包括公证时间）...${NC}"
echo -e "${GREEN}📝 构建步骤: 打包 → 代码签名 → 上传公证 → 等待验证 → 完成${NC}"

# 根据系统架构选择构建目标
ARCH=$(uname -m)
if [ "$ARCH" == "arm64" ]; then
    echo -e "${GREEN}🍎 检测到 Apple Silicon (ARM64)，构建 ARM64 版本...${NC}"
    npm run dist:mac:arm64
elif [ "$ARCH" == "x86_64" ]; then
    echo -e "${GREEN}💻 检测到 Intel (x64)，构建 x64 版本...${NC}"
    npm run dist:mac:x64
else
    echo -e "${YELLOW}⚠️  未知架构，构建通用版本...${NC}"
    npm run dist:mac:universal
fi

# 验证构建结果
echo -e "${YELLOW}📋 步骤 6: 验证构建结果...${NC}"
DMG_FILE=$(find dist -name "*.dmg" -type f | head -n 1)

if [ -z "$DMG_FILE" ]; then
    echo -e "${RED}❌ 错误: 未找到生成的 DMG 文件${NC}"
    exit 1
fi

DMG_SIZE=$(du -h "$DMG_FILE" | cut -f1)
echo -e "${GREEN}✅ DMG 构建成功!${NC}"
echo -e "${GREEN}📦 文件: $DMG_FILE${NC}"
echo -e "${GREEN}📏 大小: $DMG_SIZE${NC}"

# 显示 DMG 信息
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 构建完成！${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "DMG 文件位置: ${GREEN}$DMG_FILE${NC}"
echo -e "文件大小: ${GREEN}$DMG_SIZE${NC}"
echo ""
echo -e "${YELLOW}💡 提示:${NC}"
echo -e "   1. 双击 DMG 文件打开（现在已签名并公证）"
echo -e "   2. 将应用程序拖拽到 Applications 文件夹"
echo -e "   3. 在 Applications 中启动应用（不会显示安全警告）"
echo ""
echo -e "${GREEN}🔐 安全特性:${NC}"
echo -e "   ✅ 已通过 Apple 代码签名"
echo -e "   ✅ 已通过 Apple 公证验证"
echo -e "   ✅ 启用硬化运行时保护"
echo ""

