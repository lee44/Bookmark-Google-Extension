import type { BookmarkSettings, CustomRule } from './types/types'

// Background script for the Chrome extension
// Import HMR client for development
if (process.env.NODE_ENV === 'development') {
  import('../scripts/hmr-client')
}

// Function to get settings from storage
async function getSettings(): Promise<BookmarkSettings> {
  const defaultSettings: BookmarkSettings = {
    autoRename: true,
    renamePattern: '{title}',
    customRules: [],
  }

  try {
    const result = await chrome.storage.sync.get(['autoRename', 'renamePattern', 'customRules'])
    return {
      autoRename: result.autoRename ?? defaultSettings.autoRename,
      renamePattern: result.renamePattern || defaultSettings.renamePattern,
      customRules: result.customRules || defaultSettings.customRules,
    }
  } catch (error) {
    console.error('Error getting settings:', error)
    return defaultSettings
  }
}

// Function to generate new title based on pattern and rules
function generateTitle(originalTitle: string, url: string, pattern: string, customRules: CustomRule[] = []): string {
  try {
    console.log('Generating title for:', { originalTitle, url, pattern })

    if (!url || !pattern) {
      console.log('Missing URL or pattern')

      return originalTitle
    }

    const urlObj = new URL(url)
    const domain = urlObj.hostname.replace(/^www\./, '')
    const fullDomain = urlObj.hostname

    console.log('Custom Rules:', customRules)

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

        console.log('Custom title result:', customTitle)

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
  return domain.includes(ruleDomain) || fullDomain.includes(ruleDomain) || ruleDomain.includes(domain)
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
    console.log('Renaming all bookmarks with settings:', settings)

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

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, _, sendResponse) => {
  console.log('Received message:', request)

  if (request.action === 'renameAll') {
    renameAllBookmarks()
      .then((count) => sendResponse({ success: true, count }))
      .catch((error) => sendResponse({ success: false, error: error.message }))

    return true // Keep message channel open for async response
  }

  return false
})

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Bookmark Renamer extension installed')

  // Set default settings
  const defaultSettings: BookmarkSettings = {
    autoRename: true,
    renamePattern: '{title}',
    customRules: [],
  }

  chrome.storage.sync.set(defaultSettings)
})

// Listen for bookmark creation
chrome.bookmarks.onCreated.addListener(async (id: string, bookmark: chrome.bookmarks.BookmarkTreeNode) => {
  setTimeout(async function () {
    console.log('Bookmark created:', bookmark)

    try {
      const settings = await getSettings()
      console.log('Current settings:', settings)

      // Check if auto-rename is enabled and bookmark has URL
      if (settings.autoRename && bookmark.url) {
        const newTitle = generateTitle(bookmark.title || '', bookmark.url, settings.renamePattern, settings.customRules)

        console.log('Generated title:', newTitle)

        if (newTitle && newTitle !== bookmark.title) {
          await chrome.bookmarks.update(id, { title: newTitle })
          console.log(`Bookmark renamed from "${bookmark.title}" to "${newTitle}"`)
        }
      }
    } catch (error) {
      console.error('Error in bookmark creation handler:', error)
    }
  }, 30000)
})

// Background script for the Chrome extension
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'deleteBookmarksInFolder') {
    deleteBookmarksInFolder(request.folderId)
      .then((result) => ({ success: true, deletedCount: result }))
      .catch((error) => ({ success: false, error: error.message }))
    return true // Keep the message channel open for async response
  }
})

// Background script for the bookmark renamer extension
chrome.action.onClicked.addListener(() => {
  // Open the bookmark manager in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('index.html'),
  })
})

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'reload') {
    // chrome.runtime.reload()
  }
})
