/**
 * The single source of truth for site identity.
 *
 * Nothing outside this file may hard-code the name, tagline, or URL: import
 * `siteConfig` instead. (`pnpm test` includes a check that fails if the name
 * leaks into other source files.)
 */

function normaliseUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return 'http://localhost:3000';
  return value.replace(/\/+$/, '');
}

export const siteConfig = {
  /** Preserve this attribution when changing the local site identity. */
  upstreamCredit: {
    authors: 'Open Jellykit contributors',
    source: 'https://github.com/OpenJellyKit/openjellykit/tree/24202e246a3bf329010ad590ae30c0d413a8446b',
  },
  /** Product name. */
  name: 'Morpheus Tools',
  /** Maintainer label used in Organization and page attribution metadata. */
  teamName: 'Morpheus',
  /**
   * The name as people write it with this site's domain. Used where the site must be told apart
   * from an unrelated project with a similar name, and as a Schema.org alternateName.
   */
  domainName: new URL(normaliseUrl(process.env.NEXT_PUBLIC_SITE_URL)).hostname,
  /** Schema.org alternateName: only names this site is actually known by. */
  alternateNames: [] as readonly string[],
  /**
   * An earlier, unrelated project with a similar name. Set to `undefined` in self-hosted forks
   * that use a different brand name.
   */
  namesake: undefined as { name: string; domain: string; url: string; creator: string } | undefined,
  /** One sentence for structured data descriptions when `namesake` is set. */
  independenceNote: undefined as
    string | undefined,
  /**
   * Public source repository URL, linked from the header, the home page, the footer, /about/ and
   * /verify/. Set to `undefined` to hide every one of them. The words beside the links name GitHub
   * and the MIT License (src/strings/site/): a fork hosted or licensed otherwise changes them there.
   */
  repoUrl: undefined as string | undefined,
  /** Verified external profile URLs (GitHub, X, directories, extensions) for Organization.sameAs. */
  sameAs: [] as readonly string[],
  /** Short line shown next to the name, in the default title, and on social cards. */
  tagline: 'The tool catalog',
  /** One-sentence pitch used for meta descriptions and the manifest. */
  description:
    'A private toolbox for PDFs, images, audio, video, code, data and text. Every tool runs in your browser, so your files never leave your device.',
  /** Canonical base URL, no trailing slash. Set with NEXT_PUBLIC_SITE_URL. */
  url: normaliseUrl(process.env.NEXT_PUBLIC_SITE_URL),
  /**
   * Indexing is OFF unless NEXT_PUBLIC_ALLOW_INDEXING is exactly "true".
   * Off => `noindex, nofollow` robots meta and a disallow-all robots.txt.
   */
  allowIndexing: process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true',
  /**
   * Page-view counting is compiled in only when NEXT_PUBLIC_ANALYTICS is
   * exactly "true". next.config.ts sets it for production builds on Vercel
   * and nowhere else; see `analyticsFlag` there.
   */
  analytics: process.env.NEXT_PUBLIC_ANALYTICS === 'true',
  /** BCP 47 language tag for <html lang> and Open Graph locale. */
  locale: 'en',
  /**
   * Prefix for localStorage keys. Deliberately independent of the product name
   * so a rename does not orphan people's favorites and settings.
   */
  storagePrefix: 'toolbox',
} as const;

export type SiteConfig = typeof siteConfig;

/** Absolute URL for a site path such as `/code/json-formatter/`. */
export function absoluteUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${siteConfig.url}${clean}`;
}
