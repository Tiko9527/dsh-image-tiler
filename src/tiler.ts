/**
 * Pure image-tiling helpers for dsh-image-tiler.
 *
 * Splits a raster image into overlapping tiles no larger than `tileSize` on
 * either side. The overlap keeps text/lines that straddle a tile boundary
 * readable after the provider-side 800×800 downscale.
 */
import sharp from 'sharp'
import type { ImageMediaType } from '@deepseek-ai/dsh-attachment'

export interface TilerConfig {
  tileSize: number
  overlap: number
}

export interface SliceResult {
  /** One encoded tile per entry, in row-major order. */
  tiles: Buffer[]
  /** Media type used to encode every returned tile. */
  mediaType: ImageMediaType
}

function outputFormat(mediaType: ImageMediaType): { format: 'png' | 'jpeg' | 'webp'; options?: Record<string, unknown> } {
  switch (mediaType) {
    case 'image/jpeg':
      return { format: 'jpeg', options: { quality: 90 } }
    case 'image/webp':
      return { format: 'webp' }
    default:
      return { format: 'png' }
  }
}

function extractRegions(width: number, height: number, config: TilerConfig): Array<{ left: number; top: number; width: number; height: number }> {
  const size = config.tileSize
  const overlap = Math.min(Math.max(config.overlap, 0), 0.5)
  const stride = Math.max(1, Math.round(size * (1 - overlap)))
  const cols = Math.max(1, Math.ceil((width - size) / stride) + 1)
  const rows = Math.max(1, Math.ceil((height - size) / stride) + 1)

  const regions: Array<{ left: number; top: number; width: number; height: number }> = []
  for (let row = 0; row < rows; row += 1) {
    const top = Math.min(row * stride, Math.max(0, height - size))
    for (let col = 0; col < cols; col += 1) {
      const left = Math.min(col * stride, Math.max(0, width - size))
      regions.push({
        left,
        top,
        width: Math.min(size, width - left),
        height: Math.min(size, height - top),
      })
    }
  }
  return regions
}

/**
 * Slice encoded image bytes into overlapping tiles.
 * Images already within `tileSize` on both sides are returned unchanged.
 */
export async function sliceImage(data: Uint8Array, mediaType: ImageMediaType, config: TilerConfig): Promise<SliceResult> {
  const image = sharp(data, { failOn: 'error', limitInputPixels: false })
  const meta = await image.metadata()
  const width = meta.width ?? 0
  const height = meta.height ?? 0
  if (width === 0 || height === 0) throw new Error('dsh-image-tiler: cannot determine image dimensions')

  if (width <= config.tileSize && height <= config.tileSize) {
    return { tiles: [Buffer.from(data)], mediaType }
  }

  const regions = extractRegions(width, height, config)
  const { format, options } = outputFormat(mediaType)
  const tiles: Buffer[] = []
  for (const region of regions) {
    const tile = await sharp(data, { failOn: 'error', limitInputPixels: false })
      .extract(region)
      .toFormat(format, options as never)
      .toBuffer()
    tiles.push(tile)
  }
  return { tiles, mediaType }
}

/** Estimate how many tiles one image would produce, for diagnostics/preview. */
export function estimateTileCount(width: number, height: number, config: TilerConfig): number {
  return extractRegions(width, height, config).length
}
