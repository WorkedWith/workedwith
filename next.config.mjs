/** @type {import('next').NextConfig} */
const nextConfig = {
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
