import type { BookmarkSettings, CustomRule } from './types/types'

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Bookmark Renamer extension installed')

  // Set default settings
  const defaultSettings: BookmarkSettings = {
    autoRename: true,
    renamePattern: '{title} - {domain}',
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
  }, 5000)
})

// Function to get settings from storage
async function getSettings(): Promise<BookmarkSettings> {
  const defaultSettings: BookmarkSettings = {
    autoRename: true,
    renamePattern: '{title} - {domain}',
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

    console.log('Domain info:', { domain, fullDomain })

    // Check custom rules first
    for (const rule of customRules) {
      if (rule.enabled && isDomainMatch(domain, fullDomain, rule.domain)) {
        console.log('Applying custom rule for domain:', rule.domain)

        const customTitle = applyPattern(rule.pattern, originalTitle, domain, url)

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

// Function to rename all bookmarks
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

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request) => {
  console.log('Received message:', request)

  if (request.action === 'renameAll') {
    renameAllBookmarks()
      .then((count) => ({ success: true, count }))
      .catch((error) => ({ success: false, error: error.message }))

    return true // Keep message channel open for async response
  }

  return false
})
