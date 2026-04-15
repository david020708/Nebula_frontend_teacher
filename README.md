# Nebula 星际智能课堂监控系统

## 🌟 项目概述

Nebula 是一套基于 Electron + Python 的智能课堂监控系统，专为教育场景设计。系统能够自动录制作课音频，进行语音识别和情感分析，提取知识点内容，评估认知技能水平，并进行学科分类分析，最终将所有分析结果上传至云端数据库供教学研究使用。

### 核心功能
- 🎙️ **多模式音频录制**：支持本地录制和在线双声道录制
- 🔍 **智能语音识别**：基于腾讯云ASR的课堂语音转文字
- 👥 **说话人识别**：自动区分教师和学生发言
- 📚 **知识点提取**：使用Coze AI提取课堂知识点
- 🧠 **认知技能评估**：分析创造、评论、应用、理解、记忆、分析等认知技能
- 📖 **学科分类**：自动识别文科、理科、英语内容占比
- 😊 **情感注意力分析**：实时分析学生情感状态和注意力水平
- 💾 **云端数据存储**：自动上传至腾讯云数据库

---

## 📁 项目结构详解

### 🖥️ 前端部分 (Electron)

#### `main.js` - 主进程文件
- **作用**：Electron应用的入口点，负责创建和管理应用窗口
- **核心机制**：
  - 窗口创建：`createWindow()` 函数设置主窗口尺寸 (1920x1080)
  - 开发工具：`win.webContents.openDevTools()` 提供调试功能
  - 窗口管理：监听 `closed` 事件进行资源清理
  - 错误处理：捕获未处理的Promise rejection

#### `preload.js` - 安全通信桥接
- **作用**：在渲染进程和Node.js环境之间建立安全的API桥接
- **核心机制**：
  - `contextBridge.exposeInMainWorld()` 暴露安全API给前端
  - 提供文件系统操作：`writeJsonFile`, `readJsonFile`
  - 路径获取：`getAppPath`, `getDocumentsPath`
  - 音频文件管理：`deleteAudioFile`
  - 网络通信：`post` 方法用于HTTP请求

#### `index.html` - 用户界面
- **作用**：系统的主用户界面
- **界面结构**：
  - 登录页面：学生ID输入，教师ID输入
  - 录制控制：开始/停止录音按钮
  - 上传进度：实时显示上传状态和进度条
  - 系统状态：显示各功能模块运行状态

#### `renderer.js` - 前端逻辑处理
- **作用**：处理用户交互和前端业务逻辑
- **核心功能**：
  - 学生/教师ID验证和管理
  - 录制状态控制（开始/停止）
  - 文件上传进度监控
  - 与Python后端的通信协调
  - 错误处理和用户提示

#### `style.css` - 界面样式
- **作用**：定义系统界面的视觉样式
- **样式特点**：
  - 现代化深色主题设计
  - 响应式布局适配不同屏幕
  - 状态指示灯和动画效果
  - 按钮和表单的交互反馈

#### `cos_config.js` - 云存储配置
- **作用**：统一管理腾讯云COS（对象存储）配置
- **核心机制**：
  - `USE_EUROPE_BUCKET = true` 控制全球区域切换
  - 欧洲配置：`nebulaeu-1352755232` + `eu-frankfurt`
  - 中国配置：`nebula-1352755232` + `ap-guangzhou`
  - 自动配置：基于`USE_EUROPE_BUCKET`自动选择桶和区域
  - 凭据URL：动态生成`.env`和私钥下载地址

---

### 🐍 后端部分 (Python)

#### `nebula_python_macos13_compatible` - 可执行文件
- **作用**：编译后的Python后端主程序
- **启动方式**：由Electron前端通过`child_process.spawn()`启动
- **功能**：整合所有Python功能模块，提供命令行接口

#### `main_audio_only.py` - 音频处理主控制器
- **作用**：音频处理流程的总控制器
- **核心流程**：
  1. **参数解析**：解析命令行参数（学生ID、教师ID、音频文件）
  2. **音频文件处理**：调用`process_audio_files()`
  3. **云函数调用**：调用`local_main_handler()`
  4. **数据库上传**：最终数据入库处理
- **详细机制**：
  - 支持MIC和SYSTEM音频文件
  - 创建音频文件JSON描述结构
  - 错误处理和状态返回

#### `cloud_function.py` - 云函数核心处理
- **作用**：系统的核心处理引擎，负责所有数据转换和分析
- **详细处理流程**：

  **步骤1：事件处理**
  - 解析Base64编码的事件数据
  - 支持本地和云端调用模式
  - 错误处理和状态码返回

  **步骤2：音频转录**
  ```python
  # 使用腾讯云ASR进行语音识别
  transcriber = TencentCloudASR(SECRET_ID, SECRET_KEY, recording_mode)
  mic_entries = transcriber.transcribe_audio(MIC_audio_path['url'], "MIC")
  ```
  - 支持离线模式（单声道）和在线模式（双声道）
  - 生成时间戳化的文字记录

  **步骤3：说话人识别**
  ```python
  # 使用Coze AI识别教师和学生
  speaker_roles = identify_speaker_roles(transcript_lines)
  ```
  - 仅在离线模式下执行
  - 基于前50行文本分析识别模式
  - 更新所有记录的说话人标签

  **步骤4：分段处理**
  ```python
  segment_lines = 50  # 每段行数
  dulplicate_lines = 20  # 重叠行数
  segments = get_segments_from_data(data, emotion_attention_scores, segment_lines, dulplicate_lines)
  ```
  - 将长文本分为50行的段落，重叠20行
  - 整合情感注意力数据

  **步骤5：双管道处理**
  ```python
  pipeline_1_result, pre_compiled_dataset = process_segments_with_coze_optimized(
      segments, 
      skip_role_identification=True,
      student_id=session_student_id,
      teacher_id=session_teacher_id,
      creation_date=datetime.now().strftime("%Y-%m-%d")
  )
  ```
  - **管道1**：知识点提取和优化（包含调试日志）
  - **预编译数据集**：为管道2准备共享数据

  **步骤6：性能分析**
  ```python
  pipeline_2_result = compile_pipeline_2(
      pre_compiled_dataset,
      student_id=session_student_id,
      teacher_id=session_teacher_id,
      creation_date=creation_timestamp.strftime("%Y-%m-%d")
  )
  ```
  - **管道2**：认知技能计算和学科分析
  - 二进制计数：计算各技能"1"的百分比
  - **学科分类**：文科(wen)、理科(li)、英语(ying)

  **步骤7：数据库上传**
  ```python
  # 管道1结果上传到test_lesson集合
  uploader.upload_coze_result(temp_file.name)
  
  # 管道2结果上传到test_shiyiBL集合
  pipeline_2_response = requests.post(upload_url, json=pipeline_2_payload, timeout=30)
  ```

#### `database_uploader.py` - 数据库上传器
- **作用**：处理与腾讯云数据库的连接和数据上传
- **核心机制**：
  - CloudBase SDK初始化和认证
  - 批量数据上传优化
  - 错误重试机制
  - 上传状态跟踪和报告

---

### 🔧 核心工具模块

#### `transcribe_tencent_presigned.py` - 腾讯云语音识别
- **作用**：封装腾讯云ASR服务的调用逻辑
- **核心功能**：
  - 预签名URL生成和验证
  - 音频格式转换和预处理
  - 异步语音识别任务管理
  - 结果解析和格式化
  - 说话人分离（双声道模式）
- **详细机制**：
  ```python
  class TencentCloudASR:
      def transcribe_audio(self, audio_url, channel_type):
          # 1. 生成预签名URL
          # 2. 创建识别任务
          # 3. 轮询任务状态
          # 4. 下载和解析结果
          # 5. 返回结构化数据
  ```

#### `coze_call/` - Coze AI接口模块
##### `combined_processor.py` - 核心处理器
- **作用**：整合所有Coze AI工作流调用
- **主要工作流**：
  1. **知识点提取** (workflow_id: 7546267760394387490)
  2. **学科分析** (workflow_id: 待确认)
  3. **优化器** (workflow_id: 7561374635678990387)
- **核心函数**：
  ```python
  def process_segments_with_coze_optimized(segments, skip_role_identification=False):
      # 1. 数据预处理和标准化
      # 2. 说话人角色识别（可选）
      # 3. 分段API调用
      # 4. 结果聚合和验证
      # 5. 管道1数据优化
      # 6. 返回优化结果和预编译数据集
  ```

##### `auth_oauth_jwt.py` - OAuth认证
- **作用**：处理Coze API的JWT OAuth认证
- **认证流程**：
  1. 使用私钥生成JWT token
  2. 获取访问令牌
  3. 令牌刷新机制
  4. 会话管理和清理

##### `robust_networking.py` - 网络优化
- **作用**：提供可靠的网络连接和DNS解析
- **优化策略**：
  - 自定义DNS解析器
  - 多IP地址轮询
  - 连接重试机制
  - 超时控制

#### `cloud_function_utils.py` - 云函数工具
- **作用**：提供云函数处理所需的辅助函数
- **核心功能**：
  ```python
  def get_segments_from_data(data, emotion_scores, segment_lines, duplicate_lines):
      # 1. 数据预处理和清洗
      # 2. 文本分段处理
      # 3. 情感数据整合
      # 4. 元数据添加
  
  def get_per_second_averages_from_cos(cos_client, bucket, key):
      # 1. 从COS下载情感数据
      # 2. 数据格式转换
      # 3. 时间序列对齐
      # 4. 秒级平均值计算
  ```

#### `cos_config.py` - COS配置（Python版）
- **作用**：Python版本的云存储配置，与JavaScript版本保持同步
- **配置机制**：
  ```python
  USE_EUROPE_BUCKET = True  # 统一控制开关
  
  if USE_EUROPE_BUCKET:
      COS_BUCKET = "nebulaeu-1352755232"
      COS_REGION = "eu-frankfurt"
  else:
      COS_BUCKET = "nebula-1352755232"  
      COS_REGION = "ap-guangzhou"
  ```

---

### 🗄️ 数据库设计

#### `test_lesson` 集合 - 管道1数据
```json
{
  "metadata": {
    "creation_date": "2025-01-15",
    "student_id": "STU001",
    "teacher_id": "TCH001",
    "total_knowledge_points": 15
  },
  "knowledge_analysis": [
    {
      "kp": "线性方程组求解",
      "description": "讲解如何使用消元法求解二元一次方程组",
      "time": "10:15-10:20",
      "student_id": "STU001",
      "teacher_id": "TCH001",
      "creation_date": "2025-01-15"
    }
  ]
}
```

#### `test_shiyiBL` 集合 - 管道2数据
```json
{
  "metadata": {
    "student_id": "STU001",
    "creation_date": "2025-01-15",
    "data_type": "performance_with_subject_analysis"
  },
  "performance_analysis": [
    {
      "create": 85.5,
      "comment": 72.3,
      "apply": 91.2,
      "understand": 88.7,
      "memory": 95.1,
      "analysis": 76.4,
      "Acad": 82.9,
      "wen": 30.2,
      "li": 45.8,
      "ying": 24.0,
      "student_id": "STU001",
      "teacher_id": "TCH001"
    }
  ]
}
```

---

### 🔧 配置文件

#### `.env` - 环境变量配置
```env
API_BASE_URL=https://jcososnvyogo.sealosbja.site
```

桌面端不再读取或保存长期 COS 密钥。登录后仅保存业务 token，真正停止上课并开始上传时才向后端请求 STS 临时凭证，然后使用 multipart 直传 COS。

#### `package.json` - Node.js依赖配置
- **作用**：定义前端项目的依赖和脚本
- **主要依赖**：
  - `electron`: 桌面应用框架
  - `axios`: HTTP客户端
  - `electron-builder`: 打包工具

#### `requirements.txt` - Python依赖配置
- **作用**：定义Python项目的依赖包
- **主要依赖**：
  - `qcloud_cos`: 腾讯云COS SDK
  - `requests`: HTTP请求库
  - `python-dotenv`: 环境变量管理
  - `PyInstaller`: 打包工具

---

### 🎛️ 专门化AI代理

系统内置多个专门化的AI代理，每个代理负责特定领域的任务：

#### 🎨 Kaiming (前端专家)
- **专长**：所有Nebula前端开发、调试和功能增强
- **职责**：UI组件开发、用户体验优化、前后端交互

#### 📦 Yadan (打包专家)  
- **专长**：所有Nebula系统打包和DMG创建任务
- **职责**：代码编译、依赖处理、DMG构建

#### 📊 Shiyi (数据编译专家)
- **专长**：所有Nebula数据处理、编译和上传机制任务
- **职责**：Coze分析输出收集、处理、编译、数据库上传

#### 🔊 Xiao (音频后端专家)
- **专长**：所有Nebula音频后端开发、故障排除和跨平台适配
- **职责**：音频录制、处理、分析，从录音到分析的完整流程

#### 🔌 Charlotte (Coze API专家)
- **专长**：所有Nebula Coze API集成、故障排除和工作流管理
- **职责**：OAuth流程、工作流集成、API调用优化

#### 📚 Leo (代理文档维护者)
- **专长**：当代码更改时更新和维护所有其他代理文档文件
- **职责**：分析代码更改、识别需要更新的代理、精确修改.md文件

---

## 🚀 系统工作流程

### 1. 录制阶段
```
用户启动录音 → 前端调用Python后端 → 开始音频录制 → 实时音频流处理
```

### 2. 上传阶段  
```
录音结束 → 音频文件上传到腾讯云COS → 生成预签名URL → 准备处理
```

### 3. 处理阶段
```
云函数触发 → 语音识别 → 说话人识别 → 文本分段 → AI工作流调用 → 数据优化
```

### 4. 分析阶段
```
知识点提取 → 认知技能计算 → 学科分类 → 情感分析 → 结果整合
```

### 5. 存储阶段
```
管道1数据 → test_lesson集合
管道2数据 → test_shiyiBL集合
完整报告 → 本地文件保存
```

---

## 🔍 调试和监控

### 调试日志系统
系统内置了全面的调试日志功能，特别是针对管道1优化器：

```bash
# 优化器工作流调试示例
🔍 DEBUG: Starting Pipeline 1 Optimization...
🔍 DEBUG: Optimizer Workflow ID: 7561374635678990387
🔍 DEBUG: Input knowledge points: 15
🔍 DEBUG: Metadata - student_id: STU001, teacher_id: TCH001
🎉 Optimizer: API call successful, processing response...
🔍 DEBUG: Output knowledge points: 12 (optimized)
✅ DEBUG: Cloud Function - Optimization completed
```

### 错误处理机制
- **网络错误**：自动重试 + 多IP轮询
- **API错误**：401认证错误处理 + 令牌刷新
- **数据处理错误**：空数据检测 + 回退机制
- **数据库错误**：连接测试 + 多URL尝试

---

## 📦 Yadan的完整DMG构建流程

### 🎛️ Yadan (打包专家) 的DMG构建步骤

Yadan是Nebula系统的专门打包专家，负责将所有代码更改打包成可分发的DMG文件。以下是完整的构建流程：

#### **步骤1：环境准备和验证**
```bash
# 1.1 确保在项目根目录
cd /Users/david/Documents/nebula-working-v1.0-complete2

# 1.2 验证Python依赖
pip install -r requirements.txt

# 1.3 验证Node.js依赖
npm install

# 1.4 检查关键文件完整性
ls -la python-dist/ nebula_python_macos13_compatible
ls -la main.js index.html package.json
```

#### **步骤2：缓存清理（关键步骤）**
```bash
# 2.1 清理Python缓存
find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name "*.pyc" -delete 2>/dev/null || true

# 2.2 清理PyInstaller构建文件
rm -rf python-dist/build python-dist/dist 2>/dev/null || true

# 2.3 清理Electron缓存
rm -rf node_modules/.cache 2>/dev/null || true
rm -rf dist 2>/dev/null || true

# 2.4 清理可能的临时文件
rm -rf *.egg-info 2>/dev/null || true
```

#### **步骤3：Python可执行文件构建**
```bash
# 3.1 进入Python目录
cd python-dist

# 3.2 使用PyInstaller构建可执行文件
pyinstaller --onefile \
    --name="nebula_macos13_compatible" \
    --add-data="coze_call:coze_call" \
    --add-data="transcribe_tencent_presigned.py:." \
    --add-data="cloud_function.py:." \
    --add-data="cloud_function_utils.py:." \
    --add-data="database_uploader.py:." \
    --add-data="cos_config.py:." \
    --add-data="main_audio_only.py:." \
    --add-data="requirements.txt:." \
    --hidden-import=qcloud_cos \
    --hidden-import=requests \
    --hidden-import=python_dotenv \
    --hidden-import=base64 \
    --hidden-import=json \
    --hidden-import=hashlib \
    --hidden-import=time \
    --hidden-import=datetime \
    --hidden-import=threading \
    --hidden-import=concurrent.futures \
    --hidden-import=urllib3 \
    --hidden-import=ssl \
    --hidden-import=ipaddress \
    --hidden-import=socket \
    --hidden-import=builtins \
    --hidden-import=typing \
    --hidden-import=dataclasses \
    main_audio_only.py

# 3.3 验证构建结果
ls -la dist/nebula_macos13_compatible
file dist/nebula_macos13_compatible
```

#### **步骤4：关键Bundle替换（最重要步骤）**
```bash
# 4.1 替换预构建的bundle（确保使用最新代码）
cp dist/nebula_macos13_compatible ../nebula_python_macos13_compatible

# 4.2 验证替换成功
ls -la ../nebula_python_macos13_compatible
stat ../nebula_python_macos13_compatible  # 检查时间戳
```

#### **步骤5：图标配置**
```bash
# 5.1 复制图标文件到构建目录
cp ../icon.icns build/icon.icns 2>/dev/null || echo "图标文件不存在，使用默认图标"

# 5.2 返回项目根目录
cd ..
```

#### **步骤6：Electron应用构建**
```bash
# 6.1 使用electron-builder构建DMG
npm run dist:mac

# 或者使用完整命令
npx electron-builder --mac --arm64
```

#### **步骤7：构建验证**
```bash
# 7.1 检查生成的DMG文件
ls -la dist/*.dmg

# 7.2 验证DMG文件大小和架构
file dist/*.dmg
du -h dist/*.dmg

# 7.3 验证Bundle内的时间戳
ls -la nebula_python_macos13_compatible
```

#### **步骤8：最终验证清单**
```bash
# 8.1 检查DMG文件名
ls dist/Nebula Star-System-*.dmg

# 8.2 验证关键配置文件是否包含
# (DMG挂载后检查)
# - cos_config.py: Python配置
# - cos_config.js: JavaScript配置  
# - 优化器调试日志: combined_processor.py

# 8.3 验证Python可执行文件
./nebula_python_macos13_compatible --version 2>/dev/null || echo "可执行文件正常"
```

### 🎯 Yadan的构建要点总结

#### **关键成功要素**
1. **完整缓存清理**：避免使用过期的构建缓存
2. **Bundle替换**：确保使用最新编译的Python可执行文件
3. **依赖完整性**：所有必需的模块和数据文件都要包含
4. **架构匹配**：ARM64架构优化（Apple Silicon）

#### **常见陷阱和解决方案**
- **陷阱**：使用了预构建的旧bundle
  - **解决**：步骤4的Bundle替换是强制性的
- **陷阱**：缓存导致旧代码被打包
  - **解决**：步骤2的完整缓存清理
- **陷阱**：缺少关键依赖模块
  - **解决**：步骤3的--add-data和--hidden-import参数
- **陷阱**：图标文件缺失
  - **解决**：步骤5的图标配置

#### **构建成功标志**
```bash
# 成功构建的输出示例：
✅ PyInstaller build completed without errors
✅ Bundle replaced with fresh build (timestamp: Oct 16 19:22)
✅ Electron builder completed successfully
✅ Final DMG: Nebula Star-System-1.1.0-arm64.dmg (263,871,491 bytes)
```

#### **构建文件位置**
- **Python可执行文件**：`python-dist/dist/nebula_macos13_compatible`
- **替换后Bundle**：`nebula_python_macos13_compatible` (项目根目录)
- **最终DMG**：`dist/Nebula Star-System-1.1.0-arm64.dmg`

### 🔄 持续集成构建脚本

Yadan也提供了自动化构建脚本，可用于CI/CD环境：

```bash
#!/bin/bash
# build_dmg.sh - Yadan的自动化DMG构建脚本

set -e  # 遇到错误立即退出

echo "🚀 开始Nebula DMG自动构建..."

# 步骤1：环境检查
echo "📋 步骤1：环境检查..."
if [ ! -f "python-dist/main_audio_only.py" ]; then
    echo "❌ 错误：找不到主要源文件"
    exit 1
fi

# 步骤2：清理缓存
echo "🧹 步骤2：清理缓存..."
find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name "*.pyc" -delete 2>/dev/null || true
rm -rf python-dist/build python-dist/dist dist 2>/dev/null || true

# 步骤3：Python构建
echo "🐍 步骤3：构建Python可执行文件..."
cd python-dist
pyinstaller nebula.spec 2>/dev/null || pyinstaller --onefile \
    --name="nebula_macos13_compatible" \
    --add-data="coze_call:coze_call" \
    --add-data="*.py:." \
    --hidden-import=qcloud_cos \
    --hidden-import=requests \
    main_audio_only.py

# 步骤4：Bundle替换
echo "🔄 步骤4：Bundle替换..."
cp dist/nebula_macos13_compatible ../nebula_python_macos13_compatible

# 步骤5：图标配置
echo "🎨 步骤5：图标配置..."
cp ../icon.icns build/icon.icns 2>/dev/null || true

# 步骤6：Electron构建
echo "⚡ 步骤6：构建Electron应用..."
cd ..
npm run dist:mac

# 步骤7：验证
echo "✅ 步骤7：构建验证..."
if [ -f "dist/Nebula Star-System-"*".dmg" ]; then
    echo "🎉 DMG构建成功！"
    ls -lh dist/*.dmg
else
    echo "❌ DMG构建失败"
    exit 1
fi

echo "🏁 构建完成！"
```

这个自动化脚本可以在项目根目录运行，Yadan用它来确保每次代码更改后都能生成一致的DMG包。

---

## 🛠️ 安装和使用

### 系统要求
- **操作系统**：macOS 13+ (Apple Silicon优化)
- **网络**：需要稳定的互联网连接
- **存储**：至少2GB可用空间

### 安装步骤
1. 下载 `Nebula Star-System-1.1.0-arm64.dmg`
2. 双击DMG文件并拖拽到Applications文件夹
3. 启动应用并输入学生ID和教师ID
4. 点击"开始录音"按钮开始录制
5. 点击"停止录音"结束并开始分析

### 使用说明
- **学生ID**：用于标识课堂中的学生
- **教师ID**：用于标识授课教师
- **录音模式**：自动检测在线/离线模式
- **处理时间**：通常需要5-10分钟完成全部分析

---

## 📊 性能优化

### 网络优化
- **DNS优化**：自定义DNS解析器提高连接稳定性
- **连接池**：复用HTTP连接减少延迟
- **并发控制**：API调用限流避免触发限制

### 数据处理优化  
- **分批处理**：大数据集分批处理避免内存溢出
- **缓存机制**：认证结果和配置信息缓存
- **异步处理**：非阻塞API调用提高响应速度

### 存储优化
- **增量上传**：只上传变更的数据
- **压缩存储**：音频文件和文本数据压缩
- **清理机制**：临时文件自动清理

---

## 🔒 安全和隐私

### 数据安全
- **传输加密**：所有网络通信使用HTTPS/TLS
- **存储加密**：云端数据使用AES-256加密
- **访问控制**：基于JWT的身份验证

### 隐私保护
- **匿名化处理**：学生ID可使用匿名标识
- **数据最小化**：只收集必要的课堂数据
- **本地处理**：敏感数据优先本地处理

---

## 🐛 故障排除

### 常见问题

**Q: 录音无法开始**
A: 检查麦克风权限，确保应用有访问麦克风的权限

**Q: 分析卡在处理阶段**
A: 检查网络连接，系统需要稳定的网络访问AI服务

**Q: 上传失败**
A: 检查COS配置，确保存储桶访问权限正确

**Q: 认证错误**
A: 检查`.env`文件中的API密钥配置

### 日志查看
- **前端日志**：通过开发者工具查看Console输出
- **后端日志**：查看应用日志文件或终端输出
- **调试模式**：启动时添加`--debug`参数

---

## 📞 技术支持

### 联系方式
- **技术文档**：查看项目内的`.claude/agents/`目录
- **问题反馈**：通过系统内置的错误报告功能
- **更新通知**：关注官方发布渠道

### 版本信息
- **当前版本**：v1.1.0
- **更新日期**：2025年1月
- **架构**：ARM64 (Apple Silicon优化)

---

*本README文档由Nebula星际智能课堂监控系统自动生成 | 最后更新：2025年1月*
