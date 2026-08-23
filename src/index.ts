/**
 * @dsh-external/dsh-image-tiler
 *
 * DeepSeek-only image tiler for DSH:
 * - intercepts newly entered user messages at `agent/pre-step`;
 * - reads large attached images, slices them into ≤ `tileSize` px tiles with
 *   overlap, saves each tile as a durable attachment, and rewrites the
 *   message content to carry the tiles;
 * - exposes a tiny loopback-only config API for the browser settings card.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { ContentBlock, UserMessage } from '@deepseek-ai/dsh-llm'
import type { AttachmentStore, ImageAttachmentRef, SaveImageAttachment } from '@deepseek-ai/dsh-attachment'
import type {} from '@deepseek-ai/dsh-agent'
import { installSettingsSection, settingsNamespace } from '@deepseek-ai/dsh-settings'
import type { IncomingMessage, ServerResponse } from 'node:http'
import z from '@deepseek-ai/schemastery'
import { sliceImage, type TilerConfig } from './tiler.js'

export const name = '@dsh-external/dsh-image-tiler'
export const inject = ['attachments']

export interface Config extends TilerConfig {
  enabled: boolean
}

export const Config = z.object({
  enabled: z.boolean().default(true),
  tileSize: z.number().step(1).min(64).max(2000).default(800),
  overlap: z.number().min(0).max(0.5).default(0.1),
})

const SETTINGS_NS = settingsNamespace('image-tiler')
const SETTINGS_PATH = '/image-tiler/api/config'
const DEEPSEEK_PROVIDERS = new Set(['deepseek', 'deepseek-official'])

type ImageTilerContext = Context & {
  attachments: AttachmentStore
}

function isDeepSeekProvider(provider: string | undefined): boolean {
  return typeof provider === 'string' && DEEPSEEK_PROVIDERS.has(provider)
}

function json(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body)
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) })
  res.end(payload)
}

function loopbackOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin
  if (origin === undefined) return true
  try {
    const { hostname } = new URL(origin)
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
  } catch {
    return false
  }
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.byteLength
    if (size > 64 * 1024) throw new Error('request body too large')
    chunks.push(buffer)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function rewriteUserMessage(
  ctx: ImageTilerContext,
  message: UserMessage,
  cfg: TilerConfig,
): Promise<UserMessage> {
  const blocks: ContentBlock[] = []
  let changed = false

  for (const block of message.content) {
    if (
      block.type !== 'image'
      || block.attachment.mediaType === 'image/gif'
      || (block.attachment.width <= cfg.tileSize && block.attachment.height <= cfg.tileSize)
    ) {
      blocks.push(block)
      continue
    }

    const stored = await ctx.attachments.readImage(block.attachment)
    const sliced = await sliceImage(stored.data, stored.ref.mediaType, cfg)
    const inputs: SaveImageAttachment[] = sliced.tiles.map((tile, index) => ({
      data: new Uint8Array(tile.buffer, tile.byteOffset, tile.byteLength),
      mediaType: sliced.mediaType,
      name: `${block.attachment.name ?? 'image'}-${String(index + 1).padStart(2, '0')}`,
    }))
    const refs = await ctx.attachments.saveImages(inputs)
    for (const ref of refs) {
      blocks.push({ type: 'image', attachment: ref as ImageAttachmentRef })
    }
    changed = true
  }

  if (!changed) return message
  return { ...message, content: blocks } as UserMessage
}

export function apply(ctx: Context, config: Config): void {
  const defaults: Config = { ...config }
  let current: () => Config = () => defaults

  installSettingsSection(ctx, SETTINGS_NS, Config, defaults, {
    setSource(source) {
      current = source
    },
    onChange() {
      // No derived resources; config is read lazily in the pre-step handler.
    },
  })

  // Rewrite newly claimed user messages before they are recorded.
  ctx.effect(() => (ctx as any).on('agent/pre-step', async ({ agent, messages }: any, next: any) => {
    const cfg = current()
    if (!cfg.enabled || !isDeepSeekProvider(agent?.options?.provider)) return next()
    for (let index = 0; index < messages.length; index += 1) {
      try {
        const rewritten = await rewriteUserMessage(ctx as ImageTilerContext, messages[index], cfg)
        if (rewritten !== messages[index]) messages[index] = rewritten
      } catch (error) {
        ctx.logger?.warn?.('[dsh-image-tiler] tile rewrite failed; keeping original image', error)
      }
    }
    return next()
  }), 'dsh-image-tiler: agent/pre-step')

  // Loopback-only config API for the settings card.
  ctx.inject(['webServer', 'settings'], (scope) => {
    const web = (scope as any).webServer
    scope.effect(() => web.register({
      kind: 'exact',
      path: SETTINGS_PATH,
      handler: async (req: IncomingMessage, res: ServerResponse) => {
        if (!loopbackOrigin(req)) {
          json(res, 403, { error: 'origin-not-trusted' })
          return
        }
        if (req.method === 'GET') {
          json(res, 200, { ok: true, config: scope.settings.get(SETTINGS_NS) ?? current() })
          return
        }
        if (req.method === 'POST') {
          try {
            const raw = await readJsonBody(req)
            const parsed = Config(raw as Record<string, unknown>) as Config
            await scope.settings.update(SETTINGS_NS, parsed)
            json(res, 200, { ok: true, config: scope.settings.get(SETTINGS_NS) })
          } catch (error) {
            json(res, 400, { error: error instanceof Error ? error.message : String(error) })
          }
          return
        }
        json(res, 405, { error: 'method not allowed' })
      },
    }), 'dsh-image-tiler: config route')
  })
}
