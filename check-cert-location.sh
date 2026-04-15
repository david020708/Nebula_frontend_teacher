#!/bin/bash

# 检查 Apple Developer ID Application 证书位置

echo "🔍 检查 Apple Developer ID Application 证书位置"
echo "============================================="
echo ""

# 检查系统钥匙串
echo "🔐 检查系统钥匙串..."
if security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain >/dev/null 2>&1; then
    echo "✅ 证书在系统钥匙串中 ✓"
    echo ""
    echo "🎉 证书位置正确！可以开始构建签名应用了。"
    echo ""
    echo "🚀 运行构建命令："
    echo "   ./build-with-cert.sh"
    exit 0
fi

# 检查登录钥匙串
echo "🔐 检查登录钥匙串..."
if security find-identity -v | grep "Developer ID Application" >/dev/null 2>&1; then
    echo "⚠️ 发现证书在登录钥匙串中"
    echo ""
    echo "❌ 需要移动到系统钥匙串才能进行代码签名"
    echo ""
    echo "📋 解决方案："
    echo ""
    echo "方法1 (推荐 - 最简单):"
    echo "1. 打开钥匙串访问应用 (/Applications/Utilities/Keychain Access.app)"
    echo "2. 选择左侧 '登录' 钥匙串"
    echo "3. 在搜索框输入 'Developer ID'"
    echo "4. 找到证书，右键 → 删除"
    echo "5. 双击原始证书文件: developerID_installer.cer"
    echo "6. 这次选择 '系统' 钥匙串安装"
    echo ""
    echo "方法2 (图形界面移动):"
    echo "1. 在钥匙串访问中，登录钥匙串中右键证书 → 复制"
    echo "2. 切换到 '系统' 钥匙串"
    echo "3. 右键空白处 → 粘贴"
    echo "4. 删除 '登录' 钥匙串中的原证书"
    echo ""
    echo "📝 完成后运行: ./check-cert-location.sh"
    exit 1
fi

# 证书不存在
echo "❌ 未找到 Developer ID Application 证书"
echo ""
echo "💡 请先安装证书："
echo "   双击 developerID_installer.cer 文件"
echo "   选择 '系统' 钥匙串安装"
exit 1
