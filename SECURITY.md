# Security Policy

## 适用范围

本插件面向本地 DeepSeek Harness（DSH）Web 环境使用，主要在 `agent/pre-step` 处理用户上传的大图，并提供一个本机回环配置文件 API。

请勿将本插件的配置 API 暴露到公网。

## 安全设计

- 配置 API `/image-tiler/api/config` 仅允许本机回环来源访问。
- 请求体有 64KB 大小限制。
- 切片失败时保留原图并记录警告，不阻断对话。
- 生成的切片保存为 DSH 附件，不直接写入任意路径。

## 报告漏洞

请通过 GitHub Issues 报告问题：

<https://github.com/Tiko9527/dsh-image-tiler/issues>

报告时请包含：

- DSH 版本
- 插件版本
- Node.js 版本
- 复现步骤
- 影响范围

请不要在 Issue 中上传：

- 会话日志
- 原始大图/私人图片
- API Key
- 凭据或令牌
