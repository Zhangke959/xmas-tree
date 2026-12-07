import LZString from 'lz-string'
import type { TreeState } from './schema'
import { SCHEMA_VERSION } from './schema'
import { defaultState } from './defaults'

export function encodeState(state: TreeState): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(state))
}

export function decodeState(payload: string): TreeState | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(payload)
    if (!json) return null
    const raw = JSON.parse(json) as Partial<TreeState>
    return migrate(raw)
  } catch {
    return null
  }
}

/** 老链接 / 缺字段兜底，保证永远不白屏 */
export function migrate(raw: Partial<TreeState>): TreeState {
  const base = defaultState()
  const merged: TreeState = {
    v: SCHEMA_VERSION,
    scene: { ...base.scene, ...(raw.scene ?? {}) },
    tree: { ...base.tree, ...(raw.tree ?? {}) },
    ornaments: Array.isArray(raw.ornaments) ? raw.ornaments : base.ornaments,
    stocking: {
      ...base.stocking,
      ...(raw.stocking ?? {}),
      gift: { ...base.stocking.gift, ...(raw.stocking?.gift ?? {}) },
    },
    message: { ...base.message, ...(raw.message ?? {}) },
    music: raw.music ?? base.music,
    ts: raw.ts ?? Date.now(),
  }
  return merged
}

const PREFIX = '#/t/'

export function parsePayloadFromHash(hash: string): string | null {
  if (!hash.startsWith(PREFIX)) return null
  const payload = hash.slice(PREFIX.length)
  return payload.length > 2 ? payload : null
}

export function buildShareUrl(state: TreeState): string {
  const base = `${location.origin}${location.pathname}`
  return `${base}${PREFIX}${encodeState(state)}`
}