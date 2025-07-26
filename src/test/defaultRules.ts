const DefaultRules = [
  {
    domain: 'youtube.com',
    pattern: '{title} - YouTube',
    excludedPattern: ['Live', 'Shorts'],
    enabled: true,
  },
  {
    domain: 'reddit.com',
    pattern: '{title} | Reddit',
    excludedPattern: ['NSFW', 'Promoted'],
    enabled: false,
  },
  {
    domain: 'amazon.com',
    pattern: '{title} - Amazon.com',
    excludedPattern: ['Sponsored', 'Amazon Basics'],
    enabled: true,
  },
  {
    domain: 'github.com',
    pattern: '{title} - GitHub',
    excludedPattern: ['Pull Request', 'Issues'],
    enabled: false,
  },
  {
    domain: 'medium.com',
    pattern: '{title} | Medium',
    excludedPattern: ['Membership', 'Newsletter', 'Sponsored', 'Paid'],
    enabled: true,
  },
  {
    domain: 'stackoverflow.com',
    pattern: '{title} - Stack Overflow',
    excludedPattern: ['Closed', 'Duplicate'],
    enabled: true,
  },
  {
    domain: 'wikipedia.org',
    pattern: '{title} - Wikipedia',
    excludedPattern: ['Disambiguation', 'Talk:'],
    enabled: false,
  },
  {
    domain: 'twitter.com',
    pattern: '{title} / X',
    excludedPattern: ['@ads', 'Promoted'],
    enabled: true,
  },
  {
    domain: 'nytimes.com',
    pattern: '{title} - The New York Times',
    excludedPattern: ['Opinion', 'Sponsored'],
    enabled: false,
  },
  {
    domain: 'producthunt.com',
    pattern: '{title} | Product Hunt',
    excludedPattern: ['Sponsored', 'Upcoming'],
    enabled: true,
  },
]

export default DefaultRules
