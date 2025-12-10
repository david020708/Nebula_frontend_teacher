## Windows 打包指南（Nebula Star-System）

本指南说明如何在 **Windows 电脑** 上为本项目生成可分发的 Windows 安装包（`.exe` 安装器），基于现有的 `electron-builder` 配置。

---

## 1. 先在项目中准备好 Windows 打包配置

> 这一步你可以在 macOS 或 Windows 上完成，只要能编辑仓库即可。

1. 打开项目根目录下的 `package.json`。
2. 确认已有的 `build` 配置（用于 mac 打包），在其中 **增加 Windows 相关配置**：

   - 在 `build` 内、与 `mac` / `dmg` 平级，添加：

   ```json
   "win": {
     "target": [
       {
         "target": "nsis",
         "arch": [
           "x64"
         ]
       }
     ],
     "icon": "build/icon.ico"
   },
   "nsis": {
     "oneClick": true,
     "perMachine": false,
     "allowElevation": true,
     "allowToChangeInstallationDirectory": false
   }
   ```

   说明：

   - `win.target.nsis`：使用 NSIS 生成标准 Windows 安装器（推荐）。  
   - `arch: ["x64"]`：只生成 64 位安装包（主流 Windows 都支持）。  
   - `icon`：指向 Windows 的 `.ico` 图标文件。

3. 在 `scripts` 中添加一个专门用于 Windows 打包的脚本（避免干扰现有 mac 打包流程）：

   ```json
   "scripts": {
     ...
     "dist:win": "electron-builder --win --x64 --publish=never"
   }
   ```

4. 准备 Windows 图标文件：

   - 在 `build/` 目录下放置一个 `icon.ico` 文件：
     - 可以从现有的 PNG / ICNS 图标使用在线工具转换为 `.ico`；
     - 确保路径为：`build/icon.ico`，与上面 `win.icon` 保持一致。

> 注意：目前 `package.json` 中的 `prebuild` 会执行 `bash ./create_standalone_bundle.sh`。  
> 该脚本在 Windows 默认环境下可能无法运行。因此 **在 Windows 上请只使用 `npm run dist:win` 来打包**，不要用 `npm run build`。

---

## 2. 在 Windows 上准备环境

在要打包的 Windows 电脑上，按顺序完成以下步骤。

### 2.1 安装 Node.js（必需）

1. 打开浏览器访问 Node.js 官网，下载 LTS 版本的 Windows 安装包（`.msi`）。
2. 双击安装包，默认选项一路下一步：
   - 勾选 “Add to PATH” 或类似选项，确保 Node.js 加入系统环境变量。
3. 安装完成后，打开 **命令提示符 (cmd)** 或 **PowerShell**，执行：

   ```bash
   node -v
   npm -v
   ```

   能看到版本号说明安装成功。

### 2.2 （推荐）安装 Git

如果你在 Windows 上使用 Git 来同步代码：

1. 安装 Git for Windows（默认选项即可）。  
2. 安装后，可以在 “Git Bash” 或 `cmd` 里使用 `git clone` 拉取项目。

也可以不安装 Git，使用 U 盘 / 网盘把整个项目文件夹从 mac 拷贝到 Windows。

---

## 3. 将项目拷贝到 Windows

有两种方式：

### 3.1 使用 Git

1. 打开命令行：

   ```bash
   cd C:\Users\你的用户名\Documents
   git clone <你的仓库地址> nebula-star-system
   cd nebula-star-system
   ```

2. 确保 `package.json` 中已经包含第 1 步中提到的 Windows 配置。

### 3.2 使用压缩包/U 盘

1. 在 mac 上将整个项目根目录压缩为 `.zip`。  
2. 把压缩包拷贝到 Windows，解压到合适的位置，例如：

   - `C:\Users\你的用户名\Documents\nebula-working-v1.0-complete2 2`

3. 打开命令行切换到该目录：

   ```bash
   cd "C:\Users\你的用户名\Documents\nebula-working-v1.0-complete2 2"
   ```

---

## 4. 在 Windows 上安装依赖

进入项目根目录后：

```bash
npm install
```

说明：

- 该命令会安装 `dependencies` 和 `devDependencies`（包括 `electron`、`electron-builder` 等）。  
- 初次安装时可能会稍微花一些时间，请耐心等待完成。

（可选）验证开发环境能正常启动：

```bash
npm start
```

如果 Electron 窗口可以正常打开，说明基础环境没问题。

---

## 5. 生成 Windows 安装包

在项目根目录执行：

```bash
npm run dist:win
```

此命令会：

- 调用 `electron-builder`；
- 使用 `build.win` + `nsis` 配置；
- 为 64 位 Windows 生成安装器。

打包完成后：

- 在项目的 `dist/` 目录中会生成类似：
  - `Nebula Star-System Setup 1.2.3.exe`
  - 或 `Nebula Star-System-1.2.3.exe`
- 这就是可以发给 Windows 用户安装的 **分发文件**。

---

## 6. 在 Windows 上测试安装包

1. 打开资源管理器，进入项目的 `dist` 目录。
2. 找到生成的 `.exe` 安装器（如 `Nebula Star-System Setup 1.2.3.exe`）。
3. 双击运行，按提示完成安装：
   - 如果 `oneClick: true`，会一键完成安装；
   - 否则可以手动选择安装路径。
4. 安装完成后：
   - 在 “开始菜单” 或桌面找到 `Nebula Star-System` 图标；
   - 启动应用，确认可以正常打开、基本功能工作正常。

---

## 7. 常见问题与提示

### 7.1 打包命令失败（`npm run dist:win` 报错）

常见原因与解决思路：

- **缺少依赖**：确认已执行 `npm install`，并且没有明显安装错误。  
- **路径包含空格或中文**：一般 `electron-builder` 能处理，如果遇到异常，可以尝试将项目放到简单路径下，如 `C:\nebula`。  
- **`create_standalone_bundle.sh` 相关问题**：如果误用了 `npm run build` 而不是 `npm run dist:win`，可能在 Windows 上因 `bash` 不存在而失败。  
  - 解决：只在 Windows 上使用 `npm run dist:win` 来打包。

### 7.2 图标不显示或报找不到图标文件

- 确认 `build/icon.ico` 文件真实存在；
- 确认 `package.json` 中 `build.win.icon` 路径与实际一致；
- 改动后需要重新执行 `npm run dist:win`。

### 7.3 需要生成便携版（绿色版）而不是安装器

- 可以在 `win.target` 中增加 `portable` 目标，例如：

  ```json
  "target": [
    { "target": "nsis", "arch": ["x64"] },
    { "target": "portable", "arch": ["x64"] }
  ]
  ```

- 重新执行 `npm run dist:win` 即可在 `dist/` 中同时生成 `.exe` 安装器和便携版可执行文件。

---

## 8. 快速执行清单（Checklist）

你可以按下面的清单快速确认每一步是否完成：

- [ ] `package.json` 中已添加 `build.win` 和 `nsis` 配置。  
- [ ] 准备好了 `build/icon.ico`。  
- [ ] `scripts` 中有 `dist:win`：`electron-builder --win --x64 --publish=never`。  
- [ ] 在 Windows 上安装了 Node.js。  
- [ ] 项目源码已拷贝到 Windows 本地。  
- [ ] 在项目根目录执行过 `npm install`。  
- [ ] 在项目根目录成功执行 `npm run dist:win`。  
- [ ] 在 `dist/` 目录中看到生成的 `.exe` 安装包，并在 Windows 上完成安装与验证。

完成以上步骤后，你就拥有了一个 **适用于 Windows 用户的可分发安装包**。如果后续需要，我也可以帮你在这个文档基础上扩展自动化打包（CI/CD）或增加版本号管理说明。  





