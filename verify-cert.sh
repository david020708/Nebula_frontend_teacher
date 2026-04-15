#!/bin/bash

# 验证 Apple Developer ID Application 证书安装状态

echo "🔍 验证 Apple Developer ID Application 证书"
echo "=========================================="
echo ""

echo "🔐 检查系统钥匙串中的证书..."
echo ""

# 检查证书
if security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain >/dev/null 2>&1; then
    echo "✅ 找到 Developer ID Application 证书！"
    echo ""

    # 显示证书详细信息
    echo "📋 证书详细信息:"
    security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain | head -20
    echo ""

    # 检查证书是否可用于代码签名
    echo "🔏 检查代码签名权限..."
    if security find-identity -v | grep "Developer ID Application" >/dev/null 2>&1; then
        echo "✅ 证书可用于代码签名"
    else
        echo "⚠️ 证书可能没有代码签名权限"
    fi

    echo ""
    echo "🎉 证书安装成功！"
    echo ""
    echo "🚀 现在可以构建签名和公证的应用了："
    echo "   ./build-with-cert.sh"

else
    echo "❌ 未找到 Developer ID Application 证书"
    echo ""
    echo "💡 请先安装证书："
    echo "   1. 双击 developerID_installer.cer 文件"
    echo "   2. 在钥匙串访问中选择 '系统' 钥匙串"
    echo "   3. 输入管理员密码确认"
    echo ""
    echo "   或者运行安装脚本："
    echo "   ./install-cert.sh"
    exit 1
fi

echo ""
echo "📝 环境变量状态:"
if [ -n "$APPLE_ID" ] && [ -n "$APPLE_ID_PASSWORD" ] && [ -n "$APPLE_TEAM_ID" ]; then
    echo "✅ Apple 开发者账户环境变量已设置"
else
    echo "⚠️ 需要设置环境变量："
    echo "   export APPLE_ID='your-apple-id@example.com'"
    echo "   export APPLE_ID_PASSWORD='abcd-efgh-ijkl-mnop'"
    echo "   export APPLE_TEAM_ID='A1B2C3D4E5'"
fi
