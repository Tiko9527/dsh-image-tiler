import { describe, it, expect } from 'vitest'
import sharp from 'sharp'
import { estimateTileCount, sliceImage } from '../src/tiler.ts'

describe('estimateTileCount', () => {
  it('returns 1 for a small image with default config', () => {
    expect(estimateTileCount(800, 800, { tileSize: 800, overlap: 0.1 })).toBe(1)
  })

  it('uses overlapping strides to tile 1600×1600 into 3×3', () => {
    // stride = 800 * (1 - 0.1) = 720
    expect(estimateTileCount(1600, 1600, { tileSize: 800, overlap: 0.1 })).toBe(9)
  })

  it('without overlap tiles 1600×1600 into 2×2', () => {
    expect(estimateTileCount(1600, 1600, { tileSize: 800, overlap: 0 })).toBe(4)
  })

  it('always produces at least one tile for non-zero dimensions', () => {
    expect(estimateTileCount(1, 1, { tileSize: 800, overlap: 0.1 })).toBe(1)
    expect(estimateTileCount(400, 3000, { tileSize: 800, overlap: 0.1 })).toBeGreaterThan(1)
  })
})

describe('sliceImage', () => {
  async function pngBuffer(width: number, height: number): Promise<Uint8Array> {
    const buffer = await sharp({
      create: {
        width,
        height,
        channels: 3,
        background: { r: 200, g: 100, b: 50 },
      },
    }).png().toBuffer()
    return new Uint8Array(buffer)
  }

  it('returns the original image untouched when it is already small', async () => {
    const data = await pngBuffer(100, 100)
    const result = await sliceImage(data, 'image/png', { tileSize: 800, overlap: 0.1 })

    expect(result.tiles).toHaveLength(1)
    expect(result.mediaType).toBe('image/png')
    const meta = await sharp(Buffer.from(result.tiles[0]!)).metadata()
    expect(meta.width).toBe(100)
    expect(meta.height).toBe(100)
  })

  it('slices a large image into tiles no larger than tileSize', async () => {
    const data = await pngBuffer(1600, 1600)
    const result = await sliceImage(data, 'image/png', { tileSize: 800, overlap: 0 })

    expect(result.tiles).toHaveLength(4)
    for (const tile of result.tiles) {
      const meta = await sharp(tile).metadata()
      expect(meta.width).toBeLessThanOrEqual(800)
      expect(meta.height).toBeLessThanOrEqual(800)
    }
  })
})
