import { generateBookmarkTitle } from './bookmarks/utils'
import type { BackgroundRequest, BookmarkSettings, CustomRule } from './types/types'

// Background script for the Chrome extension
// Import HMR client for development
if (import.meta.env.MODE === 'development') {
  import('../scripts/hmr-client')
}

const DEFAULT_SETTINGS: BookmarkSettings = {
  autoRename: true,
  renamePattern: '{title}',
  customRules: [],
}

const BOOKMARK_RENAME_DELAY_MS = 2000

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error'
}

function normalizeCustomRules(value: unknown): CustomRule[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((rule): rule is CustomRule => {
    if (!rule || typeof rule !== 'object') {
      return false
    }

    const candidate = rule as Partial<CustomRule>

    return (
      typeof candidate.domain === 'string' &&
      typeof candidate.pattern === 'string' &&
      typeof candidate.enabled === 'boolean' &&
      Array.isArray(candidate.excludedPattern)
    )
  })
}

// Function to get settings from storage
async function getSettings(): Promise<BookmarkSettings> {
  try {
    const result = await chrome.storage.sync.get(['autoRename', 'renamePattern', 'customRules'])
    return {
      autoRename: typeof result.autoRename === 'boolean' ? result.autoRename : DEFAULT_SETTINGS.autoRename,
      renamePattern:
        typeof result.renamePattern === 'string' && result.renamePattern.trim()
          ? result.renamePattern
          : DEFAULT_SETTINGS.renamePattern,
      customRules: normalizeCustomRules(result.customRules),
    }
  } catch (error) {
    console.error('Error getting settings:', error)
    return DEFAULT_SETTINGS
  }
}

// Rename all bookmarks
async function renameAllBookmarks(): Promise<number> {
  try {
    const settings = await getSettings()

    const bookmarks = await chrome.bookmarks.getTree()
    let processedCount = 0

    async function processBookmark(bookmark: chrome.bookmarks.BookmarkTreeNode): Promise<void> {
      if (bookmark.url) {
        const currentTitle = bookmark.title || ''
        const newTitle = generateBookmarkTitle(currentTitle, bookmark.url, settings.renamePattern, settings.customRules)

        if (newTitle && newTitle !== currentTitle) {
          await chrome.bookmarks.update(bookmark.id, { title: newTitle })
          processedCount++

          console.log('Renamed bookmark:', currentTitle, '->', newTitle)
        }
      }

      if (bookmark.children) {
        for (const child of bookmark.children) {
          await processBookmark(child)
        }
      }
    }

    for (const rootBookmark of bookmarks) {
      await processBookmark(rootBookmark)
    }

    console.log('Total bookmarks processed:', processedCount)

    return processedCount
  } catch (error) {
    console.error('Error in renameAllBookmarks:', error)
    throw error
  }
}

async function deleteBookmarksInFolder(folderId: string): Promise<number> {
  let deletedCount = 0

  try {
    const children = await chrome.bookmarks.getChildren(folderId)

    for (const child of children) {
      if (child.url) {
        await chrome.bookmarks.remove(child.id)
        deletedCount++
      } else {
        // It's a folder, recursively delete its contents first
        const subDeletedCount = await deleteBookmarksInFolder(child.id)
        deletedCount += subDeletedCount
      }
    }

    return deletedCount
  } catch (error) {
    console.error('Error deleting bookmarks:', error)
    throw error
  }
}

async function handleDeleteBookmarksInFolder(request: Extract<BackgroundRequest, { action: 'deleteBookmarksInFolder' }>) {
  const deletedCount = await deleteBookmarksInFolder(request.folderId)
  return { success: true, deletedCount }
}

async function handleRenameAllBookmarks() {
  const count = await renameAllBookmarks()
  return { success: true, count }
}

async function setMaintenanceSchedule(days: number) {
  await chrome.alarms.clear('bookmark-maintenance')
  await chrome.action.setBadgeText({ text: '' })
  if (days > 0) {
    await chrome.alarms.create('bookmark-maintenance', {
      delayInMinutes: days * 24 * 60,
      periodInMinutes: days * 24 * 60,
    })
  }
  return { success: true }
}

chrome.runtime.onMessage.addListener((request: BackgroundRequest, _, sendResponse) => {
  console.log('Received message:', request)

  if (request.action === 'deleteBookmarksInFolder') {
    handleDeleteBookmarksInFolder(request)
      .then((response) => {
        sendResponse(response)
      })
      .catch((error) => {
        sendResponse({ success: false, error: getErrorMessage(error) })
      })
    return true
  }

  if (request.action === 'renameAll') {
    handleRenameAllBookmarks()
      .then((response) => {
        sendResponse(response)
      })
      .catch((error) => {
        console.error('Rename error to be sent:', error)
        sendResponse({ success: false, error: getErrorMessage(error) })
      })
    return true
  }

  if (request.action === 'setMaintenanceSchedule') {
    setMaintenanceSchedule(request.days).then(sendResponse)
    return true
  }

  return false
})

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'bookmark-maintenance') return
  await chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' })
  await chrome.action.setBadgeText({ text: '!' })
  await chrome.storage.local.set({ maintenanceDueAt: Date.now() })
})

// Initialize extension
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Bookmark Renamer extension installed', details.reason)

  if (details.reason !== 'install') {
    return
  }

  // Seed defaults only on first install so updates do not wipe saved rules.
  await chrome.storage.sync.set(DEFAULT_SETTINGS)
})

// Listen for bookmark creation
chrome.bookmarks.onCreated.addListener(async (id: string) => {
  setTimeout(async function () {
    try {
      const [currentBookmark] = await chrome.bookmarks.get(id)
      if (!currentBookmark?.url) return
      const settings = await getSettings()

      // Check if auto-rename is enabled and bookmark has URL
      if (settings.autoRename) {
        const newTitle = generateBookmarkTitle(currentBookmark.title || '', currentBookmark.url, settings.renamePattern, settings.customRules)

        if (newTitle && newTitle !== currentBookmark.title) {
          await chrome.bookmarks.update(id, { title: newTitle })
        }
      }
    } catch (error) {
      console.error('Error in bookmark creation handler:', error)
    }
  }, BOOKMARK_RENAME_DELAY_MS)
})

// Background script for the bookmark renamer extension
chrome.action.onClicked.addListener(() => {
  // Open the bookmark manager in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('index.html'),
  })
})
