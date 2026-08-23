# Contributing to dsh-image-tiler

感谢你愿意贡献！

## 开发环境

这个插件依赖 DeepSeek Harness（DSH）源码 checkout 来构建。请先准备 DSH checkout：

```bash
DSH_CHECKOUT=<deepseek-harness-checkout> npm install
npm run build
```

## 提交前

请确保通过：

- `npm run typecheck`
- `npm test`

由于公开 CI 不执行完整构建，你本地仍需额外运行：

- `npm run build`

建议提交信息使用简洁的英文或中文，并说明改动动机。

## 代码规范

- TypeScript 严格模式已开启。
- 图片处理逻辑放在 `src/tiler.ts`，尽量保持为纯函数，便于测试。
- 对外 API 仅允许本机回环访问。
- 不要在日志中打印用户图片内容或敏感信息。

## 测试

当前测试覆盖 `src/tiler.ts` 的切片逻辑：

- 切片数量估算
- 重叠率边界
- 小图直通
- 生成切片尺寸限制

## 文档

重大功能变更请同步更新：

- `README.md`
- `README.en.md`
- `CHANGELOG.md`
- 必要时的 `SECURITY.md`

## AI 参与声明

这是一个高度 AI 性质的项目：由 TIKO 发起，DeepSeek 大量参与设计、编码、测试和文档整理。**本插件仅由 DeepSeek 参与，没有其他 AI 参与；连项目提交也是由 DeepSeek 操作的。** 贡献时请保留该声明与原作者署名。
