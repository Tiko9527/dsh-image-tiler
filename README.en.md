# @dsh-external/dsh-image-tiler

> English | [简体中文](README.md)

A DSH high-resolution image tiler plugin: before sending an image, it slices large images into smaller tiles of **≤800×800** to avoid detail loss caused by the DeepSeek API backend downscaling everything to 800×800.

## Features

- Applies only to DeepSeek providers (`deepseek` / `deepseek-official`).
- Hooks into `agent/pre-step`, reads newly uploaded images, slices them with sharp (default 10% overlap), saves them as DSH attachments, and replaces the original image blocks with tiles.
- Images already ≤800px and GIFs are passed through unchanged.
- Adds a "高清图切片" settings card where you can enable/disable the plugin, set tile size, and overlap ratio.

## Build & inject

> ⚠️ The build script requires a local DeepSeek Harness (DSH) source checkout. Public users should prepare a DSH checkout and point `DSH_CHECKOUT` to it.

```bash
DSH_CHECKOUT=<deepseek-harness-checkout> npm install
npm run build
dev_inject_plugin <this-directory>
```

If `DSH_CHECKOUT` is not set, the build script probes common paths such as:

```text
~/Downloads/deepseek-harness-master
~/dsh-harness
~/dsh
~/.dsh/dsh-harness
```

## Configuration

| Field | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Master switch |
| `tileSize` | `800` | Tile edge length in px (64–2000) |
| `overlap` | `0.1` | Overlap ratio between adjacent tiles (0–0.5) |

## Known limitations

- Only images in newly entered user messages are processed; images returned by `read_image` are not handled yet.
- If tiling fails, the original image is kept and a warning is logged; the conversation is not blocked.
- Public builds require a DSH checkout; GitHub Actions performs a lightweight typecheck + unit tests only, not a full build.

## Related documents

- [CHANGELOG](CHANGELOG.md)
- [SECURITY](SECURITY.md)
- [CONTRIBUTING](CONTRIBUTING.md)
- [CODE OF CONDUCT](CODE_OF_CONDUCT.md)

## License

[BSD-3-Clause](LICENSE)

You are free to modify, redistribute, and use this project commercially, as long as you retain the original project attribution and this notice. There is no non-commercial restriction.

## AI participation / AI-native status

This project is **highly AI-native**:

- Initiated by **TIKO**.
- Design, coding, testing, and documentation were heavily assisted by **DeepSeek**.
- **Only DeepSeek participated in this plugin; no other AI was involved.**
- **Even the project commits were performed by DeepSeek.**

If you modify or redistribute this project, please retain:

- The original project name `dsh-image-tiler`
- The original author attribution **TIKO**
- This AI participation notice
- The project license and copyright notice
