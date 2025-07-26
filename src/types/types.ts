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
