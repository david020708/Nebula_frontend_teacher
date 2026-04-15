# Nebula — Mobile App Migration Guide

本文件面向开发者，描述如何将当前项目（桌面/浏览器实现）完整迁移为 iOS / Android 手机 App，包含：
- 功能清单（逐条列出需复刻的功能）
- UI 设计风格与移动端交互建议
- 所有后端 API、请求细节与凭证机制（含示例）
- 在手机 APP 上上传 COS 与 调用 API 的可行性与安全建议
- 最小可行实现（MVP）与实施步骤

> 参考项目文件（便于对照实现）：`app/pages/login.html`、`app/scripts/login.js`、`app/pages/dashboard.html`、`app/scripts/dashboard.js`、`app/http/request.js`、`app/api/login/index.js`、`app/utils/audioRecorder.js`、`app/utils/config_manager.js`、`app/utils/cos_config.js`、`API_frontend.md`

## 1. 功能清单（完整）
- 用户认证
  - 登录（用户名 + 密码），调用 `POST /nodejs/api/auth/login`（或生产环境 `https://jcososnvyogo.sealosbja.site/nodejs/api/auth/login`）
  - 登录成功：保存会话（`nebulaSession` 与 `authToken`），跳转到仪表盘；若返回 COS 凭证则保存至本地凭证存储（优先使用安全存储）
  - 会话时效与校验：前端现有实现对 `nebulaSession.loginTime` 做 24 小时过期校验
- 仪表盘（Dashboard）
  - 模式选择：普通/定时（定时选项：5/10/15/30/45/60/自定义分钟）
  - 位置选择（Region）：`cn` / `eu` / `na`（决定使用的 COS bucket/region）
  - 学生 ID 输入与历史管理：可选择历史 ID、手动添加、编辑显示名、清空历史（保留最近 20 条）
  - 开始/停止上课：请求麦克风权限 → 开始录音 → 向后台发起 start → 停止后上传音频 → 触发分析请求
  - 定时模式自动停止并触发 stop 流程
  - 处理/上传覆盖层（Processing overlay）：显示上传/转录/分析步骤进度
- 录音与上传
  - 录音格式（当前实现）：`audio/webm;codecs=opus`，采样率 44100，音频速率 128kbps，MediaRecorder 每 1s 收集 chunk
  - 上传：桌面实现使用 IPC 将 base64 发送给主进程并由主进程调用 COS，上报返回 `url`
  - 触发分析：`POST /api/transcribe-and-analyze`（payload 含 `teacher_id`、`student_id`、`MIC.url`）
- 辅助
  - 学生姓名查询（公开接口）：`GET /api/student/{student_id}/name`（无认证）
  - 本地缓存：`localStorage`（`nebulaSession`, `authToken`, `nebulaStudentHistory`）
  - 通知系统、UI 动画与 UX 宽容的错误降级（404/500 处理）

## 2. UI 设计风格与移动适配建议
- 总体风格
  - 扁平化、简洁、卡片式布局；标题加粗（600+），正文常规（400）
  - 线性 SVG 图标、圆角按钮、渐变通知背景与阴影
- 移动端布局建议
  - 登录页：垂直居中卡片，输入控件与按钮大尺寸（最小触控面积 44–48px 高）
  - 仪表盘：关键控件置底（拇指可达）或纵向堆叠（mode → duration → location → studentId → controls → 状态）
  - Processing overlay：半透明背景 + 居中卡片；显示步骤与 spinner
- 交互与无障碍
  - 权限流（麦克风）需友好引导（权限被拒时提供去设置入口）
  - 长按用于删除/编辑历史项代替桌面右键/hover/快捷键
- 动效
  - 轻量浮动（translateY ±3px）、按钮 loading、录音指示器脉冲

## 3. API 与请求细节（逐项、含示例）
注：项目默认 BASE_URL 为 `https://jcososnvyogo.sealosbja.site`（`app/http/request.js`）

- 通用 HTTP 客户端行为（桌面实现参考）
  - Axios wrapper：超时 15000ms，默认 `Content-Type: application/json`
  - Request interceptor：从本地读取 `authToken`（或 `nebulaSession.token`），若存在则加 `Authorization: Bearer <token>`
  - Response interceptor：返回 `response.data`；错误标准化为 `{ message, status, data, config }`

- 登录
  - 请求：`POST /nodejs/api/auth/login`
    - Body:
      ```json
      { "username": "teacher001", "password": "secret" }
      ```
  - 成功返回（常见字段）：
    - `success`（bool）、`message`（string）、`teacher`（object，可能含 `sessionToken`）
  - 前端行为：解析 token 存 `nebulaSession` 与 `authToken`。桌面端不再在登录阶段接收或保存长期 COS 凭证。

- 学生姓名查询（公开）
  - `GET /api/student/{student_id}/name`
  - 无需认证
  - 成功格式示例：
    ```json
    { "success": true, "student_id":"12345", "name":"张三", "message":"查询成功" }
    ```

- 触发分析（上传后）
  - `POST /api/transcribe-and-analyze`
  - 示例 body:
    ```json
    {
      "recording_mode":"offline",
      "teacher_id":"teacher001",
      "student_id":"12345",
      "MIC":{"url":"https://.../audio/167..._12345.webm"}
    }
    ```
  - 前端可采取 fire-and-forget（不需阻塞 UI）

- 获取 STS 上传凭证
  - `POST /api/get-sts-credentials`
  - 在“停止上课”之后、真正开始上传前请求
  - 返回临时 `tmpSecretId`、`tmpSecretKey`、`sessionToken`，用于 multipart 直传 COS

## 4. 在手机 APP 上上传 COS 与 调用 API：能否实现？（结论）
- 简短结论：能。移动端完全可以上传文件到腾讯 COS 并调用后端 API，但必须遵循安全与平台限制。下面列出实现方式与注意事项。

- 可行实现方式（从安全优先到直接但风险更高）
 1. 推荐 — 后端签名 / STS（优先）
    - 后端生成短期 STS token（临时的 secret）或生成 pre-signed URL（带过期时间的上传地址）。
    - 移动端使用 STS 或 pre-signed URL 直接上传到 COS（使用 SDK 或 HTTP PUT/POST）。
    - 优点：不在设备内保存长期密钥；后端可控制权限与有效期。
 2. 可选 — 使用腾讯官方移动 SDK（iOS/Android）
    - iOS/Android SDK 支持 STS 与长期密钥；若使用长期密钥，必须把凭证保存在 Keychain/Keystore 并谨慎限权。
 3. 不推荐 — 将永久云存储密钥硬编码或以明文保存在 App
    - 高风险：若泄露，攻击者能访问 bucket。仅允许在测试阶段短期使用。

- 平台与权限注意
  - 录音权限：iOS（AVAudioSession、麦克风权限说明）、Android（RECORD_AUDIO runtime permission）
  - 后台录音（若需要在锁屏或后台继续录制）：iOS 需开启 Background Audio 模式并遵守系统限制；Android 需 Foreground Service（并展示通知）
  - 网络上传：使用 HTTPS；支持断点续传或重试机制以应对网络波动

- 安全存储与敏感数据处理
  - 认证 token 与临时凭证应存放在平台安全存储：iOS Keychain / Android Keystore
  - 日志中切勿打印完整 secret；仅记录存在性或长度（可参考代码中仅打印长度）
  - 后端应对分析请求与上传回调进行鉴权与速率限制

- 上传流程示例（推荐：后端生成 signed URL）
 1. 移动端向后端请求上传签名：`POST /api/upload-sign`（带 file meta，返回 signed URL）
 2. 移动端 PUT/POST 文件到 signed URL（或使用 SDK）
 3. 上传成功后调用 `/api/transcribe-and-analyze` 并传 `MIC.url`

## 5. 最小可行产品（MVP）实现步骤（优先级）
1. 登录（保存 token 到安全存储）
2. Dashboard 基本 UI：学生 ID 输入 + 开始/停止（本地录音）
3. 录音功能：实现 iOS/Android 端录音输出（格式与后端兼容）
4. 上传实现（优先使用后端签名 URL 或 STS）
5. 调用 `/api/transcribe-and-analyze`（fire-and-forget）
6. 学生历史与姓名查询

## 6. 异常处理与用户体验建议
- 对网络失败做重试队列，上传失败时缓存到本地并在网络恢复时重试
- 权限拒绝时提供明确说明与引导到系统设置
- 录音/上传耗时给予用户可感知的进度与成功/失败反馈

## 7. 安全与合规备注（必须遵守）
- 不要在生产 App 中嵌入长期 secretKey
- 使用后端短期凭证或签名 URL
- 使用平台安全存储并在必要时过期/刷新凭证
- 在隐私策略中说明音频录制、上传与数据处理流程

## 8. 参考与映射（源码位置）
- 登录视图/逻辑：`app/pages/login.html`、`app/scripts/login.js`
- 仪表盘视图/逻辑：`app/pages/dashboard.html`、`app/scripts/dashboard.js`
- 请求封装：`app/http/request.js`（axios wrapper, token 注入）
- 登录 API 封装：`app/api/login/index.js`
- 录音工具：`app/utils/audioRecorder.js`
- COS 配置：`app/utils/cos_config.js`（`USE_EUROPE_BUCKET` 切换）
- 桌面配置管理：`app/utils/config_manager.js`（`cos-config.json` 存放与迁移）

---
若需要，我可以：
- 将该文档合并到现有 `DOCS/ADD_NA_BUCKET_AND_UI.md`，或按项目风格调整头部/元数据；
- 为 iOS（Swift/AVFoundation + Tencent COS SDK + 后端签名示例）或 Android（Kotlin/MediaRecorder + COS SDK）分别生成示例代码片段与实现步骤。
请选择要我接着生成的目标（iOS / Android / 两者 / 直接把示例加入此文档）。
