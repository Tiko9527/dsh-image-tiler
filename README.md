# @dsh-external/dsh-image-tiler

DSH 高清图自动切片插件：发送前把大图切成 **≤800×800 的小图**，绕过 DeepSeek API 后端把图片统一压到 800×800 导致的细节丢失。

- 仅对 DeepSeek provider（`deepseek` / `deepseek-official`）生效。
- 自动在 `agent/pre-step` 改写用户新上传的图片消息：读原图 → sharp 切片（默认 10% 重叠）→ 保存为 DSH 附件 → 替换为多张图片块。
- 已 ≤800px 的图片、GIF 原样透传。
- 插件设置 → “高清图切片”卡片，可开关、调切片边长和重叠率。

## 构建与注入

```bash
DSH_CHECKOUT=<deepseek-harness-checkout> bash scripts/build.sh
npm run build:client
# 注入器环境内：dev_inject_plugin <本目录>
```

## 配置

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关 |
| `tileSize` | `800` | 切片边长（px），64~2000 |
| `overlap` | `0.1` | 相邻切片重叠比例，0~0.5 |

配置写入 DSH 设置文件（namespace `image-tiler`），设置页通过 `/image-tiler/api/config` 读写，仅允许本机回环访问。

## 已知边界

- 只处理用户新上传/新消息里的图片；`read_image` 工具结果里的图片暂不处理。
- 若切片过程中出错，会保留原图并记录警告，不阻断对话。
