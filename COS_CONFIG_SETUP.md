# COS 凭证配置说明

## 问题说明

在打包后的应用中，环境变量（`.env` 文件）无法使用。应用现在使用用户数据目录中的配置文件来存储 COS 凭证。

## 配置文件位置

配置文件位置：
- **macOS**: `~/Library/Application Support/Nebula Star-System/cos-config.json`
- **开发环境**: 项目根目录下的 `cos-config.json`

## 配置方法

### 方法 1: 手动创建配置文件（推荐）

1. 打开终端
2. 创建配置文件目录（如果不存在）：
   ```bash
   mkdir -p ~/Library/Application\ Support/Nebula\ Star-System
   ```

3. 创建配置文件：
   ```bash
   nano ~/Library/Application\ Support/Nebula\ Star-System/cos-config.json
   ```

4. 输入以下内容（替换为你的实际凭证）：
   ```json
   {
     "TENCENT_SECRET_ID": "你的SecretID",
     "TENCENT_SECRET_KEY": "你的SecretKey"
   }
   ```

5. 保存文件（在 nano 中按 `Ctrl+O` 然后 `Enter`，再按 `Ctrl+X` 退出）

### 方法 2: 使用命令行快速创建

```bash
cat > ~/Library/Application\ Support/Nebula\ Star-System/cos-config.json << EOF
{
  "TENCENT_SECRET_ID": "你的SecretID",
  "TENCENT_SECRET_KEY": "你的SecretKey"
}
EOF
```

### 方法 3: 从开发环境的 .env 文件复制

如果你在开发环境中有 `.env` 文件，可以运行以下脚本：

```bash
# 在项目根目录运行
node -e "
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const configDir = path.join(process.env.HOME, 'Library/Application Support/Nebula Star-System');
const configFile = path.join(configDir, 'cos-config.json');

if (!fs.existsSync(configDir)) {
  fs.mkdirSync(configDir, { recursive: true });
}

const config = {
  TENCENT_SECRET_ID: process.env.TENCENT_SECRET_ID,
  TENCENT_SECRET_KEY: process.env.TENCENT_SECRET_KEY
};

fs.writeFileSync(configFile, JSON.stringify(config, null, 2));
console.log('✅ 配置文件已创建:', configFile);
"
```

## 验证配置

配置完成后，重新启动应用。如果配置正确，音频上传功能应该可以正常工作。

## 安全提示

⚠️ **重要**: 配置文件包含敏感信息，请确保：
- 不要将配置文件提交到版本控制系统
- 不要分享配置文件给他人
- 定期检查文件权限（应该是 `600` 或 `644`）

## 故障排除

如果仍然遇到 "COS credentials not found" 错误：

1. 检查配置文件是否存在：
   ```bash
   ls -la ~/Library/Application\ Support/Nebula\ Star-System/cos-config.json
   ```

2. 检查文件内容是否正确：
   ```bash
   cat ~/Library/Application\ Support/Nebula\ Star-System/cos-config.json
   ```

3. 检查文件格式（必须是有效的 JSON）：
   ```bash
   python3 -m json.tool ~/Library/Application\ Support/Nebula\ Star-System/cos-config.json
   ```

4. 查看应用日志以获取更多信息（在应用的控制台或日志文件中）

