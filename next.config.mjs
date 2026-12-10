/** @type {import('next').NextConfig} */
const supabaseHost = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname } catch { return 'jlfbnuizsaffpikyquox.supabase.co' }
})()

const nextConfig = {
  // Public photos are resized and cached through /_next/image (see src/lib/images/thumb.ts)
  images: {
    remotePatterns: [{ protocol: 'https', hostname: supabaseHost, pathname: '/storage/v1/object/public/**' }],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
  },
  // Evidence and photo uploads go through server actions
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
  // Old job logging flow, hidden until it's deleted after launch. Temporary, so easy to undo.
  async redirects() {
    return [
      { source: '/jobs/log/:path*', destination: '/quotes/new', permanent: false },
      { source: '/t/:slug/job', destination: '/t/:slug', permanent: false },
      { source: '/join/client/business', destination: '/join/client/individual', permanent: false },
    ]
  },
};

export default nextConfig;
