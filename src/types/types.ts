export interface CustomRule {
  domain: string
  pattern: string
  enabled: boolean
}

export interface BookmarkSettings {
  autoRename: boolean
  renamePattern: string
  customRules: CustomRule[]
}

export interface RenameAllResponse {
  success: boolean
  count?: number
  error?: string
}
