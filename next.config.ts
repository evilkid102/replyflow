import type { NextConfig } from 'next'

/**
 * Cache Components is intentionally OFF. Nearly every ReplyFlow page is per-user, per-workspace
 * data behind auth, so the classic dynamic model is simpler and less error-prone for maintainers.
 * See docs/architecture.md → "Rendering & caching".
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]

const nextConfig: NextConfig = {
  transpilePackages: ['@side-projects/shared-ui', '@side-projects/shared-utils'],
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      // App pages must not be framed (clickjacking). The chat widget is the one embeddable route.
      {
        source: '/((?!widget/).*)',
        headers: [...securityHeaders, { key: 'X-Frame-Options', value: 'DENY' }],
      },
      {
        source: '/widget/:path*',
        headers: [
          ...securityHeaders,
          { key: 'Content-Security-Policy', value: 'frame-ancestors *' },
        ],
      },
    ]
  },
}

export default nextConfig
