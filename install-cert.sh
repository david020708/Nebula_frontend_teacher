#!/bin/bash

# Apple Developer ID Application 证书安装脚本

echo "🔐 安装 Apple Developer ID Application 证书"
echo "=========================================="
echo ""

CERT_FILE="developerID_installer.cer"

# 检查证书文件
if [ ! -f "$CERT_FILE" ]; then
    echo "❌ 错误: 找不到证书文件 $CERT_FILE"
    exit 1
fi

echo "📋 证书文件: $CERT_FILE"
echo "📏 文件大小: $(stat -f%z "$CERT_FILE") 字节"
echo ""

# 检查证书是否已经安装
echo "🔍 检查是否已安装..."
if security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain >/dev/null 2>&1; then
    echo "✅ 证书已安装在系统钥匙串中"
    echo ""
    echo "🎯 准备测试签名..."
else
    echo "⚠️ 证书未找到，将进行安装..."
    echo ""

    # 安装证书到系统钥匙串
    echo "📦 安装证书到系统钥匙串..."
    if sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain "$CERT_FILE"; then
        echo "✅ 证书安装成功"
        echo ""
        echo "🔍 验证安装..."
        if security find-certificate -c "Developer ID Application" /Library/Keychains/System.keychain >/dev/null 2>&1; then
            echo "✅ 证书验证成功"
        else
            echo "❌ 证书安装可能有问题"
            exit 1
        fi
    else
        echo "❌ 证书安装失败 (需要图形界面权限)"
        echo ""
        echo "💡 请手动安装："
        echo "   1. 双击 $CERT_FILE 文件"
        echo "   2. 在弹出的钥匙串访问窗口中选择 '系统' 钥匙串"
        echo "   3. 点击 '添加' 按钮并输入管理员密码"
        echo ""
        echo "📋 安装完成后，运行验证："
        echo "   security find-certificate -c 'Developer ID Application' /Library/Keychains/System.keychain"
        exit 1
    fi
fi

echo ""
echo "🎉 证书安装完成！"
echo ""
echo "🚀 现在可以构建签名和公证的应用了："
echo "   ./build-with-cert.sh"
