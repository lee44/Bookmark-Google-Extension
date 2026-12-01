import type { BookmarkItem } from './types'

export interface BookmarkSnapshot {
  title: string
  url?: string
  index?: number
  children?: BookmarkSnapshot[]
}

export interface HistoryEntry {
  id: string
  label: string
  createdAt: number
  before: BookmarkSnapshot[]
}

const HISTORY_KEY = 'bookmarkOperationHistory'
const HISTORY_LIMIT = 10

export function toSnapshot(nodes: BookmarkItem[]): BookmarkSnapshot[] {
  return nodes.map(({ title, url, index, children }) => ({
    title,
    url,
    index,
    children: children ? toSnapshot(children) : undefined,
  }))
}

export async function readHistory(): Promise<HistoryEntry[]> {
  const result = await chrome.storage.local.get(HISTORY_KEY)
  return Array.isArray(result[HISTORY_KEY]) ? result[HISTORY_KEY] : []
}

export async function recordHistory(label: string, tree: BookmarkItem[]): Promise<HistoryEntry> {
  const snapshotRoots = tree.length === 1 && tree[0].children ? tree[0].children : tree
  const entry = { id: crypto.randomUUID(), label, createdAt: Date.now(), before: toSnapshot(snapshotRoots) }
  const history = await readHistory()
  await chrome.storage.local.set({ [HISTORY_KEY]: [entry, ...history].slice(0, HISTORY_LIMIT) })
  return entry
}

async function recreate(nodes: BookmarkSnapshot[], parentId: string): Promise<void> {
  for (const node of nodes) {
    const created = await chrome.bookmarks.create({ parentId, title: node.title, url: node.url })
    if (node.children) await recreate(node.children, created.id)
  }
}

export async function restoreSnapshot(entry: HistoryEntry): Promise<void> {
  const roots = await chrome.bookmarks.getTree()
  const writableRoots = roots[0]?.children ?? []
  for (const root of writableRoots) {
    const children = await chrome.bookmarks.getChildren(root.id)
    for (const child of [...children].reverse()) {
      if (child.url) await chrome.bookmarks.remove(child.id)
      else await chrome.bookmarks.removeTree(child.id)
    }
  }
  for (let index = 0; index < entry.before.length && index < writableRoots.length; index += 1) {
    await recreate(entry.before[index].children ?? [], writableRoots[index].id)
  }
  const history = await readHistory()
  await chrome.storage.local.set({ [HISTORY_KEY]: history.filter((item) => item.id !== entry.id) })
}
