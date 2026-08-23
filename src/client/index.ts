/**
 * dsh-image-tiler — 简洁设置卡片（插件设置 → 高清图切片）。
 * 使用 settings.plugin.item keyed slot，key 与 host 的 settings namespace 一致。
 */
import { createElement as h, useEffect, useState } from 'react'

type ImageTilerConfig = {
  enabled: boolean
  tileSize: number
  overlap: number
}

const SETTINGS_KEY = 'image-tiler'
const API_PATH = '/image-tiler/api/config'

const labelStyle: Record<string, string> = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  margin: '10px 0',
  fontSize: '13px',
}

const inputStyle: Record<string, string> = {
  background: 'var(--theme-input-bg,#fafafa)',
  color: 'var(--theme-text,#1a1a1a)',
  border: '1px solid var(--theme-border,#ddd)',
  borderRadius: '8px',
  padding: '7px 9px',
  fontSize: '13px',
}

function ImageTilerCard() {
  const [config, setConfig] = useState<ImageTilerConfig | null>(null)
  const [status, setStatus] = useState('加载中…')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(API_PATH)
      .then(response => response.json())
      .then(data => {
        if (cancelled) return
        if (data?.ok === true) {
          setConfig(data.config)
          setStatus('')
        } else {
          setStatus(data?.error ?? '加载失败')
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('加载失败')
      })
    return () => { cancelled = true }
  }, [])

  const save = async () => {
    if (!config || saving) return
    setSaving(true)
    setStatus('保存中…')
    try {
      const response = await fetch(API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })
      const data = await response.json()
      if (data?.ok === true) {
        setConfig(data.config)
        setStatus('已保存')
      } else {
        setStatus(data?.error ?? '保存失败')
      }
    } catch {
      setStatus('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const update = (patch: Partial<ImageTilerConfig>) => {
    setConfig(c => c ? { ...c, ...patch } : c)
  }

  return h('div', { style: { padding: '12px' } },
    h('div', { style: { fontWeight: 700, marginBottom: '8px' } }, '高清图切片'),
    h('p', { style: { margin: '0 0 10px', fontSize: '13px', color: 'var(--theme-text-secondary,#666)' } },
      '仅对 DeepSeek 生效；发送前把大图切成不超过 800×800 的小图。'),
    h('label', { style: labelStyle },
      '启用',
      h('input', {
        type: 'checkbox',
        checked: config?.enabled ?? true,
        onChange: (event: { currentTarget: HTMLInputElement }) => update({ enabled: event.currentTarget.checked }),
      }),
    ),
    h('label', { style: labelStyle },
      '切片边长（px）',
      h('input', {
        type: 'number',
        min: 64,
        max: 2000,
        value: config?.tileSize ?? 800,
        style: inputStyle,
        onChange: (event: { currentTarget: HTMLInputElement }) => update({ tileSize: Number(event.currentTarget.value) || 800 }),
      }),
    ),
    h('label', { style: labelStyle },
      '重叠率（0~0.5）',
      h('input', {
        type: 'number',
        min: 0,
        max: 0.5,
        step: 0.05,
        value: config?.overlap ?? 0.1,
        style: inputStyle,
        onChange: (event: { currentTarget: HTMLInputElement }) => update({ overlap: Number(event.currentTarget.value) }),
      }),
    ),
    h('div', { style: { fontSize: '13px', minHeight: '18px', margin: '6px 0', color: 'var(--theme-text-secondary,#666)' } }, status),
    h('button', {
      type: 'submit',
      disabled: !config || saving,
      onClick: save,
      style: {
        background: 'var(--theme-accent,#4a9eff)',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        padding: '8px 18px',
        fontSize: '13px',
        cursor: 'pointer',
      },
    }, saving ? '保存中…' : '保存'),
  )
}

export const name = 'dsh-image-tiler-client'
export const inject = ['slots']

export function apply(ctx: {
  slots: {
    inject(name: string, fn: () => unknown): () => void
    register(options: Record<string, unknown>, component: unknown): unknown
  }
  effect(fn: () => () => void, label?: string): unknown
}): void {
  try {
    ctx.effect(() => ctx.slots.inject('settings.plugin.item', () => ctx.slots.register({
      name: 'settings.plugin.item',
      key: SETTINGS_KEY,
      priority: 30,
    }, ImageTilerCard)), 'dsh-image-tiler: settings card')
  } catch (error) {
    console.error('[dsh-image-tiler] settings card failed to load (host tiler unaffected):', error)
  }
}
