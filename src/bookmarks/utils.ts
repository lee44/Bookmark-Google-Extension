import type { BookmarkItem, BookmarkWithDepth, DuplicateGroup } from './types'
import type { CustomRule } from '@/types/types'

export interface UrlNormalizationOptions {
  ignoreHash?: boolean
  ignoreTrailingSlash?: boolean
  ignoreProtocol?: boolean
  ignoreTrackingParameters?: boolean
}

const TRACKING_PARAMETER = /^(utm_.+|fbclid|gclid|mc_cid|mc_eid)$/i

export function normalizeUrl(rawUrl: string, options: UrlNormalizationOptions = {}): string {
  try {
    const url = new URL(rawUrl)
    url.hostname = url.hostname.toLowerCase()
    if (options.ignoreHash !== false) url.hash = ''

    if (options.ignoreTrackingParameters) {
      Array.from(url.searchParams.keys()).forEach((key) => {
        if (TRACKING_PARAMETER.test(key)) url.searchParams.delete(key)
      })
    }

    const sortedEntries = Array.from(url.searchParams.entries()).sort(([leftKey, leftValue], [rightKey, rightValue]) => {
      return leftKey.localeCompare(rightKey) || leftValue.localeCompare(rightValue)
    })

    url.search = ''
    for (const [key, value] of sortedEntries) {
      url.searchParams.append(key, value)
    }

    let normalized = url.toString()
    if (options.ignoreProtocol) normalized = normalized.replace(/^https?:\/\//, '')
    if (options.ignoreTrailingSlash) normalized = normalized.replace(/\/$/, '')
    return normalized
  } catch {
    return rawUrl.trim()
  }
}

export function flattenBookmarks(nodes: BookmarkItem[]): BookmarkItem[] {
  const bookmarks: BookmarkItem[] = []

  for (const node of nodes) {
    if (node.url) {
      bookmarks.push(node)
    }
    if (node.children) {
      bookmarks.push(...flattenBookmarks(node.children))
    }
  }

  return bookmarks
}

export function findDuplicateGroups(bookmarks: BookmarkItem[], options: UrlNormalizationOptions = {}): DuplicateGroup[] {
  const groups = new Map<string, BookmarkItem[]>()

  for (const bookmark of bookmarks) {
    if (!bookmark.url) continue
    const key = normalizeUrl(bookmark.url, options)
    groups.set(key, [...(groups.get(key) ?? []), bookmark])
  }

  return Array.from(groups, ([normalizedUrl, group]) => ({ normalizedUrl, bookmarks: group }))
    .filter(({ bookmarks: group }) => group.length > 1)
}

export function findEmptyFolders(nodes: BookmarkItem[], depth = 0): BookmarkWithDepth[] {
  const emptyFolders: BookmarkWithDepth[] = []

  for (const node of nodes) {
    if (node.url || !node.children) continue
    if (node.children.length === 0 && node.title !== 'Other bookmarks') {
      emptyFolders.push({ ...node, depth })
      continue
    }
    emptyFolders.push(...findEmptyFolders(node.children, depth + 1))
  }

  return emptyFolders
}

export function isDomainMatch(domain: string, ruleDomain: string): boolean {
  const normalizedDomain = domain.toLowerCase().replace(/^www\./, '')
  const normalizedRule = ruleDomain.trim().toLowerCase().replace(/^www\./, '')
  return Boolean(normalizedRule) && (normalizedDomain === normalizedRule || normalizedDomain.endsWith(`.${normalizedRule}`))
}

export function applyPattern(pattern: string, title: string, domain: string, url: string): string {
  return pattern
    .replace(/\{title\}/g, title)
    .replace(/\{domain\}/g, domain)
    .replace(/\{url\}/g, url)
    .trim()
}

export function generateBookmarkTitle(
  originalTitle: string,
  rawUrl: string,
  pattern: string,
  customRules: CustomRule[] = [],
): string {
  try {
    if (!rawUrl || !pattern) return originalTitle
    const url = new URL(rawUrl)
    const domain = url.hostname.replace(/^www\./, '')
    const rule = customRules.find((candidate) => candidate.enabled && isDomainMatch(domain, candidate.domain))

    if (!rule) return applyPattern(pattern, originalTitle, domain, rawUrl)

    return rule.excludedPattern.reduce(
      (title, excludedPattern) => {
        if (rule.regexExclusions) {
          return title.replace(new RegExp(excludedPattern, rule.caseSensitiveExclusions ? 'g' : 'gi'), '')
        }

        return rule.caseSensitiveExclusions
          ? title.replaceAll(excludedPattern, '')
          : title.replace(new RegExp(excludedPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
      },
      applyPattern(rule.pattern, originalTitle, domain, rawUrl),
    ).trim()
  } catch {
    return originalTitle
  }
}
