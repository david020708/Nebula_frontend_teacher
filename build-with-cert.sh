#!/bin/bash

# 使用完整证书签名和公证重新构建脚本

echo "🔐 使用完整 Apple 证书重新构建 Nebula Star-System"
echo "=================================================="
echo ""

# 检查环境变量
echo "📋 检查 Apple 开发者配置..."
if [ -z "$APPLE_ID" ] || [ -z "$APPLE_ID_PASSWORD" ] || [ -z "$APPLE_TEAM_ID" ]; then
    echo "❌ 环境变量未设置，请先运行:"
    echo "   export APPLE_ID='your-apple-id@example.com'"
    echo "   export APPLE_ID_PASSWORD='abcd-efgh-ijkl-mnop'"
    echo "   export APPLE_TEAM_ID='A1B2C3D4E5'"
    echo ""
    echo "💡 或者使用设置脚本:"
    echo "   ./setup-apple-credentials.sh"
    exit 1
fi

echo "✅ Apple 开发者配置验证通过"
echo ""

# 检查证书
echo "🔍 检查 Developer ID Application 证书..."
if ! security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain >/dev/null 2>&1; then
    echo "❌ 未找到 Developer ID Application 证书"
    echo "请确保已从 Apple Developer 下载并安装证书"
    exit 1
fi

echo "✅ 找到 Developer ID Application 证书"
echo ""

# 清理旧构建
echo "🧹 清理旧构建..."
rm -rf dist/*
echo "✅ 清理完成"
echo ""

# 构建应用
echo "🏗️ 开始构建（包含签名和公证）..."
echo "⚠️ 这可能需要 10-20 分钟..."
echo ""

export APPLE_ID="$APPLE_ID"
export APPLE_ID_PASSWORD="$APPLE_ID_PASSWORD"
export APPLE_TEAM_ID="$APPLE_TEAM_ID"

./build-dmg.sh

# 检查构建结果
if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 构建成功！应用已完整签名和公证"
    echo ""
    echo "📦 生成的文件:"
    ls -lh dist/*.dmg
    echo ""
    echo "🔐 安全特性:"
    echo "   ✅ 已通过 Apple 代码签名"
    echo "   ✅ 已通过 Apple 公证验证"
    echo "   ✅ 启用硬化运行时保护"
    echo ""
    echo "📤 现在可以安全分发您的应用了！"
else
    echo ""
    echo "❌ 构建失败，请检查错误信息"
    exit 1
fi
