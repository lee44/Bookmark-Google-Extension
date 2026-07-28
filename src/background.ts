import type { BookmarkSettings, CustomRule } from './types/types'

// Background script for the Chrome extension
// Import HMR client for development
if (process.env.NODE_ENV === 'development') {
  import('../scripts/hmr-client')
}

const DEFAULT_SETTINGS: BookmarkSettings = {
  autoRename: true,
  renamePattern: '{title}',
  customRules: [],
}

const BOOKMARK_RENAME_DELAY_MS = 15000

type BackgroundRequest =
  | { action: 'deleteBookmarksInFolder'; folderId?: string }
  | { action: 'renameAll' }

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

// Function to generate new title based on pattern and rules
function generateTitle(originalTitle: string, url: string, pattern: string, customRules: CustomRule[] = []): string {
  try {
    if (!url || !pattern) {
      console.log('Missing URL or pattern')

      return originalTitle
    }

    const urlObj = new URL(url)
    const domain = urlObj.hostname.replace(/^www\./, '')
    const fullDomain = urlObj.hostname

    // Check custom rules first
    for (const rule of customRules) {
      if (rule.enabled && isDomainMatch(domain, fullDomain, rule.domain)) {
        console.log('Applying custom rule for domain:', rule.domain)

        let customTitle = applyPattern(rule.pattern, originalTitle, domain, url)

        if (rule.excludedPattern) {
          for (const pattern of rule.excludedPattern) {
            customTitle = customTitle.replace(pattern, '')
          }
        }

        return customTitle
      }
    }

    // Apply default pattern
    const defaultTitle = applyPattern(pattern, originalTitle, domain, url)
    console.log('Default title result:', defaultTitle)

    return defaultTitle
  } catch (error) {
    console.error('Error generating title:', error)
    return originalTitle
  }
}

// Helper function to check if domain matches rule
function isDomainMatch(domain: string, fullDomain: string, ruleDomain: string): boolean {
  const normalizedRuleDomain = ruleDomain.trim().toLowerCase().replace(/^www\./, '')

  if (!normalizedRuleDomain) {
    return false
  }

  const normalizedDomain = domain.toLowerCase()
  const normalizedFullDomain = fullDomain.toLowerCase()

  return (
    normalizedDomain === normalizedRuleDomain ||
    normalizedFullDomain === normalizedRuleDomain ||
    normalizedDomain.endsWith(`.${normalizedRuleDomain}`) ||
    normalizedFullDomain.endsWith(`.${normalizedRuleDomain}`)
  )
}

// Helper function to apply pattern replacements
function applyPattern(pattern: string, title: string, domain: string, url: string): string {
  return pattern
    .replace(/\{title\}/g, title)
    .replace(/\{domain\}/g, domain)
    .replace(/\{url\}/g, url)
}

// Rename all bookmarks
async function renameAllBookmarks(): Promise<number> {
  try {
    const settings = await getSettings()

    const bookmarks = await chrome.bookmarks.getTree()
    let processedCount = 0

    async function processBookmark(bookmark: chrome.bookmarks.BookmarkTreeNode): Promise<void> {
      if (bookmark.url && bookmark.title) {
        const newTitle = generateTitle(bookmark.title, bookmark.url, settings.renamePattern, settings.customRules)

        if (newTitle && newTitle !== bookmark.title) {
          await chrome.bookmarks.update(bookmark.id, { title: newTitle })
          processedCount++

          console.log('Renamed bookmark:', bookmark.title, '->', newTitle)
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
  if (!request.folderId) {
    return { success: false, error: 'Folder ID is required' }
  }

  const deletedCount = await deleteBookmarksInFolder(request.folderId)
  return { success: true, deletedCount }
}

async function handleRenameAllBookmarks() {
  const count = await renameAllBookmarks()
  return { success: true, count }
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

  return false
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
chrome.bookmarks.onCreated.addListener(async (id: string, bookmark: chrome.bookmarks.BookmarkTreeNode) => {
  setTimeout(async function () {
    console.log('Bookmark created:', bookmark)

    try {
      const settings = await getSettings()

      // Check if auto-rename is enabled and bookmark has URL
      if (settings.autoRename && bookmark.url) {
        const newTitle = generateTitle(bookmark.title || '', bookmark.url, settings.renamePattern, settings.customRules)

        if (newTitle && newTitle !== bookmark.title) {
          await chrome.bookmarks.update(id, { title: newTitle })
          console.log(`Bookmark renamed from "${bookmark.title}" to "${newTitle}"`)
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
