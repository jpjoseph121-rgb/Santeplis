/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  experimental: { serverActions: { bodySizeLimit: '10mb' } },
  distDir: process.env.NEXT_DIST_DIR || '.next',
};
module.exports = nextConfig;
