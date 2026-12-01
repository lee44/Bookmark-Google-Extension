import { describe, expect, it } from 'vitest'
import { applyPattern, findDuplicateGroups, findEmptyFolders, generateBookmarkTitle, isDomainMatch, normalizeUrl } from './utils'

describe('normalizeUrl', () => {
  it('normalizes hosts and query order without lowercasing case-sensitive values', () => {
    expect(normalizeUrl('https://EXAMPLE.com/Case?b=Two&a=One#section'))
      .toBe('https://example.com/Case?a=One&b=Two')
  })

  it('does not merge case-sensitive paths', () => {
    const groups = findDuplicateGroups([
      { id: '1', title: 'Upper', url: 'https://example.com/Case' },
      { id: '2', title: 'Lower', url: 'https://example.com/case' },
    ])
    expect(groups).toHaveLength(0)
  })

  it('supports relaxed matching for protocols, slashes, and tracking parameters', () => {
    const groups = findDuplicateGroups([
      { id: '1', title: 'Tracked', url: 'http://example.com/story/?utm_source=newsletter' },
      { id: '2', title: 'Clean', url: 'https://example.com/story' },
    ], { ignoreProtocol: true, ignoreTrailingSlash: true, ignoreTrackingParameters: true })
    expect(groups).toHaveLength(1)
  })
})

describe('bookmark folder traversal', () => {
  it('records actual depth for nested empty folders', () => {
    const emptyFolders = findEmptyFolders([{ id: 'root', title: 'Root', children: [
      { id: 'parent', title: 'Parent', children: [{ id: 'leaf', title: 'Leaf', children: [] }] },
    ] }])
    expect(emptyFolders).toEqual([expect.objectContaining({ id: 'leaf', depth: 2 })])
  })
})

describe('title rules', () => {
  it('matches a domain and its subdomains without matching suffix attacks', () => {
    expect(isDomainMatch('news.example.com', 'example.com')).toBe(true)
    expect(isDomainMatch('notexample.com', 'example.com')).toBe(false)
  })

  it('applies placeholders and repeated exclusions', () => {
    expect(applyPattern('{domain}: {title}', 'Story', 'example.com', 'https://example.com')).toBe('example.com: Story')
    expect(generateBookmarkTitle('Ad Ad Story', 'https://example.com', '{title}', [{
      domain: 'example.com', pattern: '{title}', excludedPattern: ['Ad '], enabled: true,
    }])).toBe('Story')
  })

  it('supports optional case-sensitive exclusions', () => {
    expect(generateBookmarkTitle('Ad ad Story', 'https://example.com', '{title}', [{
      domain: 'example.com', pattern: '{title}', excludedPattern: ['Ad '], enabled: true, caseSensitiveExclusions: true,
    }])).toBe('ad Story')
  })

  it('supports regular expressions for exclusions', () => {
    expect(generateBookmarkTitle('Watch Story | Example', 'https://example.com', '{title}', [{
      domain: 'example.com', pattern: '{title}', excludedPattern: ['^Watch\\s+', '\\s+\\|\\s+Example$'],
      enabled: true, regexExclusions: true,
    }])).toBe('Story')
  })

  it('applies regex exclusions case-sensitively when requested', () => {
    expect(generateBookmarkTitle('AD Ad Story', 'https://example.com', '{title}', [{
      domain: 'example.com', pattern: '{title}', excludedPattern: ['Ad\\s+'], enabled: true,
      regexExclusions: true, caseSensitiveExclusions: true,
    }])).toBe('AD Story')
  })
})
