#!/bin/bash

# 多平台构建脚本
# 自动构建 macOS 和 Windows 版本

set -e  # 遇到错误立即退出

echo "🚀 开始多平台构建..."

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查必要文件
echo -e "${YELLOW}📋 步骤 1: 检查必要文件...${NC}"

# macOS 资源
if [ ! -f "icon.icns" ]; then
    echo -e "${RED}❌ 错误: 找不到 icon.icns${NC}"
    exit 1
fi
echo -e "${GREEN}✅ icon.icns 存在${NC}"

if [ ! -f "build/entitlements.mac.plist" ]; then
    echo -e "${RED}❌ 错误: 找不到 build/entitlements.mac.plist${NC}"
    exit 1
fi
echo -e "${GREEN}✅ build/entitlements.mac.plist 存在${NC}"

# Windows 资源
if [ ! -f "build/icon.ico" ]; then
    echo -e "${YELLOW}⚠️  警告: 找不到 build/icon.ico，尝试从 icon.icns 转换...${NC}"
    if command -v python3 &> /dev/null; then
        # 确保 build 目录存在
        mkdir -p build
        
        # 尝试转换图标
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
" 2>/dev/null && {
            echo -e "${GREEN}✅ 图标转换成功${NC}"
        } || {
            echo -e "${RED}❌ 图标转换失败${NC}"
            echo -e "${YELLOW}💡 提示: 请手动创建 build/icon.ico 或安装 Pillow: pip3 install Pillow${NC}"
            echo -e "${YELLOW}   或者使用在线工具将 icon.icns 转换为 icon.ico${NC}"
            exit 1
        }
    else
        echo -e "${RED}❌ 无法转换图标（未找到 python3）${NC}"
        echo -e "${YELLOW}💡 提示: 请手动创建 build/icon.ico${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ build/icon.ico 存在${NC}"
fi

# 检查 Node.js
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

# 清理旧构建
echo -e "${YELLOW}📋 步骤 4: 清理旧构建...${NC}"
if [ -d "dist" ]; then
    echo -e "${YELLOW}🧹 清理 dist 目录...${NC}"
    rm -rf dist/*
    echo -e "${GREEN}✅ 清理完成${NC}"
else
    echo -e "${GREEN}✅ dist 目录不存在，无需清理${NC}"
fi

# 构建 macOS
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}🍎 步骤 5: 构建 macOS 版本...${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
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

# 构建 Windows
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}🪟 步骤 6: 构建 Windows 版本...${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}⚠️  注意: Windows 构建需要 Windows 版本的 Python 可执行文件${NC}"
echo -e "${YELLOW}   如果 Python 文件不存在，构建可能会失败${NC}"
npm run dist:win || {
    echo -e "${RED}❌ Windows 构建失败${NC}"
    echo -e "${YELLOW}💡 提示: 这可能是正常的，如果还没有 Windows 版本的 Python 可执行文件${NC}"
    echo -e "${YELLOW}   可以先完成代码修改和 Windows Python 构建后再重试${NC}"
}

# 验证构建结果
echo ""
echo -e "${YELLOW}📋 步骤 7: 验证构建结果...${NC}"

# 检查 macOS DMG
DMG_FILES=$(find dist -maxdepth 1 -name "*.dmg" -type f 2>/dev/null | wc -l | tr -d ' ')
if [ "$DMG_FILES" -eq 0 ]; then
    echo -e "${RED}❌ 警告: 未找到 macOS DMG 文件${NC}"
else
    echo -e "${GREEN}✅ 找到 $DMG_FILES 个 macOS DMG 文件:${NC}"
    find dist -maxdepth 1 -name "*.dmg" -type f -exec ls -lh {} \; | awk '{print "   " $NF " (" $5 ")"}'
fi

# 检查 Windows 安装程序（只检查根目录的 Setup.exe）
WIN_FILES=$(find dist -maxdepth 1 -name "*Setup*.exe" -type f 2>/dev/null | wc -l | tr -d ' ')
if [ "$WIN_FILES" -eq 0 ]; then
    echo -e "${YELLOW}⚠️  未找到 Windows 安装程序（可能构建失败或未完成）${NC}"
else
    echo -e "${GREEN}✅ 找到 $WIN_FILES 个 Windows 安装程序:${NC}"
    find dist -maxdepth 1 -name "*Setup*.exe" -type f -exec ls -lh {} \; | awk '{print "   " $NF " (" $5 ")"}'
fi

# 显示构建结果
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 多平台构建完成！${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# 显示总结
echo -e "${BLUE}📦 构建总结:${NC}"
echo ""
echo -e "${GREEN}macOS 文件:${NC}"
if [ "$DMG_FILES" -gt 0 ]; then
    find dist -maxdepth 1 -name "*.dmg" -type f -exec ls -lh {} \; | awk '{print "  ✅ " $NF " (" $5 ")"}'
else
    echo -e "  ${RED}❌ 未找到${NC}"
fi
echo ""
echo -e "${GREEN}Windows 文件:${NC}"
if [ "$WIN_FILES" -gt 0 ]; then
    find dist -maxdepth 1 -name "*Setup*.exe" -type f -exec ls -lh {} \; | awk '{print "  ✅ " $NF " (" $5 ")"}'
else
    echo -e "  ${YELLOW}⚠️  未找到（可能需要先完成 Windows 代码修改和 Python 构建）${NC}"
fi
echo ""

# 显示提示
if [ "$WIN_FILES" -eq 0 ]; then
    echo -e "${YELLOW}💡 提示:${NC}"
    echo -e "   1. Windows 构建可能需要先完成代码修改（参考 WINDOWS_PORTING_GUIDE.md）"
    echo -e "   2. 需要 Windows 版本的 Python 可执行文件（.exe）"
    echo -e "   3. 可以先只使用 macOS 构建: ${GREEN}npm run dist:mac${NC}"
    echo ""
fi

echo -e "${GREEN}✅ 构建脚本执行完成${NC}"

