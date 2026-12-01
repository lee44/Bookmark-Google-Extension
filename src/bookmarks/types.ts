export interface BookmarkItem {
  id: string
  title: string
  url?: string
  parentId?: string
  index?: number
  children?: BookmarkItem[]
}

export interface BookmarkWithDepth extends BookmarkItem {
  depth: number
}

export interface DuplicateGroup {
  normalizedUrl: string
  bookmarks: BookmarkItem[]
}
