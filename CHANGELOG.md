# Changelog

## 0.1.0 - 2026-08-23

- 首个公开版本。
- 新增 DSH 高清图自动切片插件：发送前把大图切成 ≤800×800 的小图。
- 支持 DeepSeek provider 图片消息自动改写。
- 支持插件设置页：启用开关、切片边长、重叠率。
- 补齐公开发布文件：README、README.en、BSD-3-Clause LICENSE、CHANGELOG、SECURITY、CONTRIBUTING、CODE_OF_CONDUCT、CI。
- 补充 `src/tiler.ts` 单元测试。
- 修复 client 入口类型导出，移除不存在的 `./lib/types/client/index.d.ts` 类型引用。
- 标注高度 AI 性质：本插件仅由 DeepSeek 参与制作，连项目提交都是 DeepSeek 操作的。
