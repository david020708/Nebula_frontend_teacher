#!/bin/bash

# Apple 开发者证书凭据设置脚本

echo "🍎 Apple 开发者证书配置"
echo "=========================="
echo ""

# 获取用户输入
echo "请输入您的 Apple 开发者信息:"
echo ""

read -p "Apple ID (邮箱): " apple_id
read -s -p "应用专用密码 (16位, 如 abcd-efgh-ijkl-mnop): " apple_password
echo ""
read -p "Team ID (10位字母数字, 如 A1B2C3D4E5): " team_id

echo ""
echo "验证输入..."
echo ""

# 验证输入
if [[ ! "$apple_id" =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]; then
    echo "❌ Apple ID 格式不正确，请输入有效的邮箱地址"
    exit 1
fi

if [[ ! "$apple_password" =~ ^[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}$ ]]; then
    echo "❌ 应用专用密码格式不正确，应为 16 位字符，格式如: abcd-efgh-ijkl-mnop"
    exit 1
fi

if [[ ! "$team_id" =~ ^[A-Z0-9]{10}$ ]]; then
    echo "❌ Team ID 格式不正确，应为 10 位字母数字组合"
    exit 1
fi

echo "✅ 输入验证通过"
echo ""

# 设置环境变量
echo "设置环境变量..."
export APPLE_ID="$apple_id"
export APPLE_ID_PASSWORD="$apple_password"
export APPLE_TEAM_ID="$team_id"

echo "✅ 环境变量已设置"
echo ""

# 验证设置
echo "验证环境变量设置:"
echo "APPLE_ID: $APPLE_ID"
echo "APPLE_ID_PASSWORD: ${APPLE_PASSWORD:+已设置 (${#APPLE_ID_PASSWORD} 字符)}"
echo "APPLE_TEAM_ID: $APPLE_TEAM_ID"
echo ""

# 可选：保存到 .bash_profile
echo "是否要将这些设置保存到 ~/.zshrc (下次登录自动加载)?"
read -p "保存环境变量到配置文件? (y/n): " save_to_profile

if [[ "$save_to_profile" =~ ^[Yy]$ ]]; then
    echo "" >> ~/.zshrc
    echo "# Apple Developer Credentials for Nebula Star-System" >> ~/.zshrc
    echo "export APPLE_ID=\"$apple_id\"" >> ~/.zshrc
    echo "export APPLE_ID_PASSWORD=\"$apple_password\"" >> ~/.zshrc
    echo "export APPLE_TEAM_ID=\"$team_id\"" >> ~/.zshrc
    echo "✅ 已保存到 ~/.zshrc"
    echo "💡 请运行 'source ~/.zshrc' 或重新打开终端使设置生效"
fi

echo ""
echo "🎯 配置完成！"
echo ""
echo "现在您可以运行构建命令:"
echo "  ./build-dmg.sh"
echo ""
echo "或验证配置:"
echo "  ./test-apple-config.sh"
