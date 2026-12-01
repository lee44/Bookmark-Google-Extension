export interface BookmarkSettings {
  autoRename: boolean
  renamePattern: string
  customRules: CustomRule[]
}

export interface CustomRule {
  domain: string
  pattern: string
  excludedPattern: string[]
  enabled: boolean
}

export interface RenameAllResponse {
  success: boolean
  count?: number
  error?: string
}

export interface DeleteBookmarksResponse {
  success: boolean
  deletedCount?: number
  error?: string
}

export type BackgroundRequest =
  | { action: 'deleteBookmarksInFolder'; folderId: string }
  | { action: 'renameAll' }

export interface BackgroundResponseMap {
  deleteBookmarksInFolder: DeleteBookmarksResponse
  renameAll: RenameAllResponse
}
