import { useState } from 'react'
import { CircleCheckBig, LoaderCircle, RotateCcw, ScanSearch, Trash2 } from 'lucide-react'
import { removeBookmark, restoreBookmark } from '@/bookmarks/api'
import type { BookmarkItem, DuplicateGroup } from '@/bookmarks/types'
import { findDuplicateGroups, flattenBookmarks } from '@/bookmarks/utils'
import Button from '@/components/ui/Button'

interface RemovalResult { removed: BookmarkItem[]; failed: number }

function DuplicatePreview({ groups, keepByGroup, onKeepChange }: {
  groups: DuplicateGroup[]
  keepByGroup: Record<string, string>
  onKeepChange: (groupKey: string, bookmarkId: string) => void
}) {
  return <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
    {groups.map((group) => <fieldset key={group.normalizedUrl} className="rounded-lg border border-base-300 bg-base-200 p-3">
      <legend className="px-1 text-xs font-semibold text-base-content/70">Choose one bookmark to keep</legend>
      <p className="mb-2 truncate text-xs text-base-content/50" title={group.normalizedUrl}>{group.normalizedUrl}</p>
      <div className="space-y-2">{group.bookmarks.map((bookmark) => <label key={bookmark.id} className="flex cursor-pointer items-start gap-2 rounded-md bg-base-100 p-2">
        <input type="radio" name={`keep-${group.normalizedUrl}`} className="radio radio-primary radio-sm mt-0.5" checked={keepByGroup[group.normalizedUrl] === bookmark.id} onChange={() => onKeepChange(group.normalizedUrl, bookmark.id)} />
        <span className="min-w-0 text-sm"><span className="block truncate font-medium">{bookmark.title || 'Untitled bookmark'}</span><span className="block truncate text-xs text-base-content/55">{bookmark.url}</span></span>
      </label>)}</div>
    </fieldset>)}
  </div>
}

const DuplicateBookmarkRemover = () => {
  const [isScanning, setIsScanning] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [groups, setGroups] = useState<DuplicateGroup[]>([])
  const [keepByGroup, setKeepByGroup] = useState<Record<string, string>>({})
  const [totalBookmarks, setTotalBookmarks] = useState(0)
  const [result, setResult] = useState<RemovalResult | null>(null)
  const [error, setError] = useState('')
  const [matching, setMatching] = useState({ tracking: true, protocol: true, trailingSlash: true, sameTitle: false })
  const duplicateCount = groups.reduce((total, group) => total + group.bookmarks.length - 1, 0)

  const scan = async () => {
    setIsScanning(true)
    setError('')
    try {
      const bookmarks = flattenBookmarks(await chrome.bookmarks.getTree() as BookmarkItem[])
      const urlGroups = findDuplicateGroups(bookmarks, {
        ignoreTrackingParameters: matching.tracking,
        ignoreProtocol: matching.protocol,
        ignoreTrailingSlash: matching.trailingSlash,
      })
      const titleGroups = matching.sameTitle
        ? Array.from(bookmarks.reduce((map, bookmark) => {
            const key = bookmark.title.trim().toLowerCase()
            if (key) map.set(key, [...(map.get(key) ?? []), bookmark])
            return map
          }, new Map<string, BookmarkItem[]>()), ([title, titleBookmarks]) => ({ normalizedUrl: `title:${title}`, bookmarks: titleBookmarks }))
            .filter((group) => group.bookmarks.length > 1 && new Set(group.bookmarks.map((bookmark) => bookmark.url)).size > 1)
        : []
      const duplicateGroups = [...urlGroups, ...titleGroups]
      setTotalBookmarks(bookmarks.length)
      setGroups(duplicateGroups)
      setKeepByGroup(Object.fromEntries(duplicateGroups.map((group) => [group.normalizedUrl, group.bookmarks[0].id])))
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : 'Could not scan bookmarks')
    } finally {
      setIsScanning(false)
    }
  }

  const removeSelectedDuplicates = async () => {
    setIsRemoving(true)
    setError('')
    const removed: BookmarkItem[] = []
    let failed = 0
    for (const group of groups) {
      for (const bookmark of group.bookmarks) {
        if (bookmark.id === keepByGroup[group.normalizedUrl]) continue
        try { await removeBookmark(bookmark.id); removed.push(bookmark) } catch { failed += 1 }
      }
    }
    setResult({ removed, failed })
    setIsRemoving(false)
    await scan()
  }

  const undoLastRemoval = async () => {
    if (!result?.removed.length) return
    setIsRemoving(true)
    let failed = 0
    for (const bookmark of result.removed) {
      try { await restoreBookmark(bookmark as chrome.bookmarks.BookmarkTreeNode) } catch { failed += 1 }
    }
    setResult(null)
    setError(failed ? `${failed} bookmark${failed === 1 ? '' : 's'} could not be restored.` : '')
    setIsRemoving(false)
    await scan()
  }

  return <div className="flex flex-col gap-4">
    <div className="flex items-center justify-center gap-2"><ScanSearch size={20} className="text-primary" /><h1 className="text-xl font-bold text-base-content">Duplicate Bookmark Remover</h1></div>
    <p className="text-sm text-base-content/70">Scan first, review every duplicate group, then choose which bookmark to keep before deleting anything.</p>
    <fieldset className="rounded-lg bg-base-200 p-3"><legend className="px-1 text-xs font-semibold">Matching options</legend><div className="grid gap-2 text-sm sm:grid-cols-2">{[
      ['tracking', 'Ignore tracking parameters'],
      ['protocol', 'Treat HTTP and HTTPS alike'],
      ['trailingSlash', 'Ignore trailing slashes'],
      ['sameTitle', 'Find same title, different URL'],
    ].map(([key, label]) => <label key={key} className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="checkbox checkbox-sm" checked={matching[key as keyof typeof matching]} onChange={(event) => setMatching((previous) => ({ ...previous, [key]: event.target.checked }))} />{label}</label>)}</div></fieldset>
    {(totalBookmarks > 0 || groups.length > 0) && <div className="grid grid-cols-2 gap-3">
      <div className="rounded-lg bg-base-200 p-3 text-center"><strong className="block text-2xl">{totalBookmarks}</strong><span className="text-xs text-base-content/60">Bookmarks scanned</span></div>
      <div className="rounded-lg bg-error/15 p-3 text-center"><strong className="block text-2xl text-error">{duplicateCount}</strong><span className="text-xs text-error">Duplicates to remove</span></div>
    </div>}
    {groups.length > 0 && <DuplicatePreview groups={groups} keepByGroup={keepByGroup} onKeepChange={(groupKey, bookmarkId) => setKeepByGroup((previous) => ({ ...previous, [groupKey]: bookmarkId }))} />}
    {error && <div role="alert" className="alert alert-error text-sm">{error}</div>}
    {result && <div role="status" className={result.failed ? 'alert alert-warning text-sm' : 'alert alert-success text-sm'}><CircleCheckBig size={18} /><span>Removed {result.removed.length} duplicate{result.removed.length === 1 ? '' : 's'}.{result.failed > 0 && ` ${result.failed} could not be removed.`}</span>{result.removed.length > 0 && <button className="btn btn-ghost btn-sm" onClick={undoLastRemoval}><RotateCcw size={16} />Undo</button>}</div>}
    <div className="grid gap-2 sm:grid-cols-2">
      <Button className="btn-secondary w-full" icon={isScanning ? LoaderCircle : ScanSearch} onClick={scan} disabled={isScanning || isRemoving}>{isScanning ? 'Scanning...' : groups.length ? 'Scan Again' : 'Scan for Duplicates'}</Button>
      <Button className="btn-error w-full" icon={isRemoving ? LoaderCircle : Trash2} onClick={removeSelectedDuplicates} disabled={!duplicateCount || isRemoving || isScanning}>{isRemoving ? 'Removing...' : `Remove ${duplicateCount} Reviewed Duplicates`}</Button>
    </div>
  </div>
}

export default DuplicateBookmarkRemover
