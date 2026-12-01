import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArchiveRestore, Download, ExternalLink, History, Search, ShieldCheck, Upload } from 'lucide-react'
import type { BookmarkItem } from '@/bookmarks/types'
import { findDuplicateGroups, flattenBookmarks, generateBookmarkTitle } from '@/bookmarks/utils'
import { readHistory, recordHistory, restoreSnapshot, toSnapshot, type HistoryEntry } from '@/bookmarks/history'
import type { BookmarkSettings } from '@/types/types'

type Tab = 'rename' | 'trim' | 'library' | 'health' | 'backup' | 'history' | 'schedule'
type HealthResult = { bookmark: BookmarkItem; state: 'valid' | 'redirected' | 'broken' | 'unchecked'; detail: string }

interface MaintenanceCenterProps {
  settings: BookmarkSettings
  onSettingsChange: (settings: BookmarkSettings) => void
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'rename', label: 'Rename preview' },
  { id: 'trim', label: 'Trim whitespace' },
  { id: 'library', label: 'Bookmark library' },
  { id: 'health', label: 'Health check' },
  { id: 'backup', label: 'Backup & restore' },
  { id: 'history', label: 'History' },
  { id: 'schedule', label: 'Maintenance' },
]

async function getTree(): Promise<BookmarkItem[]> {
  return chrome.bookmarks.getTree() as Promise<BookmarkItem[]>
}

function downloadJson(value: unknown, filename: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export default function MaintenanceCenter({ settings, onSettingsChange }: MaintenanceCenterProps) {
  const [tab, setTab] = useState<Tab>('rename')
  const [tree, setTree] = useState<BookmarkItem[]>([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [health, setHealth] = useState<HealthResult[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [testTitle, setTestTitle] = useState('Example article title')
  const [testUrl, setTestUrl] = useState('https://example.com/article')
  const [scheduleDays, setScheduleDays] = useState(0)

  const refresh = useCallback(async () => {
    setTree(await getTree())
    setHistory(await readHistory())
    const stored = await chrome.storage.local.get('maintenanceScheduleDays')
    setScheduleDays(Number(stored.maintenanceScheduleDays) || 0)
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const bookmarks = useMemo(() => flattenBookmarks(tree), [tree])
  const folders = useMemo(() => {
    const result: BookmarkItem[] = []
    const visit = (nodes: BookmarkItem[]) => nodes.forEach((node) => {
      if (!node.url && node.parentId) result.push(node)
      if (node.children) visit(node.children)
    })
    visit(tree)
    return result
  }, [tree])
  const visibleBookmarks = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return needle ? bookmarks.filter((item) => `${item.title} ${item.url}`.toLowerCase().includes(needle)) : bookmarks
  }, [bookmarks, query])
  const renamePreview = useMemo(() => bookmarks.map((bookmark) => ({
    bookmark,
    nextTitle: generateBookmarkTitle(bookmark.title, bookmark.url ?? '', settings.renamePattern, settings.customRules),
  })).filter(({ bookmark, nextTitle }) => nextTitle && nextTitle !== bookmark.title), [bookmarks, settings])
  const trimPreview = useMemo(() => bookmarks.map((bookmark) => ({
    bookmark,
    nextTitle: bookmark.title.trim(),
  })).filter(({ bookmark, nextTitle }) => nextTitle !== bookmark.title), [bookmarks])

  const withSnapshot = async (label: string, work: () => Promise<void>) => {
    setBusy(true)
    setMessage('')
    try {
      await recordHistory(label, await getTree())
      await work()
      await refresh()
      setSelected(new Set())
      setMessage(`${label} completed. You can undo it from History.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `${label} failed`)
    } finally {
      setBusy(false)
    }
  }

  const applyRename = () => withSnapshot('Bulk rename', async () => {
    for (const item of renamePreview) {
      if (!selected.size || selected.has(item.bookmark.id)) await chrome.bookmarks.update(item.bookmark.id, { title: item.nextTitle })
    }
  })

  const applyTrim = () => withSnapshot('Trim bookmark title whitespace', async () => {
    for (const item of trimPreview) {
      if (!selected.size || selected.has(item.bookmark.id)) await chrome.bookmarks.update(item.bookmark.id, { title: item.nextTitle })
    }
  })

  const deleteSelected = () => withSnapshot('Delete bookmarks', async () => {
    for (const id of selected) await chrome.bookmarks.remove(id)
  })

  const moveSelected = async (parentId: string) => {
    if (!parentId) return
    await withSnapshot('Move bookmarks', async () => {
      for (const id of selected) await chrome.bookmarks.move(id, { parentId })
    })
  }

  const runHealthCheck = async () => {
    setBusy(true)
    const results: HealthResult[] = []
    for (const bookmark of bookmarks) {
      try {
        const parsed = new URL(bookmark.url ?? '')
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          results.push({ bookmark, state: 'unchecked', detail: `Unsupported ${parsed.protocol} URL` })
          continue
        }
        const response = await fetch(parsed.href, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) })
        const redirected = response.url !== parsed.href
        results.push({ bookmark, state: response.ok ? (redirected ? 'redirected' : 'valid') : 'broken', detail: `${response.status}${redirected ? ` → ${response.url}` : ''}` })
      } catch (error) {
        results.push({ bookmark, state: 'broken', detail: error instanceof Error ? error.message : 'Request failed' })
      }
    }
    setHealth(results)
    setBusy(false)
  }

  const exportBackup = () => downloadJson({ version: 1, exportedAt: new Date().toISOString(), settings, bookmarks: tree }, `bookmark-manager-backup-${new Date().toISOString().slice(0, 10)}.json`)

  const importBackup = async (file: File) => {
    try {
      const backup = JSON.parse(await file.text()) as { settings?: BookmarkSettings; bookmarks?: BookmarkItem[] }
      if (!backup.settings?.customRules || typeof backup.settings.renamePattern !== 'string' || !Array.isArray(backup.bookmarks)) throw new Error('This is not a valid Bookmark Manager backup.')
      if (!window.confirm('Replace current bookmarks, settings, and rules with this backup? A restore point will be created first.')) return
      await recordHistory('Before backup import', await getTree())
      onSettingsChange(backup.settings)
      const importedRoots = backup.bookmarks.length === 1 && backup.bookmarks[0].children ? backup.bookmarks[0].children : backup.bookmarks
      await restoreSnapshot({ id: crypto.randomUUID(), label: 'Imported backup', createdAt: Date.now(), before: toSnapshot(importedRoots) })
      await refresh()
      setMessage('Bookmarks, settings, and custom rules restored from backup.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed')
    }
  }

  const saveSchedule = async (days: number) => {
    setScheduleDays(days)
    await chrome.storage.local.set({ maintenanceScheduleDays: days })
    await chrome.runtime.sendMessage({ action: 'setMaintenanceSchedule', days })
    setMessage(days ? `Maintenance reminder scheduled every ${days} days.` : 'Maintenance reminders disabled.')
  }

  const duplicateSummary = findDuplicateGroups(bookmarks, { ignoreProtocol: true, ignoreTrailingSlash: true, ignoreTrackingParameters: true })
  const testOutput = generateBookmarkTitle(testTitle, testUrl, settings.renamePattern, settings.customRules)

  return <div className="flex max-h-[80vh] min-h-[620px] flex-col gap-4">
    <div><h2>Bookmark Maintenance Center</h2><p className="text-sm text-base-content/65">Preview changes, manage bookmarks, verify links, and recover previous states.</p></div>
    <div role="tablist" className="tabs tabs-box flex-nowrap overflow-x-auto">{tabs.map((item) => <button key={item.id} role="tab" className={`tab whitespace-nowrap ${tab === item.id ? 'tab-active' : ''}`} onClick={() => setTab(item.id)}>{item.label}</button>)}</div>
    {message && <div role="status" className="alert alert-info py-2 text-sm">{message}</div>}
    <div className="min-h-0 flex-1 overflow-y-auto pr-2">
      {tab === 'rename' && <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2"><label className="form-control"><span className="label-text">Test title</span><input className="input input-bordered" value={testTitle} onChange={(event) => setTestTitle(event.target.value)} /></label><label className="form-control"><span className="label-text">Test URL</span><input className="input input-bordered" value={testUrl} onChange={(event) => setTestUrl(event.target.value)} /></label></div>
        <div className="rounded-lg bg-base-200 p-3 text-sm"><strong>Rule test:</strong> {testOutput}</div>
        <div className="flex items-center justify-between"><p>{renamePreview.length} title changes found</p><button className="btn btn-primary btn-sm" disabled={busy || !renamePreview.length} onClick={applyRename}>Apply {selected.size || renamePreview.length} changes</button></div>
        <div className="space-y-2">{renamePreview.map(({ bookmark, nextTitle }) => <label key={bookmark.id} className="flex gap-3 rounded-lg border border-base-300 p-3"><input type="checkbox" className="checkbox checkbox-sm" checked={selected.has(bookmark.id)} onChange={() => setSelected((previous) => { const next = new Set(previous); if (next.has(bookmark.id)) next.delete(bookmark.id); else next.add(bookmark.id); return next })} /><span className="min-w-0"><span className="block truncate text-sm line-through opacity-60">{bookmark.title}</span><span className="block truncate font-medium">{nextTitle}</span><span className="block truncate text-xs opacity-50">{bookmark.url}</span></span></label>)}</div>
      </div>}
      {tab === 'trim' && <div className="space-y-4">
        <div className="rounded-lg bg-base-200 p-4"><h3>Remove title whitespace</h3><p className="text-sm opacity-70">Preview and remove whitespace from the beginning and end of bookmark titles. URLs and whitespace inside titles are preserved.</p></div>
        <div className="flex items-center justify-between"><p>{trimPreview.length} title changes found</p><button className="btn btn-primary btn-sm" disabled={busy || !trimPreview.length} onClick={applyTrim}>Apply {selected.size || trimPreview.length} changes</button></div>
        <div className="space-y-2">{trimPreview.map(({ bookmark, nextTitle }) => <label key={bookmark.id} className="flex gap-3 rounded-lg border border-base-300 p-3"><input type="checkbox" className="checkbox checkbox-sm" checked={selected.has(bookmark.id)} onChange={() => setSelected((previous) => { const next = new Set(previous); if (next.has(bookmark.id)) next.delete(bookmark.id); else next.add(bookmark.id); return next })} /><span className="min-w-0"><span className="block truncate text-sm line-through opacity-60">{bookmark.title}</span><span className="block truncate font-medium">{nextTitle || '(empty title)'}</span><span className="block truncate text-xs opacity-50">{bookmark.url}</span></span></label>)}</div>
      </div>}
      {tab === 'library' && <div className="space-y-3">
        <label className="input input-bordered flex items-center gap-2"><Search size={16} /><input className="grow" placeholder="Search titles and URLs" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm">{selected.size} selected</span><select className="select select-bordered select-sm" defaultValue="" onChange={(event) => void moveSelected(event.target.value)}><option value="" disabled>Move selected to…</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.title || 'Untitled folder'}</option>)}</select><button className="btn btn-error btn-sm" disabled={!selected.size || busy} onClick={deleteSelected}>Delete selected</button><span className="badge badge-secondary">{duplicateSummary.reduce((sum, group) => sum + group.bookmarks.length - 1, 0)} likely duplicates</span></div>
        <div className="space-y-1">{visibleBookmarks.map((bookmark) => <div key={bookmark.id} className="flex items-center gap-2 rounded-lg p-2 hover:bg-base-200"><input type="checkbox" className="checkbox checkbox-sm" checked={selected.has(bookmark.id)} onChange={() => setSelected((previous) => { const next = new Set(previous); if (next.has(bookmark.id)) next.delete(bookmark.id); else next.add(bookmark.id); return next })} /><div className="min-w-0 grow"><input className="input input-ghost input-sm w-full font-medium" defaultValue={bookmark.title} onBlur={(event) => { if (event.target.value !== bookmark.title) void withSnapshot('Rename bookmark', () => chrome.bookmarks.update(bookmark.id, { title: event.target.value }).then(() => undefined)) }} /><p className="truncate px-3 text-xs opacity-55">{bookmark.url}</p></div><a href={bookmark.url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-square btn-sm" aria-label="Open bookmark"><ExternalLink size={15} /></a></div>)}</div>
      </div>}
      {tab === 'health' && <div className="space-y-3"><div className="flex items-center justify-between"><p className="text-sm">Checks HTTP status and follows redirects. Some sites reject automated HEAD requests and may appear broken.</p><button className="btn btn-primary btn-sm" disabled={busy} onClick={() => void runHealthCheck()}><ShieldCheck size={16} />{busy ? 'Checking…' : 'Check links'}</button></div>{health.map((result) => <div key={result.bookmark.id} className="flex gap-3 rounded-lg border border-base-300 p-3"><span className={`badge ${result.state === 'valid' ? 'badge-success' : result.state === 'redirected' ? 'badge-warning' : result.state === 'broken' ? 'badge-error' : ''}`}>{result.state}</span><span className="min-w-0"><strong className="block truncate">{result.bookmark.title}</strong><span className="block truncate text-xs">{result.detail}</span></span></div>)}</div>}
      {tab === 'backup' && <div className="grid gap-4 sm:grid-cols-2"><button className="btn btn-primary h-32 flex-col" onClick={exportBackup}><Download />Export complete JSON backup<span className="text-xs font-normal opacity-70">Bookmarks, settings, rules, and metadata</span></button><label className="btn btn-secondary h-32 flex-col"><Upload />Import complete backup<input type="file" accept="application/json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importBackup(file) }} /><span className="text-xs font-normal opacity-70">Creates a restore point before replacing data</span></label></div>}
      {tab === 'history' && <div className="space-y-2">{!history.length && <p className="text-sm opacity-60">No reversible operations yet.</p>}{history.map((entry) => <div key={entry.id} className="flex items-center justify-between rounded-lg border border-base-300 p-3"><span><strong className="block">{entry.label}</strong><span className="text-xs opacity-60">{new Date(entry.createdAt).toLocaleString()}</span></span><button className="btn btn-warning btn-sm" disabled={busy} onClick={() => { if (window.confirm('Restore the complete bookmark library to this point?')) { setBusy(true); void restoreSnapshot(entry).then(refresh).finally(() => setBusy(false)) } }}><ArchiveRestore size={16} />Restore</button></div>)}</div>}
      {tab === 'schedule' && <div className="space-y-4"><div className="rounded-lg bg-base-200 p-4"><History className="mb-2" /><h3>Recurring maintenance reminder</h3><p className="text-sm opacity-70">The extension badge will show when it is time to review duplicates, empty folders, and link health. Nothing is changed automatically.</p></div><select className="select select-bordered w-full" value={scheduleDays} onChange={(event) => void saveSchedule(Number(event.target.value))}><option value={0}>Off</option><option value={7}>Every week</option><option value={14}>Every two weeks</option><option value={30}>Every month</option></select></div>}
    </div>
  </div>
}
