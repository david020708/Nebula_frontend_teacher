#!/bin/bash

# Apple 证书配置测试脚本

echo "🍎 测试 Apple 证书配置..."
echo ""

# 检查环境变量
echo "📋 检查环境变量:"

check_var() {
    if [ -z "${!1}" ]; then
        echo "❌ $1: 未设置"
        return 1
    else
        echo "✅ $1: 已设置 (${#1} 字符)"
        return 0
    fi
}

check_var "APPLE_ID"
check_var "APPLE_ID_PASSWORD"
check_var "APPLE_TEAM_ID"

echo ""

# 检查必要文件
echo "📁 检查必要文件:"

files=(
    "package.json"
    "scripts/notarize.js"
    "scripts/verify-signing.js"
    "build/entitlements.mac.plist"
    "APPLE_CERT_CONFIG.md"
    "CERTIFICATE_SETUP_COMPLETE.md"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file: 存在"
    else
        echo "❌ $file: 缺失"
    fi
done

echo ""

# 检查 package.json 配置
echo "⚙️ 检查 package.json 配置:"

if grep -q '"afterSign": "scripts/notarize.js"' package.json; then
    echo "✅ afterSign 钩子: 已配置"
else
    echo "❌ afterSign 钩子: 未配置"
fi

if grep -q '"gatekeeperAssess": true' package.json; then
    echo "✅ Gatekeeper: 已启用"
else
    echo "❌ Gatekeeper: 未启用"
fi

if grep -q '"hardenedRuntime": true' package.json; then
    echo "✅ 硬化运行时: 已启用"
else
    echo "❌ 硬化运行时: 未启用"
fi

if grep -q '"identity": "Developer ID Application:' package.json; then
    echo "✅ 代码签名身份: 已配置"
else
    echo "❌ 代码签名身份: 未配置"
fi

echo ""

# 检查依赖
echo "📦 检查依赖:"

if npm list @electron/notarize >/dev/null 2>&1; then
    echo "✅ @electron/notarize: 已安装"
else
    echo "❌ @electron/notarize: 未安装"
fi

echo ""
echo "🎯 配置状态总结:"
echo ""

# 计算分数
score=0
total=10

[ -n "$APPLE_ID" ] && ((score++))
[ -n "$APPLE_ID_PASSWORD" ] && ((score++))
[ -n "$APPLE_TEAM_ID" ] && ((score++))
[ -f "scripts/notarize.js" ] && ((score++))
[ -f "scripts/verify-signing.js" ] && ((score++))
grep -q '"afterSign": "scripts/notarize.js"' package.json && ((score++))
grep -q '"gatekeeperAssess": true' package.json && ((score++))
grep -q '"hardenedRuntime": true' package.json && ((score++))
grep -q '"identity": "Developer ID Application:' package.json && ((score++))
npm list @electron/notarize >/dev/null 2>&1 && ((score++))

echo "得分: $score / $total"

if [ $score -eq $total ]; then
    echo ""
    echo "🎉 恭喜！Apple 证书配置完成，可以开始构建！"
    echo ""
    echo "🚀 运行以下命令开始构建:"
    echo "   ./build-dmg.sh"
    echo ""
    echo "📋 构建完成后验证:"
    echo "   npm run verify-signing"
else
    echo ""
    echo "⚠️ 配置不完整，请根据上述检查结果修复问题。"
    echo ""
    echo "📖 详细配置指南: APPLE_CERT_CONFIG.md"
fi
