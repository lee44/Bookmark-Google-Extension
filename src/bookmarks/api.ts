import type { BackgroundRequest, BackgroundResponseMap } from '@/types/types'

function getLastError(): Error | null {
  const message = chrome.runtime.lastError?.message
  return message ? new Error(message) : null
}

export async function sendBackgroundMessage<TAction extends BackgroundRequest['action']>(
  request: Extract<BackgroundRequest, { action: TAction }>,
): Promise<BackgroundResponseMap[TAction]> {
  return chrome.runtime.sendMessage(request) as Promise<BackgroundResponseMap[TAction]>
}

export function removeBookmark(id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.bookmarks.remove(id, () => {
      const error = getLastError()
      if (error) reject(error)
      else resolve()
    })
  })
}

export function restoreBookmark(bookmark: chrome.bookmarks.BookmarkTreeNode): Promise<chrome.bookmarks.BookmarkTreeNode> {
  if (!bookmark.url) return Promise.reject(new Error('Only bookmarks can be restored'))
  return chrome.bookmarks.create({
    parentId: bookmark.parentId,
    index: bookmark.index,
    title: bookmark.title,
    url: bookmark.url,
  })
}
