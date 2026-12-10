/**
 * A resized, cached copy of a public photo, served through the site's image optimiser (WebP or AVIF,
 * cached at the edge). Only public storage links are resized: signed links change on every page load,
 * so resizing them would never cache. Anything else is returned as it is.
 * width must be one of Next's sizes: 64, 96, 128, 256, 384, 640, 750, 828, 1080.
 */
export function thumb(url: string | null | undefined, width: 64 | 96 | 128 | 256 | 384 | 640 | 828 | 1080): string {
  if (!url) return ''
  if (!url.includes('/storage/v1/object/public/')) return url
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=72`
}
